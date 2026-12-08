/* 연습실 스트레칭 3D 시범: 운동방 자세 시범 무대(gym/coach)를 그대로 쓰고, 연주자용 상체 동작만 여기서 더해요.
   좌표·자세 키 설명은 gym/coach/moves.js 맨 위에 있어요. 캐릭터는 +z를 보고, 왼쪽이 +x예요. */
import { createCoach, MOVES, STAND } from '../gym/coach/coach.js';

const st = (o = {}) => ({ ...STAND, ...o });
const K = (t, pose, lin) => ({ t, pose, lin });
const arms = { hl:[.2, .9, .06], hr:[-.2, .9, .06], pel:[.6, -.2, -1], per:[-.6, -.2, -1] };
const add = (k, m) => { if(!MOVES[k]) MOVES[k] = { view:'front', look:[0, 1.2, 0], dist:3.9, elev:6, ...m }; };

/* 목 풀기: 천천히 숙였다가 살짝 들어요 */
{
  const c = st({ ...arms }), dn = { ...c, nk:34 }, up = { ...c, nk:-16 };
  add('vs_neck', { dur:6, keys:[K(0, c), K(1.2, dn), K(2.6, dn), K(3.4, c), K(4.4, up), K(5.4, up)],
    steps:[{ from:0, to:3, cue:0 }, { from:3, to:6, cue:1 }], mus:[['back'], ['shoulder']], view:'side', look:[0, 1.35, 0], dist:3.2 });
}
/* 등 늘이기: 두 손을 앞으로 모아 뻗고 등을 둥글게 */
{
  const dn = st({ ...arms });
  const fw = st({ hl:[.04, 1.3, .56], hr:[-.04, 1.3, .56], pel:[.8, -.2, -.2], per:[-.8, -.2, -.2], sp:[20, 0, 0], nk:22, p:[0, .93, -.08] });
  add('vs_back', { dur:5, keys:[K(0, dn), K(1.2, fw), K(3.6, fw), K(4.6, dn)],
    steps:[{ from:0, to:3.6, cue:0 }, { from:3.6, to:5, cue:1 }], mus:[['back'], ['shoulder']], view:'side', elev:10 });
}
/* 가슴 열기: 등 뒤로 손을 모으고 가슴을 앞으로 */
{
  const dn = st({ ...arms });
  const open = st({ hl:[.06, .86, -.24], hr:[-.06, .86, -.24], pel:[.6, -.3, -.6], per:[-.6, -.3, -.6], sp:[-10, 0, 0], nk:-12, cv:-6 });
  add('vs_chest', { dur:5, keys:[K(0, dn), K(1.2, open), K(3.6, open), K(4.6, dn)],
    steps:[{ from:0, to:3.6, cue:0 }, { from:3.6, to:5, cue:1 }], mus:[['chest'], ['shoulder']], view:'angle' });
}
/* 손목 늘이기: 팔을 앞으로 뻗고 다른 손으로 손가락을 당겨요 */
{
  const base = { hl:[.18, 1.36, .56], pel:[.4, -1, 0], hr:[.15, 1.4, .66], per:[-.6, -.6, -.4] };
  const up = st({ ...base, hdl:[0, 1, .15], hdr:[1, 0, .2] });
  const dn = st({ ...base, hdl:[0, -1, .15], hdr:[1, 0, .2] });
  add('vs_wrist', { dur:6, keys:[K(0, up), K(2.6, up), K(3.2, dn), K(5.6, dn)],
    steps:[{ from:0, to:3, cue:0 }, { from:3, to:6, cue:1 }], mus:[['forearm'], []], view:'angle', look:[0, 1.25, .2] });
}
/* 몸통 비틀기 */
{
  // 팔짱: 가슴 기준(H)이라 몸통과 함께 돌아가고 손이 몸을 뚫지 않아요
  const h = { Hl:[-.27, -.2, .27], Hr:[.27, -.15, .3], pel:[1, -.5, .2], per:[-1, -.5, .2] };
  const c = st(h), L = st({ ...h, rb:[0, 28, 0], sp:[0, 0, 22], nk:0 }), R = st({ ...h, rb:[0, -28, 0], sp:[0, 0, -22] });
  add('vs_twist', { dur:6, keys:[K(0, c), K(1.2, L), K(2.4, L), K(3, c), K(4.2, R), K(5.4, R)],
    steps:[{ from:0, to:3, cue:0 }, { from:3, to:6, cue:1 }], mus:[['core'], ['back']], view:'front', elev:18 });
}
/* 옆구리 늘이기: 한 팔을 머리 위로, 반대쪽으로 기울여요 */
{
  const c = st({ Hl:[.04, -.47, .05], Hr:[-.04, -.47, .05] });
  // 올린 팔은 가슴 기준(H)으로 잡아 몸통과 함께 기울고, 귀 옆으로 곧게 뻗어요. 반대 손은 허리에.
  const side = (s, g) => ({ p:[.035 * g, .94, -.04], sp:[0, 22 * g, 0], nk:0,
    ['H' + s]:[-.24 * g, .5, .03], ['pe' + s]:[g, .25, -.2], ['cv' + s]:14,
    ['H' + (s === 'l' ? 'r' : 'l')]:[-.05 * g, -.4, -.02], ['pe' + (s === 'l' ? 'r' : 'l')]:[-g, -.1, -.35] });
  const L = st(side('l', 1)), R = st(side('r', -1));
  // 팔은 옆으로 크게 돌려 올리고 내려요(머리를 스치지 않게)
  const out = (s, g) => st({ ['H' + s]:[.5 * g, .05, .08], ['pe' + s]:[0, -1, -.3] });
  const ML = out('l', 1), MR = out('r', -1);
  add('vs_side', { dur:8, keys:[K(0, c), K(.7, ML), K(1.5, L), K(3, L), K(3.5, ML), K(4, c), K(4.7, MR), K(5.5, R), K(7, R), K(7.5, MR)],
    steps:[{ from:0, to:4, cue:0 }, { from:4, to:8, cue:1 }], mus:[['core'], ['back', 'shoulder']], elev:4 });
}

let coach = null, seq = 0;
export async function show(host, key){
  const my = ++seq;
  if(coach && coach.host === host && coach.box.isConnected){ coach.api.play(key); return true; }
  stop(); seq = my;
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0'; host.appendChild(box);
  let api;
  try{ api = await createCoach(box, {}); }catch(e){ box.remove(); throw e; }
  if(my !== seq){ api.dispose(); box.remove(); return false; }
  coach = { host, box, api }; api.play(key); return true;
}
export function stop(){ seq++; if(coach){ try{ coach.api.dispose(); }catch(e){} coach.box.remove(); coach = null; } }
export const keys = () => Object.keys(MOVES).filter(k => k.startsWith('vs_'));
