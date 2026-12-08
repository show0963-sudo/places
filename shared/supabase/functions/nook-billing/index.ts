// 블레스 누크 구독 결제 서버 (Supabase Edge Function "nook-billing")
// 포트원 V2 정기결제: 브라우저가 빌링키를 발급받으면, 이 서버가 첫 결제를 하고 다음 달 결제를 예약해요.
// 결제 성공·실패·빌링키 삭제는 포트원 웹훅으로 받아 nook_entitlements(이용 권한)를 켜고 끕니다.
//
// 주소: https://<project>.supabase.co/functions/v1/nook-billing/<route>
//   POST /subscribe  {plan, billingKey, method}   로그인 필요. 새 구독 / 결제수단 바꾸기 / 등급 바꾸기
//   POST /cancel                                  로그인 필요. 다음 결제 예약을 지우고 기간 끝까지 이용
//   GET  /status                                  로그인 필요. 지금 구독 상태
//   POST /webhook                                 포트원 웹훅(서명 검증)
//
// 비밀 값(Edge Function Secrets, 코드·저장소에 넣지 않음):
//   PORTONE_API_SECRET, PORTONE_WEBHOOK_SECRET, PORTONE_STORE_ID
//   SUPABASE_URL, SUPABASE_SECRET_KEYS(또는 SUPABASE_SERVICE_ROLE_KEY)는 Supabase가 자동으로 넣어 줘요.
// 설정: Verify JWT 끄기(웹훅은 로그인 토큰이 없어요). 로그인은 이 코드가 직접 확인해요.

const PLANS: Record<string, { amount: number; name: string }> = {
  plus: { amount: 1900, name: "블레스 누크 1,900 (월)" },
  pro: { amount: 4900, name: "블레스 누크 4,900 (월)" },
};
const RANK: Record<string, number> = { free: 0, plus: 1, pro: 2 };
const METHODS = ["card", "transfer", "tosspay", "kakaopay", "naverpay"];
const GRACE_MS = 24 * 3600 * 1000;           // 결제일과 웹훅 사이 여유
const RETRY_DAYS = [1, 3];                   // 정기결제 실패 시 다시 시도(권한은 바로 꺼요)

const env = (k: string) => Deno.env.get(k) ?? "";
const SB_URL = env("SUPABASE_URL");
const SB_KEY = (() => {                   // 새 비밀 키(sb_secret_) 우선, 없으면 예전 service_role
  try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return String(v); } catch (_) { /* 없음 */ }
  return env("SUPABASE_SERVICE_ROLE_KEY");
})();
const SB_AUTH: Record<string, string> = SB_KEY.startsWith("sb_") ? { apikey: SB_KEY } : { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };
const PO = "https://api.portone.io";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

class Fail extends Error {
  constructor(public code: string, public status = 400, msg?: string) { super(msg ?? code); }
}

