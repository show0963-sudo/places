/* 운동방 자세 시범: 동작별 자세표
   좌표: 바닥 가운데가 원점, 캐릭터는 +z를 봐요. 왼쪽이 +x. 단위는 미터와 도.
   자세 키
     p   골반 위치 [x,y,z]          rb  몸 기울기 [앞뒤, 좌우 돌기, 옆] (앞으로 숙이면 +)
     sp  척추 [굽힘, 옆굽힘, 비틀기]  nk  고개(숙이면 +)          cv  어깨 으쓱
     fl/fr  발목 목표(세상 좌표)     Fl/Fr  엉덩관절 기준 발목 목표(몸 기준)
     fdl/fdr 발 방향(세상)          ft  발끝 벌림(도)          pkl/pkr 무릎 방향(몸 기준)
     hl/hr  손바닥 목표(세상)        Hl/Hr  어깨 기준 손 목표(가슴 기준)
     pel/per 팔꿈치 방향(가슴 기준)  hdl/hdr 손 방향(세상)       tw  손 비틀기(도)
   동작
     dur 한 번 시간(초), keys [{t, pose, lin}], steps [{from,to,cue}] 단계 번호는 data.js cue 순서
     tags 관절 옆 포인트 [{from,to,at:뼈 이름,text}], mus [[주 근육],[보조 근육]], props 기구, view 처음 시점 */

const S = 1; // 오른쪽·왼쪽 부호를 읽기 쉽게
export const STAND = { p:[0, .945, -.04], rb:[0, 0, 0], sp:[0, 0, 0], nk:0, fl:[.12, .086, -.04], fr:[-.12, .086, -.04], Hl:[.05, -.47, .05], Hr:[-.05, -.47, .05], ft:8 };
const st = (o = {}) => ({ ...STAND, ...o });
const sym = (o, k, v) => { o[k + 'l'] = v; o[k + 'r'] = [-v[0], ...v.slice(1)]; return o; }; // 왼쪽 값으로 오른쪽 거울
const both = (o, pairs) => { for(const [k, v] of Object.entries(pairs)) sym(o, k, v); return o; };
const K = (t, pose, lin) => ({ t, pose, lin });

/* 엎드린 몸: 발목 높이·위치와 어깨 높이로 몸 기울기와 골반 위치를 계산해요 */
const BODY = 1.37, PEL = .63; // 발목~어깨 길이, 발목에서 골반까지 비율
function prone(ankleY, ankleZ, shoulderY){
  const dy = shoulderY - ankleY, dz = Math.sqrt(BODY * BODY - dy * dy);
  return { pitch:Math.atan2(dz, dy) * 180 / Math.PI, p:[0, ankleY + dy * PEL, ankleZ + dz * PEL], shZ:ankleZ + dz };
}

export const MOVES = {};
const add = (k, m) => { m.k = k; MOVES[k] = m; };

