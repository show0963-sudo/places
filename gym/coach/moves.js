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
const add = (k, m) => { MOVES[k] = m; };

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