/* ---------------- 포트원 ---------------- */
async function po(path: string, init: RequestInit = {}) {
  const r = await fetch(PO + path, {
    ...init,
    headers: { Authorization: `PortOne ${env("PORTONE_API_SECRET")}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const t = await r.text();
  const body = t ? JSON.parse(t) : {};
  if (!r.ok) throw new Fail(body.type ?? "PORTONE_ERROR", 502, body.message ?? t.slice(0, 200));
  return body;
}
const getPayment = (id: string) => po(`/payments/${encodeURIComponent(id)}?storeId=${env("PORTONE_STORE_ID")}`);
const getBillingKey = (k: string) => po(`/billing-keys/${encodeURIComponent(k)}?storeId=${env("PORTONE_STORE_ID")}`);

function payInput(billingKey: string, uid: string, plan: string, amount: number, kind: string, orderName?: string) {
  return {
    storeId: env("PORTONE_STORE_ID"),
    billingKey,
    orderName: orderName ?? PLANS[plan].name,
    customer: { id: uid },
    amount: { total: amount },
    currency: "KRW",
    customData: JSON.stringify({ uid, plan, kind }),
  };
}
async function payNow(paymentId: string, input: Record<string, unknown>) {
  await po(`/payments/${encodeURIComponent(paymentId)}/billing-key`, { method: "POST", body: JSON.stringify(input) });
  const p = await getPayment(paymentId);                  // 응답 대신 실제 결제 상태를 다시 확인
  if (p.status !== "PAID" || p.amount?.total !== (input.amount as { total: number }).total) {
    throw new Fail("PAYMENT_NOT_PAID", 402, p.failure?.reason ?? p.status);
  }
  return p;
}
async function schedule(paymentId: string, input: Record<string, unknown>, at: Date) {
  return po(`/payments/${encodeURIComponent(paymentId)}/schedule`, {
    method: "POST",
    body: JSON.stringify({ payment: input, timeToPay: at.toISOString() }),
  });
}
async function revokeSchedules(billingKey: string) {
  const q = encodeURIComponent(JSON.stringify({ storeId: env("PORTONE_STORE_ID"), billingKey }));
  try { await po(`/payment-schedules?requestBody=${q}`, { method: "DELETE" }); } catch (_) { /* 예약이 없으면 무시 */ }
}
async function deleteBillingKey(billingKey: string) {
  try { await po(`/billing-keys/${encodeURIComponent(billingKey)}?storeId=${env("PORTONE_STORE_ID")}`, { method: "DELETE" }); } catch (_) { /* 이미 삭제됨 */ }
}

/* ---------------- Supabase (서버 키, REST) ---------------- */
async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { ...SB_AUTH, "Content-Type": "application/json", Prefer: "return=representation", ...(init.headers ?? {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Fail("DB_ERROR", 500, t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const upsert = (table: string, row: Record<string, unknown>, onConflict: string) =>
  db(`${table}?on_conflict=${onConflict}`, { method: "POST", body: JSON.stringify(row), headers: { Prefer: "resolution=merge-duplicates,return=representation" } });
async function getSub(uid: string) {
  const rows = await db(`nook_subscriptions?user_id=eq.${uid}&select=*`);
  return rows?.[0] ?? null;
}
const saveSub = (row: Record<string, unknown>) => upsert("nook_subscriptions", { ...row, updated_at: new Date().toISOString() }, "user_id");
// 운영자 계정(note가 "운영자"로 시작)은 결제와 상관없이 권한을 그대로 둬요. 결제 테스트를 해도 꺼지지 않아요.
async function setEntitlement(uid: string, plan: string, until: Date | null, note: string) {
  const cur = (await db(`nook_entitlements?user_id=eq.${uid}&select=note`))?.[0];
  if (cur?.note && String(cur.note).startsWith("운영자")) return;
  return upsert("nook_entitlements", { user_id: uid, plan, until: until?.toISOString() ?? null, note, updated_at: new Date().toISOString() }, "user_id");
}
async function logPayment(row: Record<string, unknown>) {
  return upsert("nook_payments", { ...row, updated_at: new Date().toISOString() }, "payment_id");
}
async function seenPayment(id: string, status: string) {
  const rows = await db(`nook_payments?payment_id=eq.${encodeURIComponent(id)}&select=status`);
  return rows?.[0]?.status === status;
}

async function userOf(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Fail("LOGIN_REQUIRED", 401);
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Fail("LOGIN_REQUIRED", 401);
  const u = await r.json();
  if (!u?.id) throw new Fail("LOGIN_REQUIRED", 401);
  return u.id as string;
}

/* ---------------- 날짜 ---------------- */
function addMonth(d: Date) {                       // 1월 31일 → 2월 28/29일
  const n = new Date(d.getTime());
  const day = n.getUTCDate();
  n.setUTCDate(1);
  n.setUTCMonth(n.getUTCMonth() + 1);
  const last = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate();
  n.setUTCDate(Math.min(day, last));
  return n;
}
const pid = (kind: string, plan: string, uid: string) =>
  `nook-${kind}-${plan}-${uid.slice(0, 8)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* 다음 결제 예약 + 표 저장 */
async function scheduleNext(sub: Record<string, any>, plan: string, at: Date, kind = "renew") {
  const id = pid(kind, plan, sub.user_id);
  await schedule(id, payInput(sub.billing_key, sub.user_id, plan, PLANS[plan].amount, kind), at);
  return id;
}

/* ---------------- 구독 시작·바꾸기 ---------------- */
async function subscribe(uid: string, body: any) {
  const plan = String(body?.plan ?? "");
  const billingKey = String(body?.billingKey ?? "");
  const method = METHODS.includes(body?.method) ? body.method : "card";
  if (!PLANS[plan]) throw new Fail("BAD_PLAN");
  if (!billingKey) throw new Fail("NO_BILLING_KEY");

  const info = await getBillingKey(billingKey);       // 남의 빌링키를 쓰지 못하게 확인
  if (info.status !== "ISSUED" || info.customer?.id !== uid) throw new Fail("BILLING_KEY_MISMATCH", 403);

  const now = new Date();
  const old = await getSub(uid);
  // 해지 예약 중(기간 남음)에 다시 구독하면 바로 결제하지 않고 기간 끝에 이어서 결제해요.
  const live = old && (old.status === "active" || old.status === "canceled") && old.period_end && new Date(old.period_end) > now;

  if (live) {
    // 이미 구독 중: 결제수단 교체 + 등급 바꾸기
    if (old.billing_key && old.billing_key !== billingKey) { await revokeSchedules(old.billing_key); await deleteBillingKey(old.billing_key); }
    else if (old.billing_key) await revokeSchedules(old.billing_key);
    const end = new Date(old.period_end);
    let curPlan = old.plan, nextPlan: string | null = null;
    if (RANK[plan] > RANK[old.plan]) {
      // 올리기: 남은 기간만큼 차액을 지금 결제하고 바로 적용
      const left = Math.max(0, end.getTime() - now.getTime()) / Math.max(1, end.getTime() - new Date(old.period_start).getTime());
      const diff = Math.max(100, Math.round(((PLANS[plan].amount - PLANS[old.plan].amount) * left) / 10) * 10);
      const id = pid("upgrade", plan, uid);
      await logPayment({ payment_id: id, user_id: uid, plan, amount: diff, kind: "upgrade", status: "READY" });
      await payNow(id, payInput(billingKey, uid, plan, diff, "upgrade", `${PLANS[plan].name} 차액`));
      await logPayment({ payment_id: id, user_id: uid, plan, amount: diff, kind: "upgrade", status: "PAID" });
      curPlan = plan;
    } else if (RANK[plan] < RANK[old.plan]) {
      nextPlan = plan;                                // 낮추기: 다음 결제부터
    }
    const sub = { ...old, billing_key: billingKey, method, plan: curPlan, next_plan: nextPlan, status: "active", retry: 0 };
    sub.next_payment_id = await scheduleNext(sub, nextPlan ?? curPlan, end);
    await saveSub(sub);
    await setEntitlement(uid, curPlan, new Date(end.getTime() + GRACE_MS), "구독");
    return publicSub(sub);
  }

  // 새 구독: 지금 첫 결제 → 한 달 이용 → 다음 달 같은 날 자동 결제
  if (old?.billing_key && old.billing_key !== billingKey) { await revokeSchedules(old.billing_key); await deleteBillingKey(old.billing_key); }
  const id = pid("first", plan, uid);
  await logPayment({ payment_id: id, user_id: uid, plan, amount: PLANS[plan].amount, kind: "first", status: "READY" });
  try {
    await payNow(id, payInput(billingKey, uid, plan, PLANS[plan].amount, "first"));
  } catch (e) {
    await logPayment({ payment_id: id, user_id: uid, plan, amount: PLANS[plan].amount, kind: "first", status: "FAILED", reason: String((e as Error).message).slice(0, 200) });
    throw e;
  }
  await logPayment({ payment_id: id, user_id: uid, plan, amount: PLANS[plan].amount, kind: "first", status: "PAID" });
  const end = addMonth(now);
  const sub: Record<string, any> = {
    user_id: uid, plan, next_plan: null, status: "active", billing_key: billingKey, method,
    period_start: now.toISOString(), period_end: end.toISOString(), retry: 0,
  };
  await setEntitlement(uid, plan, new Date(end.getTime() + GRACE_MS), "구독");
  sub.next_payment_id = await scheduleNext(sub, plan, end);
  await saveSub(sub);
  return publicSub(sub);
}

/* ---------------- 해지 ---------------- */
async function cancel(uid: string) {
  const sub = await getSub(uid);
  if (!sub) throw new Fail("NO_SUBSCRIPTION", 404);
  if (sub.billing_key) { await revokeSchedules(sub.billing_key); await deleteBillingKey(sub.billing_key); }
  const end = sub.period_end ? new Date(sub.period_end) : new Date();
  const next = { ...sub, status: end > new Date() && sub.status === "active" ? "canceled" : "ended", billing_key: null, next_payment_id: null, next_plan: null };
  await saveSub(next);
  // 이미 낸 기간은 끝까지 이용. 결제 실패 중이었다면 바로 끔.
  if (next.status === "ended") await setEntitlement(uid, "free", null, "해지");
  else await setEntitlement(uid, sub.plan, end, "해지 예약");
  return publicSub(next);
}

/* ---------------- 웹훅 ---------------- */
async function verifyWebhook(req: Request, raw: string) {
  const id = req.headers.get("webhook-id"), ts = req.headers.get("webhook-timestamp"), sig = req.headers.get("webhook-signature");
  if (!id || !ts || !sig) throw new Fail("BAD_WEBHOOK", 400);
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) throw new Fail("BAD_WEBHOOK_TIME", 400);
  const secret = env("PORTONE_WEBHOOK_SECRET").replace(/^whsec_/, "");
  const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(secret), (c) => c.charCodeAt(0)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${raw}`)));
  const want = btoa(String.fromCharCode(...mac));
  const ok = sig.split(" ").some((s) => {
    const [v, b] = s.split(",");
    if (v !== "v1" || !b || b.length !== want.length) return false;
    let d = 0; for (let i = 0; i < b.length; i++) d |= b.charCodeAt(i) ^ want.charCodeAt(i);
    return d === 0;
  });
  if (!ok) throw new Fail("BAD_WEBHOOK_SIGNATURE", 401);
  return JSON.parse(raw);
}

function meta(p: any) {
  try { return JSON.parse(p.customData ?? "{}"); } catch (_) { return {}; }
}

async function onPaid(paymentId: string) {
  if (await seenPayment(paymentId, "PAID")) return "already";
  const p = await getPayment(paymentId);
  if (p.status !== "PAID") return "not-paid";
  const m = meta(p);
  const uid = p.customer?.id ?? m.uid;
  if (!uid || !PLANS[m.plan]) return "not-nook";
  const sub = await getSub(uid);
  await logPayment({ payment_id: paymentId, user_id: uid, plan: m.plan, amount: p.amount?.total, kind: m.kind, status: "PAID" });
  if (!sub || sub.next_payment_id !== paymentId) return "logged";   // 첫 결제·차액 결제는 /subscribe에서 이미 처리
  // 정기결제(또는 재시도) 성공: 기간 연장 + 다음 달 예약
  const start = m.kind === "retry" ? new Date() : new Date(sub.period_end ?? Date.now());
  const end = addMonth(start);
  const next: Record<string, any> = { ...sub, plan: m.plan, next_plan: null, status: "active", retry: 0, period_start: start.toISOString(), period_end: end.toISOString() };
  await setEntitlement(uid, m.plan, new Date(end.getTime() + GRACE_MS), "구독");
  next.next_payment_id = await scheduleNext(next, m.plan, end);
  await saveSub(next);
  return "renewed";
}

async function onFailed(paymentId: string) {
  if (await seenPayment(paymentId, "FAILED")) return "already";
  const p = await getPayment(paymentId);
  if (p.status !== "FAILED") return "not-failed";
  const m = meta(p);
  const uid = p.customer?.id ?? m.uid;
  if (!uid || !PLANS[m.plan]) return "not-nook";
  await logPayment({ payment_id: paymentId, user_id: uid, plan: m.plan, amount: p.amount?.total, kind: m.kind, status: "FAILED", reason: String(p.failure?.reason ?? "").slice(0, 200) });
  const sub = await getSub(uid);
  if (!sub || sub.next_payment_id !== paymentId) return "logged";   // 화면에서 바로 실패한 결제는 /subscribe가 알려 줌
  // 정기결제 실패: 권한은 바로 끄고, 정해진 날에 다시 시도
  await setEntitlement(uid, "free", null, "결제 실패");
  const next: Record<string, any> = { ...sub, status: "past_due", next_payment_id: null };
  const days = RETRY_DAYS[sub.retry ?? 0];
  if (days && sub.billing_key) {
    next.retry = (sub.retry ?? 0) + 1;
    next.next_payment_id = await scheduleNext(next, m.plan, new Date(Date.now() + days * 86400000), "retry");
  }
  await saveSub(next);
  return "past_due";
}

async function onBillingKeyDeleted(billingKey: string) {
  const rows = await db(`nook_subscriptions?billing_key=eq.${encodeURIComponent(billingKey)}&select=*`);
  const sub = rows?.[0];
  if (!sub) return "unknown";
  await revokeSchedules(billingKey);
  const end = sub.period_end ? new Date(sub.period_end) : new Date();
  const live = sub.status === "active" && end > new Date();
  await saveSub({ ...sub, status: live ? "canceled" : "ended", billing_key: null, next_payment_id: null, next_plan: null });
  if (live) await setEntitlement(sub.user_id, sub.plan, end, "결제수단 삭제");
  else await setEntitlement(sub.user_id, "free", null, "결제수단 삭제");
  return "canceled";
}

async function webhook(req: Request) {
  const raw = await req.text();
  const w = await verifyWebhook(req, raw);
  const d = w.data ?? {};
  if (d.storeId && d.storeId !== env("PORTONE_STORE_ID")) return { ok: true, skip: "store" };
  switch (w.type) {
    case "Transaction.Paid": return { ok: true, r: await onPaid(d.paymentId) };
    case "Transaction.Failed": return { ok: true, r: await onFailed(d.paymentId) };
    case "BillingKey.Deleted": return { ok: true, r: await onBillingKeyDeleted(d.billingKey) };
    default: return { ok: true, skip: w.type };
  }
}

/* ---------------- 미리 구독 신청(결제 열리기 전) ---------------- */
async function getPreorder(uid: string) {
  const r = (await db(`nook_preorders?user_id=eq.${uid}&select=plan,created_at`))?.[0];
  return r ? { plan: r.plan, at: r.created_at } : null;
}
async function preorder(uid: string, body: any) {
  const plan = String(body?.plan ?? "plus");
  if (!PLANS[plan]) throw new Fail("BAD_PLAN");
  await upsert("nook_preorders", { user_id: uid, plan, created_at: new Date().toISOString() }, "user_id");
  return { preorder: await getPreorder(uid) };
}
async function preorderCancel(uid: string) {
  await db(`nook_preorders?user_id=eq.${uid}`, { method: "DELETE" });
  return { preorder: null };
}

/* ---------------- 상태 ---------------- */
function publicSub(s: any) {
  if (!s) return { plan: "free", status: "none" };
  return {
    plan: s.plan, nextPlan: s.next_plan ?? null, status: s.status, method: s.method ?? null,
    periodStart: s.period_start, periodEnd: s.period_end, renews: s.status === "active" && !!s.next_payment_id,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const route = new URL(req.url).pathname.split("/").filter(Boolean).pop();
  try {
    if (route === "webhook" && req.method === "POST") return json(await webhook(req));
    if (route === "status" && req.method === "GET") {
      const uid = await userOf(req);
      const ent = (await db(`nook_entitlements?user_id=eq.${uid}&select=plan,note`))?.[0];
      return json({ ...publicSub(await getSub(uid)), operator: !!(ent?.note && String(ent.note).startsWith("운영자")), entitlement: ent?.plan ?? "free", preorder: await getPreorder(uid) });
    }
    if (route === "subscribe" && req.method === "POST") { const uid = await userOf(req); return json(await subscribe(uid, await req.json())); }
    if (route === "cancel" && req.method === "POST" && !req.url.includes("/preorder/")) return json(await cancel(await userOf(req)));
    if (route === "preorder" && req.method === "POST") { const uid = await userOf(req); return json(await preorder(uid, await req.json().catch(() => ({})))); }
    if (route === "cancel" && req.method === "POST" && req.url.includes("/preorder/")) return json(await preorderCancel(await userOf(req)));
    if (route === "config" && req.method === "GET") return json({ storeId: env("PORTONE_STORE_ID"), plans: PLANS });
    return json({ error: "NOT_FOUND" }, 404);
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail("SERVER_ERROR", 500, String((e as Error)?.message ?? e));
    console.error(route, f.code, f.message);
    // 웹훅은 4xx면 포트원이 다시 보내지 않아요. 서버 오류(5xx)만 다시 받도록 그대로 돌려줘요.
    return json({ error: f.code, message: f.message }, f.status);
  }
});