/* ---------- 맨몸 스쿼트 ---------- */
{
  const arms = both({}, { H:[.03, -.05, .56], pe:[.3, -1, -.2] });
  const top = st({ ...arms, fl:[.17, .086, -.02], fr:[-.17, .086, -.02], ft:16, ...both({}, { pk:[.32, 0, 1] }) });
  const low = { ...top, p:[0, .56, -.31], rb:[38, 0, 0], sp:[-6, 0, 0], nk:-18 };
  add('squat', { dur:4, keys:[K(0, top), K(.5, top), K(2.1, low), K(2.5, low), K(3.7, top)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.5, cue:1 }, { from:2.5, to:4, cue:2 }],
    tags:[{ from:1.7, to:2.9, at:'calf_l', text:'무릎은 발끝 방향' }, { from:1.7, to:2.9, at:'pelvis', off:[0, 0, -.12], text:'허벅지가 바닥과 평행' }],
    mus:[['quad', 'glute'], ['ham', 'core']], view:'angle' });
}
/* ---------- 고블릿 스쿼트 ---------- */
{
  const arms = both({}, { H:[-.15, -.14, .24], pe:[.25, -1, .1] });
  const top = st({ ...arms, fl:[.18, .086, -.02], fr:[-.18, .086, -.02], ft:18, ...both({}, { pk:[.34, 0, 1] }) });
  const low = { ...top, p:[0, .5, -.25], rb:[30, 0, 0], sp:[-8, 0, 0], nk:-15, ...both({}, { H:[-.15, -.12, .26] }) };
  add('goblet', { dur:4, keys:[K(0, top), K(.5, top), K(2.1, low), K(2.5, low), K(3.7, top)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.5, cue:1 }, { from:2.5, to:4, cue:2 }],
    tags:[{ from:1.7, to:2.9, at:'lowerarm_l', text:'팔꿈치가 무릎 안쪽을 스치게' }, { from:1.7, to:2.9, at:'foot_r', text:'뒤꿈치에 체중' }],
    mus:[['quad', 'glute'], ['core', 'ham']], props:['dbv'], view:'angle' });
}
/* ---------- 푸시업 ---------- */
{
  const up = prone(.15, -.86, .58), dn = prone(.15, -.86, .25);
  const base = { fl:[.1, .15, -.86], fr:[-.1, .15, -.86], fdl:[0, -1, .3], fdr:[0, -1, .3], hl:[.27, .03, up.shZ], hr:[-.27, .03, up.shZ], hdl:[.05, -.05, 1], hdr:[-.05, -.05, 1], pel:[.8, -.7, -.35], per:[-.8, -.7, -.35], nk:-10, sp:[0, 0, 0] };
  const top = { ...base, p:up.p, rb:[up.pitch, 0, 0] };
  const low = { ...base, p:dn.p, rb:[dn.pitch, 0, 0] };
  add('pushup', { dur:3.2, keys:[K(0, top), K(.4, top), K(1.7, low), K(2, low), K(3, top)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:.9, cue:1 }, { from:.9, to:3.2, cue:2 }],
    tags:[{ from:0, to:1.2, at:'pelvis', off:[0, .08, 0], text:'머리부터 발끝까지 일자' }, { from:1.4, to:2.3, at:'lowerarm_r', text:'팔꿈치는 45도' }],
    mus:[['chest', 'triceps'], ['shoulder', 'core']], props:['mat'], mat:{ p:[0, .006, -.15] }, view:'angle', look:[0, .35, -.2], dist:3.4, yawView:35 });
}
/* ---------- 무릎 푸시업 ---------- */
{
  const knee = (shY) => { const dy = shY - .1, L = .9, dz = Math.sqrt(L * L - dy * dy); return { pitch:Math.atan2(dz, dy) * 180 / Math.PI, p:[0, .1 + dy * .45, -.42 + dz * .45], shZ:-.42 + dz }; };
  const up = knee(.56), dn = knee(.26);
  const base = { fl:[.1, .1, -.85], fr:[-.1, .1, -.85], fdl:[0, .2, -1], fdr:[0, .2, -1], pkl:[.1, -1, .2], pkr:[-.1, -1, .2], hl:[.24, .03, up.shZ], hr:[-.24, .03, up.shZ], hdl:[.05, -.05, 1], hdr:[-.05, -.05, 1], pel:[.8, -.7, -.35], per:[-.8, -.7, -.35], nk:-10 };
  add('kneepush', { dur:3.2, keys:[K(0, { ...base, p:up.p, rb:[up.pitch, 0, 0] }), K(.4, { ...base, p:up.p, rb:[up.pitch, 0, 0] }), K(1.7, { ...base, p:dn.p, rb:[dn.pitch, 0, 0] }), K(2, { ...base, p:dn.p, rb:[dn.pitch, 0, 0] }), K(3, { ...base, p:up.p, rb:[up.pitch, 0, 0] })],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1, cue:1 }, { from:1, to:3.2, cue:2 }],
    tags:[{ from:.2, to:1.4, at:'pelvis', off:[0, .08, 0], text:'무릎부터 머리까지 한 줄' }],
    mus:[['chest', 'triceps'], ['shoulder', 'core']], props:['mat'], mat:{ p:[0, .006, -.15] }, view:'angle', look:[0, .3, -.1], dist:3.2, yawView:35 });
}
/* ---------- 런지 ---------- */
{
  const top = st({ ...both({}, { pk:[.15, 0, 1] }) });
  const lift = { ...top, p:[0, .94, .02], fl:[.12, .25, .25] };
  const plant = { ...top, p:[0, .82, .12], fl:[.12, .086, .55], fr:[-.12, .12, -.25], fdr:[0, -.7, .7] };
  const low = { ...plant, p:[0, .5, .14], rb:[4, 0, 0], fr:[-.12, .14, -.3], fdr:[0, -1, .45], pkr:[-.1, -.4, 1] };
  add('lunge', { dur:4.4, keys:[K(0, top), K(.5, lift), K(1.1, plant), K(2.1, low), K(2.5, low), K(3.4, plant), K(3.9, lift)],
    steps:[{ from:0, to:1.1, cue:0 }, { from:1.1, to:2.5, cue:1 }, { from:2.5, to:4.4, cue:2 }],
    tags:[{ from:1.8, to:2.8, at:'spine_03', off:[0, .1, 0], text:'가슴을 세워요' }, { from:1.8, to:2.8, at:'calf_r', text:'뒷무릎은 바닥 직전까지' }],
    mus:[['quad', 'glute'], ['ham', 'core']], view:'side' });
}
/* ---------- 글루트 브릿지 ---------- */
{
  const base = { fl:[.13, .086, .38], fr:[-.13, .086, .38], ft:4, hl:[.24, .03, -.05], hr:[-.24, .03, -.05], hdl:[0, -.15, 1], hdr:[0, -.15, 1], pel:[.4, 0, -1], per:[-.4, 0, -1], ...both({}, { pk:[.12, 0, 1] }) };
  const down = { ...base, p:[0, .14, -.02], rb:[-90, 0, 0], nk:0 };
  const upP = { ...base, p:[0, .41, -.08], rb:[-123, 0, 0], nk:30 };
  add('bridge', { dur:3.6, keys:[K(0, down), K(.4, down), K(1.5, upP), K(2.5, upP), K(3.4, down)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.5, cue:1 }, { from:1.5, to:3.6, cue:2 }],
    tags:[{ from:1.4, to:2.6, at:'pelvis', off:[0, .12, 0], text:'엉덩이를 조여요' }, { from:1.4, to:2.6, at:'spine_03', text:'어깨~무릎 일자' }],
    mus:[['glute'], ['ham', 'core']], props:['mat'], mat:{ p:[0, .006, -.1] }, view:'side', look:[0, .3, -.1], dist:3.2 });
}
/* ---------- 플랭크 ---------- */
{
  const a = prone(.15, -1.04, .3);
  const base = { fl:[.1, .15, -1.04], fr:[-.1, .15, -1.04], fdl:[0, -1, .3], fdr:[0, -1, .3], hl:[.1, .04, a.shZ + .3], hr:[-.1, .04, a.shZ + .3], hdl:[0, -.1, 1], hdr:[0, -.1, 1], pel:[.15, -.4, 1], per:[-.15, -.4, 1], nk:-8 };
  const p1 = { ...base, p:a.p, rb:[a.pitch, 0, 0] }, p2 = { ...p1, p:[a.p[0], a.p[1] + .008, a.p[2]] };
  add('plank', { dur:4, keys:[K(0, p1), K(2, p2)],
    steps:[{ from:0, to:1.3, cue:0 }, { from:1.3, to:2.7, cue:1 }, { from:2.7, to:4, cue:2 }],
    tags:[{ from:0, to:4, at:'pelvis', off:[0, .1, 0], text:'엉덩이가 처지지 않게' }, { from:1.3, to:4, at:'upperarm_r', text:'팔꿈치는 어깨 아래' }],
    mus:[['core'], ['shoulder', 'glute']], props:['mat'], mat:{ p:[0, .006, -.3] }, view:'side', look:[0, .3, -.2], dist:3.6, elev:14 });
}
/* ---------- 크런치 ---------- */
{
  const base = { p:[0, .14, -.02], rb:[-90, 0, 0], fl:[.13, .086, .38], fr:[-.13, .086, .38], ...both({}, { pk:[.12, 0, 1], H:[-.11, .19, -.02], pe:[1, .1, .2] }), tw:0 };
  const up = { ...base, sp:[38, 0, 0], nk:12 };
  add('crunch', { dur:3, keys:[K(0, base), K(.4, base), K(1.3, up), K(1.8, up), K(2.8, base)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.8, cue:1 }, { from:1.8, to:3, cue:2 }],
    tags:[{ from:1.1, to:2, at:'spine_02', off:[0, .12, 0], text:'갈비뼈를 골반 쪽으로' }, { from:1.1, to:2, at:'Head', text:'목은 당기지 않기' }],
    mus:[['core'], []], props:['mat'], mat:{ p:[0, .006, -.1] }, view:'side', look:[0, .3, -.1], dist:3.2 });
}
/* ---------- 점핑잭 ---------- */
{
  const a = st({ ...both({}, { H:[.08, -.47, .03] }) });
  const b = st({ p:[0, .99, -.04], fl:[.36, .12, -.04], fr:[-.36, .12, -.04], ft:20, ...both({}, { H:[.12, .55, .02], pe:[1, .2, -.3], pk:[.4, 0, 1] }), cv:14 });
  const land = { ...b, p:[0, .9, -.04], fl:[.36, .086, -.04], fr:[-.36, .086, -.04] };
  add('jack', { dur:1.4, keys:[K(0, a), K(.35, b), K(.7, land), K(1.05, b)],
    steps:[{ from:0, to:.35, cue:0 }, { from:.35, to:1.05, cue:1 }, { from:1.05, to:1.4, cue:2 }],
    tags:[{ from:.2, to:1.2, at:'foot_l', text:'발끝으로 가볍게 착지' }],
    mus:[['quad', 'calf', 'shoulder'], ['core', 'glute']], view:'front', look:[0, 1.05, 0], dist:4.6 });
}
/* ---------- 턱걸이 ---------- */
{
  const bar = 2.15, grip = { hl:[.33, bar, 0], hr:[-.33, bar, 0], hdl:[0, 1, .15], hdr:[0, 1, .15] };
  const legs = { Fl:[.02, -.84, .12], Fr:[-.02, -.84, .12], fdl:[0, -.75, .65], fdr:[0, -.75, .65] };
  const hang = { ...grip, ...legs, p:[0, 1.1, -.02], rb:[0, 0, 0], ...both({}, { pe:[1, -.4, -.4] }) };
  const topP = { ...hang, p:[0, 1.56, -.08], rb:[-10, 0, 0], nk:-10 };
  add('pullup', { dur:3.6, keys:[K(0, hang), K(.6, hang), K(1.7, topP), K(2, topP), K(3.4, hang)],
    steps:[{ from:0, to:.6, cue:0 }, { from:.6, to:2, cue:1 }, { from:2, to:3.6, cue:2 }],
    tags:[{ from:.4, to:1.6, at:'clavicle_l', text:'어깨를 내려요' }, { from:1.6, to:2.4, at:'Head', text:'턱이 봉을 넘으면' }],
    mus:[['back', 'biceps'], ['shoulder', 'forearm', 'core']], props:['pullbar'], view:'angle', look:[0, 1.45, 0], dist:4.8, elev:4 });
}
/* ---------- 케틀벨 스윙 ---------- */
{
  const feet = { fl:[.2, .086, -.04], fr:[-.2, .086, -.04], ft:14, ...both({}, { pk:[.3, 0, 1], pe:[.1, -1, -.5] }), tw:-90 };
  const top = st({ ...feet, p:[0, .94, -.05], rb:[-4, 0, 0], hl:[.035, 1.3, .52], hr:[-.035, 1.3, .52] });
  const mid = st({ ...feet, p:[0, .88, -.12], rb:[22, 0, 0], hl:[.035, .82, .38], hr:[-.035, .82, .38] });
  const low = st({ ...feet, p:[0, .80, -.26], rb:[56, 0, 0], nk:-25, hl:[.035, .55, -.06], hr:[-.035, .55, -.06] });
  add('kbswing', { dur:2.4, keys:[K(0, top), K(.3, top), K(.75, mid, 1), K(1.15, low), K(1.35, low), K(1.75, mid, 1), K(2.15, top)],
    steps:[{ from:0, to:.3, cue:0 }, { from:.3, to:1.35, cue:1 }, { from:1.35, to:2.4, cue:2 }],
    tags:[{ from:1, to:1.6, at:'pelvis', off:[0, 0, -.15], text:'엉덩이를 뒤로 접기' }, { from:1.8, to:2.4, at:'pelvis', off:[0, 0, .1], text:'엉덩이로 밀어 띄우기' }],
    mus:[['glute', 'ham'], ['back', 'core', 'shoulder']], props:['kb'], view:'side', look:[0, .85, .1], dist:3.8 });
}
/* ---------- 덤벨 벤치프레스 ---------- */
{
  const lie = { p:[0, .56, .12], rb:[-90, 0, 0], nk:0, fl:[.3, .086, .6], fr:[-.3, .086, .6], ft:18, ...both({}, { pk:[.25, 0, 1] }), tw:90 };
  const up = { ...lie, hl:[.2, 1.12, -.33], hr:[-.2, 1.12, -.33], ...both({}, { pe:[1, -.3, -.6] }) };
  const dn = { ...lie, hl:[.34, .7, -.3], hr:[-.34, .7, -.3], ...both({}, { pe:[1, -.5, -.8] }) };
  add('dbbench', { dur:3.4, keys:[K(0, up), K(.4, up), K(1.8, dn), K(2.1, dn), K(3.2, up)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:2.1, cue:2 }, { from:2.1, to:3.4, cue:1 }],
    tags:[{ from:1.5, to:2.4, at:'lowerarm_r', text:'팔꿈치는 몸통과 45도' }, { from:0, to:1, at:'spine_03', text:'어깨뼈를 모아요' }],
    mus:[['chest'], ['triceps', 'shoulder']], props:['db', 'bench'], bench:{ p:[0, 0, 0] }, view:'angle', look:[0, .7, 0], dist:3.6, yawView:20, elev:22 });
}
/* ---------- 바벨 벤치프레스 ---------- */
{
  const lie = { p:[0, .56, .12], rb:[-90, 0, 0], nk:0, fl:[.3, .086, .6], fr:[-.3, .086, .6], ft:18, ...both({}, { pk:[.25, 0, 1] }), tw:90 };
  const up = { ...lie, hl:[.38, 1.11, -.36], hr:[-.38, 1.11, -.36], ...both({}, { pe:[1, -.3, -.6] }) };
  const dn = { ...lie, hl:[.38, .72, -.24], hr:[-.38, .72, -.24], ...both({}, { pe:[1, -.6, -.8] }) };
  add('benchbb', { dur:3.4, keys:[K(0, up), K(.4, up), K(1.8, dn), K(2.1, dn), K(3.2, up)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:2.1, cue:1 }, { from:2.1, to:3.4, cue:2 }],
    tags:[{ from:1.5, to:2.4, at:'spine_03', off:[0, .12, 0], text:'가슴 아래쪽으로' }, { from:2.2, to:3.2, at:'foot_l', text:'발로 바닥을 밀며' }],
    mus:[['chest'], ['triceps', 'shoulder']], props:['bar', 'bench'], bench:{ p:[0, 0, 0] }, view:'angle', look:[0, .75, 0], dist:3.8, yawView:20, elev:28 });
}
/* ---------- 원암 덤벨 로우 ---------- */
{
  const base = { p:[.02, .9, -.3], rb:[78, 0, 0], nk:-15, sp:[0, 0, 0], bx:0,
    fl:[.12, .5, -.72], fdl:[0, -.1, -1], pkl:[0, -1, .3], fr:[-.32, .086, -.18], pkr:[-.2, 0, 1], ft:10,
    hl:[.15, .48, .27], hdl:[0, -.1, 1], pel:[.2, -.3, 1], per:[-.25, -.6, -1], twr:-80 };
  const dn = { ...base, hr:[-.2, .42, .24] };
  const up = { ...base, hr:[-.2, .8, -.12], sp:[0, 0, -8] };
  add('dbrow', { dur:3.2, keys:[K(0, dn), K(.4, dn), K(1.5, up), K(1.9, up), K(3, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.9, cue:1 }, { from:1.9, to:3.2, cue:2 }],
    tags:[{ from:1.3, to:2.2, at:'lowerarm_r', text:'골반 쪽으로 당겨요' }, { from:0, to:1.2, at:'spine_02', off:[0, .12, 0], text:'등은 평평하게' }],
    mus:[['back'], ['biceps', 'shoulder']], props:['db1', 'bench'], bench:{ p:[.13, 0, -.15] }, view:'angle', look:[0, .7, -.1], dist:3.6, yawView:-70 });
}
/* ---------- 덤벨 숄더프레스 ---------- */
{
  const base = st({ tw:90, fl:[.15, .086, -.04], fr:[-.15, .086, -.04] });
  const dn = { ...base, hl:[.31, 1.55, .02], hr:[-.31, 1.55, .02], ...both({}, { pe:[.5, -1, .25] }) };
  const up = { ...base, hl:[.17, 2.05, -.02], hr:[-.17, 2.05, -.02], ...both({}, { pe:[1, -.2, .2] }), cv:12 };
  add('dbpress', { dur:3.2, keys:[K(0, dn), K(.4, dn), K(1.4, up), K(1.8, up), K(3, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.8, cue:1 }, { from:1.8, to:3.2, cue:2 }],
    tags:[{ from:1, to:2, at:'spine_01', off:[0, 0, .12], text:'허리는 젖히지 않게' }],
    mus:[['shoulder'], ['triceps', 'core']], props:['db'], view:'angle', look:[0, 1.2, 0], dist:4.2 });
}
/* ---------- 사이드 레터럴 레이즈 ---------- */
{
  const base = st({ fl:[.14, .086, -.04], fr:[-.14, .086, -.04], tw:90, nk:0 });
  const dn = { ...base, hl:[.2, .9, .08], hr:[-.2, .9, .08], ...both({}, { pe:[.6, -.2, -1] }) };
  const up = { ...base, hl:[.76, 1.43, .1], hr:[-.76, 1.43, .1], ...both({}, { pe:[.1, .2, -1] }) };
  add('lateral', { dur:3, keys:[K(0, dn), K(.4, dn), K(1.3, up), K(1.6, up), K(2.8, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.6, cue:1 }, { from:1.6, to:3, cue:2 }],
    tags:[{ from:1.1, to:1.9, at:'hand_l', text:'어깨 높이까지' }, { from:.4, to:1.3, at:'lowerarm_r', text:'반동 없이' }],
    mus:[['shoulder'], []], props:['db'], view:'front', look:[0, 1.15, 0], dist:4.2 });
}
/* ---------- 덤벨 컬 ---------- */
{
  const base = st({ fl:[.13, .086, -.04], fr:[-.13, .086, -.04], tw:0 });
  const dn = { ...base, hl:[.22, .9, .06], hr:[-.22, .9, .06], ...both({}, { pe:[.1, -.3, -1] }) };
  const up = { ...base, hl:[.22, 1.45, .14], hr:[-.22, 1.45, .14], ...both({}, { pe:[.1, -1, -.3] }) };
  add('curl', { dur:3, keys:[K(0, dn), K(.4, dn), K(1.3, up), K(1.6, up), K(2.8, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.6, cue:1 }, { from:1.6, to:3, cue:2 }],
    tags:[{ from:.4, to:2, at:'upperarm_l', off:[0, -.1, 0], text:'팔꿈치는 옆구리에 고정' }],
    mus:[['biceps'], ['forearm']], props:['db'], view:'angle', look:[0, 1.1, 0], dist:3.8 });
}
/* ---------- 바벨 컬 ---------- */
{
  const base = st({ fl:[.13, .086, -.04], fr:[-.13, .086, -.04], tw:0 });
  const dn = { ...base, hl:[.22, .88, .08], hr:[-.22, .88, .08], ...both({}, { pe:[.1, -.3, -1] }) };
  const up = { ...base, hl:[.22, 1.42, .17], hr:[-.22, 1.42, .17], ...both({}, { pe:[.1, -1, -.3] }) };
  add('bbcurl', { dur:3, keys:[K(0, dn), K(.4, dn), K(1.3, up), K(1.6, up), K(2.8, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.6, cue:1 }, { from:1.6, to:3, cue:2 }],
    tags:[{ from:.4, to:2, at:'spine_01', off:[0, 0, -.12], text:'허리로 튕기지 않기' }],
    mus:[['biceps'], ['forearm']], props:['bar'], view:'angle', look:[0, 1.1, 0], dist:3.8 });
}
/* ---------- 루마니안 데드리프트 ---------- */
{
  const base = st({ fl:[.14, .086, -.04], fr:[-.14, .086, -.04], tw:0, ...both({}, { pk:[.15, 0, 1], pe:[.3, 0, -1] }) });
  const top = { ...base, p:[0, .94, -.05], hl:[.23, .76, .08], hr:[-.23, .76, .08] };
  const low = { ...base, p:[0, .86, -.3], rb:[70, 0, 0], nk:-30, hl:[.23, .45, .12], hr:[-.23, .45, .12] };
  add('rdl', { dur:4, keys:[K(0, top), K(.4, top), K(2, low), K(2.4, low), K(3.7, top)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:2.4, cue:1 }, { from:2.4, to:4, cue:2 }],
    tags:[{ from:1.6, to:2.8, at:'spine_02', off:[0, .12, 0], text:'등은 곧게' }, { from:1.6, to:2.8, at:'thigh_r', off:[0, -.2, 0], text:'허벅지 뒤가 당기면 멈춤' }],
    mus:[['ham', 'glute'], ['back', 'forearm']], props:['bar'], view:'angle', yawView:30, look:[0, .8, .05], dist:3.8 });
}
/* ---------- 데드리프트 ---------- */
{
  const base = st({ fl:[.13, .086, -.06], fr:[-.13, .086, -.06], ft:10, tw:0, ...both({}, { pk:[.25, 0, 1], pe:[.3, 0, -1] }) });
  const low = { ...base, p:[0, .6, -.33], rb:[58, 0, 0], nk:-30, hl:[.24, .24, .05], hr:[-.24, .24, .05] };
  const mid = { ...base, p:[0, .8, -.2], rb:[45, 0, 0], nk:-25, hl:[.24, .5, .08], hr:[-.24, .5, .08] };
  const top = { ...base, p:[0, .945, -.05], rb:[-2, 0, 0], hl:[.24, .76, .08], hr:[-.24, .76, .08] };
  add('deadlift', { dur:4.4, keys:[K(0, low), K(.5, low), K(1.3, mid, 1), K(2, top), K(2.5, top), K(3.3, mid, 1), K(4.1, low)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.5, cue:1 }, { from:2.5, to:4.4, cue:2 }],
    tags:[{ from:0, to:1.2, at:'spine_02', off:[0, .12, 0], text:'등을 펴요' }, { from:.8, to:2, at:'hand_r', text:'바는 몸에 붙여서' }],
    mus:[['back', 'glute', 'ham'], ['quad', 'forearm', 'core']], props:['bar'], view:'angle', yawView:30, look:[0, .75, .05], dist:3.9 });
}
/* ---------- 바벨 백스쿼트 ---------- */
{
  const top = st({ fl:[.18, .086, -.02], fr:[-.18, .086, -.02], ft:16, ...both({}, { pk:[.32, 0, 1], H:[.25, .02, -.1], pe:[.3, -1, -.3] }), tw:90 });
  const low = { ...top, p:[0, .57, -.33], rb:[42, 0, 0], sp:[-5, 0, 0], nk:-22 };
  add('squatbb', { dur:4.2, keys:[K(0, top), K(.5, top), K(2.2, low), K(2.6, low), K(3.9, top)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.6, cue:1 }, { from:2.6, to:4.2, cue:2 }],
    tags:[{ from:0, to:1.4, at:'spine_03', off:[0, .1, -.1], text:'바는 승모근 위' }, { from:1.8, to:3, at:'spine_01', off:[0, 0, .12], text:'배에 힘을 단단히' }],
    mus:[['quad', 'glute'], ['ham', 'core', 'back']], props:['bar'], view:'angle', look:[0, .9, 0], dist:4 });
}
/* ---------- 오버헤드 프레스 ---------- */
{
  const base = st({ fl:[.14, .086, -.04], fr:[-.14, .086, -.04], tw:90 });
  const dn = { ...base, hl:[.25, 1.42, .14], hr:[-.25, 1.42, .14], ...both({}, { pe:[.25, -1, .55] }) };
  const mid = { ...base, hl:[.25, 1.72, .07], hr:[-.25, 1.72, .07], nk:-12, ...both({}, { pe:[.6, -1, .3] }) };
  const up = { ...base, hl:[.25, 2.06, -.04], hr:[-.25, 2.06, -.04], ...both({}, { pe:[1, -.3, 0] }), cv:12 };
  add('ohp', { dur:3.4, keys:[K(0, dn), K(.4, dn), K(1, mid, 1), K(1.6, up), K(2, up), K(3.2, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.2, cue:1 }, { from:1.2, to:3.4, cue:2 }],
    tags:[{ from:.6, to:1.4, at:'Head', text:'머리를 살짝 빼며' }, { from:1.5, to:2.3, at:'pelvis', off:[0, 0, -.12], text:'엉덩이를 조여요' }],
    mus:[['shoulder'], ['triceps', 'core']], props:['bar'], view:'angle', yawView:25, look:[0, 1.25, 0], dist:4.2 });
}
/* ====================== 맨몸·코어·스트레칭 (12-10 추가) ====================== */
/* 누운 몸 공통: 골반 y .14, 머리는 -z */
const SUP = { p:[0, .14, -.02], rb:[-90, 0, 0], nk:0 };
/* ---------- 사이드 플랭크 ---------- */
{
  // 오른팔 아래, 머리는 -x, 얼굴은 +z. 발목(가운데)과 어깨(가운데) 높이로 옆 기울기 계산
  const side = (shY) => { const ay = .13, dy = shY - ay, dx = Math.sqrt(BODY * BODY - dy * dy); return { roll:Math.atan2(dx, dy) * 180 / Math.PI, p:[.72 - dx * PEL, ay + dy * PEL, 0] }; };
  const up = side(.5), dn = side(.3);
  const base = { Fl:[0, -.82, 0], Fr:[0, -.82, 0], fdl:[-.15, 0, 1], fdr:[-.15, 0, 1], hr:[-.64, .03, .3], hdr:[0, -.1, 1], per:[-1, -.2, -.2], hl:[-.5, 1.22, .02], hdl:[0, 1, 0], pel:[0, 0, -1], nk:0 };
  const top = { ...base, p:up.p, rb:[0, 0, up.roll] }, low = { ...base, p:dn.p, rb:[0, 0, dn.roll], hl:[-.55, .55, .25] };
  add('sideplank', { dur:4, keys:[K(0, low), K(1.2, top), K(3, top), K(3.8, low)],
    steps:[{ from:0, to:.8, cue:0 }, { from:.8, to:3.2, cue:1 }, { from:3.2, to:4, cue:2 }],
    tags:[{ from:1.2, to:3.4, at:'pelvis', off:[0, .1, 0], text:'골반을 높이, 몸은 일자' }, { from:0, to:1.4, at:'upperarm_r', text:'팔꿈치는 어깨 바로 아래' }],
    mus:[['core'], ['shoulder', 'glute']], props:['mat'], mat:{ p:[-.05, .006, .05], yaw:90 }, view:'front', look:[-.05, .4, 0], dist:3.6, elev:10 });
}
/* ---------- 데드버그 ---------- */
{
  const arm = { hl:[.2, .66, -.48], hr:[-.2, .66, -.48], hdl:[0, 1, 0], hdr:[0, 1, 0] };
  const knee = { fl:[.12, .55, .42], fr:[-.12, .55, .42], fdl:[0, .3, 1], fdr:[0, .3, 1], ...both({}, { pk:[.1, 0, 1] }) };
  const rest = { ...SUP, ...arm, ...knee };
  const a = { ...rest, hl:[.22, .2, -1.08], hdl:[0, 0, -1], fr:[-.12, .2, .84], fdr:[0, 1, .2] }; // 왼팔·오른다리
  const b = { ...rest, hr:[-.22, .2, -1.08], hdr:[0, 0, -1], fl:[.12, .2, .84], fdl:[0, 1, .2] }; // 오른팔·왼다리
  add('deadbug', { dur:4.8, keys:[K(0, rest), K(.3, rest), K(1.3, a), K(1.7, a), K(2.6, rest), K(2.7, rest), K(3.7, b), K(4.1, b)],
    steps:[{ from:0, to:.3, cue:0 }, { from:.3, to:2.4, cue:1 }, { from:2.4, to:4.8, cue:2 }],
    tags:[{ from:.8, to:2.2, at:'spine_01', off:[0, -.06, 0], text:'허리는 바닥에 붙인 채' }, { from:3.2, to:4.6, at:'foot_l', text:'반대쪽 팔다리를 함께' }],
    mus:[['core'], ['shoulder']], props:['mat'], mat:{ p:[0, .006, -.1] }, view:'angle', yawView:55, look:[0, .3, -.1], dist:3.4, elev:20 });
}
/* ---------- 레그레이즈 ---------- */
{
  const base = { ...SUP, hl:[.24, .03, .02], hr:[-.24, .03, .02], hdl:[0, -.15, 1], hdr:[0, -.15, 1], pel:[.4, 0, -1], per:[-.4, 0, -1], ft:4 };
  const dn = { ...base, fl:[.09, .17, .84], fr:[-.09, .17, .84], fdl:[0, 1, .2], fdr:[0, 1, .2] };
  const up = { ...base, fl:[.09, .94, .1], fr:[-.09, .94, .1], fdl:[0, .2, -1], fdr:[0, .2, -1] };
  add('legraise', { dur:3.6, keys:[K(0, dn), K(.4, dn), K(1.5, up), K(1.8, up), K(3.4, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.8, cue:1 }, { from:1.8, to:3.6, cue:2 }],
    tags:[{ from:1, to:2.4, at:'spine_01', off:[0, -.06, 0], text:'허리가 뜨지 않게' }, { from:2.4, to:3.6, at:'foot_l', text:'바닥 직전에서 멈춤' }],
    mus:[['core'], ['quad']], props:['mat'], mat:{ p:[0, .006, -.1] }, view:'side', look:[0, .35, 0], dist:3.4 });
}
/* ---------- 버피 ---------- */
{
  const hand = { hl:[.24, .03, .34], hr:[-.24, .03, .34], hdl:[.05, -.05, 1], hdr:[-.05, -.05, 1], pel:[.8, -.7, -.35], per:[-.8, -.7, -.35] };
  const stand = st({ fl:[.14, .086, -.02], fr:[-.14, .086, -.02] });
  const squat = { ...hand, p:[0, .5, -.18], rb:[62, 0, 0], nk:-25, fl:[.15, .086, -.02], fr:[-.15, .086, -.02], fdl:[0, -.15, 1], fdr:[0, -.15, 1], ...both({}, { pk:[.3, 0, 1] }) };
  const pl = prone(.15, -.96, .58);
  const plank = { ...hand, p:pl.p, rb:[pl.pitch, 0, 0], nk:-10, fl:[.12, .15, -.96], fr:[-.12, .15, -.96], fdl:[0, -1, .3], fdr:[0, -1, .3] };
  const jump = st({ p:[0, 1.13, -.03], fl:[.13, .26, -.04], fr:[-.13, .26, -.04], fdl:[0, -.6, .8], fdr:[0, -.6, .8], ...both({}, { H:[.1, .6, .03], pe:[1, .1, -.2] }), cv:16 });
  add('burpee', { dur:3.6, keys:[K(0, stand), K(.3, stand), K(.8, squat), K(1.25, plank), K(1.65, plank), K(2.1, squat), K(2.55, stand, 1), K(2.85, jump), K(3.3, stand)],
    steps:[{ from:0, to:.9, cue:0 }, { from:.9, to:1.9, cue:1 }, { from:1.9, to:3.6, cue:2 }],
    tags:[{ from:1.1, to:1.8, at:'pelvis', off:[0, .1, 0], text:'푸시업 자세는 일자' }, { from:2.7, to:3.3, at:'foot_l', text:'사뿐히 착지' }],
    mus:[['quad', 'chest', 'core'], ['shoulder', 'glute', 'calf']], props:['mat'], mat:{ p:[0, .006, -.3] }, view:'side', look:[0, .7, -.2], dist:4.6 });
}
/* ---------- 마운틴 클라이머 ---------- */
{
  const a = prone(.15, -.86, .58);
  const base = { p:a.p, rb:[a.pitch, 0, 0], nk:-10, hl:[.25, .03, a.shZ], hr:[-.25, .03, a.shZ], hdl:[.05, -.05, 1], hdr:[-.05, -.05, 1], pel:[.8, -.7, -.35], per:[-.8, -.7, -.35] };
  const back = s => ({ ['f' + s]:[s === 'l' ? .11 : -.11, .15, -.86], ['fd' + s]:[0, -1, .3], ['pk' + s]:[0, 0, 1] });
  const fwd = s => ({ ['f' + s]:[s === 'l' ? .13 : -.13, .26, -.18], ['fd' + s]:[0, -.6, .8], ['pk' + s]:[s === 'l' ? .15 : -.15, 0, 1] });
  const L = { ...base, ...fwd('l'), ...back('r') }, R = { ...base, ...back('l'), ...fwd('r') };
  add('climber', { dur:1.2, keys:[K(0, L), K(.25, L), K(.6, R), K(.85, R)],
    steps:[{ from:0, to:.3, cue:0 }, { from:.3, to:.9, cue:1 }, { from:.9, to:1.2, cue:2 }],
    tags:[{ from:0, to:1.2, at:'pelvis', off:[0, .1, 0], text:'엉덩이 높이 그대로' }],
    mus:[['core', 'quad'], ['shoulder', 'chest']], props:['mat'], mat:{ p:[0, .006, -.15] }, view:'angle', look:[0, .35, -.2], dist:3.4, yawView:45 });
}
/* ---------- 네거티브 턱걸이 ---------- */
{
  const bar = 2.15, grip = { hl:[.33, bar, 0], hr:[-.33, bar, 0], hdl:[0, 1, .15], hdr:[0, 1, .15] };
  const legs = { Fl:[.02, -.84, .12], Fr:[-.02, -.84, .12], fdl:[0, -.75, .65], fdr:[0, -.75, .65] };
  const hang = { ...grip, ...legs, p:[0, 1.1, -.02], rb:[0, 0, 0], ...both({}, { pe:[1, -.4, -.4] }) };
  const topP = { ...hang, p:[0, 1.56, -.08], rb:[-10, 0, 0], nk:-10 };
  const step = { ...hang, p:[0, 1.2, -.05], Fl:[.04, -.5, .25], Fr:[-.04, -.84, .12], pkl:[.1, 0, 1] };
  add('negpull', { dur:5.4, keys:[K(0, topP), K(.5, topP), K(4, hang, 1), K(4.4, hang), K(4.8, step), K(5.2, topP)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:4.4, cue:1 }, { from:4.4, to:5.4, cue:2 }],
    tags:[{ from:.8, to:3.6, at:'lowerarm_l', text:'3~5초 천천히' }, { from:3.4, to:4.4, at:'clavicle_l', text:'끝까지 버티기' }],
    mus:[['back', 'biceps'], ['forearm', 'core']], props:['pullbar'], view:'angle', look:[0, 1.45, 0], dist:4.8, elev:4 });
}
/* ---------- 슈퍼맨 ---------- */
{
  const base = { p:[0, .14, -.12], rb:[90, 0, 0], nk:0, hdl:[0, 0, 1], hdr:[0, 0, 1], ...both({}, { pe:[.6, .3, 0] }), fdl:[0, -.3, -1], fdr:[0, -.3, -1], ...both({}, { pk:[.1, 0, 1] }) };
  const dn = { ...base, hl:[.2, .06, 1.0], hr:[-.2, .06, 1.0], fl:[.12, .07, -.92], fr:[-.12, .07, -.92] };
  const up = { ...base, sp:[-14, 0, 0], nk:4, hl:[.21, .3, .93], hr:[-.21, .3, .93], fl:[.12, .27, -.88], fr:[-.12, .27, -.88] };
  add('superman', { dur:3.6, keys:[K(0, dn), K(.4, dn), K(1.2, up), K(2.4, up), K(3.3, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.2, cue:1 }, { from:1.2, to:3.6, cue:2 }],
    tags:[{ from:1, to:2.6, at:'Head', text:'고개는 바닥을 보며' }, { from:1, to:2.6, at:'pelvis', off:[0, .1, 0], text:'엉덩이·등을 조여요' }],
    mus:[['back', 'glute'], ['ham', 'shoulder']], props:['mat'], mat:{ p:[0, .006, .02] }, view:'side', look:[0, .25, 0], dist:4.6 });
}
/* ---------- 고양이·소 자세 ---------- */
{
  const base = { p:[0, .56, -.3], rb:[90, 0, 0], hl:[.2, .03, .2], hr:[-.2, .03, .2], hdl:[0, -.05, 1], hdr:[0, -.05, 1], ...both({}, { pe:[.2, -.2, -1] }),
    fl:[.12, .07, -.72], fr:[-.12, .07, -.72], fdl:[0, -.15, -1], fdr:[0, -.15, -1], ...both({}, { pk:[.1, 0, 1] }) };
  const mid = { ...base, nk:0 }, cat = { ...base, p:[0, .6, -.3], rb:[74, 0, 0], sp:[30, 0, 0], nk:28 }, cow = { ...base, p:[0, .54, -.3], rb:[100, 0, 0], sp:[-22, 0, 0], nk:-24 };
  add('catcow', { dur:6, keys:[K(0, mid), K(.5, mid), K(1.8, cat), K(2.6, cat), K(4.2, cow), K(5.1, cow)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.8, cue:1 }, { from:2.8, to:6, cue:2 }],
    tags:[{ from:1.5, to:2.8, at:'spine_02', off:[0, .12, 0], text:'숨을 내쉬며 둥글게' }, { from:3.9, to:5.4, at:'spine_03', off:[0, -.1, 0], text:'들이쉬며 가슴을 열어요' }],
    mus:[['back', 'core'], []], props:['mat'], mat:{ p:[0, .006, -.2] }, view:'side', look:[0, .45, -.2], dist:3.4 });
}
/* ---------- 90/90 고관절 스트레칭 ---------- */
{
  const legs = { fl:[-.25, .08, .4], pkl:[.75, .1, .65], fdl:[-.2, .1, 1], fr:[-.52, .08, -.44], pkr:[-.75, .1, .65], fdr:[-.6, -.1, -.8] };
  const up = { ...legs, p:[0, .14, -.02], rb:[0, 0, 0], nk:0, hl:[.4, .03, .05], hr:[-.3, .03, -.1], hdl:[.2, -.2, 1], hdr:[-.2, -.2, 1] };
  const lean = { ...up, rb:[32, 0, 0], nk:-8, hl:[.3, .03, .45], hr:[-.12, .03, .5] };
  add('hipopen', { dur:6, keys:[K(0, up), K(1, up), K(2.6, lean), K(4.8, lean)],
    steps:[{ from:0, to:1, cue:0 }, { from:1, to:5, cue:1 }, { from:5, to:6, cue:2 }],
    tags:[{ from:0, to:1.6, at:'spine_02', off:[0, 0, -.12], text:'허리를 세우고' }, { from:2.4, to:5, at:'pelvis', off:[.12, 0, 0], text:'엉덩이 바깥이 늘어나요' }],
    mus:[['glute'], ['ham', 'core']], props:['mat'], mat:{ p:[-.1, .006, 0] }, view:'angle', yawView:-10, look:[-.1, .35, 0], dist:3.2, elev:24 });
}
/* ---------- 햄스트링 스트레칭 ---------- */
{
  const base = { ...SUP, fr:[-.12, .1, .82], fdr:[0, 1, .1], hdl:[0, .5, .8], hdr:[0, .5, .8], ...both({}, { pe:[.8, -.2, -.6] }), nk:6 };
  const a = { ...base, fl:[.1, .66, .5], fdl:[0, .5, -.8], hl:[.12, .42, -.18], hr:[.02, .42, -.18] };
  const b = { ...base, fl:[.1, .9, .08], fdl:[0, .1, -1], hl:[.12, .5, -.26], hr:[.02, .5, -.26] };
  add('hamstretch', { dur:6, keys:[K(0, a), K(.8, a), K(2.6, b), K(4.8, b)],
    steps:[{ from:0, to:.8, cue:0 }, { from:.8, to:2.6, cue:1 }, { from:2.6, to:6, cue:2 }],
    tags:[{ from:1.2, to:4.8, at:'calf_l', text:'무릎은 편 채로' }, { from:2.6, to:5, at:'thigh_l', off:[0, -.1, 0], text:'당기는 곳에서 멈춤' }],
    mus:[['ham'], ['calf', 'glute']], props:['mat'], mat:{ p:[0, .006, -.1] }, view:'side', look:[0, .35, 0], dist:3.4 });
}
/* ---------- 덤벨 트라이셉스 익스텐션 ---------- */
{
  const base = st({ fl:[.14, .086, -.04], fr:[-.14, .086, -.04], ...both({}, { pe:[.15, 1, .35] }), tw:0, cv:10 });
  const up = { ...base, hl:[.035, 2.02, .02], hr:[-.035, 2.02, .02], hdl:[0, 1, 0], hdr:[0, 1, 0] };
  const dn = { ...base, hl:[.035, 1.56, -.2], hr:[-.035, 1.56, -.2], hdl:[0, -.6, -.8], hdr:[0, -.6, -.8] };
  add('triext', { dur:3.2, keys:[K(0, up), K(.4, up), K(1.6, dn), K(1.9, dn), K(3, up)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.9, cue:1 }, { from:1.9, to:3.2, cue:2 }],
    tags:[{ from:.6, to:2.2, at:'lowerarm_l', text:'팔꿈치는 앞을 향해 고정' }],
    mus:[['triceps'], ['shoulder', 'core']], props:['dbv'], dbvAxis:[0, 1, 0], view:'angle', yawView:5, look:[0, 1.3, 0], dist:5 });
}
/* ---------- 바벨 로우 ---------- */
{
  const base = st({ p:[0, .86, -.24], rb:[50, 0, 0], nk:-22, fl:[.15, .086, -.04], fr:[-.15, .086, -.04], tw:0, ...both({}, { pk:[.2, 0, 1] }) });
  const dn = { ...base, hl:[.24, .56, .15], hr:[-.24, .56, .15], ...both({}, { pe:[.3, 0, -1] }) };
  const up = { ...base, hl:[.24, .83, -.02], hr:[-.24, .83, -.02], ...both({}, { pe:[.35, .4, -1] }) };
  add('bbrow', { dur:3, keys:[K(0, dn), K(.4, dn), K(1.3, up), K(1.6, up), K(2.8, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.6, cue:1 }, { from:1.6, to:3, cue:2 }],
    tags:[{ from:1.1, to:1.9, at:'lowerarm_r', text:'배꼽 쪽으로 당겨요' }, { from:0, to:1, at:'spine_02', off:[0, .12, 0], text:'등은 곧게' }],
    mus:[['back'], ['biceps', 'ham', 'forearm']], props:['bar'], view:'angle', yawView:40, look:[0, .8, 0], dist:4.2 });
}
/* ---------- 불가리안 스플릿 스쿼트 ---------- */
{
  const base = st({ fl:[.14, .086, .32], fdr:[0, -.35, -1], fr:[-.12, .48, -.6], pkl:[.12, 0, 1], pkr:[0, -1, .2], tw:0, ...both({}, { H:[.05, -.47, .03] }) });
  const top = { ...base, p:[0, .86, -.02], rb:[4, 0, 0] };
  const low = { ...base, p:[0, .55, -.05], rb:[12, 0, 0], nk:-6 };
  add('bulgarian', { dur:4, keys:[K(0, top), K(.5, top), K(2, low), K(2.4, low), K(3.7, top)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.6, cue:1 }, { from:2.6, to:4, cue:2 }],
    tags:[{ from:1.6, to:2.8, at:'calf_l', text:'앞무릎은 발끝 방향' }, { from:0, to:1.2, at:'foot_r', text:'뒷발등을 벤치에' }],
    mus:[['quad', 'glute'], ['ham', 'core']], props:['db', 'bench'], bench:{ p:[-.1, 0, -1.08] }, view:'side', look:[0, .7, -.2], dist:4.2 });
}
/* ---------- 행잉 니레이즈 ---------- */
{
  const bar = 2.15, grip = { hl:[.33, bar, 0], hr:[-.33, bar, 0], hdl:[0, 1, .15], hdr:[0, 1, .15], ...both({}, { pe:[1, -.4, -.4] }) };
  const hang = { ...grip, p:[0, 1.1, -.02], rb:[0, 0, 0], Fl:[.03, -.84, .1], Fr:[-.03, -.84, .1], fdl:[0, -.75, .65], fdr:[0, -.75, .65] };
  const up = { ...hang, rb:[-8, 0, 0], sp:[10, 0, 0], Fl:[.09, -.36, .44], Fr:[-.09, -.36, .44], fdl:[0, -.8, .5], fdr:[0, -.8, .5], ...both({}, { pk:[.1, .4, 1] }) };
  add('kneeraise', { dur:3.2, keys:[K(0, hang), K(.4, hang), K(1.4, up), K(1.7, up), K(3, hang)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.7, cue:1 }, { from:1.7, to:3.2, cue:2 }],
    tags:[{ from:1, to:2, at:'spine_01', off:[0, 0, .12], text:'배로 끌어올려요' }, { from:2, to:3, at:'foot_l', text:'흔들지 않고 천천히' }],
    mus:[['core'], ['forearm', 'quad']], props:['pullbar'], view:'angle', yawView:50, look:[0, 1.35, 0], dist:4.8, elev:4 });
}
/* ====================== 기구·머신·유산소 (12-10 추가) ====================== */
/* ---------- 스미스머신 스쿼트 ---------- */
{
  const feet = { fl:[.17, .086, .14], fr:[-.17, .086, .14], ft:14, ...both({}, { pk:[.3, 0, 1], pe:[.35, -1, -.35] }), tw:90 };
  const top = { ...feet, p:[0, .93, -.13], rb:[3, 0, 0], sp:[0, 0, 0], nk:0, hl:[.4, 1.5, -.14], hr:[-.4, 1.5, -.14] };
  const low = { ...feet, p:[0, .57, -.24], rb:[16, 0, 0], sp:[-4, 0, 0], nk:-8, hl:[.4, 1.11, -.14], hr:[-.4, 1.11, -.14] };
  add('smithsq', { dur:4.2, keys:[K(0, top), K(.5, top), K(2.2, low), K(2.6, low), K(3.9, top)],
    steps:[{ from:0, to:.5, cue:0 }, { from:.5, to:2.6, cue:1 }, { from:2.6, to:4.2, cue:2 }],
    tags:[{ from:0, to:1.4, at:'foot_l', text:'발은 바보다 조금 앞에' }, { from:1.8, to:3, at:'hand_r', text:'바는 레일 따라 곧게' }],
    mus:[['quad', 'glute'], ['ham', 'core']], props:['bar', 'smith'], smith:{ p:[0, 0, -.14] }, view:'angle', look:[0, 1.05, -.1], dist:5.2 });
}
/* ---------- 레그 익스텐션 ---------- */
{
  const sit = { p:[0, .6, -.12], rb:[-8, 0, 0], nk:-4, hl:[.245, .5, -.06], hr:[-.245, .5, -.06], hdl:[0, -1, .1], hdr:[0, -1, .1], ...both({}, { pe:[.6, -.2, -1], pk:[.1, 0, 1] }), ft:4 };
  const dn = { ...sit, fl:[.11, .2, .38], fr:[-.11, .2, .38], fdl:[0, -.3, 1], fdr:[0, -.3, 1] };
  const up = { ...sit, fl:[.11, .58, .76], fr:[-.11, .58, .76], fdl:[0, 1, .25], fdr:[0, 1, .25] };
  add('legext', { dur:3.2, keys:[K(0, dn), K(.4, dn), K(1.4, up), K(1.8, up), K(3, dn)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.8, cue:1 }, { from:1.8, to:3.2, cue:2 }],
    tags:[{ from:1.2, to:2.1, at:'thigh_l', off:[0, .1, 0], text:'허벅지 앞을 꽉' }, { from:2.1, to:3.1, at:'foot_r', text:'천천히 내려요' }],
    mus:[['quad'], []], props:['seat', 'roller'], seat:{ p:[0, 0, -.06], back:6 }, roller:{ t:.92, side:1, d:.085, x:0, pivot:[.3, .56, .3] },
    view:'angle', yawView:40, look:[0, .6, .1], dist:3.6 });
}
/* ---------- 레그컬 ---------- */
{
  const lie = { p:[0, .55, .05], rb:[88, 0, 0], nk:-6, hl:[.17, .43, .84], hr:[-.17, .43, .84], hdl:[0, -1, .2], hdr:[0, -1, .2], ...both({}, { pe:[.5, 0, 1] }) };
  const st0 = { ...lie, fl:[.1, .5, -.8], fr:[-.1, .5, -.8], fdl:[0, -1, -.2], fdr:[0, -1, -.2], ...both({}, { pk:[.1, 0, 1] }) };
  const cur = { ...lie, fl:[.1, .86, -.26], fr:[-.1, .86, -.26], fdl:[0, .3, -1], fdr:[0, .3, -1], ...both({}, { pk:[.1, 0, 1] }) };
  add('legcurl', { dur:3.2, keys:[K(0, st0), K(.4, st0), K(1.4, cur), K(1.8, cur), K(3, st0)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.8, cue:1 }, { from:1.8, to:3.2, cue:2 }],
    tags:[{ from:1.2, to:2.1, at:'thigh_r', off:[0, .1, 0], text:'허벅지 뒤로 당겨요' }, { from:0, to:1.2, at:'pelvis', off:[0, .1, 0], text:'엉덩이는 붙인 채' }],
    mus:[['ham'], ['calf']], props:['bench', 'roller'], bench:{ p:[0, 0, .3] }, roller:{ t:.9, side:-1, d:.085, x:0, pivot:[.3, .5, -.4] },
    view:'side', look:[0, .55, 0], dist:3.8 });
}
/* ---------- 시티드 체스트프레스 ---------- */
{
  const sit = { p:[0, .6, -.16], rb:[-4, 0, 0], nk:0, fl:[.16, .086, .3], fr:[-.16, .086, .3], ...both({}, { pk:[.15, 0, 1] }), tw:90 };
  const back = { ...sit, hl:[.28, 1.2, .12], hr:[-.28, 1.2, .12], hdl:[0, .1, 1], hdr:[0, .1, 1], ...both({}, { pe:[1, -.5, -.6] }) };
  const fwd = { ...sit, hl:[.2, 1.2, .56], hr:[-.2, 1.2, .56], hdl:[0, .1, 1], hdr:[0, .1, 1], ...both({}, { pe:[1, -.6, -.2] }) };
  add('chestpress', { dur:3.2, keys:[K(0, back), K(.4, back), K(1.4, fwd), K(1.7, fwd), K(3, back)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.7, cue:1 }, { from:1.7, to:3.2, cue:2 }],
    tags:[{ from:.4, to:1.6, at:'clavicle_l', text:'어깨는 내린 채' }, { from:1.7, to:3, at:'spine_03', off:[0, 0, -.12], text:'등은 등받이에' }],
    mus:[['chest'], ['triceps', 'shoulder']], props:['seat', 'press', 'tower'], seat:{ p:[0, 0, -.1], back:4 }, press:{ pivot:[.42, 1.75, -.32] }, tower:{ p:[0, 0, -.6] },
    view:'angle', yawView:30, look:[0, 1, -.1], dist:4.9 });
}
/* ---------- 토탈힙 킥백 ---------- */
{
  const base = st({ p:[0, .93, -.05], rb:[14, 0, 0], nk:-4, fl:[.12, .086, .02], hl:[.24, 1.12, .44], hr:[-.24, 1.12, .44], hdl:[0, -.2, 1], hdr:[0, -.2, 1], ...both({}, { pe:[.6, -.6, -.4] }), tw:90 });
  const fwd = { ...base, fr:[-.14, .2, .12], fdr:[0, -.3, 1], pkr:[-.1, 0, 1] };
  const back = { ...base, fr:[-.14, .4, -.6], fdr:[0, -.8, .3], pkr:[-.1, -.3, 1] };
  add('hipkick', { dur:3, keys:[K(0, fwd), K(.4, fwd), K(1.3, back), K(1.7, back), K(2.8, fwd)],
    steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.7, cue:1 }, { from:1.7, to:3, cue:2 }],
    tags:[{ from:1.1, to:2, at:'pelvis', off:[-.1, 0, -.12], text:'엉덩이를 조여요' }, { from:0, to:1.1, at:'spine_01', off:[0, 0, -.12], text:'허리는 젖히지 않게' }],
    mus:[['glute'], ['ham', 'core']], props:['handle', 'tower', 'roller'], cable:[0, 1.1, .64], tower:{ p:[0, 0, .8], yaw:180 }, roller:{ leg:'r', t:.15, side:-1, d:.09, pivot:[-.42, .8, -.02] },
    view:'angle', yawView:50, look:[0, .9, 0], dist:4.6 });
}
/* ---------- 러닝머신 인터벌 ---------- */
{
  const D = .14; // 발판 높이
  const arm = (s, f) => { const sg = s === 'l' ? 1 : -1; return { ['H' + s]:f ? [.06 * sg, -.24, .22] : [.07 * sg, -.4, -.06], ['pe' + s]:[.25 * sg, -.4, -1] }; };
  const contact = (a, b) => ({ ['f' + a]:[a === 'l' ? .11 : -.11, D + .1, .32], ['fd' + a]:[0, .25, 1], ['f' + b]:[b === 'l' ? .11 : -.11, D + .2, -.38], ['fd' + b]:[0, -.6, .7], ['pk' + b]:[0, -.3, 1] });
  const pass = (a, b) => ({ ['f' + a]:[a === 'l' ? .11 : -.11, D + .09, -.02], ['fd' + a]:[0, 0, 1], ['f' + b]:[b === 'l' ? .11 : -.11, D + .38, -.06], ['fd' + b]:[0, -.5, .8], ['pk' + b]:[0, 0, 1] });
  const body = (y) => st({ p:[0, D + y, -.02], rb:[8, 0, 0], nk:-2, ...both({}, { pk:[.1, 0, 1] }) });
  const k1 = { ...body(.9), ...contact('l', 'r'), ...arm('l', false), ...arm('r', true) };
  const k2 = { ...body(.94), ...pass('l', 'r'), ...arm('l', false), ...arm('r', false) };
  const k3 = { ...body(.9), ...contact('r', 'l'), ...arm('l', true), ...arm('r', false) };
  const k4 = { ...body(.94), ...pass('r', 'l'), ...arm('l', false), ...arm('r', false) };
  add('tread', { dur:.84, keys:[K(0, k1), K(.21, k2), K(.42, k3), K(.63, k4)],
    steps:[{ from:0, to:.84, cue:1 }],
    tags:[{ from:0, to:.84, at:'spine_03', off:[0, .12, 0], text:'몸을 세우고 손잡이에 매달리지 않기' }],
    mus:[['quad', 'calf'], ['glute', 'ham', 'core']], props:['tread'], tread:{ p:[0, 0, .05] }, view:'side', look:[0, 1, .1], dist:4.8 });
}
/* ---------- 실내자전거 ---------- */
{
  const C = [0, .3, .28], R = .17, N = 8;
  const base = { p:[0, .86, -.12], rb:[24, 0, 0], nk:-12, hl:[.22, 1.08, .44], hr:[-.22, 1.08, .44], hdl:[0, -.3, 1], hdr:[0, -.3, 1], ...both({}, { pe:[.7, -.6, -.4] }), tw:90 };
  const at = (a) => { const r = a * Math.PI / 180; return [C[1] + Math.sin(r) * R + .07, C[2] + Math.cos(r) * R - .05]; }; // 발목은 페달 위 조금 뒤
  const keys = [];
  for(let i = 0; i < N; i++){
    const a = 90 - i * 360 / N, [yl, zl] = at(a), [yr, zr] = at(a + 180);
    keys.push(K(i * 1 / N, { ...base, fl:[.14, yl, zl], fr:[-.14, yr, zr], fdl:[0, -.25, 1], fdr:[0, -.25, 1], ...both({}, { pk:[.12, .2, 1] }) }, 1));
  }
  add('bike', { dur:1, keys,
    steps:[{ from:0, to:1, cue:1 }],
    tags:[{ from:0, to:1, at:'calf_r', text:'아래에서 무릎이 살짝 굽게' }],
    mus:[['quad', 'glute'], ['ham', 'calf']], props:['bike'], bike:{ p:[0, 0, 0] }, view:'side', look:[0, .7, .1], dist:3.9 });
}
/* ---------- 로잉머신 ---------- */
{
  const feet = { fl:[.12, .38, .7], fr:[-.12, .38, .7], fdl:[0, .7, .7], fdr:[0, .7, .7], ...both({}, { pk:[.18, .3, 1] }), tw:90 };
  const catchP = { ...feet, p:[0, .42, .22], rb:[24, 0, 0], nk:-6, hl:[.13, .58, .9], hr:[-.13, .58, .9], hdl:[0, 0, 1], hdr:[0, 0, 1], ...both({}, { pe:[.5, -.6, -.6] }) };
  const drive = { ...catchP, p:[0, .42, -.05], rb:[14, 0, 0], hl:[.13, .62, .64], hr:[-.13, .62, .64] };
  const finish = { ...feet, p:[0, .42, -.12], rb:[-18, 0, 0], nk:4, hl:[.14, .74, .0], hr:[-.14, .74, .0], hdl:[0, 0, 1], hdr:[0, 0, 1], ...both({}, { pe:[.5, -.4, -1] }) };
  const armsOut = { ...finish, hl:[.13, .62, .42], hr:[-.13, .62, .42], ...both({}, { pe:[.5, -.6, -.6] }) };
  const lean = { ...armsOut, rb:[22, 0, 0], hl:[.13, .6, .62], hr:[-.13, .6, .62] };
  add('row', { dur:2.6, keys:[K(0, catchP), K(.15, catchP), K(.5, drive), K(.85, finish), K(1.05, finish), K(1.35, armsOut), K(1.65, lean), K(2.45, catchP)],
    steps:[{ from:0, to:1.05, cue:0 }, { from:1.05, to:2.45, cue:1 }, { from:2.45, to:2.6, cue:2 }],
    tags:[{ from:.15, to:.6, at:'thigh_l', text:'다리로 먼저 밀기' }, { from:.8, to:1.3, at:'hand_r', text:'명치 아래로 당겨요' }, { from:1.4, to:2.3, at:'spine_02', off:[0, .12, 0], text:'팔→상체→다리 순서로' }],
    mus:[['back', 'quad'], ['glute', 'ham', 'biceps', 'core']], props:['rower', 'handle'], rower:{ p:[0, 0, 0] }, cable:[0, .45, 1.0], view:'side', look:[0, .5, .2], dist:4.4 });
}
/* ====================== 헬스장 웨이트 (12-30 추가) ====================== */
const SIT = { p:[0, .6, -.16], rb:[-4, 0, 0], nk:0, fl:[.18, .086, .3], fr:[-.18, .086, .3], ...both({}, { pk:[.2, 0, 1] }), tw:90 };
const rep3 = (a, b, dur = 3.4) => ({ dur, keys:[K(0, a), K(.4, a), K(1.5, b), K(1.9, b), K(dur - .2, a)], steps:[{ from:0, to:.4, cue:0 }, { from:.4, to:1.9, cue:1 }, { from:1.9, to:dur, cue:2 }] });
/* ---------- 랫풀다운 ---------- */
{
  const s = { ...SIT, p:[0, .6, -.06], rb:[-8, 0, 0], tw:0, ...both({}, { pe:[1, -.6, -.15] }) };
  const up = { ...s, hl:[.36, 1.62, .1], hr:[-.36, 1.62, .1], cv:14, hdl:[0, 1, .1], hdr:[0, 1, .1] };
  const dn = { ...s, rb:[-16, 0, 0], hl:[.36, 1.17, .12], hr:[-.36, 1.17, .12], cv:0, hdl:[0, 1, .1], hdr:[0, 1, .1] };
  add('latpull', { ...rep3(up, dn, 3.6), tags:[{ from:.4, to:1.6, at:'clavicle_l', text:'어깨부터 내려요' }, { from:1.5, to:2.4, at:'hand_r', text:'바는 쇄골 쪽으로' }],
    mus:[['back'], ['biceps', 'forearm']], props:['seat', 'latbar', 'tower', 'boom'], seat:{ p:[0, 0, -.02], back:-100, flat:1 }, cable:[0, 2.12, .2], boom:[[0, 1.95, .72], [0, 2.14, .2]], tower:{ p:[0, 0, .75], yaw:180 },
    view:'angle', yawView:90, look:[0, 1.1, .15], dist:5.4 });
}
/* ---------- 시티드 케이블 로우 ---------- */
{
  const s = { p:[0, .55, -.2], nk:0, fl:[.12, .26, .5], fr:[-.12, .26, .5], fdl:[0, .75, .66], fdr:[0, .75, .66], ...both({}, { pk:[.2, .6, 1] }), tw:0, hdl:[0, 0, 1], hdr:[0, 0, 1] };
  const out = { ...s, rb:[14, 0, 0], hl:[.12, .86, .5], hr:[-.12, .86, .5], ...both({}, { pe:[.3, -.8, -.5] }) };
  const inn = { ...s, rb:[-4, 0, 0], hl:[.13, .82, .1], hr:[-.13, .82, .1], ...both({}, { pe:[.3, -.5, -1] }) };
  add('seatrow', { ...rep3(out, inn), tags:[{ from:1.3, to:2.2, at:'lowerarm_r', text:'팔꿈치를 뒤로' }, { from:.2, to:1.3, at:'spine_02', off:[0, 0, -.12], text:'등은 곧게' }],
    mus:[['back'], ['biceps', 'forearm']], props:['bench', 'handle', 'tower', 'foot'], bench:{ p:[0, 0, -.5] }, foot:{ p:[0, .24, .6], rx:-.7 }, cable:[0, .82, .95], tower:{ p:[0, 0, 1.12], yaw:180 },
    view:'side', look:[0, .75, .2], dist:4.4 });
}
/* ---------- 레그프레스 ---------- */
{
  const s = { p:[0, .56, -.4], rb:[-48, 0, 0], nk:18, hl:[.25, .5, -.32], hr:[-.25, .5, -.32], hdl:[0, -.6, .8], hdr:[0, -.6, .8], fdl:[0, .85, -.53], fdr:[0, .85, -.53], ...both({}, { pk:[.3, .7, .6], pe:[.8, -.2, -.8] }) };
  const ext = { ...s, fl:[.15, .99, .335], fr:[-.15, .99, .335] }, bent = { ...s, fl:[.15, .82, .04], fr:[-.15, .82, .04] };
  add('legpress', { ...rep3(ext, bent, 3.8), tags:[{ from:1.2, to:2.2, at:'calf_l', text:'무릎은 발끝 방향' }, { from:2.4, to:3.8, at:'foot_r', text:'발바닥 전체로 밀기' }],
    mus:[['quad', 'glute'], ['ham']], props:['seat', 'sled'], seat:{ p:[0, 0, -.38], back:48 }, sled:{ dir:[0, .53, .85], d:.09, rails:[[.36, .42, -.05], [.36, 1.28, 1.05]] },
    view:'angle', yawView:35, look:[0, .7, .05], dist:4.6 });
}
/* ---------- 펙덱 플라이 ---------- */
{
  const s = { ...SIT, tw:0, hdl:[0, .4, 1], hdr:[0, .4, 1] };
  const open = { ...s, hl:[.6, 1.14, .1], hr:[-.6, 1.14, .1], hdl:[.6, .4, .6], hdr:[-.6, .4, .6], ...both({}, { pe:[.8, -.3, -.8] }) };
  const close = { ...s, hl:[.08, 1.16, .42], hr:[-.08, 1.16, .42], ...both({}, { pe:[1, -.3, -.1] }) };
  add('pecdeck', { ...rep3(open, close), tags:[{ from:1.3, to:2.1, at:'spine_03', off:[0, .02, .14], text:'가슴을 꽉 모아요' }, { from:.2, to:1.2, at:'lowerarm_l', text:'팔꿈치는 살짝 굽힌 채' }],
    mus:[['chest'], ['shoulder']], props:['seat', 'press', 'tower'], seat:{ p:[0, 0, -.1], back:4 }, press:{ pivot:[.3, 1.8, -.4] }, tower:{ p:[0, 0, -.6] }, view:'angle', yawView:-10, look:[0, 1, -.1], dist:4.9 });
}
/* ---------- 인클라인 덤벨 프레스 ---------- */
{
  const s = { ...SIT, p:[0, .6, -.02], rb:[-48, 0, 0], nk:10, fl:[.26, .086, .5], fr:[-.26, .086, .5] };
  const up = { ...s, hl:[.18, 1.44, -.3], hr:[-.18, 1.44, -.3], ...both({}, { pe:[1, -.5, -.3] }) };
  const dn = { ...s, hl:[.36, 1.04, -.2], hr:[-.36, 1.04, -.2], ...both({}, { pe:[1, -.8, -.5] }) };
  add('incdb', { ...rep3(dn, up), tags:[{ from:1.2, to:2.2, at:'hand_l', text:'가슴 위로 곧게' }, { from:0, to:1, at:'lowerarm_r', text:'팔꿈치는 45도' }],
    mus:[['chest'], ['shoulder', 'triceps']], props:['db', 'seat'], seat:{ p:[0, 0, .02], back:48 }, view:'angle', yawView:20, look:[0, .85, -.1], dist:4 });
}
/* ---------- 숄더프레스 머신 ---------- */
{
  const s = { ...SIT, rb:[-6, 0, 0], hdl:[0, 1, .1], hdr:[0, 1, .1] };
  const dn = { ...s, hl:[.32, 1.2, .02], hr:[-.32, 1.2, .02], ...both({}, { pe:[.7, -1, .1] }) };
  const up = { ...s, hl:[.26, 1.6, -.06], hr:[-.26, 1.6, -.06], cv:12, ...both({}, { pe:[1, -.2, .2] }) };
  add('shpress', { ...rep3(dn, up), tags:[{ from:1.2, to:2.1, at:'hand_l', text:'팔꿈치를 잠그지 않기' }, { from:0, to:1.2, at:'spine_02', off:[0, 0, -.12], text:'등은 등받이에' }],
    mus:[['shoulder'], ['triceps']], props:['seat', 'press', 'tower'], seat:{ p:[0, 0, -.1], back:5 }, press:{ pivot:[.42, 1.25, -.5] }, tower:{ p:[0, 0, -.62] }, view:'angle', yawView:20, look:[0, 1.05, -.1], dist:5 });
}
/* ---------- 리어 델트 플라이 ---------- */
{
  const s = { ...SIT, p:[0, .6, -.02], rb:[4, 0, 0], fl:[.32, .086, .12], fr:[-.32, .086, .12], ...both({}, { pk:[.9, 0, 1] }), tw:0 };
  const a = { ...s, hl:[.12, 1.14, .55], hr:[-.12, 1.14, .55], hdl:[0, .1, 1], hdr:[0, .1, 1], ...both({}, { pe:[1, .1, -.2] }) };
  const b = { ...s, hl:[.62, 1.14, .02], hr:[-.62, 1.14, .02], hdl:[1, .1, .1], hdr:[-1, .1, .1], ...both({}, { pe:[.4, .1, -1] }) };
  add('reardelt', { ...rep3(a, b), tags:[{ from:1.2, to:2.1, at:'upperarm_l', text:'어깨 뒤로 벌려요' }, { from:0, to:1.2, at:'clavicle_r', text:'어깨는 내린 채' }],
    mus:[['shoulder'], ['back']], props:['seat', 'press', 'tower'], seat:{ p:[0, 0, 0], yaw:180, back:2 }, press:{ pivot:[.25, 1.8, .55] }, tower:{ p:[0, 0, .78], yaw:180 }, view:'angle', yawView:105, look:[0, 1, .1], dist:5 });
}
/* ---------- 케이블 푸시다운 ---------- */
{
  const s = st({ p:[0, .93, -.06], rb:[8, 0, 0], fl:[.13, .086, -.04], fr:[-.13, .086, -.04], tw:0, ...both({}, { pe:[.12, -.4, -1] }) });
  const up = { ...s, hl:[.13, 1.2, .33], hr:[-.13, 1.2, .33] }, dn = { ...s, hl:[.14, .87, .2], hr:[-.14, .87, .2] };
  add('pushdown', { ...rep3(up, dn, 3), tags:[{ from:.4, to:1.6, at:'upperarm_l', off:[0, -.12, 0], text:'팔꿈치는 옆구리에' }, { from:1.4, to:2.2, at:'hand_r', text:'끝까지 펴요' }],
    mus:[['triceps'], ['forearm']], props:['handle', 'tower', 'boom'], cable:[0, 2.05, .4], boom:[[0, 1.94, .74], [0, 2.07, .38]], tower:{ p:[0, 0, .8], yaw:180 }, view:'angle', yawView:60, look:[0, 1.1, .15], dist:4.9 });
}
/* ---------- 케이블 컬 ---------- */
{
  const s = st({ p:[0, .935, -.05], fl:[.13, .086, -.04], fr:[-.13, .086, -.04], tw:0 });
  const dn = { ...s, hl:[.15, .9, .16], hr:[-.15, .9, .16], ...both({}, { pe:[.1, -.3, -1] }) }, up = { ...s, hl:[.15, 1.4, .18], hr:[-.15, 1.4, .18], ...both({}, { pe:[.1, -1, -.3] }) };
  add('cablecurl', { ...rep3(dn, up, 3), tags:[{ from:.4, to:2, at:'upperarm_l', off:[0, -.1, 0], text:'팔꿈치 고정' }, { from:2, to:3, at:'hand_r', text:'천천히 내려요' }],
    mus:[['biceps'], ['forearm']], props:['handle', 'tower'], cable:[0, .14, .62], tower:{ p:[0, 0, .8], yaw:180 }, view:'angle', yawView:60, look:[0, 1, .15], dist:4.7 });
}
/* ---------- 바벨 힙 쓰러스트 ---------- */
{
  const s = { fl:[.16, .086, .42], fr:[-.16, .086, .42], ...both({}, { pk:[.2, .6, 1], pe:[1, .3, -.3] }), tw:0, ft:10 };
  const dn = { ...s, p:[0, .3, .02], rb:[-62, 0, 0], nk:22, hl:[.3, .47, .08], hr:[-.3, .47, .08] };
  const up = { ...s, p:[0, .53, -.02], rb:[-92, 0, 0], nk:34, hl:[.3, .68, .01], hr:[-.3, .68, .01] };
  add('hipthrust', { ...rep3(dn, up, 3.6), tags:[{ from:1.3, to:2.2, at:'pelvis', off:[0, .14, 0], text:'위에서 엉덩이를 조여요' }, { from:0, to:1.2, at:'Head', text:'턱은 당긴 채' }],
    mus:[['glute'], ['ham', 'core']], props:['bar', 'bench'], bench:{ p:[0, 0, -.52], yaw:90 }, view:'side', yawView:-20, look:[0, .5, -.05], dist:4 });
}
/* ---------- 힙 어브덕션 ---------- */
{
  const s = { ...SIT, p:[0, .6, -.12], rb:[-8, 0, 0], hl:[.25, .52, -.06], hr:[-.25, .52, -.06], hdl:[0, -1, .1], hdr:[0, -1, .1], ...both({}, { pe:[.6, -.2, -1] }) };
  const a = { ...s, fl:[.1, .18, .36], fr:[-.1, .18, .36], ...both({}, { pk:[.05, .2, 1] }) }, b = { ...s, fl:[.44, .18, .24], fr:[-.44, .18, .24], ...both({}, { pk:[1, .2, .8] }), ft:36 };
  add('hipabd', { ...rep3(a, b, 3.2), tags:[{ from:1.2, to:2.1, at:'calf_l', text:'무릎으로 밀어 벌려요' }, { from:2.1, to:3.2, at:'pelvis', off:[0, .1, 0], text:'천천히 모아요' }],
    mus:[['glute'], []], props:['seat', 'kpad', 'tower'], seat:{ p:[0, 0, -.06], back:8 }, tower:{ p:[0, 0, -.6] }, view:'front', yawView:25, look:[0, .75, 0], dist:4.4 });
}
/* ---------- 케이블 크런치 ---------- */
{
  const s = { fl:[.1, .08, -.52], fr:[-.1, .08, -.52], fdl:[0, -.2, -1], fdr:[0, -.2, -1], ...both({}, { pk:[.1, -.6, 1], pe:[.5, -1, .4], H:[-.12, .16, .16] }), tw:0 };
  const up = { ...s, p:[0, .5, -.14], rb:[12, 0, 0], nk:6 }, dn = { ...s, p:[0, .48, -.2], rb:[30, 0, 0], sp:[50, 0, 0], nk:14 };
  add('cablecrunch', { ...rep3(up, dn, 3.2), tags:[{ from:1.2, to:2.1, at:'spine_01', off:[0, 0, .12], text:'배꼽을 보며 둥글게' }, { from:0, to:1.2, at:'pelvis', off:[0, 0, -.12], text:'골반은 고정' }],
    mus:[['core'], []], props:['handle', 'tower', 'mat', 'boom'], mat:{ p:[0, .006, -.2] }, cable:[0, 2.05, .4], boom:[[0, 1.94, .74], [0, 2.07, .38]], tower:{ p:[0, 0, .8], yaw:180 }, view:'side', look:[0, .95, .1], dist:4.8 });
}
/* ---------- 스미스 카프레이즈 ---------- */
{
  const s = st({ tw:90, fl:[.12, .19, -.2], fr:[-.12, .19, -.2], ...both({}, { pk:[.1, 0, 1], pe:[.35, -1, -.35] }), noDrop:1 });
  const lo = { ...s, p:[0, 1.035, -.16], fdl:[0, .12, 1], fdr:[0, .12, 1], hl:[.4, 1.6, -.17], hr:[-.4, 1.6, -.17] };
  const hi = { ...s, p:[0, 1.12, -.13], fl:[.12, .275, -.17], fr:[-.12, .275, -.17], fdl:[0, -.7, .72], fdr:[0, -.7, .72], hl:[.4, 1.685, -.14], hr:[-.4, 1.685, -.14] };
  add('calfraise', { ...rep3(lo, hi, 3), tags:[{ from:1.2, to:2.1, at:'calf_l', text:'꼭대기에서 1초' }, { from:2.1, to:3, at:'foot_r', text:'뒤꿈치를 깊게 내려요' }],
    mus:[['calf'], []], props:['bar', 'smith', 'block'], smith:{ p:[0, 0, -.15] }, block:{ p:[0, 0, .02] }, view:'side', yawView:-25, look:[0, 1, -.1], dist:5.2 });
}
