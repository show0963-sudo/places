// 화면: 전술 탁자 위 디오라마. 별조각과 다른 그림 규칙 —
// ① 해 질 녘 한 방향 빛 + 차가운 그늘 ② 막마다 정해진 색표(1막 잿빛 국경: 세이지·잿빛·불씨 주황)
// ③ 인물에 짙은 외곽선 ④ 보드는 나무 탁자와 양피지 테두리 위에 놓인 판
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from '../lib/addons/utils/SkeletonUtils.js';
import { key, DIRS, neighbors } from './hex.js';
import { addKit, kitHasHead } from './kit.js';
import { addElemFx } from './elemfx.js';
import { SETS, EXCL } from './gear.js';

export { THREE };
export const E = { parts: {}, modelParts: {}, glints: [], renderer: null, scene: null, camera: null, sun: null, hemi: null, models: {}, clips: {}, props: {}, low: false,
  board: null, tileY: new Map(), overlays: new Map(), camT: new THREE.Vector3(), camYaw: -0.55, camDist: 23, camPitch: 0.92, shake: 0 };
export const S = 1.25, HW = 2 * S, HZ = 1.5 * 1.1547 * S;
export const ACT = {
  1: { name: '잿빛 국경', grass: 0xa7c486, grass2: 0x94b377, sky: [0x2f3b5c, 0xe9b98f], fog: 0xc9a98f, key: 0xffcf9a, fill: 0x8aa2d8, table: 0x2a1d18, edge: 0xe8dcc3, outer: 0x7d8a6a, tree: null, quick: 0x8a6a40,
       decor: ['building_home_A_blue', 'building_destroyed', 'building_tower_A_red', 'tent'], treeK: 0.28,
       tuft: [0x7fa860, 0x9cbf6e], bloom: [0xffe27a, 0xffffff, 0xff9aa8], mote: { col: 0xffa04a, rise: 0.35, drift: 0.1, n: 46, size: 0.16 }, hemi: [0xffe6cc, 0x5a5048, 1.1], rimC: 0xffb37a, exp: 1.02 },
  2: { name: '타는 모래길', grass: 0xe2c38a, grass2: 0xd3ae72, sky: [0x3b2c4e, 0xf4a85e], fog: 0xe9b47c, key: 0xffd49a, fill: 0xb08ad8, table: 0x2e1d14, edge: 0xf0dcb8, outer: 0xc49a62, tree: 0x9c8a4a, quick: 0x7a5530,
       decor: ['tent', 'building_destroyed', 'sack', 'crate_A_big', 'flag_red'], treeK: 0.08,
       tuft: [0xc8a860, 0xb09048], bloom: [0xd8604a, 0xf0d080], mote: { col: 0xf6deb0, rise: 0.02, drift: 1.1, n: 70, size: 0.1 }, hemi: [0xfff0d8, 0x7a5a40, 1.15], rimC: 0xff9a5a, exp: 1.05 },
  3: { name: '가라앉은 왕도', grass: 0x9cc4b0, grass2: 0x86b2a0, sky: [0x1f2f4e, 0x7fb6d0], fog: 0x9ab8c8, key: 0xe6f0ff, fill: 0x6a8ad8, table: 0x1e2228, edge: 0xd8e4ea, outer: 0x5f8a86, tree: 0x5f9a7a, quick: 0x5a6a60,
       decor: ['building_destroyed', 'building_castle_blue', 'building_home_A_blue', 'building_well_blue', 'flag_blue'], treeK: 0.18,
       tuft: [0x5f9a80, 0x78b098], bloom: [0xff8a9a, 0x9fe8ff, 0xfff0c0], mote: { col: 0x9ff4ff, rise: 0.18, drift: 0.2, n: 55, size: 0.13, blink: true }, hemi: [0xd8ecff, 0x405a60, 1.15], rimC: 0x7fd8ff, exp: 1.0 },
  5: { name: '잿불 화산', grass: 0x8a7a6a, grass2: 0x7a6a5c, sky: [0x1a0e0c, 0xc8502a], fog: 0x8a4a34, key: 0xffc08a, fill: 0x8a5ad8, table: 0x140c0a, edge: 0xd8b8a0, outer: 0x3a1e16, tree: 0x5a5a3a, quick: 0x4a3020,
       decor: ['building_destroyed', 'building_tower_A_red', 'flag_red', 'tent', 'barrel'], treeK: 0.06,
       tuft: [0x6a5a40, 0x8a6a40], bloom: [0xff6a2a, 0xffb040, 0x4a3a30], mote: { col: 0xff8a3a, rise: 0.55, drift: 0.2, n: 90, size: 0.12, blink: true }, hemi: [0xffd8c0, 0x4a2418, 1.1], rimC: 0xff7a3a, exp: 1.05 },
  6: { name: '서리 왕관', grass: 0xe2eaf0, grass2: 0xd0dce6, sky: [0x1a2a44, 0x9fc4e0], fog: 0xb8cce0, key: 0xf2f8ff, fill: 0x7a9ad8, table: 0x161c26, edge: 0xeef4fa, outer: 0x8aa0b8, tree: 0x4f7a7a, quick: 0x7a8a9a,
       decor: ['building_church_red', 'building_tower_A_red', 'flag_blue', 'building_castle_blue', 'building_destroyed'], treeK: 0.2,
       tuft: [0xc8d8e4, 0xb0c4d4], bloom: [0xffffff, 0xbfe8ff, 0xd8e8ff], mote: { col: 0xffffff, rise: -0.45, drift: 0.35, n: 120, size: 0.11 }, hemi: [0xeef6ff, 0x5a6a80, 1.2], rimC: 0xbfe0ff, exp: 0.98 },
  7: { name: '잠든 심연', grass: 0x6a6a86, grass2: 0x5c5c78, sky: [0x07060e, 0x2a2048], fog: 0x24203a, key: 0xb8a8ff, fill: 0x4a6ad8, table: 0x0a0a12, edge: 0xa8a0d0, outer: 0x1a1828, tree: 0x3a4a5a, quick: 0x3a3448,
       decor: ['building_destroyed', 'building_tower_A_red', 'rock_single_E', 'barrel', 'tent'], treeK: 0.05,
       tuft: [0x4a4a6a, 0x6a5a8a], bloom: [0xb08cff, 0x6fe0ff, 0xffffff], mote: { col: 0xb08cff, rise: 0.12, drift: 0.05, n: 90, size: 0.1, blink: true }, hemi: [0xb8b0ff, 0x1a1428, 0.75], rimC: 0x9a7aff, exp: 0.95 },
  8: { name: '하늘 정원', grass: 0xa8d890, grass2: 0x94c87e, sky: [0x3a7ad8, 0xdff2ff], fog: 0xcfe6f8, key: 0xfff6e0, fill: 0x8ab8f0, table: 0x000000, edge: 0xffffff, outer: 0xffffff, tree: 0x6ab878, quick: 0x7a9a6a,
       decor: ['windmill_yellow', 'building_home_A_blue', 'flag_blue', 'building_tower_A_red'], treeK: 0.1,
       tuft: [0x7fc870, 0x9ad880], bloom: [0xff8aa8, 0xfff07a, 0xffffff, 0x9ad8ff], mote: { col: 0xffffff, rise: 0.06, drift: 0.6, n: 70, size: 0.14 }, hemi: [0xf4fbff, 0x7aa0c8, 1.25], rimC: 0xfff0c8, exp: 1.05, sky8: true },
  17: { name: '깨어난 하늘', grass: 0xe8c8d4, grass2: 0xd8b4c4, sky: [0xff7aa8, 0xffe0ec], fog: 0xffc4d8, key: 0xfff0e8, fill: 0xb89af0, table: 0x000000, edge: 0xffffff, outer: 0xffffff, tree: 0xfff4f8, quick: 0xb89aa0,
       decor: ['windmill_yellow', 'building_tower_A_red', 'flag_red', 'building_home_A_red'], treeK: 0,
       tuft: [0xf4c8d8, 0xfff0f4], bloom: [0xffffff, 0xffd860, 0xff8ab8, 0x9ad8ff], mote: { col: 0xfff0f8, rise: 0.05, drift: 0.7, n: 90, size: 0.13 }, hemi: [0xfff4f8, 0xb08ac8, 1.25], rimC: 0xffd0e0, exp: 1.06, sky8: true, skyloom: true },
  18: { name: '무지개 협곡', grass: 0xe8c49a, grass2: 0xdcb48a, sky: [0x4aa0f0, 0xfff0d8], fog: 0xf4dcc0, key: 0xfff4e0, fill: 0x9ab8f0, table: 0x5a3a2a, edge: 0xc8946a, outer: 0xb8805a, tree: 0xd88a6a, quick: 0xb89a7a, rockT: 0xd0805a,
       decor: ['windmill_yellow', 'building_tower_A_red', 'flag_red', 'building_home_A_yellow'], treeK: 0,
       tuft: [0xc8b080, 0xd8c090], bloom: [0xff5a5a, 0xffd040, 0x4a8aff, 0x4ad870], mote: { col: 0xfff0f8, rise: 0.08, drift: 0.4, n: 80, size: 0.12, blink: true }, hemi: [0xfff4e8, 0x8a6a5a, 1.2], rimC: 0xffe0b0, exp: 1.04, prism: true },
  19: { name: '거꾸로 숲', grass: 0x548648, grass2: 0x49763e, sky: [0x12302c, 0xc0e0a8], fog: 0x8aaa88, key: 0xfff4d8, fill: 0x7ac8b0, table: 0x3a2a1e, edge: 0x6a5a3a, outer: 0x4a7a4a, tree: 0x5a9a5a, quick: 0x8a7a5a,
       decor: ['building_watermill_green', 'building_home_A_yellow', 'barrel', 'sack', 'tent'], treeK: 0.34,
       tuft: [0x6a9a4a, 0x8ab85a, 0x5a8a3a], bloom: [0xffb86a, 0xff7a5a, 0xfff0a0, 0xd8a0ff], mote: { col: 0xfff0a0, rise: 0.05, drift: 0.1, n: 90, size: 0.13, blink: true }, hemi: [0xf0ffe8, 0x3a4a30, 1.05], rimC: 0xffe0a0, exp: 1.0, wildwood: true },
  20: { name: '별빛 대장간', grass: 0x8e786a, grass2: 0x6a5850, sky: [0x1c1424, 0xf0a868], fog: 0x8a6a5c, key: 0xffe2c4, fill: 0x8a7ac8, table: 0x2a1e1a, edge: 0x4a3a34, outer: 0x5a4640, tree: 0x6a5a50, quick: 0x6a5048, rockT: 0x5a4a48,
       decor: ['building_tower_A_red', 'barrel', 'building_home_A_red', 'sack'], treeK: 0,
       tuft: [0x6a5a50, 0x8a7a6a, 0x5a4a44], bloom: [0xffa040, 0xffd060, 0xff6a30], mote: { col: 0xffa040, rise: 0.35, drift: 0.05, n: 110, size: 0.1, blink: true }, hemi: [0xffe8d8, 0x4a3030, 1.0], rimC: 0xffa060, exp: 1.02, forge: true },
  21: { name: '달빛 온실', grass: 0x5e8e86, grass2: 0x4e7c76, sky: [0x0e1630, 0x8ab0e0], fog: 0x7a90b8, key: 0xe8f0ff, fill: 0x8a9aff, table: 0x1e2a34, edge: 0x3e5a5a, outer: 0x3a5a54, tree: 0x4a8a6a, quick: 0x5a7a6a, rockT: 0x8a9aa8,
       decor: ['building_home_A_blue', 'building_well_blue', 'flag_blue', 'barrel'], treeK: 0.1,
       tuft: [0x5a9a7a, 0x7ab89a, 0x4a8a6a], bloom: [0xd8e4ff, 0xfff4a0, 0xc8b8ff, 0xffffff], mote: { col: 0xd8e8ff, rise: 0.06, drift: 0.08, n: 100, size: 0.11, blink: true }, hemi: [0xe0e8ff, 0x2a3a4a, 1.0], rimC: 0xc8d8ff, exp: 1.02, greenhouse: true },
  29: { name: '유리 사막의 신기루', grass: 0xd8bf8a, grass2: 0xc4a676, sky: [0x5aa0e0, 0xffe4b8], fog: 0xf0d8b0, key: 0xfff0d8, fill: 0x9ac8ff, table: 0x3a2c1e, edge: 0xa8844c, outer: 0xc8a46a, tree: 0x8a7a4a, quick: 0xb89a6a, rockT: 0xb8a088,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0xc8b07a, 0xd8c48a, 0xb89a6a], bloom: [0xb8f0ff, 0xfff4c0, 0xffffff], mote: { col: 0xfff4d0, rise: 0.06, drift: 0.6, n: 120, size: 0.08 }, hemi: [0xfff4e0, 0x8a6a4a, 1.1], rimC: 0xfff0c0, exp: 1.0, glassdune: true },
  30: { name: '오로라 빙하 정상', grass: 0x9ab8d0, grass2: 0x86a6c2, sky: [0x061428, 0x1a5a5a], fog: 0x2a4a5e, key: 0xe4f4ff, fill: 0x6ad8b0, table: 0x101a26, edge: 0x5a7a9a, outer: 0x6a84a0, tree: 0x3a5a5a, quick: 0x8a9aa8, rockT: 0x9aaabc,
       decor: ['rock_single_E', 'rock_single_A', 'flag_blue'], treeK: 0.18,
       tuft: [0xe8f0f8, 0xd8e4ee, 0xf4f8ff], bloom: [0x7affc8, 0xb08cff, 0xffffff], mote: { col: 0xffffff, rise: 0.02, drift: 0.7, n: 120, size: 0.11 }, hemi: [0xe0f4ff, 0x3a5070, 1.1], rimC: 0x9affd8, exp: 1.02, glacier: true },
  31: { name: '유성우 천문대', grass: 0x76749a, grass2: 0x66648a, sky: [0x080822, 0x3a2a6a], fog: 0x2a2850, key: 0xece8ff, fill: 0x9a8aff, table: 0x14122a, edge: 0x4a4a6a, outer: 0x3e3c5e, tree: 0x4a4a6a, quick: 0x7a7890, rockT: 0x9a98ac,
       decor: ['rock_single_E', 'rock_single_A', 'flag_blue'], treeK: 0,
       tuft: [0x8a88aa, 0x9a98b8, 0x6a6888], bloom: [0xfff0b0, 0xffd870, 0xb8a8ff], mote: { col: 0xfff0b0, rise: 0.05, drift: 0.08, n: 120, size: 0.1, blink: true }, hemi: [0xe8e4ff, 0x2a2848, 1.05], rimC: 0xffe0a0, exp: 1.02, observatory: true },
  32: { name: '꿈꾸는 등대 섬', grass: 0x9a88b8, grass2: 0x7c6a9c, sky: [0x2a2050, 0xf0a8a0], fog: 0x7a6890, key: 0xffe8e0, fill: 0xb8a0ff, table: 0x1a1428, edge: 0x6a5a7a, outer: 0x5a6a9a, tree: 0x6a5a8a, quick: 0x9a8aa8, rockT: 0xb0a4c0,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0x8a78a8, 0x9a88b8, 0x7a6898], bloom: [0xffe08a, 0xc8a8ff, 0xffb8c8], mote: { col: 0xffe8c0, rise: 0.12, drift: 0.1, n: 110, size: 0.11, blink: true }, hemi: [0xffe8f0, 0x3a2a50, 1.05], rimC: 0xffd0e0, exp: 1.02, dreamisle: true },
  33: { name: '거울 호수의 성', grass: 0x7aa49c, grass2: 0x5e8a86, sky: [0x1a2a50, 0xb8d8f0], fog: 0x6a8aa8, key: 0xf0f4ff, fill: 0x9ac0ff, table: 0x14202c, edge: 0x4a6a7a, outer: 0x4a6a8a, tree: 0x4a7a6a, quick: 0x8a9aa8, rockT: 0xa8b4c0,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0x7a9a8a, 0x8aaa98, 0x6a8a7a], bloom: [0xffc8e0, 0xffffff, 0xb8e0ff], mote: { col: 0xd8f0ff, rise: 0.08, drift: 0.12, n: 90, size: 0.1, blink: true }, hemi: [0xe8f4ff, 0x2a3a50, 1.05], rimC: 0xd8f0ff, exp: 1.02, lakecastle: true },
  34: { name: '반딧불 늪', grass: 0x3e5e48, grass2: 0x30503e, sky: [0x0e1a20, 0x4a6a5a], fog: 0x2a3a34, key: 0xd8e8c8, fill: 0x8ac87a, table: 0x101810, edge: 0x3a4a34, outer: 0x3a5040, tree: 0x3a5a3a, quick: 0x6a6a4a, rockT: 0x7a8a7a,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0x4a6a42, 0x5a7a4e, 0x3e5a38], bloom: [0xd8ff6a, 0xfff0a0, 0x9aff8a], mote: { col: 0xd8ff6a, rise: 0.06, drift: 0.18, n: 130, size: 0.12, blink: true }, hemi: [0xa8c8b8, 0x101a14, 0.8], rimC: 0xc8ff8a, exp: 0.86, marsh: true },
  96: { name: '추분 낮과 밤이 같은 메밀꽃 들판', grass: 0x8a9a7a, grass2: 0x727e66, sky: [0x3a4a7a, 0xe8b88a], fog: 0xb8b0c0, key: 0xf8ecd8, fill: 0x9aa8d8, table: 0x22222c, edge: 0x5a4a3a, outer: 0x8a9a78, tree: 0x4a6a3a, quick: 0xb8b0c0, rockT: 0x8a8a90,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0x7a8a5a, 0xa8a888, 0x5a6a4a], bloom: [0xffffff, 0xf4f0f8, 0xe8d8e8], mote: { col: 0xffffff, rise: 0.006, drift: 0.1, n: 70, size: 0.07 }, hemi: [0xf0ecf8, 0x2a2a34, 1.05], rimC: 0xe8e0ff, exp: 1.0, chubun: true },
  95: { name: '백로 이슬 맺힌 포도밭', grass: 0x8ab878, grass2: 0x6e9a62, sky: [0xa8c0e0, 0xf4f0f8], fog: 0xdce4f0, key: 0xfff4e8, fill: 0xb8c8e8, table: 0x2a2430, edge: 0x5a4a3a, outer: 0x8ab070, tree: 0x4a7a3a, quick: 0xdce4f0, rockT: 0x9a9aa8,
       decor: ['barrel', 'crate', 'sack'], treeK: 0.2,
       tuft: [0x7aaa5a, 0xa8c890, 0x5a8a4a], bloom: [0x8a4aa8, 0xf4f0ff, 0xc8a8e8], mote: { col: 0xf4faff, rise: 0.004, drift: 0.06, n: 70, size: 0.07 }, hemi: [0xf0f4ff, 0x2a2a30, 1.05], rimC: 0xe8f0ff, exp: 1.0, baengno: true },
  94: { name: '처서 모기 입 비뚤어지는 마당', grass: 0x98a868, grass2: 0x7e8e52, sky: [0xe89a6a, 0xf8e0b8], fog: 0xe8d4b8, key: 0xffe8c8, fill: 0xb8a8c8, table: 0x2a241e, edge: 0x6a4a2a, outer: 0xa0a870, tree: 0x4a7a3a, quick: 0xe8d4b8, rockT: 0x9a8a78,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0x7a9a4a, 0xb8a860, 0x5a7a3a], bloom: [0xd83a2a, 0xf8e8a0, 0xffffff], mote: { col: 0xe8e4f0, rise: 0.012, drift: 0.12, n: 60, size: 0.08 }, hemi: [0xfff0e0, 0x2a2420, 1.05], rimC: 0xffe0c0, exp: 1.0, cheoseo: true },
  93: { name: '입추 첫 귀뚜라미 우는 툇마루', grass: 0x7a8a5a, grass2: 0x627248, sky: [0x1a2448, 0x8a7aa8], fog: 0x4a4a62, key: 0xd8d8f8, fill: 0x8a8ab8, table: 0x1a1a24, edge: 0x4a3a2a, outer: 0x6a7a52, tree: 0x4a6a3a, quick: 0x4a4a62, rockT: 0x6a6a72,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x6a8a4a, 0xa8a060, 0x4a6a3a], bloom: [0xf8e8a0, 0xffffff, 0xd8c8f8], mote: { col: 0xf8f0b0, rise: 0.02, drift: 0.2, n: 70, size: 0.06, blink: true }, hemi: [0xc8c8f0, 0x1a1a24, 0.85], rimC: 0xe8e0ff, exp: 0.9, gaeul: true },
  92: { name: '대서 무더위 피하는 계곡 평상', grass: 0x8ac070, grass2: 0x6aa05a, sky: [0x4aa8f0, 0xf0f8ff], fog: 0xd8ecf0, key: 0xfffaf0, fill: 0xb8d8e8, table: 0x26302a, edge: 0x5a5a4a, outer: 0x9ac088, tree: 0x3a7a3a, quick: 0xd8ecf0, rockT: 0x9a9a92,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x5aa84a, 0x8ac860, 0x3a7a3a], bloom: [0xffffff, 0xf8e86a, 0x8ad8f8], mote: { col: 0xffffff, rise: 0.01, drift: 0.2, n: 60, size: 0.04 }, hemi: [0xf8fcff, 0x34403a, 1.15], rimC: 0xf4fcff, exp: 1.04, gyegok: true },
  91: { name: '소서 장맛비 쏟아지는 처마 밑', grass: 0x86a47e, grass2: 0x6a8a6a, sky: [0x6a7a8a, 0xc4ced4], fog: 0xb4bec2, key: 0xeef2f6, fill: 0xa0b2c0, table: 0x22282a, edge: 0x4a4a48, outer: 0x94a490, tree: 0x3a6a4a, quick: 0xb4bec2, rockT: 0x7a7e84,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0x5a8a4a, 0x7aa860, 0x3a6a3a], bloom: [0x7a8ae8, 0xb88ad8, 0x8ac8e8], mote: { col: 0xd8eaf8, rise: -0.05, drift: 0.03, n: 220, size: 0.04 }, hemi: [0xe4ecf2, 0x2a3032, 1.0], rimC: 0xdce8f4, exp: 0.96, soseo: true },
  90: { name: '하지 가장 긴 낮의 해바라기 언덕', grass: 0xb8c868, grass2: 0x9aac50, sky: [0x4a98e8, 0xfff4d0], fog: 0xf0ecd0, key: 0xfff4d8, fill: 0xc0d4e8, table: 0x2e2a1e, edge: 0x7a5a30, outer: 0xc8c070, tree: 0x6a9a3a, quick: 0xf0ecd0, rockT: 0x9a8a6a,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x8ac84a, 0xf8c83a, 0x6a9a3a], bloom: [0xf8d84a, 0xf8a83a, 0xffffff], mote: { col: 0xfff0a0, rise: 0.004, drift: 0.25, n: 70, size: 0.05 }, hemi: [0xfffcec, 0x3a3a28, 1.18], rimC: 0xfff8e0, exp: 1.04, haji: true },
  89: { name: '망종 모내기 한창인 들녘', grass: 0xa8c070, grass2: 0x8aa258, sky: [0x6aa8e8, 0xf0f4e0], fog: 0xdce8d4, key: 0xfffaec, fill: 0xb8d0e0, table: 0x2a2e22, edge: 0x6a5a34, outer: 0xb8c080, tree: 0x6a9a3a, quick: 0xdce8d4, rockT: 0x8a8070,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x7ac84a, 0xd8c070, 0x5a8a3a], bloom: [0xf8e8a0, 0xffffff, 0xd8f0a0], mote: { col: 0xf8f4d8, rise: 0.003, drift: 0.3, n: 80, size: 0.05 }, hemi: [0xf8ffec, 0x36402c, 1.12], rimC: 0xfaffec, exp: 1.0, mangjong: true },
  88: { name: '소만 보리 익는 물레방앗간', grass: 0xc8b878, grass2: 0xaa9a5c, sky: [0x7ab0e0, 0xf8f0d8], fog: 0xece4cc, key: 0xfff4dc, fill: 0xc8d0d8, table: 0x2e2a20, edge: 0x7a6a3a, outer: 0xd0c088, tree: 0x8a8a3a, quick: 0xece4cc, rockT: 0x8a8070,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.24,
       tuft: [0xd8c060, 0xe8d8a0, 0x9a8a3a], bloom: [0xf8e8a0, 0xffffff, 0xf0d070], mote: { col: 0xf8e8b8, rise: 0.004, drift: 0.3, n: 90, size: 0.05 }, hemi: [0xfff8e8, 0x3e3628, 1.1], rimC: 0xfff4dc, exp: 1.0, soman: true },
  87: { name: '입하 이팝꽃 흐드러진 고갯길', grass: 0xa8b880, grass2: 0x8a9a64, sky: [0x7ab0e8, 0xf0f4f0], fog: 0xe4ecdc, key: 0xfffcf4, fill: 0xc0d0e0, table: 0x2e2c26, edge: 0x6a5a40, outer: 0xb0b88c, tree: 0x5a8a3a, quick: 0xe4ecdc, rockT: 0x8a8476,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x8ac85a, 0xd0d8b0, 0x6a7a3a], bloom: [0xffffff, 0xfbfbf0, 0xf0f4e0], mote: { col: 0xffffff, rise: -0.004, drift: 0.35, n: 110, size: 0.06 }, hemi: [0xfbfff4, 0x3a3a32, 1.12], rimC: 0xfffff4, exp: 1.0, ipha: true },
  86: { name: '곡우 봄비 머금은 차밭', grass: 0x98b880, grass2: 0x7a9a66, sky: [0x8aa8b8, 0xdce8e8], fog: 0xd0dcd8, key: 0xf4f8f0, fill: 0xb0c8d0, table: 0x26302a, edge: 0x4a5a3a, outer: 0xa0b888, tree: 0x3a7a3a, quick: 0xd0dcd8, rockT: 0x8a8a80,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.24,
       tuft: [0x6ab84a, 0xb8d0a0, 0x4a7a3a], bloom: [0xffffff, 0xe8f0d8, 0xd8e8f8], mote: { col: 0xd8ecff, rise: -0.02, drift: 0.05, n: 140, size: 0.04 }, hemi: [0xeef4f4, 0x34403a, 1.05], rimC: 0xeef8f4, exp: 1.0, gogu: true },
  85: { name: '청명 버들피리 부는 들판', grass: 0xa8c878, grass2: 0x8aaa5e, sky: [0x6ab0f0, 0xe8f4ff], fog: 0xdcecf0, key: 0xfffcf0, fill: 0xb8d8f0, table: 0x2a3024, edge: 0x5a6a3a, outer: 0xb0c888, tree: 0x5a9a3a, quick: 0xdcecf0, rockT: 0x8a8a7a,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x8ad85a, 0xc8e0a0, 0x5a8a3a], bloom: [0xf8f0a0, 0xffffff, 0xd8b8f8], mote: { col: 0xffffff, rise: 0.003, drift: 0.3, n: 70, size: 0.05 }, hemi: [0xf4fbff, 0x34402e, 1.15], rimC: 0xf4fff4, exp: 1.0, cheongmyeong: true },
  84: { name: '춘분 해와 달이 반반인 마당', grass: 0xc8c090, grass2: 0xaaa274, sky: [0x8ab0e0, 0xf8e8d0], fog: 0xe8e0d0, key: 0xfff4e0, fill: 0xc0c8e0, table: 0x2e2a24, edge: 0x7a6a4a, outer: 0xc8bc98, tree: 0x6a8a3a, quick: 0xe8e0d0, rockT: 0x8a7a6a,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0x9ac86a, 0xd8d0a0, 0x7a7a4a], bloom: [0xf8d0e0, 0xfff0a0, 0xffffff], mote: { col: 0xfff4d8, rise: 0.003, drift: 0.25, n: 80, size: 0.05 }, hemi: [0xfff8ec, 0x3a3a46, 1.1], rimC: 0xfff4e0, exp: 1.0, chunbun: true },
  83: { name: '경칩 개구리 깨는 논두렁', grass: 0xb0b878, grass2: 0x929a5e, sky: [0x9ac0d8, 0xf0f0e0], fog: 0xe0e4d0, key: 0xfffaf0, fill: 0xc8d8c0, table: 0x2e2a22, edge: 0x6a5a3a, outer: 0xb8b488, tree: 0x5a8a3a, quick: 0xe0e4d0, rockT: 0x8a8070,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x8ac85a, 0xb8c890, 0x6a7a3a], bloom: [0xf8f0a0, 0xf8d0e0, 0xffffff], mote: { col: 0xf8fff0, rise: 0.003, drift: 0.25, n: 80, size: 0.05 }, hemi: [0xfaffef, 0x3e3a30, 1.1], rimC: 0xf8fff0, exp: 1.0, gyeongchip: true },
  82: { name: '우수 얼음 풀리는 개울', grass: 0xbcc8a0, grass2: 0x9caa80, sky: [0x8ab0d0, 0xe8f0e8], fog: 0xd8e4dc, key: 0xfffaf0, fill: 0xb8d0e0, table: 0x26302a, edge: 0x6a7a5a, outer: 0xc8d4b0, tree: 0x4a7a3a, quick: 0xd8e4dc, rockT: 0x8a8a7a,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.22,
       tuft: [0x9ac86a, 0xc8d8b0, 0x6a7a4a], bloom: [0xf8f4e0, 0xe8e4dc, 0xf8d84a], mote: { col: 0xe8f4ff, rise: 0.003, drift: 0.25, n: 90, size: 0.05 }, hemi: [0xf4fff4, 0x3a4436, 1.1], rimC: 0xf0fff0, exp: 1.0, usu: true },
  81: { name: '입춘 대길 붙이는 한옥 대문', grass: 0xd4ccae, grass2: 0xb6ac8c, sky: [0x7a9ac8, 0xf0e8dc], fog: 0xe0d8c8, key: 0xfff4e0, fill: 0xc0c8e0, table: 0x2e2620, edge: 0x7a6a50, outer: 0xd8d0b8, tree: 0x4a6a3a, quick: 0xe0d8c8, rockT: 0x8a7a60,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0xa8c87a, 0xd8d0b0, 0x8a7a5a], bloom: [0xffc8d8, 0xffffff, 0xd83a3a], mote: { col: 0xffd8e4, rise: -0.004, drift: 0.4, n: 120, size: 0.06 }, hemi: [0xfff8ec, 0x4a4436, 1.1], rimC: 0xfff0e0, exp: 1.0, ipchun: true },
  80: { name: '대한 얼음 축제 열린 강가', grass: 0xcfe2ec, grass2: 0xaac4d6, sky: [0x4a6a9a, 0xd8e8f4], fog: 0xc8dcea, key: 0xf0f8ff, fill: 0xa8c8e8, table: 0x22303c, edge: 0x5a7890, outer: 0xd4e4ee, tree: 0x3a5a4a, quick: 0xc8dcea, rockT: 0x8a9cac,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0xf4faff, 0xd4e8f4, 0x7a98b8], bloom: [0xffffff, 0xc8e8ff, 0xd83a3a], mote: { col: 0xe8f4ff, rise: 0.004, drift: 0.2, n: 140, size: 0.05 }, hemi: [0xf0f8ff, 0x3a4a5a, 1.15], rimC: 0xe0f0ff, exp: 1.0, daehan: true },
  79: { name: '소한 글 읽는 서당', grass: 0xdcdae4, grass2: 0xc0bccc, sky: [0x5a5a7a, 0xdcd8e8], fog: 0xd0ccdc, key: 0xf4f0ff, fill: 0xb0b0d0, table: 0x2a2630, edge: 0x6a6478, outer: 0xd8d4e0, tree: 0x3a5a4a, quick: 0xd0ccdc, rockT: 0x8a8898,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0xf8f8ff, 0xdcd8e8, 0x8a88a8], bloom: [0xffffff, 0xd8c8f0, 0xd83a3a], mote: { col: 0xffffff, rise: -0.005, drift: 0.25, n: 160, size: 0.05 }, hemi: [0xf4f0ff, 0x48445a, 1.1], rimC: 0xe8e4ff, exp: 1.0, sohan: true },
  78: { name: '대설 군고구마 익는 장터', grass: 0xd2ccc2, grass2: 0xb2a898, sky: [0x7a6a7a, 0xe8d8cc], fog: 0xd8ccc0, key: 0xfff0dc, fill: 0xc0b0c8, table: 0x2e2622, edge: 0x7a6a5a, outer: 0xdcd4c8, tree: 0x3a5a4a, quick: 0xd8ccc0, rockT: 0x8a8070,
       decor: ['barrel', 'sack', 'crate'], treeK: 0.2,
       tuft: [0xf8f4ec, 0xe0d4c4, 0x9a8a7a], bloom: [0xffffff, 0xe8a84a, 0xc83a2a], mote: { col: 0xffffff, rise: -0.007, drift: 0.35, n: 260, size: 0.07 }, hemi: [0xfff4e8, 0x4a4040, 1.1], rimC: 0xffe8d0, exp: 1.0, daeseol: true },
  77: { name: '소설 첫눈 오는 기와 골목', grass: 0xd0dae8, grass2: 0xb0bed2, sky: [0x6a7a9a, 0xd8e0ec], fog: 0xd0d8e4, key: 0xf4f4ff, fill: 0xb0c0e0, table: 0x2a2a34, edge: 0x6a7080, outer: 0xd8e0ea, tree: 0x3a5a4a, quick: 0xd0d8e4, rockT: 0x8a90a0,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0xf4f8ff, 0xd8e4f0, 0x8a9ab8], bloom: [0xffffff, 0xc8d8f0, 0xd83a3a], mote: { col: 0xffffff, rise: -0.006, drift: 0.3, n: 220, size: 0.06 }, hemi: [0xf4f8ff, 0x4a5060, 1.1], rimC: 0xe8f0ff, exp: 1.0, soseol: true },
  76: { name: '입동 김장하는 장독대', grass: 0xa8a078, grass2: 0x8c845e, sky: [0x8aa0b8, 0xe8ecf0], fog: 0xd8dce0, key: 0xfff4e8, fill: 0xc0c8d8, table: 0x2a2420, edge: 0x6a5a40, outer: 0x8a8460, tree: 0x6a5a3a, quick: 0xb0a888, rockT: 0x6a4a3a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x9a9060, 0x7a7048, 0xd83a3a], bloom: [0xd83a3a, 0x8ac85a, 0xf4f0e0], mote: { col: 0xffffff, rise: -0.001, drift: 0.2, n: 40, size: 0.04 }, hemi: [0xf4f4f8, 0x4a4038, 1.15], rimC: 0xfff0e0, exp: 1.03, ipdong: true },
  75: { name: '상강 서리 내린 국화 정원', grass: 0xa2b88e, grass2: 0x869e78, sky: [0x8ab8e8, 0xf4f8ff], fog: 0xe8f0f4, key: 0xfff8f0, fill: 0xc8d8f0, table: 0x2a2830, edge: 0x7a7a6a, outer: 0x9aa48a, tree: 0x8a4a2a, quick: 0xc0c8b0, rockT: 0x9aa0a8,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0xf8d84a, 0xf4f8ff, 0xa86ad8], bloom: [0xf8d84a, 0xffffff, 0xa86ad8], mote: { col: 0xf4fbff, rise: -0.002, drift: 0.2, n: 90, size: 0.04 }, hemi: [0xf4f8ff, 0x4a4a48, 1.15], rimC: 0xe8f4ff, exp: 1.04, sanggang: true },
  74: { name: '추석 보름달 강강술래 언덕', grass: 0xa0ac68, grass2: 0x84905a, sky: [0x1a2050, 0xd89a5a], fog: 0x4a4058, key: 0xfff0c8, fill: 0x9a90d0, table: 0x2a2420, edge: 0x6a6040, outer: 0x5a6a3a, tree: 0x3a5a2a, quick: 0x9a9a6a, rockT: 0x8a7a6a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8a9a4a, 0x6a7a3a, 0xf8d84a], bloom: [0xf8d84a, 0xffffff, 0xe88a3a], mote: { col: 0xfff4c0, rise: 0.003, drift: 0.2, n: 120, size: 0.05 }, hemi: [0xfff0d0, 0x3a3048, 1.15], rimC: 0xffe8a8, exp: 1.05, chuseok: true },
  73: { name: '백중 호미씻이 잔치 마당', grass: 0xb0b060, grass2: 0x90984a, sky: [0x5aa8f0, 0xfff4d8], fog: 0xf0ecd8, key: 0xfff0d0, fill: 0xd0d8e8, table: 0x3a3020, edge: 0x7a6a3a, outer: 0x98a058, tree: 0x4a7a2a, quick: 0xb8b878, rockT: 0x9a8a6a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8ab04a, 0x6a8a3a, 0xf8d84a], bloom: [0xd83a3a, 0xf8d84a, 0x3a6ad8], mote: { col: 0xfff8e0, rise: 0.004, drift: 0.3, n: 60, size: 0.05 }, hemi: [0xfff8e8, 0x5a5a30, 1.15], rimC: 0xfff0d0, exp: 1.02, baekjung: true },
  72: { name: '칠석 오작교 은하수 강', grass: 0x6a78a8, grass2: 0x525e8a, sky: [0x0a1030, 0x2a2a6a], fog: 0x1a2048, key: 0xe8e8ff, fill: 0x8a90e8, table: 0x1a1a30, edge: 0x4a5080, outer: 0x3a4478, tree: 0x2a4a5a, quick: 0x6a74a0, rockT: 0x7a80a0,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8a9ad8, 0xc8d0ff, 0x5a6aa8], bloom: [0xffffff, 0xc8d8ff, 0xf8e04a], mote: { col: 0xf0f4ff, rise: 0.003, drift: 0.2, n: 180, size: 0.05 }, hemi: [0xd8e0ff, 0x2a2a48, 1.25], rimC: 0xc8d8ff, exp: 1.1, chilseok: true },
  71: { name: '단오 그네 뛰는 창포 마을', grass: 0x9ab86a, grass2: 0x7a9a52, sky: [0x6ab0f0, 0xf0f8ff], fog: 0xe0ecf0, key: 0xfff4e0, fill: 0xb8d0e8, table: 0x2a3020, edge: 0x6a7a4a, outer: 0x88a860, tree: 0x3a7a3a, quick: 0xa8c078, rockT: 0x8a8a7a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x6ac85a, 0x3a8a4a, 0x8a4ad8], bloom: [0x8a4ad8, 0xe85a8a, 0xf8e04a], mote: { col: 0xffffff, rise: 0.004, drift: 0.3, n: 60, size: 0.06 }, hemi: [0xf4f8ff, 0x4a5a38, 1.15], rimC: 0xfff0e0, exp: 1.02, dano: true },
  70: { name: '봄비 내리는 모내기 논', grass: 0x8aa07a, grass2: 0x6a8460, sky: [0x7a8a9a, 0xc8d0d8], fog: 0xb8c4c8, key: 0xf0f4f0, fill: 0xa8b8c8, table: 0x2a3028, edge: 0x6a7a5a, outer: 0x7a9070, tree: 0x3a6a3a, quick: 0x9aa888, rockT: 0x8a8a7a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x6ac85a, 0x8ad86a, 0x4aa84a], bloom: [0xffffff, 0x8ad86a, 0xc8e8ff], mote: { col: 0xd8ecff, rise: -0.05, drift: 0.05, n: 160, size: 0.05 }, hemi: [0xe8f0f8, 0x4a5a48, 1.2], rimC: 0xe8f4ff, exp: 1.05, monae: true },
  69: { name: '정월 대보름 쥐불놀이 들판', grass: 0x8c805e, grass2: 0x6e6448, sky: [0x14183a, 0x3a3a6a], fog: 0x2a2a4a, key: 0xffe8c0, fill: 0x8a90d8, table: 0x2a2018, edge: 0x6a5030, outer: 0x7a6a4a, tree: 0x6a4a2a, quick: 0xa09068, rockT: 0x8a7a5a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0xd8c088, 0xc8a868, 0xa88a58], bloom: [0xffa040, 0xff7a2a, 0xfff0c0], mote: { col: 0xffa040, rise: 0.02, drift: 0.3, n: 90, size: 0.07 }, hemi: [0xd8d8ff, 0x2a2438, 1.0], rimC: 0xffc080, exp: 1.0, daeboreum: true },
  68: { name: '설날 연날리기 강둑', grass: 0xdcdcc8, grass2: 0xb4bc9c, sky: [0x5a9ae8, 0xe8f2ff], fog: 0xe4ecf6, key: 0xfff6e8, fill: 0xb8c8e8, table: 0x2a3440, edge: 0x7a8a9a, outer: 0xd4dcd0, tree: 0x2a5a3a, quick: 0xc8ccc0, rockT: 0x9aa4b4,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0xffffff, 0xe8eef6, 0xc8c4a0], bloom: [0xffffff, 0xd83a3a, 0x3a7ad8], mote: { col: 0xffffff, rise: -0.008, drift: 0.6, n: 90, size: 0.07 }, hemi: [0xf4f8ff, 0x6a7468, 1.15], rimC: 0xffffff, exp: 1.0, seollal: true },
  67: { name: '동지 팥죽 끓는 부엌', grass: 0xd8d0c4, grass2: 0xb8ac9c, sky: [0x1a2040, 0x4a4a78], fog: 0x3a3a5a, key: 0xffe0b8, fill: 0x7a80c8, table: 0x2a2220, edge: 0x6a5040, outer: 0x8a8090, tree: 0x6a4a2a, quick: 0xb0a898, rockT: 0x7a6a5a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.24,
       tuft: [0xffffff, 0xe8e4f0, 0xc8c0b8], bloom: [0xffffff, 0xff9a4a, 0x8a2a2a], mote: { col: 0xffffff, rise: -0.01, drift: 0.3, n: 120, size: 0.08 }, hemi: [0xffe8d0, 0x3a3448, 1.3], rimC: 0xffd8a8, exp: 1.12, dongji: true },
  66: { name: '눈 내리는 우체국 언덕', grass: 0xf0f4f8, grass2: 0xc8d4e4, sky: [0x8aa8d0, 0xf0f4fa], fog: 0xe8eef6, key: 0xfff8f0, fill: 0xb8c8e8, table: 0x2a3240, edge: 0x7a8aa0, outer: 0xdce4ee, tree: 0x2a5a3a, quick: 0xc8d4e0, rockT: 0x9aa4b4,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.24,
       tuft: [0xffffff, 0xe8eef6, 0xd0dcea], bloom: [0xffffff, 0xd83a3a, 0xf0c040], mote: { col: 0xffffff, rise: -0.012, drift: 0.4, n: 160, size: 0.09 }, hemi: [0xf4f8ff, 0x6a7488, 1.1], rimC: 0xffffff, exp: 0.98, snowpost: true },
  65: { name: '감나무 마을 까치밥', grass: 0xc8b47a, grass2: 0xb09a62, sky: [0x8ab8e8, 0xfff0dc], fog: 0xf0e4d4, key: 0xffeccc, fill: 0xb8c8e8, table: 0x3a2e22, edge: 0x8a6a42, outer: 0xb09a62, tree: 0xc8783a, quick: 0xb8a070, rockT: 0x8a6a4a,
       decor: ['sack', 'barrel', 'sack'], treeK: 0.26,
       tuft: [0xd8c088, 0xc8a060, 0xa89048], bloom: [0xf07a20, 0xffd080, 0xc8502a], mote: { col: 0xf0a050, rise: -0.004, drift: 0.5, n: 60, size: 0.08 }, hemi: [0xfff4e4, 0x6a5038, 1.1], rimC: 0xfff0d8, exp: 1.02, persimmon: true },
  64: { name: '가을 운동회 운동장', grass: 0xdcc494, grass2: 0xc8ac7c, sky: [0x5aa8f0, 0xf0f6ff], fog: 0xf0e8d8, key: 0xfff4e0, fill: 0xb0c8f0, table: 0x3a3226, edge: 0x9a8058, outer: 0xb8a070, tree: 0xf0c030, quick: 0xc8b080, rockT: 0x8a7a6a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.26,
       tuft: [0xe8dcc0, 0xb0c070, 0xd0c098], bloom: [0xff4a4a, 0x4a7aff, 0xffd040], mote: { col: 0xffd84a, rise: -0.005, drift: 0.6, n: 70, size: 0.08 }, hemi: [0xfff8ec, 0x6a5a3a, 1.1], rimC: 0xfff4e0, exp: 1.0, sportsday: true },
  63: { name: '여름밤 수박 원두막', grass: 0x6e9062, grass2: 0x587452, sky: [0x0c1434, 0x3a4a80], fog: 0x2a3a58, key: 0xe8eeff, fill: 0x7080d8, table: 0x1a1e2a, edge: 0x3a4a2e, outer: 0x4a6040, tree: 0x2a5a2e, quick: 0x6a7a4a, rockT: 0x8a7a5a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.26,
       tuft: [0x7aa05a, 0x8ab06a, 0x5a8a3a], bloom: [0xffffff, 0xfff0a0, 0xffe0e8], mote: { col: 0xd8ff7a, rise: 0.008, drift: 0.35, n: 80, size: 0.08, blink: true }, hemi: [0xc8d4ff, 0x3a4a3a, 1.28], rimC: 0xfff4c8, exp: 1.14, melonfield: true },
  62: { name: '벚꽃 흩날리는 강둑', grass: 0xb4d88e, grass2: 0x94c272, sky: [0x7ab8f0, 0xfff0f4], fog: 0xf4e8ee, key: 0xfff4f0, fill: 0xc0d0f0, table: 0x2e3a26, edge: 0x6a7a4a, outer: 0x9ac67a, tree: 0xffb8d0, quick: 0xa8c890, rockT: 0x8a8a80,
       decor: ['sack', 'barrel', 'sack'], treeK: 0.28,
       tuft: [0x9ac87a, 0xb0d88a, 0x86b468], bloom: [0xffffff, 0xffd8e4, 0xffb8d0], mote: { col: 0xffc8d8, rise: -0.006, drift: 0.7, n: 110, size: 0.09 }, hemi: [0xfff4f8, 0x5a6a4a, 1.12], rimC: 0xfff0f4, exp: 1.02, sakura: true },
  61: { name: '얼음 낚시 호수', grass: 0xd6ecf6, grass2: 0xaed0e6, sky: [0x7ab0e0, 0xeef6ff], fog: 0xe0eef8, key: 0xfffaf4, fill: 0x9ac4f0, table: 0x22303c, edge: 0x5a7a9a, outer: 0xd0e4f0, tree: 0x3a6a4a, quick: 0xa8c4dc, rockT: 0x8a98a8,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.25,
       tuft: [0xffffff, 0xe4f2fa, 0xc8e4f4], bloom: [0xffffff, 0xd8f0ff, 0xa8d8ff], mote: { col: 0xffffff, rise: -0.006, drift: 0.5, n: 90, size: 0.07 }, hemi: [0xf0f8ff, 0x4a6a8a, 1.12], rimC: 0xe8f8ff, exp: 1.0, icefish: true },
  60: { name: '눈썰매 타는 언덕', grass: 0xeef3f8, grass2: 0xbccbe0, sky: [0x8ab8e8, 0xf4f8ff], fog: 0xe8f0f8, key: 0xfffaf4, fill: 0xa8c8f0, table: 0x2a3440, edge: 0x6a7a8a, outer: 0xdce6f0, tree: 0x3a6a4a, quick: 0xb8c8d8, rockT: 0x8a9098,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.3,
       tuft: [0xffffff, 0xeef4fa, 0xdce8f4], bloom: [0xffffff, 0xe8f4ff, 0xc8e0ff], mote: { col: 0xffffff, rise: -0.01, drift: 0.3, n: 110, size: 0.08 }, hemi: [0xf4f8ff, 0x5a6a7a, 1.1], rimC: 0xf0f8ff, exp: 0.98, sledhill: true },
  59: { name: '고추잠자리 단풍 들판', grass: 0xd8c47a, grass2: 0xc0a862, sky: [0x6aa8e8, 0xfff0d8], fog: 0xf4e4cc, key: 0xfff0d8, fill: 0xa8c0e0, table: 0x3a2a1e, edge: 0x7a4a2a, outer: 0xb89a5a, tree: 0xd8503a, quick: 0xb8a070, rockT: 0x8a7a6a,
       decor: ['sack', 'barrel', 'sack'], treeK: 0.3,
       tuft: [0xc8a85a, 0xd8b86a, 0xa88a4a], bloom: [0xffffff, 0xffd8a0, 0xf0a060], mote: { col: 0xe8703a, rise: -0.004, drift: 0.5, n: 70, size: 0.1 }, hemi: [0xfff4e8, 0x6a4a3a, 1.12], rimC: 0xfff0d0, exp: 1.02, maple: true },
  58: { name: '계단식 녹차 밭', grass: 0xb4d478, grass2: 0x98bc5e, sky: [0x7ab8e8, 0xf0f8e8], fog: 0xe4f0dc, key: 0xfffaec, fill: 0xa8cce0, table: 0x3a2e1e, edge: 0x7a5a3a, outer: 0x8ab05a, tree: 0x3a8a3a, quick: 0x9ab870, rockT: 0x8a7a62,
       decor: ['sack', 'barrel', 'sack'], treeK: 0.3,
       tuft: [0x8ab85a, 0x9ac868, 0x6a9a44], bloom: [0xffffff, 0xf0f8c0, 0xc8e898], mote: { col: 0xf4fff0, rise: 0.004, drift: 0.35, n: 60, size: 0.1 }, hemi: [0xf8fff0, 0x5a6a3a, 1.12], rimC: 0xf8ffe0, exp: 1.02, teafield: true },
  57: { name: '대숲 바람 소리 길', grass: 0x8aa868, grass2: 0x74925a, sky: [0x6aa8d8, 0xe8f4e0], fog: 0xdcecd4, key: 0xfff8e8, fill: 0x9ac0d8, table: 0x2a3a24, edge: 0x5a7a4a, outer: 0x7a9a5a, tree: 0x5a9a4a, quick: 0x8aa070, rockT: 0x6a9a4a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.3,
       tuft: [0x7a9a5a, 0x8aaa66, 0x6a8a4a], bloom: [0xffffff, 0xd8f0a0, 0xa8d878], mote: { col: 0xc8e890, rise: 0.0, drift: 0.9, n: 80, size: 0.09 }, hemi: [0xf4fbec, 0x4a6a3a, 1.12], rimC: 0xf0ffd8, exp: 1.0, bamboo: true },
  56: { name: '비눗방울 빨래터', grass: 0xc8ccb0, grass2: 0xaab092, sky: [0x6ab8f0, 0xf4faff], fog: 0xeef6fa, key: 0xfffaf2, fill: 0xa8d0f0, table: 0x2a3a34, edge: 0x6a7a5a, outer: 0x9ab47a, tree: 0x4a8a4a, quick: 0xa8b888, rockT: 0x9aa098,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8ab868, 0x9ac878, 0x7aa858], bloom: [0xffffff, 0xffe070, 0xa8d8ff], mote: { col: 0xe8f8ff, rise: 0.03, drift: 0.3, n: 60, size: 0.1 }, hemi: [0xf8fcff, 0x6a7a5a, 1.15], rimC: 0xffffff, exp: 1.04, laundry: true },
  55: { name: '연꽃 징검다리 연못', grass: 0x86b896, grass2: 0x62967c, sky: [0x7ab8e0, 0xeef6f0], fog: 0xe0eee8, key: 0xfff8f0, fill: 0x9ac8e8, table: 0x2a3a34, edge: 0x5a7a6a, outer: 0x7aa88a, tree: 0x4a8a5a, quick: 0x8ab090, rockT: 0x8a9490,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x6aa878, 0x7ab888, 0x5a9868], bloom: [0xffb0d0, 0xffffff, 0xffe070], mote: { col: 0xffffff, rise: 0.01, drift: 0.2, n: 50, size: 0.07 }, hemi: [0xf4fbf8, 0x5a7a6a, 1.15], rimC: 0xffffff, exp: 1.02, pond: true },
  54: { name: '팽이 도는 장날 마당', grass: 0xdcc890, grass2: 0xc4ae74, sky: [0x58a8f0, 0xf4f0e0], fog: 0xeef0e0, key: 0xfff6e4, fill: 0xa8c8f0, table: 0x3a2a1e, edge: 0x7a6a4a, outer: 0x98a86a, tree: 0x4a8a4a, quick: 0xa8a070, rockT: 0xa8805a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8ab060, 0x9ac068, 0x7aa058], bloom: [0xff5a5a, 0xffe070, 0x5a9aff], mote: { col: 0xffe8a0, rise: 0.01, drift: 0.35, n: 50, size: 0.08 }, hemi: [0xfff8ec, 0x6a7a4a, 1.15], rimC: 0xfff0c0, exp: 1.02, market: true },
  53: { name: '도자기 가마 마을', grass: 0xc8a676, grass2: 0xb08c5e, sky: [0x6aa8e0, 0xfbe6c8], fog: 0xf4e2c8, key: 0xfff0dc, fill: 0xa8c0e8, table: 0x3a2a1e, edge: 0x8a6a4a, outer: 0xa88a62, tree: 0x5a8a4a, quick: 0xb89a70, rockT: 0xa8704a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8aa860, 0x9ab868, 0x7a9858], bloom: [0xffffff, 0xffc890, 0xe8784a], mote: { col: 0xffb070, rise: 0.03, drift: 0.25, n: 60, size: 0.08 }, hemi: [0xfff4e4, 0x7a5a3a, 1.15], rimC: 0xffe0b0, exp: 1.02, pottery: true },
  52: { name: '구름 양털 목장', grass: 0x9ccf78, grass2: 0x80b864, sky: [0x5ab0f0, 0xf0f8ff], fog: 0xe4f2ff, key: 0xfffaf0, fill: 0x9ac8f0, table: 0x2a3a2a, edge: 0x6a8a5a, outer: 0x8ab870, tree: 0x4a8a4a, quick: 0x9aba80, rockT: 0xc8a860,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.25,
       tuft: [0x7ab85a, 0x8ac86a, 0x6aa84a], bloom: [0xffffff, 0xfff07a, 0xffc8e0], mote: { col: 0xffffff, rise: 0.008, drift: 0.4, n: 70, size: 0.09 }, hemi: [0xf4fbff, 0x6a8a5a, 1.15], rimC: 0xffffff, exp: 1.02, pasture: true },
  51: { name: '달토끼 떡방아 언덕', grass: 0x7e9468, grass2: 0x667c56, sky: [0x0a1030, 0x34407a], fog: 0x2a3456, key: 0xe4ecff, fill: 0x6a7ad8, table: 0x1a1e2a, edge: 0x3a4a3a, outer: 0x4a5a44, tree: 0x2a4a3a, quick: 0x6a7a5a, rockT: 0x7a7a84,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.25,
       tuft: [0x7a9a5a, 0x8aa86a, 0xc8c8a0], bloom: [0xffffff, 0xfff0c0, 0xffc8d8], mote: { col: 0xfff4b0, rise: 0.012, drift: 0.25, n: 70, size: 0.07, blink: true }, hemi: [0xc8d4ff, 0x3a3a4a, 1.25], rimC: 0xfff4c8, exp: 1.12, moonhill: true },
  50: { name: '모래성 바닷가', grass: 0xe8d4a0, grass2: 0xd2b984, sky: [0x3a9ae8, 0xe8f6ff], fog: 0xd8ecf4, key: 0xfff8e8, fill: 0x8ac0e8, table: 0x2a3a4a, edge: 0xb89a68, outer: 0xc8b080, tree: 0x3a8a4a, quick: 0xc8b48a, rockT: 0x9a8a7a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.25,
       tuft: [0xe8d4a0], bloom: [0xffb0c0, 0xffffff, 0xffd8a8], mote: { col: 0xffffff, rise: 0.01, drift: 0.3, n: 90, size: 0.06, blink: true }, hemi: [0xf4fbff, 0x8a7a5a, 1.1], rimC: 0xfff4d8, exp: 1.02, beach: true, noTuft: true },
  49: { name: '김 오르는 온천 골짜기', grass: 0x8a9a88, grass2: 0x6e7e72, sky: [0x5a7a98, 0xdce8f0], fog: 0xc8d8e0, key: 0xfff4e8, fill: 0x8ab0d8, table: 0x222a2a, edge: 0x4a5a5a, outer: 0x5e6e6a, tree: 0x3a5a4a, quick: 0x7a8a88, rockT: 0x8a8e90,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.3,
       tuft: [0xf4f8fc, 0xe4ecf2, 0xd4dee6], bloom: [0xff4a5a, 0xff7a8a, 0xffffff], mote: { col: 0xffffff, rise: 0.02, drift: 0.6, n: 120, size: 0.1 }, hemi: [0xf4f8ff, 0x4a5a5a, 1.05], rimC: 0xe8f4ff, exp: 1.0, onsen: true },
  48: { name: '태엽 장난감 병정의 다락', grass: 0xc89a68, grass2: 0xa87a4a, sky: [0x2a1e18, 0x8a6a4a], fog: 0x5a4434, key: 0xffe0b0, fill: 0x8a9ad8, table: 0x2a1a10, edge: 0x6a4a2a, outer: 0x7a5a3a, tree: 0x8a6a4a, quick: 0x9a7a5a, rockT: 0xa8885a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.2,
       tuft: [0xb89060, 0x9a7448, 0xd8b080], bloom: [0xff4a4a, 0x4a8aff, 0xffd040], mote: { col: 0xfff0d0, rise: 0.01, drift: 0.05, n: 160, size: 0.07, blink: true }, hemi: [0xffe8c8, 0x3a2a1a, 0.95], rimC: 0xffd8a0, exp: 1.0, toy: true, noTuft: true },
  47: { name: '꿀벌 왕국의 벌집 성', grass: 0xf0c868, grass2: 0xd89a3a, sky: [0xffe0a0, 0x8ac8ff], fog: 0xffe8c0, key: 0xfff4d8, fill: 0xc8d8ff, table: 0x3a2a14, edge: 0x8a6a2a, outer: 0xb8903a, tree: 0x6a9a3a, quick: 0xb89a5a, rockT: 0xe8b848,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0x8ac850, 0xa8d860, 0xffe080], bloom: [0xffffff, 0xff8ab8, 0xffd040], mote: { col: 0xffe060, rise: 0.02, drift: 0.14, n: 130, size: 0.08, blink: true }, hemi: [0xfff4d8, 0x5a4a2a, 1.05], rimC: 0xffe0a0, exp: 1.0, bee: true },
  46: { name: '별사탕 과자 공장', grass: 0xf0b0cc, grass2: 0xa8dcc8, sky: [0xffb8e0, 0xb8e8ff], fog: 0xf8d8ec, key: 0xfff4f8, fill: 0xc8d8ff, table: 0x4a2a3a, edge: 0xa85a7a, outer: 0xe0a8c4, tree: 0xff8ab8, quick: 0xc8a0b0, rockT: 0xf0d0e0,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.22,
       tuft: [0xff8ab8, 0x8ad8c8, 0xfff0a0], bloom: [0xff4a8a, 0x6ac8ff, 0xffd040], mote: { col: 0xffffff, rise: -0.02, drift: 0.1, n: 140, size: 0.09, blink: true }, hemi: [0xfff4fa, 0x6a4a5a, 1.05], rimC: 0xffd8f0, exp: 1.0, candy: true },
  45: { name: '잠든 용의 보물 창고', grass: 0x8a6a4a, grass2: 0x6e543c, sky: [0x1a1014, 0x6a3a1a], fog: 0x3a2418, key: 0xffd8a0, fill: 0xd88a4a, table: 0x1a1210, edge: 0x5a3a2a, outer: 0x4a3222, tree: 0x5a4a3a, quick: 0x8a6a5a, rockT: 0x8a7464,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0,
       tuft: [0xc89a4a, 0xa87a3a, 0xe8c070], bloom: [0xffd040, 0xd8384a, 0x6a8aff], mote: { col: 0xffd890, rise: 0.05, drift: 0.06, n: 120, size: 0.08, blink: true }, hemi: [0xffe0b0, 0x2a1810, 0.95], rimC: 0xffc880, exp: 1.0, hoard: true },
  44: { name: '꽃잎 열기구 하늘길', grass: 0xeec0cc, grass2: 0xc8909e, sky: [0x7aa8e8, 0xffd8e8], fog: 0xf0d0e0, key: 0xfff0f4, fill: 0xb8c8ff, table: 0x3a2a34, edge: 0x8a5a6a, outer: 0xb88898, tree: 0xc87a9a, quick: 0xb89a9a, rockT: 0xd8c0c8,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.1,
       tuft: [0xf0c0d0, 0xe8a8bc, 0xffffff], bloom: [0xff8ab8, 0xffd040, 0xffffff], mote: { col: 0xffb8d0, rise: -0.03, drift: 0.18, n: 160, size: 0.11 }, hemi: [0xfff0f8, 0x6a4a5a, 1.05], rimC: 0xffd8e8, exp: 1.0, balloonsky: true },
  43: { name: '노을 진 거인 놀이터', grass: 0xd8b07a, grass2: 0xc89a68, sky: [0x5a3a6a, 0xffa860], fog: 0xe8a878, key: 0xffd8a8, fill: 0xa88ad8, table: 0x2a1a1a, edge: 0x7a4a3a, outer: 0x8a5a44, tree: 0x6a7a3a, quick: 0x9a7a5a, rockT: 0xa88a7a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.12,
       tuft: [0xc8a070, 0xb8905a, 0xe8c890], bloom: [0xff7a4a, 0x4ab8ff, 0xffd040], mote: { col: 0xffd8a0, rise: 0.03, drift: 0.1, n: 100, size: 0.08 }, hemi: [0xffe0c0, 0x3a2a3a, 1.0], rimC: 0xffc890, exp: 1.0, playground: true },
  42: { name: '비 내리는 우산 숲', grass: 0x5e8a6a, grass2: 0x4a7458, sky: [0x3a4a5a, 0x9ab0b8], fog: 0x7a8c94, key: 0xe8f0f4, fill: 0x8ab0d8, table: 0x1a2420, edge: 0x3a4a44, outer: 0x3e5a48, tree: 0x3a6a4a, quick: 0x6a7a6a, rockT: 0x7a8a84,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0.35,
       tuft: [0x6a9a6a, 0x4a7a5a, 0x8ab87a], bloom: [0x8ad8ff, 0xffd040, 0xff8ab8], mote: { col: 0xc8e8ff, rise: -0.02, drift: 0.05, n: 90, size: 0.07 }, hemi: [0xd8e8f0, 0x2a3a34, 1.0], rimC: 0xc8e8ff, exp: 0.95, umbrella: true },
  41: { name: '별빛 서커스 천막', grass: 0xc88a8a, grass2: 0x9a5a72, sky: [0x0a0a2a, 0x4a2058], fog: 0x2a1a3a, key: 0xfff0e0, fill: 0xb88aff, table: 0x1a1020, edge: 0x5a2a4a, outer: 0x4a2a4a, tree: 0x4a5a6a, quick: 0x8a6a6a, rockT: 0x9a8a9a,
       decor: ['barrel', 'sack', 'barrel'], treeK: 0,
       tuft: [0xd89aa0, 0xb87a8a, 0xe8b8b8], bloom: [0xffd040, 0xff8ab8, 0x8ad8ff], mote: { col: 0xfff0b0, rise: 0.04, drift: 0.12, n: 140, size: 0.1, blink: true }, hemi: [0xffe8f0, 0x2a1a3a, 0.95], rimC: 0xffd8f0, exp: 0.95, circus: true },
  40: { name: '빛바랜 오르골 마을', grass: 0xc8aab4, grass2: 0xa88c9c, sky: [0x5a5a9a, 0xffd8c0], fog: 0xd8c8d8, key: 0xfff0e0, fill: 0xc8a8ff, table: 0x1e1622, edge: 0x6a4a5a, outer: 0x7a5a6a, tree: 0x6a8a6a, quick: 0x8a7a7a, rockT: 0xb0a0a8,
       decor: ['barrel', 'sack', 'rock_single_A'], treeK: 0.08,
       tuft: [0x9a8a90, 0xb8a0a8, 0x8a7a80], bloom: [0xffd8e8, 0xfff4c0, 0xd8c8ff], mote: { col: 0xffe8c0, rise: 0.05, drift: 0.14, n: 100, size: 0.09, blink: true }, hemi: [0xfff0f4, 0x4a3a4a, 1.05], rimC: 0xffe0f0, exp: 0.98, orgel: true },
  39: { name: '잠든 거인의 정원', grass: 0x86ac5a, grass2: 0x6a9448, sky: [0x7ab8e8, 0xfff0d0], fog: 0xdce8c8, key: 0xfff4e0, fill: 0xa8d0ff, table: 0x1a1e14, edge: 0x4a5a34, outer: 0x5a7038, tree: 0x4a7a3a, quick: 0x8a7a5a, rockT: 0x9a9a88,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0.22,
       tuft: [0x6aa04a, 0x8ab85a, 0x5a8a3a], bloom: [0xffffff, 0xffe070, 0xffb8d0], mote: { col: 0xfff4b0, rise: 0.08, drift: 0.16, n: 110, size: 0.09 }, hemi: [0xfff8e8, 0x4a5a34, 1.1], rimC: 0xf4ffd0, exp: 1.0, giant: true },
  38: { name: '거꾸로 흐르는 폭포', grass: 0x5aa05a, grass2: 0x3a8070, sky: [0x4a98d0, 0xe4f6ff], fog: 0xc0dce8, key: 0xf4fbff, fill: 0x8ad0ff, table: 0x14222a, edge: 0x2e5a4e, outer: 0x2e5a5e, tree: 0x3a6a4a, quick: 0x7a8a7a, rockT: 0x8a9aa0,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0x6a9a6a, 0x8ab87a, 0x5a8a5a], bloom: [0xffffff, 0xb8e8ff, 0xffd8e8], mote: { col: 0xe8f8ff, rise: 0.35, drift: 0.1, n: 120, size: 0.1 }, hemi: [0xf0faff, 0x3a5a5a, 1.1], rimC: 0xd8f4ff, exp: 1.02, upfall: true },
  37: { name: '별빛 사막 기차', grass: 0x9a86a8, grass2: 0x76648a, sky: [0x080a26, 0x4a3060], fog: 0x2e2448, key: 0xfff0d8, fill: 0x8a8aff, table: 0x140e1a, edge: 0x6a5040, outer: 0x6a5244, tree: 0x4a6a4a, quick: 0x8a7050, rockT: 0x9a8070,
       decor: ['tent', 'sack', 'rock_single_A'], treeK: 0,
       tuft: [0xb8a0c8, 0xc8b0d8, 0x9a86b0], bloom: [0xffe08a, 0xb8a8ff, 0xffffff], mote: { col: 0xfff0b0, rise: 0.03, drift: 0.5, n: 110, size: 0.1, blink: true }, hemi: [0xe8e0ff, 0x2a2030, 0.95], rimC: 0xffd890, exp: 1.0, desertrail: true },
  36: { name: '산호 등대 해구', grass: 0x5a8c86, grass2: 0x3e6a74, sky: [0x06203a, 0x1e7a98], fog: 0x15506a, key: 0xd8f4ff, fill: 0x6ad8ff, table: 0x0a1a24, edge: 0x3a5a6a, outer: 0x2a4a5a, tree: 0x3a6a6a, quick: 0x7a8a8a, rockT: 0x8a9aa8,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0xff8a8a, 0x5ab8a8, 0xffb08a], bloom: [0xff8ab0, 0xffd0a0, 0x8af0ff], mote: { col: 0xd8f8ff, rise: 0.28, drift: 0.12, n: 120, size: 0.1 }, hemi: [0xc8f0ff, 0x0a2a3a, 0.95], rimC: 0x8af0ff, exp: 0.96, coral: true },
  35: { name: '구름 정원의 시계', grass: 0x92bc7c, grass2: 0x7aa46a, sky: [0x5a9ae8, 0xf8f0e4], fog: 0xe8ecf4, key: 0xfff0d8, fill: 0x9ac0f0, table: 0x000000, edge: 0x5a6a4a, outer: 0xffffff, tree: 0xf4f8ff, quick: 0x9a9a7a, rockT: 0xc8b88a,
       decor: ['windmill_yellow', 'building_home_A_blue', 'flag_blue'], treeK: 0,
       tuft: [0x8ac070, 0xa8d88a, 0x76aa60], bloom: [0xffe08a, 0xffffff, 0xffb8c8, 0xc8e8ff], mote: { col: 0xfff0c0, rise: 0.05, drift: 0.5, n: 90, size: 0.12 }, hemi: [0xfff8ec, 0x7a90b8, 1.2], rimC: 0xfff0c8, exp: 1.04, sky8: true, cloudgarden: true },
  28: { name: '등불 축제 거리', grass: 0x8a786c, grass2: 0x74645a, sky: [0x140a28, 0x7a3a5a], fog: 0x4a2a44, key: 0xffe2c4, fill: 0xff8a5a, table: 0x1e1418, edge: 0x4a3430, outer: 0x3e2e2c, tree: 0x5a3a3a, quick: 0x6a5a50, rockT: 0x7a6a64,
       decor: ['rock_single_E', 'barrel', 'rock_single_A'], treeK: 0,
       tuft: [0x6a5a50, 0x8a7a6a, 0x5a4a44], bloom: [0xff6a3a, 0xffd060, 0xff8ab0, 0xfff0c0], mote: { col: 0xffb060, rise: 0.25, drift: 0.15, n: 110, size: 0.1, blink: true }, hemi: [0xffe0d0, 0x2a1a2a, 1.0], rimC: 0xffb070, exp: 1.04, fest: true },
  27: { name: '노래하는 동굴', grass: 0x5e7a88, grass2: 0x4c6876, sky: [0x061620, 0x2a6a7a], fog: 0x24505e, key: 0xd8f4ff, fill: 0x5ab4e8, table: 0x0e161c, edge: 0x2e3e4c, outer: 0x2a3a46, tree: 0x3a5a6a, quick: 0x4a5a66, rockT: 0x6a7a88,
       decor: ['rock_single_E', 'rock_single_A', 'barrel'], treeK: 0,
       tuft: [0x4a7a8a, 0x5a8a9a, 0x3a6a7a], bloom: [0x8ad8ff, 0xc8f0ff, 0xb8a8ff, 0xffffff], mote: { col: 0x9ae4ff, rise: 0.18, drift: 0.12, n: 110, size: 0.1, blink: true }, hemi: [0xc8ecff, 0x1a2a34, 1.0], rimC: 0x8ad8ff, exp: 1.02, cave: true },
  26: { name: '별이 자라는 들판', grass: 0x6a8a52, grass2: 0x55744a, sky: [0x1a2452, 0x7a6a9a], fog: 0x46507a, key: 0xdfe4ff, fill: 0x7a8ad8, table: 0x1e2418, edge: 0x3a4a2e, outer: 0x4a6038, tree: 0x3a5a3a, quick: 0x7a6a4a, rockT: 0x6a6a72,
       decor: ['building_windmill_yellow', 'building_home_A_red', 'building_well_blue', 'barrel'], treeK: 0.16,
       tuft: [0x7aa05a, 0x8ab868, 0x5a8a4a], bloom: [0xffe070, 0xfff4b0, 0xbfd8ff, 0xffd0e8], mote: { col: 0xfff0a0, rise: 0.12, drift: 0.5, n: 110, size: 0.11 }, hemi: [0xd8e0ff, 0x3a4a3a, 1.05], rimC: 0xffe8a0, exp: 1.02, sprout: true },
  25: { name: '시간이 멈춘 성', grass: 0xa49686, grass2: 0x8a7e72, sky: [0x3a2e52, 0xe8c8a8], fog: 0xb8a8a0, key: 0xffe8c8, fill: 0x9a88c8, table: 0x2a2026, edge: 0x4a3e3a, outer: 0x5e524c, tree: 0x5a4a4a, quick: 0x8a7e72, rockT: 0x7a6e6a,
       decor: ['building_tower_A_red', 'building_castle_blue', 'flag_red', 'building_destroyed'], treeK: 0,
       tuft: [0x8a8070, 0x9a9080, 0x6a6a5a], bloom: [0xe8c060, 0xd8b0e8, 0xf4ecd8], mote: { col: 0xf4e0b0, rise: 0.0, drift: 0.05, n: 90, size: 0.09 }, hemi: [0xf0e0d0, 0x4a3e52, 1.05], rimC: 0xd8b0ff, exp: 1.0, castle: true },
  24: { name: '구름 고래 등', grass: 0x86a6d6, grass2: 0x7090c4, sky: [0x5a9ae8, 0xf4f0ff], fog: 0xd8e4f8, key: 0xfff8f0, fill: 0x9ab8f0, table: 0x000000, edge: 0x4a5e7a, outer: 0xffffff, tree: 0xf4f8ff, quick: 0x8a9ab0, rockT: 0x9aa8bc,
       decor: ['windmill_yellow', 'building_home_A_blue', 'flag_blue'], treeK: 0,
       tuft: [0xe8f0ff, 0xd8e4f4, 0xffffff], bloom: [0xbfe0ff, 0xffffff, 0xf8d8e8, 0x9fd8ff], mote: { col: 0xffffff, rise: 0.06, drift: 0.7, n: 80, size: 0.14 }, hemi: [0xf8fbff, 0x6a80a8, 1.2], rimC: 0xfff0e0, exp: 1.04, sky8: true, whale: true },
  23: { name: '얼음 기차역', grass: 0xa4b8ca, grass2: 0x8298b0, sky: [0x5a7aa8, 0xe4eefa], fog: 0xc8d6e4, key: 0xf4f8ff, fill: 0x8aa8e0, table: 0x1e2630, edge: 0x5a6a7a, outer: 0x7a90a4, tree: 0x4a6a6a, quick: 0x8a9aa8, rockT: 0x8a98a8,
       decor: ['building_home_A_blue', 'building_tower_A_blue', 'flag_blue', 'building_home_A_red'], treeK: 0.2,
       tuft: [0xe8f0f8, 0xd8e4ee, 0xf4f8ff], bloom: [0xcfe8ff, 0xffffff, 0x9fd0ff, 0xe8b840], mote: { col: 0xffffff, rise: 0.02, drift: 0.9, n: 110, size: 0.13 }, hemi: [0xf4f8ff, 0x6a7a90, 1.15], rimC: 0xd8ecff, exp: 1.02, rail: true },
  22: { name: '종이 바람 마을', grass: 0xc4a982, grass2: 0xa88e68, sky: [0x6aa8e0, 0xfff0e0], fog: 0xe8dcc8, key: 0xfff4e4, fill: 0x9ab8e8, table: 0x4a3428, edge: 0x8a6a4a, outer: 0x8a6a4c, tree: 0xd8603a, quick: 0xa89070, rockT: 0x9a9088,
       decor: ['building_home_A_red', 'windmill_yellow', 'flag_red', 'building_home_A_yellow'], treeK: 0.2,
       tuft: [0xc8b890, 0xb8a880, 0xd8c8a0], bloom: [0xd84a4a, 0xfff4e8, 0xffd060, 0x4a7ad8], mote: { col: 0xfff4e8, rise: 0.05, drift: 0.6, n: 70, size: 0.12 }, hemi: [0xfff8f0, 0x8a7a6a, 1.15], rimC: 0xffe0c0, exp: 1.04, paper: true },
  11: { name: '거울 숲', grass: 0x84b29e, grass2: 0x74a490, sky: [0x2a2a5a, 0xd8c8f0], fog: 0xc8c0e8, key: 0xf4f0ff, fill: 0x9a8ae0, table: 0x1c1a2a, edge: 0xe8e4f4, outer: 0x6a6a90, tree: 0x9ab8c8, quick: 0x7a8a8a,
       decor: ['building_church_red', 'building_tower_A_red', 'flag_blue', 'building_home_A_blue', 'building_well_blue'], treeK: 0.22,
       tuft: [0x9ab8b0, 0xb8d0c8], bloom: [0xd8c8ff, 0xffffff, 0x9fe8ff], mote: { col: 0xe8e0ff, rise: 0.12, drift: 0.25, n: 90, size: 0.1, blink: true }, hemi: [0xf0ecff, 0x5a5a80, 1.2], rimC: 0xd8c8ff, exp: 1.05, glass: true },
  16: { name: '잠든 별의 바다', grass: 0x46557e, grass2: 0x3c4a72, sky: [0x060a24, 0x2a3a7a], fog: 0x1e2a58, key: 0xd8e4ff, fill: 0x5a7ae8, table: 0x0e1428, edge: 0x34446c, outer: 0x14204a, tree: 0x6a4a9a, quick: 0x8a8070,
       decor: ['building_watermill_green', 'building_tower_A_blue', 'flag_blue'], treeK: 0.04,
       tuft: [0x2a6a7a, 0x3a7a8a], bloom: [0xfff0a0, 0x9fe0ff, 0xffc8e8], mote: { col: 0xfff0b0, rise: 0.08, drift: 0.2, n: 110, size: 0.1, blink: true }, hemi: [0xd8e0ff, 0x1a2448, 1.15], rimC: 0x9fc8ff, exp: 1.06, harbor: true, dreamsea: true },
  15: { name: '별의 시계탑', grass: 0x9aa0b8, grass2: 0x8a90aa, sky: [0x0a0c2a, 0x3a3a7a], fog: 0x2a2c58, key: 0xe8e0ff, fill: 0x7a6ad8, table: 0x1a1428, edge: 0xc8b8a0, outer: 0x3a3a5a, tree: 0x5a6a8a, quick: 0x7a7a8a,
       decor: ['building_tower_A_blue', 'building_church_blue', 'flag_blue', 'building_castle_blue'], treeK: 0,
       tuft: [0x8a90a8, 0xa8aec4], bloom: [0xd8c8ff, 0xffe8a0, 0x9fd8ff], mote: { col: 0xd8c8ff, rise: 0.06, drift: 0.15, n: 100, size: 0.1, blink: true }, hemi: [0xe8e4ff, 0x2a2850, 1.1], rimC: 0xb8a0ff, exp: 1.05, clock: true },
  14: { name: '구름 위 도서관', grass: 0xb8c8b0, grass2: 0xa8bca4, sky: [0x5a7ad8, 0xf0e4f4], fog: 0xd8e0f4, key: 0xfff0dc, fill: 0x8aa8f0, table: 0x2a2030, edge: 0xe8dcc8, outer: 0x8a9ab8, tree: 0x7a5a44, quick: 0x9a8a70,
       decor: ['building_tower_A_blue', 'building_church_blue', 'flag_blue'], treeK: 0.1,
       tuft: [0xa8c0a0, 0xc8d8c0], bloom: [0x9fd8ff, 0xfff4d8, 0xffc8e0], mote: { col: 0xfff4d8, rise: 0.1, drift: 0.4, n: 90, size: 0.11, blink: true }, hemi: [0xfff8ee, 0x7a88b8, 1.25], rimC: 0xbfe0ff, exp: 1.05, sky8: true, library: true },
  13: { name: '새벽의 문', grass: 0x9ab890, grass2: 0x8aac82, sky: [0x3a3a7a, 0xffc8a0], fog: 0xd8b8c8, key: 0xffe0c0, fill: 0x8a8ad8, table: 0x1e1a2a, edge: 0xe8dcd0, outer: 0x5a5a7a, tree: 0x6a9a7a, quick: 0x7a8a6a,
       decor: ['building_church_red', 'building_castle_blue', 'flag_blue', 'building_windmill_yellow', 'building_home_A_blue'], treeK: 0.2,
       tuft: [0x7fa880, 0x9ac098], bloom: [0xffd27a, 0xffffff, 0xffa8c8], mote: { col: 0xffe8b0, rise: 0.08, drift: 0.3, n: 90, size: 0.12, blink: true }, hemi: [0xffe8d8, 0x4a4a78, 1.15], rimC: 0xffb890, exp: 1.04 },
  12: { name: '잿빛 왕좌', grass: 0x7c6e68, grass2: 0x6e605a, sky: [0x24141a, 0xd8885a], fog: 0x7a5048, key: 0xffdcc0, fill: 0xb8603a, table: 0x1a1214, edge: 0x6a5850, outer: 0x3e3230, tree: 0x5a4a42, quick: 0x6a5a50,
       decor: ['building_destroyed', 'building_castle_blue', 'flag_red', 'building_tower_A_red', 'barrel'], treeK: 0.12,
       tuft: [0x6a625c, 0x8a7e74], bloom: [0xff7a2a, 0xffb040, 0x3a3030], mote: { col: 0xffa050, rise: 0.4, drift: 0.25, n: 110, size: 0.11, blink: true }, hemi: [0xffe0cc, 0x3a2420, 1.1], rimC: 0xff8a4a, exp: 1.04, ashen: true },
  10: { name: '별바다 항구', grass: 0x8fae9a, grass2: 0x7f9e8c, sky: [0x080c28, 0x3a4c8e], fog: 0x26345e, key: 0xdfe6ff, fill: 0x5a7ad8, table: 0x121828, edge: 0xc8d4ec, outer: 0x1a2848, tree: 0x4a7a6a, quick: 0x5a6a5a,
       decor: ['building_watermill_green', 'building_tower_A_red', 'barrel', 'crate_A_big', 'flag_blue'], treeK: 0.06,
       tuft: [0x6a9a80, 0x7fae90], bloom: [0xbfe0ff, 0xfff0a0, 0xffffff], mote: { col: 0xcfe4ff, rise: 0.05, drift: 0.3, n: 90, size: 0.11, blink: true }, hemi: [0xd8e4ff, 0x2a3a5a, 1.2], rimC: 0x9fc8ff, exp: 1.06, harbor: true },
  9: { name: '시간의 사막', grass: 0xe8c890, grass2: 0xd8b47a, sky: [0x2a2050, 0xf0b070], fog: 0xe8b88a, key: 0xffe0a8, fill: 0x9a7ad8, table: 0x2a1c14, edge: 0xf0dcb8, outer: 0xc8a068, tree: 0x8a9a4a, quick: 0x9a7040,
       decor: ['tent', 'building_destroyed', 'building_tower_A_red', 'sack', 'flag_red'], treeK: 0.05,
       tuft: [0xc8a860, 0xd8b870], bloom: [0xf0c040, 0xff8a5a, 0xfff0c0], mote: { col: 0xffe0a0, rise: 0.08, drift: 0.7, n: 80, size: 0.1, blink: true }, hemi: [0xfff0d8, 0x7a5a50, 1.15], rimC: 0xffc070, exp: 1.04 },
  4: { name: '별의 첨탑', grass: 0xa8b2cf, grass2: 0x949dbf, sky: [0x150f30, 0x6a5aa8], fog: 0x6a6098, key: 0xece4ff, fill: 0x8a6ad8, table: 0x120e1c, edge: 0xd8d0f0, outer: 0x2e2a52, tree: 0x6a7ab0, quick: 0x4a4a6a,
       decor: ['building_tower_A_red', 'building_castle_blue', 'flag_blue', 'building_church_red', 'building_destroyed'], treeK: 0.12,
       tuft: [0x8a90c0, 0xa8b0d8], bloom: [0xe8dcff, 0x9fe8ff, 0xffd27a], mote: { col: 0xd8ccff, rise: 0.25, drift: 0.15, n: 80, size: 0.12, blink: true }, hemi: [0xe0d8ff, 0x3a3060, 1.15], rimC: 0xb89cff, exp: 1.0 },
};

export function hexPos(q, r){ return { x: HW * (q + r / 2), z: HZ * r }; }
export function worldToHex(x, z){
  const r = z / HZ, q = x / HW - r / 2;
  let rq = Math.round(q), rr = Math.round(r), rs = Math.round(-q - r);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r);
  if(dq > dr && dq > ds) rq = -rr - rs; else if(dr > ds) rr = -rq - rs;
  return { q: rq, r: rr };
}

export function initRenderer(canvas){
  const low = /Android|iPhone|iPad/i.test(navigator.userAgent) && Math.min(screen.width, screen.height) < 500;
  E.low = low;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: /rec=1/.test(location.search) });
  r.setPixelRatio(Math.min(window.AutoQ ? AutoQ.cap('corner') : 2, window.devicePixelRatio || 1, low ? 1.5 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  E.renderer = r;
  E.scene = new THREE.Scene();
  E.camera = new THREE.PerspectiveCamera(34, 1, 0.5, 220);
  E.hemi = new THREE.HemisphereLight(0xdfe6ff, 0x6a5a58, 1.05); E.scene.add(E.hemi);
  const sun = new THREE.DirectionalLight(0xffcf9a, 2.5); sun.position.set(-16, 22, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; E.scene.add(sun); E.scene.add(sun.target); E.sun = sun;
  const rim = new THREE.DirectionalLight(0x8aa2d8, 0.7); rim.position.set(14, 10, -16); E.scene.add(rim); E.rim = rim;
  for(let i = 0; i < 4; i++){ const l = new THREE.PointLight(0xffffff, 0, 5, 1.6); l.userData.busy = false; E.scene.add(l); LPOOL.push(l); }
  resize(); addEventListener('resize', resize);
}
/* 잠깐 켜지는 불빛(날아가는 화염구·불붙은 칸·심은 수정)은 미리 만들어 둔 조명 4개를 빌려 써요.
   조명 수가 바뀌면 three.js가 화면의 모든 재질 셰이더를 다시 만들어서 그때마다 화면이 뚝 끊겨요. */
const LPOOL = [];
export function poolLight(color, intensity, dist, x, y, z){
  const l = LPOOL.find(l => !l.userData.busy); if(!l) return null;
  l.userData.busy = true; l.color.set(color); l.intensity = intensity; l.distance = dist; l.position.set(x, y, z); return l;
}
export function freeLight(l){ if(l){ l.intensity = 0; l.userData.busy = false; } }
export function freeAllLights(){ for(const l of LPOOL) freeLight(l); }
export function resize(){
  const w = innerWidth, h = innerHeight; E.renderer.setSize(w, h, false); E.camera.aspect = w / h; E.camera.updateProjectionMatrix();
  E.portrait = h > w * 1.05;
}

export async function loadAssets(onProgress){
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const files = ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'Skeleton_Mage', 'anims', 'items', 'env_hex'];
  let done = 0;
  const out = await Promise.all(files.map(f => loader.loadAsync(`assets/${f}.glb`).then(g => { onProgress && onProgress(++done / files.length); return [f, g]; })));
  for(const [f, g] of out){
    if(f === 'anims'){ g.animations.forEach(c => E.clips[c.name] = c); continue; }
    if(f === 'items' || f.startsWith('env_')){ g.scene.children.forEach(c => { E.props[c.name] = c; c.updateMatrixWorld(true); }); continue; }
    g.scene.traverse(o => { if(o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
    E.models[f] = g.scene;
    // 뼈에 붙은 부품(무기·방패·투구·망토)은 다른 영웅도 입을 수 있게 따로 모아 둬요
    const parts = []; g.scene.traverse(o => { if(o.isMesh && !o.isSkinnedMesh && o.parent && !o.parent.isScene && o.parent.type === 'Bone'){ parts.push(o.name); E.parts[o.name] = { mesh: o, bone: o.parent.name }; } });
    E.modelParts[f] = parts;
  }
}

/* ---------- 인물 ---------- */
/* 장비 입히기: gear = [{ slot, mesh, tier, up, gem, color }] — 티어가 높을수록 빛나고, 영웅·전설은 반짝임과 발밑 빛이 생겨요 */
const TIER_HEX = [0x9aa0a6, 0x34c759, 0x2f8cff, 0xaf52de, 0xff9f0a];
let _spark = null;
function sparkTex(){ if(_spark) return _spark; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); _spark = new THREE.CanvasTexture(c); return _spark; }
function tintPart(obj, tier, up, mats, strong, hex){
  const col = new THREE.Color(hex !== undefined ? hex : TIER_HEX[tier]);
  obj.traverse(o => {
    if(!o.isMesh) return; o.material = o.material.clone(); mats.push(o.material); o.castShadow = true;
    if(tier > 0) o.material.color.lerp(col, strong ? 0.35 + tier * 0.1 : tier * 0.06);
    if(o.material.emissive){ o.material.emissive.copy(col); o.material.emissiveIntensity = [0, 0.1, 0.22, 0.38, 0.6][tier] * (strong ? 0.5 : 1) + up * 0.05; }
  });
}
function addGlint(host, tier, n, spread, hex, rise){
  const g = new THREE.Group(); g.userData.tier = tier; g.userData.rise = rise || 0.9; host.add(g);
  for(let i = 0; i < n; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: hex !== undefined ? hex : TIER_HEX[tier], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.userData.o = Math.random() * 6.28; s.userData.r = spread * (0.5 + Math.random() * 0.5); s.userData.h = Math.random(); g.add(s); }
  E.glints.push(g); return g;
}
function dressGear(c, gear){
  let best = 0, legend = false;
  for(const it of gear){
    if(!it) continue; best = Math.max(best, it.tier);
    if(it.gem){ // 장신구: 어깨 위를 도는 보석
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: it.gem, emissive: it.gem, emissiveIntensity: 0.6 + it.tier * 0.15, roughness: 0.2, metalness: 0.4 }));
      const piv = new THREE.Group(); piv.position.y = 1.9; piv.add(gem); gem.position.set(0.55, 0, 0); c.wrap.add(piv); piv.userData.spin = 1.4; E.glints.push(piv);
      if(it.tier >= 2) addGlint(gem, it.tier, 3, 0.25);
      continue;
    }
    if(it.slot === 'head' && c.look && kitHasHead(c.look.kit)) continue;
    const part = E.parts[it.mesh]; let obj = null;
    if(part){ const bone = c.root.getObjectByName(part.bone); if(!bone) continue; obj = part.mesh.clone(true); bone.add(obj); if(c.look && c.bodyMap) obj.traverse(o => { if(o.isMesh && o.material.map && o.material.map.image === c.bodyMap.image){ o.material = o.material.clone(); o.material.map = lookTex(c.model, c.bodyMap, c.look); } else if(o.isMesh && o.material.map && it.slot === 'cape'){ o.material = o.material.clone(); o.material.map = lookTex(c.model + '#' + o.material.map.uuid, o.material.map, c.look); } }); }
    else if(E.props[it.mesh]){ obj = c.addItem(it.mesh, it.slot === 'off' ? c.slotL : c.slotR); if(!obj) continue; }
    else continue;
    const hex = it.ex && EXCL[it.ex] ? EXCL[it.ex].hex : it.set && SETS[it.set] ? SETS[it.set].hex : undefined;
    const before = c.mats.length;
    tintPart(obj, it.tier, it.up || 0, c.mats, it.slot === 'cape' || !!it.set, hex);
    if(it.slot === 'weapon' && (it.ex || it.tier >= 4)) addElemFx(c.wrap, it.ex && EXCL[it.ex] ? EXCL[it.ex].fx : 'sun', hex !== undefined ? hex : TIER_HEX[4], E.glints);
    if(it.slot === 'weapon' && it.tier >= 4){ legendWeapon(c, obj, hex !== undefined ? hex : TIER_HEX[4], c.mats.slice(before), !!it.ex); legend = true; continue; }
    if(it.tier >= 3 && (it.slot === 'weapon' || it.slot === 'off')) addGlint(obj, it.tier, it.tier === 4 ? 6 : 4, 0.45, hex);
  }
  // 세트 4개: 세트 색 고리
  const sc = {}; for(const it of gear) if(it && it.set) sc[it.set] = (sc[it.set] || 0) + 1;
  for(const id in sc) if(sc[id] >= 4 && SETS[id]){ const r = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.8, 6), new THREE.MeshBasicMaterial({ color: SETS[id].hex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); r.rotation.x = -Math.PI / 2; r.position.y = 0.06; c.wrap.add(r); r.userData.pulse = true; E.glints.push(r); addGlint(c.wrap, 3, 5, 0.7, SETS[id].hex, 1.6); }
  if(best >= 4 && !legend){ // 전설: 발밑에 도는 빛
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 48), new THREE.MeshBasicMaterial({ color: TIER_HEX[4], transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.05; c.wrap.add(aura); aura.userData.pulse = true; E.glints.push(aura);
  }
}
/* 전설 무기: 들기만 해도 — 무기 빛 맥동, 칼끝 후광, 오르는 원소 불티, 발밑 룬 고리 두 겹(반대로 돎) */
let _rune = null;
function runeTex(){
  if(_rune) return _rune; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
  g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke();
  g.beginPath(); g.arc(0, 0, 62, 0, 7); g.stroke();
  for(let i = 0; i < 12; i++){ g.save(); g.rotate(i / 12 * Math.PI * 2); g.translate(0, -109); g.lineWidth = 3; g.beginPath();
    const k = i % 4; if(k === 0){ g.moveTo(-6, -6); g.lineTo(0, 6); g.lineTo(6, -6); } else if(k === 1){ g.moveTo(0, -7); g.lineTo(0, 7); g.moveTo(-5, -2); g.lineTo(5, 2); } else if(k === 2){ g.arc(0, 0, 5, 0, 5); } else { g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(0, -6); g.lineTo(-4, 6); }
    g.stroke(); g.restore(); }
  g.lineWidth = 2; for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2, b = a + Math.PI * 2 / 3 * 2; g.beginPath(); g.moveTo(Math.cos(a) * 100, Math.sin(a) * 100); g.lineTo(Math.cos(b) * 100, Math.sin(b) * 100); g.stroke(); }
  _rune = new THREE.CanvasTexture(c); _rune.colorSpace = THREE.SRGBColorSpace; return _rune;
}
function legendWeapon(c, obj, hex, mats, ex){
  const col = new THREE.Color(hex);
  for(const m of mats){ if(m.emissive){ m.emissive.copy(col); m.emissiveIntensity = 0.9; } m.color.lerp(col, 0.25); m.metalness = Math.max(m.metalness || 0, 0.5); m.roughness = Math.min(m.roughness ?? 1, 0.35); }
  const fl = new THREE.Object3D(); fl.userData.flash = mats; obj.add(fl); E.glints.push(fl);
  // 무기 둘레 후광
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: hex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  const box = new THREE.Box3().setFromObject(obj); const sz = box.getSize(new THREE.Vector3()).length();
  halo.scale.setScalar(Math.max(0.6, sz * 1.1)); obj.add(halo); halo.userData.halo = true; halo.userData.base = halo.scale.x; E.glints.push(halo);
  addGlint(obj, 4, ex ? 10 : 7, 0.5, hex, 1.2);
  // 발밑 룬 고리
  for(const [r, sp, op] of [[1.25, 0.5, 0.75], [0.85, -0.8, 0.55]]){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: runeTex(), color: hex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.07; c.wrap.add(m); m.userData.rune = sp; m.userData.op = op; E.glints.push(m);
  }
  // 몸을 감싸며 오르는 원소 불티
  addGlint(c.wrap, 4, ex ? 14 : 9, 0.75, hex, 2.2);
}
export function updateGlints(t){
  for(let i = E.glints.length - 1; i >= 0; i--){
    const g = E.glints[i];
    let top = g; while(top.parent) top = top.parent;
    if(!top.isScene){ E.glints.splice(i, 1); continue; }
    if(g.userData.efx){ g.userData.efx(t); continue; }
    if(g.userData.spin){ g.rotation.y = t * g.userData.spin; g.children[0].rotation.y = t * 3; g.position.y = 1.9 + Math.sin(t * 2) * 0.08; continue; }
    if(g.userData.flash){ const k = 0.75 + Math.sin(t * 3.2) * 0.35; for(const m of g.userData.flash) if(m.emissive) m.emissiveIntensity = k; continue; }
    if(g.userData.halo){ g.material.opacity = 0.45 + Math.sin(t * 3.2) * 0.25; g.scale.setScalar(g.userData.base * (1 + Math.sin(t * 2.4) * 0.12)); continue; }
    if(g.userData.rune){ g.rotation.z = t * g.userData.rune; g.material.opacity = g.userData.op * (0.75 + Math.sin(t * 2) * 0.25); continue; }
    if(g.userData.pulse){ g.material.opacity = 0.35 + Math.sin(t * 3) * 0.2; g.scale.setScalar(1 + Math.sin(t * 1.5) * 0.05); continue; }
    g.children.forEach(s => { const k = (t * 0.6 + s.userData.h) % 1; const a = s.userData.o + t * 1.8; s.position.set(Math.cos(a) * s.userData.r, k * g.userData.rise - 0.1, Math.sin(a) * s.userData.r); s.scale.setScalar(0.18 * (1 - Math.abs(k - 0.5) * 1.6)); s.material.opacity = 1 - k; });
  }
}
// 외곽선: 뒷면만 그린 복사본을 법선 방향으로 살짝 부풀려요 (뼈대 애니메이션도 같이 따라가요)
function outlineMat(color, w){
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${w.toFixed(3)};`); };
  return m;
}
/* 영웅마다 옷 색·피부색을 다르게: 색표 그림에서 옷 색(갈색·금색·피부 제외)만 색상을 돌리고, 피부는 따로 물들여요 */
const _looks = new Map();
function lookTex(model, tex, look){
  const k = model + JSON.stringify(look); if(_looks.has(k)) return _looks.get(k);
  const img = tex.image; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height); const a = d.data; const col = new THREE.Color(); const hsl = {};
  const skin = look.skin ? new THREE.Color(look.skin) : null; const metal = look.metal ? new THREE.Color(look.metal) : null;
  for(let i = 0; i < a.length; i += 4){
    col.setRGB(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255); col.getHSL(hsl); const h = hsl.h * 360;
    const isSkin = h > 8 && h < 40 && hsl.s > 0.25 && hsl.s < 0.9 && hsl.l > 0.62;
    if(isSkin){ if(skin) col.multiply(skin); }
    else if(metal && hsl.s < 0.16 && hsl.l > 0.22 && hsl.l < 0.9){ col.multiply(metal); }
    else if(look.hue !== undefined && hsl.s > 0.2 && (look.all || !(h >= 5 && h <= 62))){ col.setHSL(((h + look.hue) % 360 + 360) % 360 / 360, Math.min(1, hsl.s * (look.sat || 1)), Math.min(0.95, hsl.l * (look.val || 1))); }
    else if(look.leather && hsl.s > 0.2 && h >= 5 && h <= 40 && hsl.l <= 0.62){ col.offsetHSL(look.leather / 360, 0, 0); }
    a[i] = col.r * 255; a[i + 1] = col.g * 255; a[i + 2] = col.b * 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.magFilter = tex.magFilter; t.minFilter = tex.minFilter; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
  _looks.set(k, t); return t;
}
/* 장비 아이콘용: 입는 모습과 같은 3D 부품(티어·세트·전용 색 그대로) */
export function gearObject(it){
  if(it.gem){ return new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: it.gem, emissive: it.gem, emissiveIntensity: 0.45 + it.tier * 0.1, roughness: 0.2, metalness: 0.4 })); }
  const part = E.parts[it.mesh]; const src = part ? part.mesh : E.props[it.mesh]; if(!src) return null;
  const obj = src.clone(true); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1);
  const hex = it.ex && EXCL[it.ex] ? EXCL[it.ex].hex : it.set && SETS[it.set] ? SETS[it.set].hex : undefined;
  tintPart(obj, it.tier, it.up || 0, [], it.slot === 'cape' || !!it.set, hex);
  if(it.tier >= 4 && it.slot === 'weapon') obj.traverse(o => { if(o.isMesh && o.material.emissive){ o.material.emissive.set(hex !== undefined ? hex : TIER_HEX[4]); o.material.emissiveIntensity = 0.7; } });
  return obj;
}
export function makeUnit(model, { hide = [], tint = null, weapon = null, shield = null, scale = 1, outline = 0x241c2a, gear = null, look = null, kit = null } = {}){
  const root = SkeletonUtils.clone(E.models[model]);
  if(gear) hide = hide.concat(E.modelParts[model] || []);
  const mats = []; const lines = [];
  root.traverse(o => {
    if(!o.isMesh) return;
    if(hide.includes(o.name)){ o.visible = false; return; }
    o.material = o.material.clone(); mats.push(o.material);
    if(tint && !/Eyes/.test(o.name)) o.material.color.multiply(new THREE.Color(tint));
    if(look && (o.isSkinnedMesh || look.all) && o.material.map) o.material.map = lookTex(model, o.material.map, look);
    lines.push(o);
  });
  const ol = outlineMat(outline, 0.022);
  for(const o of lines){
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, ol) : new THREE.Mesh(o.geometry, ol);
    if(o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
    c.castShadow = false; c.frustumCulled = false; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
    o.parent.add(c);
  }
  const slotR = root.getObjectByName('handslot.r'), slotL = root.getObjectByName('handslot.l');
  const addItem = (name, slot) => { if(!name || !slot || !E.props[name]) return; const it = E.props[name].clone(true); it.traverse(o => { if(o.isMesh){ o.material = o.material.clone(); mats.push(o.material); o.castShadow = true; } }); slot.add(it); return it; };
  addItem(weapon, slotR); addItem(shield, slotL);
  const wrap = new THREE.Group(); wrap.add(root); root.scale.setScalar(scale * 0.92);
  if(look && look.body){ root.scale.x *= look.body[0]; root.scale.z *= look.body[0]; root.scale.y *= look.body[1]; }
  if(look && look.head){ const hb = root.getObjectByName('head'); if(hb) hb.scale.setScalar(look.head); }
  let bodyMap = null; root.traverse(o => { if(o.isSkinnedMesh && !bodyMap && E.models[model]) { const src = E.models[model].getObjectByName(o.name); bodyMap = src && src.material && src.material.map; } });
  if(gear) dressGear({ root, wrap, mats, slotR, slotL, addItem, look, bodyMap, model }, gear);
  if(kit || (look && look.kit)) addKit(root, wrap, kit || look.kit, E.glints);
  const mixer = new THREE.AnimationMixer(root); const actions = {};
  const act = n => { if(!actions[n]){ const c = E.clips[n]; if(!c) return null; actions[n] = mixer.clipAction(c); } return actions[n]; };
  mats.forEach(m => { if(m.emissive){ m.userData.be = m.emissive.clone(); m.userData.bi = m.emissiveIntensity; } });
  // 발밑 고리
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; wrap.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.035; wrap.add(disc);
  return { obj: wrap, model: root, mixer, act, mats, cur: null, ring, disc };
}
export function play(ch, name, { loop = true, fade = 0.15, speed = 1 } = {}){
  const a = ch.act(name); if(!a) return null;
  if(ch.cur === a && loop) return a;
  a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
  if(ch.cur && ch.cur !== a) a.crossFadeFrom(ch.cur, fade, false);
  a.play(); ch.cur = a; return a;
}
export const clipLen = n => E.clips[n] ? E.clips[n].duration : 0.8;
export function flash(ch, color = 0xffffff, k = 1.2){ for(const m of ch.mats){ if(!m.emissive) continue; m.emissive.setHex(color); m.emissiveIntensity = k; } ch.flashT = 0.12; }
export function unflash(ch){ for(const m of ch.mats){ if(m.userData.be){ m.emissive.copy(m.userData.be); m.emissiveIntensity = m.userData.bi; } } }

/* ---------- 보드 ---------- */
function rng(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const recolorCache = {}; let recolorAll = false;
function recolor(base, hex){
  const all = recolorAll; const side = typeof all === 'number' ? all : hex; const k = base.uuid + hex + (all ? 'a' + side : ''); if(recolorCache[k]) return recolorCache[k];
  const m = base.clone(); const target = new THREE.Color(hex); const sideC = new THREE.Color(side);
  m.onBeforeCompile = sh => {
    sh.uniforms.reTarget = { value: target }; sh.uniforms.reSide = { value: sideC };
    sh.fragmentShader = 'uniform vec3 reTarget;\nuniform vec3 reSide;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 olive = vec3(0.51, 0.54, 0.035); float k = 1.0 - smoothstep(0.06, 0.2, distance(sampledDiffuseColor.rgb, olive));
        float shade = dot(sampledDiffuseColor.rgb, vec3(0.33)) / 0.36; diffuseColor.rgb = mix(diffuseColor.rgb, reTarget * ${all ? 'clamp(shade, 0.75, 1.15)' : 'shade'}, k);
        ${all ? 'vec3 sc = sampledDiffuseColor.rgb; if(k < 0.5 && sc.g > sc.b * 2.2 && sc.r > sc.b * 1.6) diffuseColor.rgb = reSide * clamp(shade, 0.7, 1.2);' : ''} }`);
  };
  m.customProgramCacheKey = () => 'rc' + hex + (all ? 'a' + side : '');
  return (recolorCache[k] = m);
}
class Batch {
  constructor(){ this.items = new Map(); }
  add(name, x, y, z, ry = 0, s = 1, tint = null, sy = null){
    const p = E.props[name]; if(!p) return;
    const k = name + '#' + tint; if(!this.items.has(k)) this.items.set(k, { p, tint, list: [] });
    this.items.get(k).list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy || s, s)));
  }
  build(group){
    for(const { p, tint, list } of this.items.values()){
      p.traverse(o => {
        if(!o.isMesh) return;
        const local = new THREE.Matrix4(); let n = o; const chain = []; while(n && n !== p){ chain.unshift(n); n = n.parent; }
        chain.forEach(c => { c.updateMatrix(); local.multiply(c.matrix); });
        let mat = o.material;
        if(typeof tint === 'number') mat = recolor(mat, tint);
        const im = new THREE.InstancedMesh(o.geometry, mat, list.length);
        list.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, local)));
        im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.frustumCulled = false;
        group.add(im);
      });
    }
  }
}
export const TOP = 0.2 * S; // 칸 윗면 높이
export const HILL = 0.55;
export function buildBoard(battle, actNo = 1, seed = 3){ B_ref.battle = battle; hubs.clear(); spinCogs = []; dialTower = null; trenchTower = null; dTrain = null; upCliffO = null; giantO = null; carouselO = null; bigTopO = null; groveO = null; playO = null; fleetO = null; dragonO = null; factoryO = null; castleO = null; atticO = null; valleyO = null; seaO = null; moonO = null; farmO = null; kilnLights = []; villO = null; buntO = null; pondO = null; lineO = null; bamGroveO = null; bambooSway = []; auroraBands = []; shootStars = []; domeScope = null; dlBeam = null; dlBubbles = []; lcFlags = []; wilDots = []; recolorAll = (ACT[actNo] || {}).skyloom ? true : (ACT[actNo] || {}).prism ? 0xc8704a : (ACT[actNo] || {}).wildwood ? 0x6a5038 : (ACT[actNo] || {}).forge ? 0x4a3a34 : (ACT[actNo] || {}).greenhouse ? 0x3e5a5a : (ACT[actNo] || {}).paper ? 0x8a6a4a : (ACT[actNo] || {}).rail ? 0x5a6a7a : (ACT[actNo] || {}).whale ? 0x4a5e7a : (ACT[actNo] || {}).castle ? 0x4a3e3a : (ACT[actNo] || {}).sprout ? 0x3a4a2e : (ACT[actNo] || {}).cave ? 0x2e3e4c : (ACT[actNo] || {}).fest ? 0x4a3430 : (ACT[actNo] || {}).glassdune ? 0xa8844c : (ACT[actNo] || {}).glacier ? 0x5a7a9a : (ACT[actNo] || {}).observatory ? 0x4a4a6a : (ACT[actNo] || {}).dreamisle ? 0x6a5a7a : (ACT[actNo] || {}).lakecastle ? 0x4a6a7a : (ACT[actNo] || {}).marsh ? 0x3a4a34 : (ACT[actNo] || {}).cloudgarden ? 0x5a6a4a : (ACT[actNo] || {}).coral ? 0x3a5a6a : (ACT[actNo] || {}).desertrail ? 0x6a5040 : (ACT[actNo] || {}).upfall ? 0x2e5a52 : (ACT[actNo] || {}).giant ? 0x4a5a34 : (ACT[actNo] || {}).orgel ? 0x6a4a5a : (ACT[actNo] || {}).circus ? 0x5a2a4a : (ACT[actNo] || {}).umbrella ? 0x3a4a44 : (ACT[actNo] || {}).playground ? 0x7a4a3a : (ACT[actNo] || {}).balloonsky ? 0x8a5a6a : (ACT[actNo] || {}).hoard ? 0x5a3a2a : (ACT[actNo] || {}).candy ? 0xa85a7a : (ACT[actNo] || {}).bee ? 0x8a6a2a : (ACT[actNo] || {}).toy ? 0x6a4a2a : (ACT[actNo] || {}).onsen ? 0x5a6a6a : (ACT[actNo] || {}).beach ? 0xb89a68 : (ACT[actNo] || {}).moonhill ? 0x3a4a3a : (ACT[actNo] || {}).pasture ? 0x5a7a4a : (ACT[actNo] || {}).pottery ? 0x7a5236 : (ACT[actNo] || {}).market ? 0x6a5a3a : (ACT[actNo] || {}).pond ? 0x3a5a52 : (ACT[actNo] || {}).laundry ? 0x4a5a44 : (ACT[actNo] || {}).bamboo ? 0x3a5a2a : (ACT[actNo] || {}).teafield ? 0x4a6a2a : (ACT[actNo] || {}).maple ? 0x6a4a2a : (ACT[actNo] || {}).sledhill ? 0x5a6a7a : (ACT[actNo] || {}).icefish ? 0x4a6a8a : (ACT[actNo] || {}).sakura ? 0x5a7a4a : (ACT[actNo] || {}).melonfield ? 0x3a4a2e : (ACT[actNo] || {}).sportsday ? 0x7a6040 : (ACT[actNo] || {}).persimmon ? 0x6a4a2e : (ACT[actNo] || {}).snowpost ? 0x5a6a80 : (ACT[actNo] || {}).dongji ? 0x4a3a34 : (ACT[actNo] || {}).seollal ? 0x5a6470 : (ACT[actNo] || {}).daeboreum ? 0x4a3a2a : (ACT[actNo] || {}).monae ? 0x3a5a44 : (ACT[actNo] || {}).dano ? 0x4a5a30 : (ACT[actNo] || {}).chilseok ? 0x2a3058 : (ACT[actNo] || {}).baekjung ? 0x6a6030 : (ACT[actNo] || {}).chuseok ? 0x4a4a30 : (ACT[actNo] || {}).sanggang ? 0x5a5a50 : (ACT[actNo] || {}).ipdong ? 0x6a5a40 : (ACT[actNo] || {}).soseol ? 0x6a7a8a : (ACT[actNo] || {}).daeseol ? 0x6a5a4a : (ACT[actNo] || {}).sohan ? 0x5a5868 : (ACT[actNo] || {}).daehan ? 0x4a6a8a : (ACT[actNo] || {}).ipchun ? 0x6a5a3a : (ACT[actNo] || {}).usu ? 0x4a5a3a : (ACT[actNo] || {}).gyeongchip ? 0x5a4a2e : (ACT[actNo] || {}).chunbun ? 0x6a5a3a : (ACT[actNo] || {}).cheongmyeong ? 0x4a5a32 : (ACT[actNo] || {}).gogu ? 0x3a4a32 : (ACT[actNo] || {}).ipha ? 0x5a4e3a : (ACT[actNo] || {}).soman ? 0x6a5a30 : (ACT[actNo] || {}).mangjong ? 0x4a5030 : (ACT[actNo] || {}).chubun ? 0x4a4a5a : (ACT[actNo] || {}).baengno ? 0x4a3a52 : (ACT[actNo] || {}).cheoseo ? 0x5a4a32 : (ACT[actNo] || {}).gaeul ? 0x3a3a48 : (ACT[actNo] || {}).gyegok ? 0x4a5a40 : (ACT[actNo] || {}).soseo ? 0x3a4a4a : (ACT[actNo] || {}).haji ? 0x5a5028 : false;
  flames.length = 0; smokes.length = 0;
  if(E.board){ E.scene.remove(E.board); }
  const A = ACT[actNo]; const g = new THREE.Group(); const B = new Batch(); const rand = rng(seed);
  E.tileY.clear(); E.overlays.clear(); freeAllLights(); for(const c of crysMap.values()) crysG.remove(c); crysMap.clear();
  // 하늘(위는 저녁 남색, 아래는 노을)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(A.sky[0]) }, b: { value: new THREE.Color(A.sky[1]) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.15, 0.55, h)), 1.0); }' }));
  g.add(sky);
  if(A.clock || A.dreamsea || A.dreamisle || A.desertrail || A.circus){ const pts = []; for(let i = 0; i < 500; i++){ const a = rand() * Math.PI * 2, e = 0.12 + rand() * 1.3; pts.push(Math.cos(a) * Math.cos(e) * 130, Math.sin(e) * 130, Math.sin(a) * Math.cos(e) * 130); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, fog: false, sizeAttenuation: true, transparent: true, opacity: 0.85 }))); }
  E.scene.fog = new THREE.Fog(A.fog, 60, 150);
  E.sun.color.set(A.key); E.sun.intensity = 2.5;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for(const t of battle.tiles.values()){
    const { x, z } = hexPos(t.q, t.r); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    const tint = rand() < 0.4 ? A.grass2 : A.grass;
    let y = 0;
    if(t.t === 'void' || t.cloud || (A.library && t.t === 'deep')){ E.tileY.set(key(t.q, t.r), (t.cloud ? 0 : -3) + TOP); continue; }
    if(t.t === 'deep' && A.ashen){ B.add('hex_grass', x, -0.45, z, 0, S, 0x2a1c1a); y = -0.25; lavaHex(g, x, z, rand); }
    else if(t.t === 'deep'){ B.add('hex_water', x, -0.25, z, 0, S); y = -0.25; }
    else if(t.t === 'shallow'){ B.add('hex_water', x, -0.08, z, 0, S); y = -0.08; }
    else if(t.t === 'quick'){ B.add('hex_grass', x, -0.06, z, 0, S, A.quick); y = -0.06; }
    else if(t.t === 'hill'){ B.add('hex_grass', x, 0, z, 0, S, tint); B.add('hex_grass', x, HILL, z, 0, S, tint); y = HILL; }
    else { B.add('hex_grass', x, 0, z, 0, S, tint); }
    E.tileY.set(key(t.q, t.r), y + TOP);
    if(t.t === 'forest' && A.library){ bookStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.clock){ gearPile(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && (A.dreamsea || A.coral)){ coralPile(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.skyloom){ cloudBush(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.prism){ prismSpires(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && (A.wildwood || A.marsh)){ mushPile(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.forge){ coalPile(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.greenhouse){ potPlant(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.desertrail){ starCactus(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.cloudgarden){ cloudBush(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.whale){ cloudBush(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.castle){ castlePillar(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.chubun){ mwField(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.baengno){ bnVine(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.cheoseo){ mgSorghum(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.gaeul){ crGrass(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.gyegok){ zelkova(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.soseo){ hydrangea(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.haji){ sunflower(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.mangjong){ smBarley(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.soman){ smBarley(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.ipha){ ipTree(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.gogu){ gwBush(g, x, y + TOP, z, rand, 1.4); }
    else if(t.t === 'forest' && A.cheongmyeong){ cmWillow(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.chunbun){ blossomTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.gyeongchip){ reedClump(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.usu){ reedClump(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.ipchun){ blossomTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.daehan){ snowPine(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.sohan){ snowPine(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.daeseol){ djWood(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.soseol){ snowPine(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.ipdong){ djWood(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.sanggang){ mapleTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.chuseok){ gjTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.baekjung){ wmCorn(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.chilseok){ reedClump(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.dano){ swIris(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.monae){ reedClump(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.daeboreum){ djWood(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.dongji){ djWood(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.persimmon){ gjTree(g, x, y + TOP, z, rand, 1.1); }
    else if(t.t === 'forest' && A.sportsday){ sdGinkgo(g, x, y + TOP, z, rand, 1.4); }
    else if(t.t === 'forest' && A.melonfield){ wmCorn(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.sakura){ cbTree(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'forest' && A.maple){ mapleTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.teafield){ tfBush(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.bamboo){ bambooStand(g, x, y + TOP, z, rand, 0); }
    else if(t.t === 'forest' && A.pond){ reedClump(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.beach){ palmTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && (A.rail || A.glacier || A.onsen || A.sledhill || A.icefish || A.snowpost || A.seollal)){ snowPine(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.toy){ toyBlocks(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.bee){ sunflower(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.candy){ lollipop(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.hoard){ gemCluster(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.balloonsky){ blossomTree(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.circus){ circusProps(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest' && A.paper){ paperScreen(g, x, y + TOP, z, rand); }
    else if(t.t === 'forest') B.add(rand() < 0.5 ? 'trees_A_medium' : 'trees_B_medium', x, y + TOP * 0.2, z, rand() * 6, S * 0.85, A.tree || A.grass);
    if(t.t === 'rock' && t.light) B.add('rock_single_A', x, y, z, rand() * 6, S * 0.9, 0x8a8a90);
    if(A.harbor && !A.dreamsea && t.t === 'road') dockPlanks(g, x, y + TOP, z, rand);
    if(t.throne) thronePillar(g, x, y, z);
    if(t.statue) frozenStatue(g, x, y + TOP, z, rand);
    if(t.hub) gearHub(g, t, x, y, z);
    if(t.t === 'rock' && A.clock && !t.hub) clockPillar(g, x, y, z, rand);
    if(t.t === 'rock' && A.circus) circusDrum(g, x, y + TOP, z, rand);
    else if(t.t === 'rock' && A.maple){ dfRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.teafield){ tfWall(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.bamboo){ bambooStand(g, x, y + TOP, z, rand, 1); }
    else if(t.t === 'rock' && A.laundry){ washRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.chubun){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.baengno){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.cheoseo){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.gaeul){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.gyegok){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.soseo){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.haji){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.mangjong){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.soman){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.ipha){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.gogu){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.cheongmyeong){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.chunbun){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.gyeongchip){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.usu){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.ipchun){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.daehan){ snowRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.sohan){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.daeseol){ snowRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.soseol){ snowRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.ipdong){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.sanggang){ snowRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.chuseok){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.baekjung){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.chilseok){ okStar(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.dano){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.monae){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.daeboreum){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.dongji){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.persimmon){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.sportsday){ sdTires(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.melonfield){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.sakura){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.pond){ pondRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.market){ marketStall(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.pottery){ potStack(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.pasture){ hayBale(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.beach){ seaRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && (A.onsen || A.sledhill || A.icefish || A.snowpost || A.seollal)){ snowRock(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.toy){ toyDrum(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.bee){ combChunk(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.candy){ gumdrops(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.hoard){ goldChest(g, x, y + TOP, z, rand); }
    else if(t.t === 'rock' && A.balloonsky){ cloudBush(g, x, y + TOP, z, rand); cloudBush(g, x + 0.2, y + TOP + 0.35, z - 0.1, rand); }
    else if(t.t === 'rock' && A.library && !t.vent && !t.crystal && !t.light && !t.throne && !t.mirror) bookshelf(g, x, y + TOP, z, rand);
    else if(t.t === 'rock' && !t.vent && !t.crystal && !t.light && !t.throne && !t.hub && !A.clock) B.add(rand() < 0.5 && !A.dreamsea && !A.prism ? 'mountain_C_grass' : 'mountain_B', x, y, z, rand() * 6, S * 0.75, A.rockT || A.grass);
    if(t.t === 'shallow' && rand() < 0.3) B.add('waterlily_A', x, -0.08, z, rand() * 6, S);
  }
  // 칸 가장자리 풀 무더기·꽃·조약돌 (칸 가운데는 비워 둬요)
  const tufts = [], blooms = [], pebs = [];
  for(const t of battle.tiles.values()){
    if(t.t !== 'grass' && t.t !== 'hill' && t.t !== 'road') continue; const { x, z } = hexPos(t.q, t.r); const y = E.tileY.get(key(t.q, t.r));
    const n = 2 + Math.floor(rand() * 3);
    for(let i = 0; i < n; i++){ const a = rand() * Math.PI * 2, r = S * (0.62 + rand() * 0.28); const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const k = rand(); if(k < 0.62) tufts.push([px, y, pz, rand()]); else if(k < 0.82) blooms.push([px, y, pz, rand()]); else pebs.push([px, y, pz, rand()]); }
  }
  // 판 밖: 한 바퀴 낮은 땅과 소품(판의 경계가 보이게)
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  E.boardCenter = new THREE.Vector3(cx, 0, cz); E.boardSize = Math.max(maxX - minX, maxZ - minZ);
  for(let q = -14; q <= 26; q++) for(let r = -6; r <= 16; r++){
    if(battle.tile(q, r)) continue;
    if(A.sky8) continue;
    const { x, z } = hexPos(q, r);
    const dx = Math.max(minX - x, 0, x - maxX), dz = Math.max(minZ - z, 0, z - maxZ); const d = Math.hypot(dx, dz);
    if(d > 6.5 || d < 0.5 && false) continue;
    B.add('hex_grass', x, -0.35, z, 0, S, A.outer);
    const k = rand();
    if(d > 1.5){
      if(k < A.treeK && A.paper) mapleTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.circus) circusProps(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.toy) toyBlocks(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.bee) sunflower(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.candy) lollipop(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.hoard) gemCluster(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.balloonsky) blossomTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.chubun) mwField(g, x, -0.35 + TOP, z, rand, 1.3);
      else if(k < A.treeK && A.baengno) bnVine(g, x, -0.35 + TOP, z, rand, 1.2);
      else if(k < A.treeK && A.cheoseo) mgSorghum(g, x, -0.35 + TOP, z, rand, 1.2);
      else if(k < A.treeK && A.gaeul) crGrass(g, x, -0.35 + TOP, z, rand, 1.3);
      else if(k < A.treeK && A.gyegok) zelkova(g, x, -0.35 + TOP, z, rand, 1.2);
      else if(k < A.treeK && A.soseo) hydrangea(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.haji) sunflower(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.haji){ if(k < A.treeK + 0.03) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.mangjong) smBarley(g, x, -0.35 + TOP, z, rand, 1.2);
      else if(k < A.treeK + 0.1 && A.mangjong){ if(k < A.treeK + 0.04) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.soman) smBarley(g, x, -0.35 + TOP, z, rand, 1.2);
      else if(k < A.treeK + 0.1 && A.soman){ if(k < A.treeK + 0.04) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.ipha) ipTree(g, x, -0.35 + TOP, z, rand, 1.1);
      else if(k < A.treeK + 0.1 && A.ipha){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.gogu) gwBush(g, x, -0.35 + TOP, z, rand, 1.3);
      else if(k < A.treeK + 0.1 && A.gogu){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.cheongmyeong) cmWillow(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.cheongmyeong){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.chunbun) blossomTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.chunbun){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.gyeongchip) reedClump(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.gyeongchip){ if(k < A.treeK + 0.04) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.usu) reedClump(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.usu){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.ipchun) blossomTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.ipchun){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.daehan) snowPine(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.daehan){ if(k < A.treeK + 0.04) snowRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.sohan) snowPine(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.sohan){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.daeseol) snowPine(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.daeseol){ if(k < A.treeK + 0.04) djWood(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.soseol) snowPine(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.soseol){ if(k < A.treeK + 0.04) snowRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.ipdong) potStack(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.ipdong){ if(k < A.treeK + 0.04) djWood(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.sanggang) mapleTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.sanggang){ if(k < A.treeK + 0.04) snowRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.chuseok) gjTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.chuseok){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.baekjung) wmCorn(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.baekjung){ if(k < A.treeK + 0.04) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.chilseok) reedClump(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.chilseok){ if(k < A.treeK + 0.04) okStar(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.dano) swIris(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.dano){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.monae) reedClump(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.monae){ if(k < A.treeK + 0.04) pondRock(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.daeboreum) djWood(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.daeboreum){ if(k < A.treeK + 0.04) hayBale(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.dongji) djWood(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.dongji){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.persimmon) gjTree(g, x, -0.35 + TOP, z, rand, 1.3);
      else if(k < A.treeK + 0.1 && A.persimmon){ if(k < A.treeK + 0.04) potStack(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK && A.sportsday) sdGinkgo(g, x, -0.35 + TOP, z, rand, 1.5);
      else if(k < A.treeK && A.melonfield) wmCorn(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.sakura) cbTree(g, x, -0.35 + TOP, z, rand, 1);
      else if(k < A.treeK && A.maple) mapleTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.teafield) tfBush(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && A.bamboo) bambooStand(g, x, -0.35 + TOP, z, rand, 0);
      else if(k < A.treeK && A.beach) palmTree(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK && (A.rail || A.glacier || A.onsen || A.sledhill || A.icefish || A.snowpost || A.seollal)) snowPine(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK) B.add(rand() < 0.5 ? 'trees_A_large' : 'trees_B_large', x, -0.35, z, rand() * 6, S * 1.0, A.tree || A.outer);
      else if(k < A.treeK + 0.1 && A.laundry) washRock(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.pond) pondRock(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.market) marketStall(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.pottery) potStack(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.sportsday){ if(k < A.treeK + 0.04) sdTires(g, x, -0.35 + TOP, z, rand); }
      else if(k < A.treeK + 0.1 && A.melonfield) hayBale(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.pasture) hayBale(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.beach) seaRock(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && (A.onsen || A.sledhill || A.icefish || A.snowpost || A.seollal)) snowRock(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.toy) toyDrum(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.bee) combChunk(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1 && A.candy) gumdrops(g, x, -0.35 + TOP, z, rand);
      else if(k < A.treeK + 0.1) B.add(actNo === 2 || A.dreamsea || A.clock || A.prism || A.forge || A.paper || A.rail || A.castle || A.cave || A.fest || A.glassdune || A.glacier || A.observatory || A.dreamisle || A.lakecastle || A.marsh || A.coral || A.desertrail || A.upfall || A.circus || A.balloonsky || A.hoard || A.candy ? ['mountain_B', 'rock_single_A', 'hill_single_A', 'rock_single_E'][Math.floor(rand() * 4)] : ['mountain_A_grass_trees', 'mountain_C_grass', 'hills_A_trees'][Math.floor(rand() * 3)], x, -0.35, z, rand() * 6, S * 0.9, A.outer);
      else if(k < A.treeK + 0.15) B.add(A.decor[Math.floor(rand() * A.decor.length)], x, -0.35, z, Math.floor(rand() * 6) * Math.PI / 3, S * 1.0);
    }
  }
  B.build(g); recolorAll = false;
  if(A.sky8) skyIslands(g, battle, rand, cx, cz);
  if(A.wildwood) hangGrove(g, rand, minX, maxX, minZ, maxZ);
  boardLife(g, A, tufts, blooms, pebs, minX, maxX, minZ, maxZ, battle);
  if(A.whale) whaleBody(g, minX, maxX, minZ, maxZ);
  if(A.castle) castleKeep(g, rand, minX, maxX, minZ, maxZ);
  if(A.sprout) starBarn(g, rand, minX, maxX, minZ, maxZ);
  if(A.cave) caveOrgan(g, rand, minX, maxX, minZ, maxZ);
  if(A.fest) festStreet(g, rand, minX, maxX, minZ, maxZ);
  if(A.glassdune) glassDunes(g, rand, minX, maxX, minZ, maxZ);
  if(A.glacier) auroraSky(g, rand, minX, maxX, minZ, maxZ);
  if(A.observatory) observatoryDome(g, rand, minX, maxX, minZ, maxZ);
  if(A.dreamisle) dreamLighthouse(g, rand, minX, maxX, minZ, maxZ);
  if(A.lakecastle) lakeCastle(g, rand, minX, maxX, minZ, maxZ);
  if(A.marsh) marshWillows(g, rand, minX, maxX, minZ, maxZ);
  if(A.cloudgarden) gardenTower(g, minX, maxX, minZ);
  if(A.coral) trenchLight(g, minX, maxX, minZ);
  if(A.desertrail) desertTrain(g, minX, maxX, minZ);
  if(A.upfall) upCliff(g, minX, maxX, minZ);
  if(A.giant) giantSleeper(g, minX, maxX, minZ);
  if(A.orgel) orgelTown(g, minX, maxX, minZ);
  if(A.circus) bigTop(g, minX, maxX, minZ);
  if(A.umbrella) umbrellaGrove(g, minX, maxX, minZ, maxZ, rand);
  if(A.playground) giantPlayground(g, minX, maxX, minZ);
  if(A.balloonsky) balloonFleet(g, minX, maxX, minZ, rand);
  if(A.hoard) sleepingDragon(g, minX, maxX, minZ);
  if(A.candy) candyFactory(g, minX, maxX, minZ);
  if(A.bee) honeyCastle(g, minX, maxX, minZ);
  if(A.toy) atticBack(g, minX, maxX, minZ);
  if(A.onsen) onsenValley(g, minX, maxX, minZ);
  if(A.beach) beachSea(g, minX, maxX, minZ);
  if(A.moonhill) moonRise(g, minX, maxX, minZ);
  if(A.market) marketBack(g, minX, maxX, minZ);
  if(A.pond) pondBack(g, minX, maxX, minZ);
  if(A.chubun) mwBack(g, minX, maxX, minZ, rand);
  if(A.baengno) bnBack(g, minX, maxX, minZ, rand);
  if(A.cheoseo) mgBack(g, minX, maxX, minZ, rand);
  if(A.gaeul) crBack(g, minX, maxX, minZ, rand);
  if(A.gyegok) psBack(g, minX, maxX, minZ, rand);
  if(A.soseo) nsBack(g, minX, maxX, minZ, rand);
  if(A.haji) hjBack(g, minX, maxX, minZ, rand);
  if(A.mangjong) mjBack(g, minX, maxX, minZ, rand);
  if(A.soman) smBack(g, minX, maxX, minZ, rand);
  if(A.ipha) ipBack(g, minX, maxX, minZ, rand);
  if(A.gogu) gwBack(g, minX, maxX, minZ, rand);
  if(A.cheongmyeong) cmBack(g, minX, maxX, minZ, rand);
  if(A.chunbun) cnBack(g, minX, maxX, minZ, rand);
  if(A.gyeongchip) gcBack(g, minX, maxX, minZ, rand);
  if(A.usu) gsBack(g, minX, maxX, minZ, rand);
  if(A.ipchun) mnBack(g, minX, maxX, minZ, rand);
  if(A.daehan) jgBack(g, minX, maxX, minZ, rand);
  if(A.sohan) cjBack(g, minX, maxX, minZ, rand);
  if(A.daeseol) grBack(g, minX, maxX, minZ, rand);
  if(A.soseol) sbBack(g, minX, maxX, minZ, rand);
  if(A.ipdong) kjBack(g, minX, maxX, minZ, rand);
  if(A.sanggang) gkBack(g, minX, maxX, minZ, rand);
  if(A.chuseok) ggBack(g, minX, maxX, minZ, rand);
  if(A.baekjung) pmBack(g, minX, maxX, minZ, rand);
  if(A.chilseok) okBack(g, minX, maxX, minZ, rand);
  if(A.dano) swBack(g, minX, maxX, minZ, rand);
  if(A.monae) bmBack(g, minX, maxX, minZ, rand);
  if(A.daeboreum) jbBack(g, minX, maxX, minZ, rand);
  if(A.seollal) ynBack(g, minX, maxX, minZ, rand);
  if(A.dongji) djBack(g, minX, maxX, minZ, rand);
  if(A.snowpost) poBack(g, minX, maxX, minZ, rand);
  if(A.persimmon) gjBack(g, minX, maxX, minZ, rand);
  if(A.sportsday) sdBack(g, minX, maxX, minZ, rand);
  if(A.melonfield) wmBack(g, minX, maxX, minZ, rand);
  if(A.sakura) cbBack(g, minX, maxX, minZ, rand);
  if(A.icefish) fhBack(g, minX, maxX, minZ, rand);
  if(A.sledhill) slBack(g, minX, maxX, minZ, rand);
  if(A.maple) dfBack(g, minX, maxX, minZ, rand);
  if(A.teafield) tfBack(g, minX, maxX, minZ);
  if(A.bamboo){ groveBack(g, minX, maxX, minZ); laneMarks(g, battle); }
  if(A.laundry){ laundryBack(g, minX, maxX, minZ); for(const t of battle.tiles.values()) if(t.tub) tubObj(g, t); }
  if(A.pottery){ potteryBack(g, minX, maxX, minZ); for(const t of battle.tiles.values()) if(t.kiln) kilnObj(g, t); }
  if(A.pasture){ farmBack(g, minX, maxX, minZ); for(const h of (battle.penList ? battle.penList() : [])) penFence(g, h); }
  if(A.forge) forgeRing(g, rand, minX, maxX, minZ, maxZ);
  if(A.greenhouse) glassHouse(g, rand, minX, maxX, minZ, maxZ);
  if(A.paper) lanternLines(g, rand, minX, maxX, minZ, maxZ);
  if(A.rail){ railTrack(g, battle); stationRow(g, rand, minX, maxX, minZ, maxZ); }
  // 기름통
  E.barrels = new Map();
  for(const t of battle.tiles.values()) if(t.barrel){ const b = E.props.barrel.clone(true); const { x, z } = hexPos(t.q, t.r); b.position.set(x, E.tileY.get(key(t.q, t.r)), z); b.scale.setScalar(4.2); b.traverse(o => { if(o.isMesh){ o.castShadow = true; o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(0xd06a3a)); } }); g.add(b); E.barrels.set(key(t.q, t.r), b); }
  // 전술 탁자: 판 아래 두꺼운 나무와 양피지 테두리
  const w = maxX - minX + HW * 3.2, d2 = maxZ - minZ + HZ * 3.4;
  const parch = new THREE.Mesh(new THREE.BoxGeometry(w + 14, 0.3, d2 + 14), new THREE.MeshStandardMaterial({ color: A.edge, roughness: 0.95 }));
  parch.position.set(cx, -0.62, cz); parch.receiveShadow = true; if(!A.sky8) g.add(parch);
  const table = new THREE.Mesh(new THREE.BoxGeometry(w + 18, 1.6, d2 + 18), new THREE.MeshStandardMaterial({ color: A.table, roughness: 0.8 }));
  table.position.set(cx, -1.6, cz); table.receiveShadow = true; if(!A.sky8) g.add(table);
  cloudG.clear(); cloudMap.clear(); cloudWarnG.clear(); setTimes(battle.timeList ? battle.timeList() : []); setBeams(battle.lightState ? { lights: battle.lightState(), lit: battle.litList() } : null, true); setBeamWarn(null); setMirrors(battle.mirrorList ? battle.mirrorList() : []); setEmbers(null); setFlags([]); initGears(battle); setDreams(battle.dreamList ? battle.dreamList() : [], { init: true }); setPaints(battle.map.prism ? { tiles: battle.paintList() } : { tiles: [] }); setFruits(battle.map.wildwood ? battle.fruitList() : [], { init: true }); setAnvils(battle.map.forge ? battle.anvilList() : [], { init: true }); setFlowers(battle.map.greenhouse ? battle.flowerList() : [], { init: true }); setCranes(battle.map.paper ? battle.cranePairs() : [], { init: true }); setTrainWarn(null); setSpouts(battle.map.whale ? battle.holeList() : []); setTollMarks(null); vineG.clear(); vineMap.clear(); setVines(battle.map.sprout ? battle.vineList() : [], null); setHarvestWarn(false); setAnchors(battle.map.skyloom ? { list: battle.anchorList(), pairs: battle.threadPairs().map(([a, b]) => ({ a: { q: a.q, r: a.r }, b: { q: b.q, r: b.r } })), live: battle.threadLines().map(L => ({ a: L.a, b: L.b, side: L.side })) } : null); initDawn(battle); setBooks(battle.bookList ? battle.bookList() : [], { init: true }); setMirrorWarn(null); setEchoes(battle.echoList ? battle.echoList() : []); setSongWarn(null); setStalls(battle.stallList ? battle.stallList() : []); setFestWarn(null); setMirages(battle.mirageList ? battle.mirageList() : []); setGlareWarn(null); setIce(battle.iceList ? battle.iceList() : []); setAuroraWarn(null); scopeG.clear(); scopeMap.clear(); setScopes(battle.scopeList ? battle.scopeList() : []); setMeteorWarn(null); dlLampG.clear(); dlLampMap.clear(); setDreamLamps(battle.lampList ? battle.lampList() : []); setDreamWarnZ(null); setPools(battle.poolList ? battle.poolList() : []); setLakeWarn(null); setFlies(battle.map && battle.map.marsh && battle.flyList ? battle.flyList() : [], null, true); setDials(battle.map && battle.map.cloudgarden && battle.dialList ? battle.dialList() : [], null, true); setCorals(battle.map && battle.map.coral && battle.coralList ? battle.coralList() : [], null, true); setBelts(battle.map && battle.map.desertrail && battle.beltList ? battle.beltList() : [], null, true); setFalls(battle.map && battle.map.upfall && battle.fallList ? battle.fallList() : [], null, true); setKnolls(battle.map && battle.map.giant && battle.knollList ? battle.knollList() : [], null, true); setOrgels(battle.map && battle.map.orgel && battle.orgelList ? battle.orgelList() : [], null, true); setTramps(battle.map && battle.map.circus && battle.trampList ? battle.trampList() : [], null, true); setUmbs(battle.map && battle.map.rainy && battle.umbList ? battle.umbList() : [], null, true); setRainWarn(null); setSaws(battle.map && battle.map.seesaw && battle.sawList ? battle.sawList() : [], null, true); setBalloons(battle.ballList ? battle.ballList() : [], null, true); setGolds(battle.map && battle.map.hoard && battle.goldList ? battle.goldList() : [], null, true); setBreathWarn(null); setCandies(battle.map && battle.map.candy && battle.candyList ? battle.candyList() : [], null, true); setRushWarn(false); setBees(battle.map && battle.map.bee && battle.hiveList ? battle.hiveList() : [], battle.map && battle.map.bee && battle.nectarList ? battle.nectarList() : [], null, true); setDominos(battle.domList ? battle.domList() : [], null, true); setSprings(battle.springList ? battle.springList() : [], null, true); setSands(battle.sandList ? battle.sandList() : [], null, true); setMortars(battle.mortarList ? battle.mortarList() : [], null, true); setSheep(battle.map && battle.map.pasture && battle.sheepList ? battle.sheepList() : [], null, true); setSheepAim([]); setPots(battle.map && battle.map.pottery && battle.potList ? battle.potList() : [], null, true); setTops(battle.map && battle.map.market && battle.topList ? battle.topList() : [], null, true); setTopAim([]); setRipples(battle.map && battle.map.pond && battle.ripList ? battle.ripList() : [], null, true); setRippleWarn(battle.map && battle.map.pond && battle.rippleRings ? battle.rippleRings([battle.rippleR(1)]) : []); setSoaps(battle.map && battle.map.laundry && battle.soapList ? battle.soapList() : [], null, true); setSoapAim([]); setGustWarn(battle.map && battle.map.bamboo && battle.laneRows ? { rows: battle.laneRows(), d: battle.gustDir(1) } : null); setTeas(battle.map && battle.map.teafield && battle.teaList ? battle.teaList() : [], null, true); setDrags(battle.map && battle.map.maple && battle.perchList ? battle.perchList() : [], null, true); setDragAim(battle.map && battle.map.maple && battle.dragAim ? battle.dragAim() : []); setSleds(battle.map && battle.map.sledhill && battle.sledList ? battle.sledList() : [], null, true); setSledAim(battle.map && battle.map.sledhill && battle.sledAim ? battle.sledAim() : []); setFishes(battle.map && battle.map.icefish && battle.fishList ? battle.fishList() : [], null, true); setFishAim(battle.map && battle.map.icefish && battle.fishAim ? battle.fishAim() : []); setSakuras(battle.map && battle.map.sakura && battle.cherryList ? battle.cherryList() : [], [], null, true); setMelons(battle.map && battle.map.melonfield && battle.melonList ? battle.melonList() : [], null, true); setMelonAim(battle.map && battle.map.melonfield && battle.melonAim ? battle.melonAim() : []); setBaks(battle.map && battle.map.sportsday && battle.bakList ? battle.bakList() : [], null, true); setBakAim(battle.map && battle.map.sportsday && battle.bakAim ? battle.bakAim() : []); setGams(battle.map && battle.map.persimmon && battle.gamList ? battle.gamList() : [], [], null, true); setMails(battle.map && battle.map.snowpost && battle.mailList ? battle.mailList() : [], null, true); setMailAim(battle.map && battle.map.snowpost && battle.mailAim ? battle.mailAim() : []); setPats(battle.map && battle.map.dongji && battle.patList ? battle.patList() : [], null, true); setPatAim(battle.map && battle.map.dongji && battle.patAim ? battle.patAim() : []); setYeons(battle.map && battle.map.seollal && battle.yeonList ? battle.yeonList() : [], null, true); setYeonAim(battle.map && battle.map.seollal && battle.yeonAim ? battle.yeonAim() : []); setCans(battle.map && battle.map.daeboreum && battle.jbList ? battle.jbList() : [], null, true); setCanAim(battle.map && battle.map.daeboreum && battle.jbAim ? battle.jbAim() : []); setBmClouds(battle.map && battle.map.monae && battle.bmList ? battle.bmList() : [], null, true); setBmAim(battle.map && battle.map.monae && battle.bmAim ? battle.bmAim() : []); setSwings(battle.map && battle.map.dano && battle.swList ? battle.swList() : [], null, true); setSwingAim(battle.map && battle.map.dano && battle.swAim ? battle.swAim() : []); setMemils(battle.map && battle.map.chubun && battle.mwList ? battle.mwList() : [], null, true); setMemilAim(battle.map && battle.map.chubun && battle.mwAim ? battle.mwAim() : []); setGrapes(battle.map && battle.map.baengno && battle.bnList ? battle.bnList() : [], null, true); setGrapeAim(battle.map && battle.map.baengno && battle.bnAim ? battle.bnAim() : []); setCoils(battle.map && battle.map.cheoseo && battle.mgList ? battle.mgList() : [], null, true); setCoilAim(battle.map && battle.map.cheoseo && battle.mgAim ? battle.mgAim() : []); setCrickets(battle.map && battle.map.gaeul && battle.crList ? battle.crList() : [], null, true); setCricketAim(battle.map && battle.map.gaeul && battle.crAim ? battle.crAim() : []); setBenches(battle.map && battle.map.gyegok && battle.psList ? battle.psList() : [], null, true); setBenchAim(battle.map && battle.map.gyegok && battle.psAim ? battle.psAim() : []); setEaves(battle.map && battle.map.soseo && battle.nsList ? battle.nsList() : [], null, true); setEaveAim(battle.map && battle.map.soseo && battle.nsAim ? battle.nsAim() : []); setSunflowers(battle.map && battle.map.haji && battle.hjList ? battle.hjList() : [], null, true); setSunflowerAim(battle.map && battle.map.haji && battle.hjAim ? battle.hjAim() : []); setReaps(battle.map && battle.map.mangjong && battle.mjList ? battle.mjList() : [], null, true); setReapAim(battle.map && battle.map.mangjong && battle.mjAim ? battle.mjAim() : []); setMills(battle.map && battle.map.soman && battle.smList ? battle.smList() : [], null, true); setMillAim(battle.map && battle.map.soman && battle.smAim ? battle.smAim() : []); setIpaes(battle.map && battle.map.ipha && battle.ipList ? battle.ipList() : [], null, true); setIpaeAim(battle.map && battle.map.ipha && battle.ipAim ? battle.ipAim() : []); setSprouts(battle.map && battle.map.gogu && battle.gwList ? battle.gwList() : [], null, true); setSproutAim(battle.map && battle.map.gogu && battle.gwAim ? battle.gwAim() : []); setPipes(battle.map && battle.map.cheongmyeong && battle.cmList ? battle.cmList() : [], null, true); setPipeAim(battle.map && battle.map.cheongmyeong && battle.cmAim ? battle.cmAim() : []); setHalves(battle.map && battle.map.chunbun && battle.cbList ? battle.cbList() : [], null, true); setHalfAim(battle.map && battle.map.chunbun && battle.cbAim ? battle.cbAim() : []); setBurrows(battle.map && battle.map.gyeongchip && battle.gcList ? battle.gcList() : [], null, true); setBurrowAim(battle.map && battle.map.gyeongchip && battle.gcAim ? battle.gcAim() : []); setThaws(battle.map && battle.map.usu && battle.gsList ? battle.gsList() : [], null, true); setThawAim(battle.map && battle.map.usu && battle.gsAim ? battle.gsAim() : []); setGates(battle.map && battle.map.ipchun && battle.mnList ? battle.mnList() : [], null, true); setGateAim(battle.map && battle.map.ipchun && battle.mnAim ? battle.mnAim() : []); setSculpts(battle.map && battle.map.daehan && battle.jgList ? battle.jgList() : [], null, true); setSculptAim(battle.map && battle.map.daehan && battle.jgAim ? battle.jgAim() : []); setDesks(battle.map && battle.map.sohan && battle.cjList ? battle.cjList() : [], null, true); setDeskAim(battle.map && battle.map.sohan && battle.cjAim ? battle.cjAim() : []); setRoasts(battle.map && battle.map.daeseol && battle.grList ? battle.grList() : [], null, true); setRoastAim(battle.map && battle.map.daeseol && battle.grAim ? battle.grAim() : []); setPiles(battle.map && battle.map.soseol && battle.sbList ? battle.sbList() : [], null, true); setPileAim(battle.map && battle.map.soseol && battle.sbAim ? battle.sbAim() : []); setKimjangs(battle.map && battle.map.ipdong && battle.kjList ? battle.kjList() : [], null, true); setKimjangAim(battle.map && battle.map.ipdong && battle.kjAim ? battle.kjAim() : []); setMums(battle.map && battle.map.sanggang && battle.gkList ? battle.gkList() : [], null, true); setMumAim(battle.map && battle.map.sanggang && battle.gkAim ? battle.gkAim() : []); setCircles(battle.map && battle.map.chuseok && battle.ggList ? battle.ggList() : [], null, true); setCircleAim(battle.map && battle.map.chuseok && battle.ggAim ? battle.ggAim() : []); setDrums(battle.map && battle.map.baekjung && battle.pmList ? battle.pmList() : [], null, true); setDrumAim(battle.map && battle.map.baekjung && battle.pmAim ? battle.pmAim() : []); setNests(battle.map && battle.map.chilseok && battle.okList ? battle.okList() : [], null, true); setNestAim(battle.map && battle.map.chilseok && battle.okAim ? battle.okAim() : []); setSakAim(battle.map && battle.map.sakura && battle.sakAim ? battle.sakAim() : []); seaStars = null; if(A.harbor) seaSparkle(g, battle, rand); if(battle.map && battle.map.sky) setClouds(battle.cloudList(), true);
  E.board = g; E.scene.add(g);
  E.camT.copy(E.boardCenter);
  E.camDist = Math.max(20, E.boardSize * 1.05);
  E.sun.target.position.copy(E.boardCenter); E.sun.position.set(cx - 16, 22, cz + 12);
  return g;
}
/* 판의 생기: 풀 무더기(인스턴스), 꽃, 조약돌, 막별 떠다니는 입자(불티·모래 먼지·반딧불), 막별 빛 */
const _tuftGeo = (() => { const g = new THREE.ConeGeometry(0.07, 0.26, 4, 1); g.translate(0, 0.13, 0); return g; })();
const _bloomGeo = (() => { const g = new THREE.IcosahedronGeometry(0.06, 0); g.translate(0, 0.16, 0); return g; })();
const _pebGeo = new THREE.DodecahedronGeometry(0.08, 0);
const _mossGeo = (() => { const g = new THREE.CylinderGeometry(0.2, 0.24, 0.05, 7); g.translate(0, 0.02, 0); return g; })();
const _stemGeo = (() => { const g = new THREE.CylinderGeometry(0.012, 0.016, 0.34, 4); g.translate(0, 0.17, 0); return g; })();
const _glassFlGeo = (() => { const parts = []; for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; const o = new THREE.OctahedronGeometry(0.07, 0); o.scale(0.5, 1.4, 0.5); o.rotateZ(0.9); o.rotateY(a); o.translate(Math.cos(a) * 0.06, 0.36, -Math.sin(a) * 0.06); parts.push(o.toNonIndexed()); } const c = new THREE.OctahedronGeometry(0.05, 0).toNonIndexed(); c.translate(0, 0.38, 0); parts.push(c);
  const pos = []; for(const p of parts) pos.push(...p.attributes.position.array); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
const _cobbleGeo = (() => { const g = new THREE.CylinderGeometry(0.2, 0.22, 0.05, 6); g.userData.flat = true; return g; })();
const _crackGeo = (() => { const parts = []; let px = 0, pz = 0; for(let i = 0; i < 4; i++){ const a = (i % 2 ? 0.6 : -0.5) + i * 0.3; const L = 0.18 + i * 0.03; const b = new THREE.BoxGeometry(0.03, 0.01, L); b.rotateY(a); b.translate(px + Math.sin(a) * L / 2, 0, pz + Math.cos(a) * L / 2); parts.push(b.toNonIndexed()); px += Math.sin(a) * L; pz += Math.cos(a) * L; }
  const pos = []; for(const p of parts) pos.push(...p.attributes.position.array); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.translate(-px / 2, 0, -pz / 2); g.userData.flat = true; return g; })();
const _ashGeo = (() => { const g = new THREE.DodecahedronGeometry(0.14, 0); g.scale(1.4, 0.4, 1.2); g.translate(0, 0.03, 0); g.userData.flat = true; return g; })();
const _shardGeo = (() => { const g = new THREE.ConeGeometry(0.07, 0.42, 3); g.translate(0, 0.16, 0); g.scale(1, 1, 0.3); return g; })();
const _paperGeo = (() => { const g = new THREE.PlaneGeometry(0.16, 0.21); g.rotateX(-Math.PI / 2); g.translate(0, 0.012, 0); g.userData.flat = true; return g; })();
const _inkGeo = (() => { const g = new THREE.CircleGeometry(0.13, 9); const a = g.attributes.position; for(let i = 1; i < a.count; i++){ const k = 0.7 + ((i * 37) % 11) / 18; a.setX(i, a.getX(i) * k); a.setY(i, a.getY(i) * k); } g.rotateX(-Math.PI / 2); g.translate(0, 0.01, 0); g.userData.flat = true; return g; })();
const _rivetGeo = (() => { const g = new THREE.CylinderGeometry(0.06, 0.07, 0.04, 8); g.translate(0, 0.02, 0); g.userData.flat = true; return g; })(); const _screwGeo = (() => { const a = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 6).toNonIndexed(); const b = new THREE.CylinderGeometry(0.018, 0.018, 0.16, 5); b.rotateZ(Math.PI / 2); b.translate(0.08, 0, 0); const bb = b.toNonIndexed(); const pos = [...a.attributes.position.array, ...bb.attributes.position.array]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.translate(0, 0.025, 0); g.userData.flat = true; return g; })();
const _glyphTex = []; function glyphTex(i){ if(_glyphTex[i]) return _glyphTex[i]; const ch = '가나다라마바사아자ㄱㄴㅎ✦☾ΩΣ'[i % 16]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = 'bold 44px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#9fd8ff'; g.shadowBlur = 10; g.fillText(ch, 32, 34); return (_glyphTex[i] = new THREE.CanvasTexture(c)); }
let _mote = null;
let _ray; function rayTex(){ if(_ray) return _ray; const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d'); const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 32, 128); g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 32, 128); _ray = new THREE.CanvasTexture(c); return _ray; }
function moteTex(){ if(_mote) return _mote; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); _mote = new THREE.CanvasTexture(c); return _mote; }
function boardLife(g, A, tufts, blooms, pebs, minX, maxX, minZ, maxZ, battle){
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const inst = (geo, list, mat, colors, scale) => { if(!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length * (geo === _tuftGeo ? 3 : 1)); let k = 0;
    for(const [x, y, z, r] of list){ const reps = geo === _tuftGeo ? 3 : 1; for(let j = 0; j < reps; j++){ const a = j * 2.1 + r * 6; p.set(x + Math.cos(a) * 0.06 * j, y, z + Math.sin(a) * 0.06 * j); q.setFromEuler(geo.userData.flat ? new THREE.Euler(0, a, 0) : new THREE.Euler((r - 0.5) * 0.5 + (j - 1) * 0.25, a, (j - 1) * 0.3)); const s2 = scale * (0.7 + r * 0.6) * (j ? 0.8 : 1); sc.set(s2, s2 * (0.8 + r * 0.5), s2); m4.compose(p, q, sc); im.setMatrixAt(k, m4); col.setHex(colors[(Math.floor(r * 97) + j) % colors.length]); im.setColorAt(k, col); k++; } }
    im.count = k; im.castShadow = false; im.receiveShadow = true; g.add(im); };
  if(!A.noTuft) inst(_tuftGeo, tufts, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), A.tuft || [0x7fa860], 1);
  inst(_bloomGeo, blooms, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x222222, flatShading: true }), A.bloom || [0xffffff], 1);
  inst(_pebGeo, pebs, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), [0x9a958c, 0x8a857c, 0xb0aaa0], 1);
  E.glassMat = null;
  E.crackMat = null; E.constMat = null;
  if((A.fest || A.orgel) && battle){ // 등불 축제 거리·오르골 마을: 칸마다 납작한 돌 포장 조각
    const stones = []; let n = 0; for(const t of battle.tiles.values()){ if(t.t === 'rock' || t.t === 'deep' || t.t === 'void') continue; const { x, z } = hexPos(t.q, t.r); const y = E.tileY.get(key(t.q, t.r)) || TOP;
      for(let i = 0; i < 7; i++){ n++; const a = i / 7 * Math.PI * 2 + (t.q * 0.7 + t.r * 1.3); const rr = i === 0 ? 0 : S * (0.38 + ((n * 37) % 10) / 40); stones.push([x + Math.cos(a) * rr, y + 0.005, z + Math.sin(a) * rr, ((n * 13) % 17) / 17]); } }
    inst(_cobbleGeo, stones, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), A.orgel ? [0xe8d8d0, 0xd8c4cc, 0xf0e4dc, 0xc8b4c0] : [0xa8968a, 0x8a786c, 0xb8a698, 0x7a685e], 1); }
  if(A.ashen){ // 잿빛 왕좌: 빛나는 갈라진 틈, 검은 재 더미, 타다 남은 숯
    const cm = new THREE.MeshBasicMaterial({ color: 0xff6a1a, toneMapped: false }); E.crackMat = cm;
    const cracks = tufts.filter((_, i) => i % 2 === 0).map(([x, y, z, r]) => [x, y + 0.012, z, r]);
    inst(_crackGeo, cracks, cm, [0xffffff], 1.2);
    inst(_ashGeo, tufts.filter((_, i) => i % 2 === 1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), [0x2a2426, 0x3a3234, 0x4a4244], 1.3);
    inst(_pebGeo, pebs, new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: 0xff4a10, emissiveIntensity: 0.35, flatShading: true }), [0x1a1416, 0x2a2022], 1.3);
  }
  if(A.clock){ // 별의 시계탑: 놋쇠 리벳, 흩어진 나사, 바닥에 빛나는 별자리 선
    inst(_rivetGeo, pebs, new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.3, flatShading: true }), [0xd8a850, 0xb8883a, 0x8a8a96], 1.2);
    inst(_screwGeo, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.35, flatShading: true }), [0x9a9aa8, 0xc8984a], 1.1);
    const pts = []; const R = rng(77); const stars = []; for(let i = 0; i < 14; i++) stars.push([minX + R() * (maxX - minX), minZ + R() * (maxZ - minZ)]);
    for(let i = 0; i < stars.length; i++){ const a = stars[i]; let bj = -1, bd = 1e9; for(let j = 0; j < stars.length; j++){ if(j === i) continue; const d = Math.hypot(stars[j][0] - a[0], stars[j][1] - a[1]); if(d < bd && d > 1.5){ bd = d; bj = j; } } if(bj >= 0 && bd < 7){ const b = stars[bj]; pts.push(a[0], TOP + 0.03, a[1], b[0], TOP + 0.03, b[1]); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const lm = new THREE.LineBasicMaterial({ color: 0xb8a0ff, transparent: true, opacity: 0.55, toneMapped: false }); g.add(new THREE.LineSegments(lg, lm)); E.constMat = lm;
    for(const [x, z] of stars){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xd8c8ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(x, TOP + 0.15, z); sp.scale.setScalar(0.6); g.add(sp); } }
  E.glyphs = null;
  if(A.library){ // 구름 위 도서관: 흩어진 종이·잉크 얼룩·떠다니는 빛나는 글자
    inst(_paperGeo, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), [0xfff8e8, 0xf4ecd8, 0xe8dcc8], 1.1);
    inst(_inkGeo, pebs.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.85 }), [0x1a2440, 0x2a2a5a, 0x1a1a2a], 1.2);
    E.glyphs = []; for(let i = 0; i < 18; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(i), color: i % 3 ? 0xcfe8ff : 0xfff0c8, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.userData = { x: minX + Math.random() * (maxX - minX), z: minZ + Math.random() * (maxZ - minZ), y0: 0.8 + Math.random() * 2.2, ph: Math.random() * 6, sp: 0.15 + Math.random() * 0.2 }; sp.scale.setScalar(0.32); g.add(sp); E.glyphs.push(sp); } }
  E.winds = null;
  if(A.skyloom){ // 깨어난 하늘: 흩날린 꽃잎·깃털·지나가는 바람결
    const petal = new THREE.PlaneGeometry(0.1, 0.07); petal.rotateX(-Math.PI / 2); petal.translate(0, 0.012, 0); petal.userData.flat = true;
    inst(petal, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, emissive: 0x401828 }), [0xff9ac0, 0xffc8dc, 0xffffff, 0xffb0c8], 1.3);
    const fth = new THREE.ConeGeometry(0.035, 0.26, 4); fth.rotateZ(Math.PI / 2); fth.translate(0, 0.02, 0); fth.userData.flat = true;
    inst(fth, pebs, new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x303040 }), [0xffffff, 0xf4f0ff, 0xe8f4ff], 1.2);
    E.winds = []; const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    for(let i = 0; i < 14; i++){ const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2 + Math.random() * 1.5, 0.05), wm.clone()); w.userData = { z: minZ + Math.random() * (maxZ - minZ), y: 0.6 + Math.random() * 2.2, ph: Math.random(), sp: 0.08 + Math.random() * 0.08, x0: minX - 4, x1: maxX + 4 }; g.add(w); E.winds.push(w); } }
  E.plank = null;
  if(A.dreamsea){ // 잠든 별의 바다: 조개·불가사리·물가의 빛나는 플랑크톤
    inst(_shellGeo, pebs.filter((_, i) => i % 2 === 0), shellM, [0xf4e8dc, 0xffd8d0, 0xe8dcff, 0xfff0c8], 1.2);
    const sf = new THREE.ExtrudeGeometry(_star5Shape(), { depth: 0.04, bevelEnabled: false }); sf.rotateX(-Math.PI / 2); sf.scale(0.28, 1, 0.28); sf.userData.flat = true;
    inst(sf, tufts.filter((_, i) => i % 5 === 0), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x5a2010, flatShading: true }), [0xff9a5a, 0xffb87a, 0xff7a8a], 1);
    E.plank = []; const shore = [...battle.tiles.values()].filter(t => t.t === 'shallow' || t.t === 'deep');
    for(let i = 0; i < Math.min(140, shore.length * 6); i++){ const t = shore[i % shore.length]; const p = hexPos(t.q, t.r); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: i % 4 ? 0x6ae8ff : 0xb8fff0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.userData = { x: p.x + (Math.random() - 0.5) * 1.6, z: p.z + (Math.random() - 0.5) * 1.6, y: (t.t === 'deep' ? -0.2 : -0.04) + 0.05, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.4 }; sp.scale.setScalar(0.12 + Math.random() * 0.1); g.add(sp); E.plank.push(sp); } }
  if(A.dreamisle){ // 꿈꾸는 등대 섬: 판 위에 떨어진 빛나는 작은 별·초승달 조각
    const sf = new THREE.ExtrudeGeometry(_star5Shape(), { depth: 0.03, bevelEnabled: false }); sf.rotateX(-Math.PI / 2); sf.scale(0.2, 1, 0.2); sf.userData.flat = true;
    inst(sf, tufts.filter((_, i) => i % 4 === 0), new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0xffd27a, emissiveIntensity: 0.7, flatShading: true }), [0xfff0b8, 0xffe08a, 0xe8d8ff], 1);
    const mn = new THREE.Shape(); mn.absarc(0, 0, 0.5, 0.995, Math.PI * 2 - 0.995, false); mn.absarc(0.25, 0, 0.42, Math.PI * 2 - 1.518, 1.518, true);
    const mg = new THREE.ExtrudeGeometry(mn, { depth: 0.03, bevelEnabled: false, curveSegments: 14 }); mg.rotateX(-Math.PI / 2); mg.scale(0.26, 1, 0.26); mg.userData.flat = true;
    inst(mg, tufts.filter((_, i) => i % 9 === 3), new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0xb8a0ff, emissiveIntensity: 0.6, flatShading: true }), [0xe8dcff, 0xd0c0ff], 1); }
  if(A.marsh){ // 반딧불 늪: 판 위 빛나는 작은 버섯과 물웅덩이
    const ms = new THREE.ConeGeometry(0.07, 0.07, 6); ms.translate(0, 0.08, 0);
    inst(ms, tufts.filter((_, i) => i % 6 === 2), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x9aff6a, emissiveIntensity: 0.8, flatShading: true }), [0xd8ff8a, 0xb8ff6a, 0xfff0a0], 1);
  }
  if(A.lakecastle){ // 거울 호수의 성: 판 위 작은 연잎과 하얀 연꽃
    const lp = new THREE.CylinderGeometry(0.5, 0.5, 0.03, 16, 1, false, 0.3, Math.PI * 2 - 0.6); lp.scale(0.32, 1, 0.32); lp.userData.flat = true;
    inst(lp, tufts.filter((_, i) => i % 4 === 1), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), [0x4a9a7a, 0x5aaa88, 0x3e8a6c], 1);
    const lo = new THREE.OctahedronGeometry(0.09, 0); lo.scale(1, 0.7, 1);
    inst(lo, tufts.filter((_, i) => i % 11 === 5), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffc8e0, emissiveIntensity: 0.3, flatShading: true }), [0xffe0ee, 0xffffff, 0xffc8e0], 1); }
  E.prismMotes = null; E.upLeaves = null; E.rays = null; E.furnaces = null; E.lanterns = null; E.whaleTail = null; E.skyLan = null; E.whaleFins = []; E.keepClock = null; E.keepBell = null;
  if(A.prism){ // 무지개 협곡: 물감 방울 자국·붓 자국·떠다니는 무지개 빛 알갱이
    const blot = new THREE.CircleGeometry(0.11, 9); blot.rotateX(-Math.PI / 2); blot.translate(0, 0.014, 0); blot.userData.flat = true;
    const pc = [0xff4a5a, 0xffc830, 0x3a7aff, 0x5ad06a, 0xb05aff, 0xff8a3a];
    inst(blot, [...pebs.filter((_, i) => i % 2 === 0), ...tufts.filter((_, i) => i % 6 === 0)], new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.1, emissive: 0x201010 }), pc, 1.15);
    const stroke = new THREE.PlaneGeometry(0.34, 0.1); stroke.rotateX(-Math.PI / 2); stroke.translate(0, 0.016, 0); stroke.userData.flat = true;
    inst(stroke, tufts.filter((_, i) => i % 9 === 2), new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide, emissive: 0x181010 }), pc, 1.2);
    E.prismMotes = []; for(let i = 0; i < 40; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: pc[i % pc.length], transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.userData = { x: minX + Math.random() * (maxX - minX), z: minZ + Math.random() * (maxZ - minZ), y0: 0.4 + Math.random() * 2.4, ph: Math.random() * 6.28, sp: 0.1 + Math.random() * 0.15 }; sp.scale.setScalar(0.16 + Math.random() * 0.1); g.add(sp); E.prismMotes.push(sp); } }
  if(A.wildwood){ // 거꾸로 숲: 떨어진 잎·작은 버섯·떨어진 열매 껍질
    const leaf = new THREE.PlaneGeometry(0.13, 0.08); leaf.rotateX(-Math.PI / 2); leaf.translate(0, 0.012, 0); leaf.userData.flat = true;
    inst(leaf, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), [0xd8a040, 0xc8702a, 0x8ab84a, 0xe8c060], 1.3);
    const mush = new THREE.SphereGeometry(0.06, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2); mush.translate(0, 0.05, 0);
    inst(mush, pebs, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x201010 }), [0xc84a5a, 0xe8a040, 0xf4ecd8], 1.3);
    const moss = new THREE.CircleGeometry(0.16, 7); moss.rotateX(-Math.PI / 2); moss.translate(0, 0.01, 0); moss.userData.flat = true;
    inst(moss, tufts.filter((_, i) => i % 3 === 1), new THREE.MeshStandardMaterial({ roughness: 1, emissive: 0x0a1a08 }), [0x3e6a34, 0x4a7a3a, 0x355e2e], 1.4);
    // 거꾸로 부는 바람: 잎이 땅에서 하늘로 떠오름 + 거꾸로 숲 틈 빛줄기
    const lm = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, emissive: 0x2a1a00, emissiveIntensity: 0.4 }); const lg = new THREE.PlaneGeometry(0.26, 0.15);
    E.upLeaves = []; const lc = [0xe8b040, 0xd8782a, 0x9ac84a, 0xf0d070]; for(let i = 0; i < 70; i++){ const m = new THREE.Mesh(lg, lm.clone()); m.material.color.setHex(lc[i % lc.length]);
      m.userData = { x: minX + Math.random() * (maxX - minX), z: minZ + Math.random() * (maxZ - minZ), ph: Math.random(), sp: 0.06 + Math.random() * 0.06, sw: 0.3 + Math.random() * 0.5, rs: 2 + Math.random() * 3 }; g.add(m); E.upLeaves.push(m); }
    const rm = new THREE.MeshBasicMaterial({ map: rayTex(), color: 0xfff0b0, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    E.rays = []; for(let i = 0; i < 6; i++){ const ry = new THREE.Mesh(new THREE.PlaneGeometry(2 + Math.random() * 1.6, 9), rm.clone()); const x = minX + (0.15 + 0.7 * Math.random()) * (maxX - minX), z = minZ + (0.15 + 0.7 * Math.random()) * (maxZ - minZ);
      ry.position.set(x, TOP + 4.2, z); ry.rotation.set(0, Math.random() * 3.14, 0.22); ry.userData = { ph: Math.random() * 6.28, o: 0.3 + Math.random() * 0.2 }; g.add(ry); E.rays.push(ry); }
  }
  if(A.forge){ // 별빛 대장간: 바닥 그을음·쇳조각·식은 별쇠 알갱이·빛나는 쇳물 틈
    const cm = new THREE.MeshBasicMaterial({ color: 0xff6a1a, toneMapped: false }); E.crackMat = cm; inst(_crackGeo, tufts.filter((_, i) => i % 4 === 1).map(([x, y, z, r]) => [x, y + 0.012, z, r]), cm, [0xffffff], 1.1);
    const soot = new THREE.CircleGeometry(0.17, 8); soot.rotateX(-Math.PI / 2); soot.translate(0, 0.01, 0); soot.userData.flat = true;
    inst(soot, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 1 }), [0x3a2e2a, 0x4a3a34, 0x2e2422], 1.4);
    const scrap = new THREE.BoxGeometry(0.14, 0.03, 0.06); scrap.translate(0, 0.02, 0);
    inst(scrap, pebs, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.7 }), [0x8a8a94, 0x6a6a74, 0xa89070], 1.3);
    const ore = new THREE.OctahedronGeometry(0.05); ore.translate(0, 0.05, 0);
    inst(ore, [...blooms, ...tufts.filter((_, i) => i % 7 === 3)], new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0xff7a20, emissiveIntensity: 1.2 }), [0xffb060, 0xffd080, 0xff8a40], 1.2);
  }
  if(A.greenhouse){ // 달빛 온실: 이끼 방석·작은 흰 꽃·떨어진 꽃잎
    const moss = new THREE.CircleGeometry(0.15, 7); moss.rotateX(-Math.PI / 2); moss.translate(0, 0.01, 0); moss.userData.flat = true;
    inst(moss, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ roughness: 1 }), [0x3e6a5a, 0x4a7a6a, 0x355e50], 1.4);
    const pet = new THREE.CircleGeometry(0.05, 5); pet.rotateX(-Math.PI / 2); pet.translate(0, 0.014, 0); pet.userData.flat = true;
    inst(pet, [...tufts.filter((_, i) => i % 3 === 1), ...pebs], new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x30304a }), [0xe8e4ff, 0xfff4f8, 0xc8d8ff], 1.3);
    const rm = new THREE.MeshBasicMaterial({ map: rayTex(), color: 0xc8d8ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); // 유리 지붕 사이로 드는 달빛 줄기
    E.rays = []; for(let i = 0; i < 5; i++){ const ry = new THREE.Mesh(new THREE.PlaneGeometry(1.8 + Math.random() * 1.4, 9), rm.clone()); ry.position.set(minX + (0.15 + 0.7 * Math.random()) * (maxX - minX), TOP + 4.2, minZ + (0.15 + 0.7 * Math.random()) * (maxZ - minZ)); ry.rotation.set(0, 0, -0.25); ry.userData = { ph: Math.random() * 6.28, o: 0.22 + Math.random() * 0.14 }; g.add(ry); E.rays.push(ry); }
    const pool = new THREE.CircleGeometry(0.7, 20); pool.rotateX(-Math.PI / 2); pool.translate(0, 0.016, 0); pool.userData.flat = true;
    inst(pool, tufts.filter((_, i) => i % 11 === 5), new THREE.MeshBasicMaterial({ color: 0x8aa0d8, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), [0xffffff], 1);
  }
  if(A.whale){ // 구름 고래 등: 따개비·작은 구름 방울·물방울
    const barn = new THREE.ConeGeometry(0.08, 0.1, 6); barn.translate(0, 0.05, 0);
    inst(barn, pebs, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), [0xd8d0c4, 0xc8c0b4, 0xe8e0d8], 1.3);
    const puff = new THREE.IcosahedronGeometry(0.12, 1); puff.scale(1.3, 0.6, 1.1); puff.translate(0, 0.05, 0);
    inst(puff, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ roughness: 1, emissive: 0xcfe4ff, emissiveIntensity: 0.2 }), [0xffffff, 0xf0f6ff], 1.2);
  }
  if(A.beach){ // 바닷가: 조개껍데기·불가사리·모래 물결
    const sh = new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); sh.scale(1, 0.45, 0.85); sh.translate(0, 0.005, 0); sh.userData.flat = true;
    inst(sh, blooms, new THREE.MeshStandardMaterial({ roughness: 0.4 }), [0xffb0c0, 0xffffff, 0xffd8a8, 0xf0c8e0], 1.3);
    const sf = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.035 : 0.09; i ? sf.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sf.moveTo(r, 0); }
    const sfg = new THREE.ShapeGeometry(sf); sfg.rotateX(-Math.PI / 2); sfg.translate(0, 0.012, 0); sfg.userData.flat = true;
    inst(sfg, pebs.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), [0xff8a4a, 0xff6a6a, 0xffb04a], 1.3);
    const rp = new THREE.BoxGeometry(0.5, 0.008, 0.03); rp.translate(0, 0.005, 0); rp.userData.flat = true;
    inst(rp, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 1 }), [0xc8ae7a, 0xd4bc8a], 1);
  }
  if(A.onsen){ // 온천 골짜기: 눈 자국·동백 꽃잎
    const sn = new THREE.CircleGeometry(0.16, 9); sn.rotateX(-Math.PI / 2); sn.translate(0, 0.012, 0); sn.userData.flat = true;
    inst(sn, pebs, new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.85 }), [0xffffff, 0xf0f6fa], 1.3);
  }
  if(A.toy){ // 다락: 굴러다니는 구슬·나무 바닥 못
    const gr = new THREE.BoxGeometry(0.7, 0.006, 0.025); gr.translate(0, 0.004, 0); gr.userData.flat = true; // 마루 나뭇결
    inst(gr, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), [0x8a6038, 0x9a7048, 0x7a5430], 1);
    const mb = new THREE.SphereGeometry(0.05, 8, 6); mb.translate(0, 0.05, 0);
    inst(mb, blooms, new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.9 }), [0xff4a4a, 0x4a8aff, 0xffd040, 0x5ad88a], 1.2);
    const nl = new THREE.CylinderGeometry(0.025, 0.025, 0.01, 6); nl.translate(0, 0.01, 0); nl.userData.flat = true;
    inst(nl, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ metalness: 0.8, roughness: 0.4 }), [0x5a5a5a, 0x7a7a7a], 1.2);
  }
  if(A.bee){ // 꿀벌 왕국: 꿀 방울·꽃잎
    const dr = new THREE.SphereGeometry(0.05, 8, 6); dr.scale(1, 0.5, 1); dr.translate(0, 0.02, 0); dr.userData.flat = true;
    inst(dr, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.15, emissive: 0x5a3000, emissiveIntensity: 0.35 }), [0xffb020, 0xffc840], 1.4);
    const pt = new THREE.CircleGeometry(0.06, 5); pt.rotateX(-Math.PI / 2); pt.translate(0, 0.015, 0); pt.userData.flat = true;
    inst(pt, blooms, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), [0xffffff, 0xffe0f0, 0xfff0a0], 1.3);
  }
  if(A.candy){ // 별사탕 과자 공장: 흩뿌린 스프링클·작은 별사탕
    const sp = new THREE.CapsuleGeometry(0.018, 0.08, 2, 6); sp.rotateZ(Math.PI / 2); sp.translate(0, 0.02, 0); sp.userData.flat = true;
    inst(sp, tufts, new THREE.MeshStandardMaterial({ roughness: 0.4 }), [0xff4a8a, 0x6ac8ff, 0xffd040, 0x8ae0a0, 0xffffff], 1.4);
    const st = new THREE.OctahedronGeometry(0.05, 0); st.translate(0, 0.05, 0);
    inst(st, blooms, new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x2a1a2a, emissiveIntensity: 0.4 }), [0xff8ac8, 0xfff0a0, 0x8ad8ff], 1.3);
  }
  if(A.hoard){ // 잠든 용의 보물 창고: 흩어진 금화·보석
    const cn = new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10); cn.translate(0, 0.01, 0); cn.userData.flat = true;
    inst(cn, tufts, new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.3 }), [0xffd040, 0xe8b830, 0xfff0a0], 1.5);
    const gm = new THREE.OctahedronGeometry(0.05, 0); gm.translate(0, 0.05, 0);
    inst(gm, blooms, new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.3, emissive: 0x331a10, emissiveIntensity: 0.5 }), [0xd8384a, 0x6a8aff, 0x5ad88a], 1.3);
  }
  if(A.balloonsky){ // 꽃잎 열기구 하늘길: 떨어진 꽃잎
    const pet = new THREE.CircleGeometry(0.07, 5); pet.rotateX(-Math.PI / 2); pet.translate(0, 0.015, 0); pet.scale(1, 1, 0.6); pet.userData.flat = true;
    inst(pet, tufts, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), [0xff8ab8, 0xffb8d0, 0xffffff, 0xffd8e8], 1.6);
  }
  if(A.playground){ // 노을 진 거인 놀이터: 모래 알갱이·흩어진 유리구슬
    const sand = new THREE.CircleGeometry(0.12, 6); sand.rotateX(-Math.PI / 2); sand.translate(0, 0.012, 0); sand.userData.flat = true;
    inst(sand, tufts, new THREE.MeshStandardMaterial({ roughness: 1 }), [0xe8c890, 0xd8b078, 0xf0d8a8], 1.4);
    const mb = new THREE.SphereGeometry(0.045, 8, 6); mb.translate(0, 0.045, 0);
    inst(mb, blooms, new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85, emissive: 0x332211, emissiveIntensity: 0.3 }), [0x4ab8ff, 0xff7a4a, 0x7ad87a, 0xffd040], 1.3);
  }
  if(A.umbrella){ // 비 내리는 우산 숲: 물웅덩이와 작은 버섯
    const pud = new THREE.CircleGeometry(0.16, 10); pud.rotateX(-Math.PI / 2); pud.translate(0, 0.015, 0); pud.userData.flat = true;
    inst(pud, tufts, new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.6 }), [0x9ac8e8, 0x8ab8d8], 1.4);
    const mush = new THREE.SphereGeometry(0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); mush.translate(0, 0.06, 0);
    inst(mush, blooms, new THREE.MeshStandardMaterial({ roughness: 0.5 }), [0xff8a6a, 0xffd040, 0xe8e0d8], 1.2);
  }
  if(A.circus){ // 별빛 서커스 천막: 별 모양 색종이와 금빛 반짝이
    const conf = new THREE.PlaneGeometry(0.1, 0.06); conf.rotateX(-Math.PI / 2); conf.translate(0, 0.02, 0); conf.userData.flat = true;
    inst(conf, tufts, new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.12 }), [0xffd040, 0xff8ab8, 0x8ad8ff, 0xb8ff8a, 0xffffff], 1.5);
    const star = new THREE.OctahedronGeometry(0.05, 0); star.translate(0, 0.05, 0);
    inst(star, blooms, new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.4, emissive: 0xffd040, emissiveIntensity: 0.5 }), [0xffd040, 0xfff0b0], 1.3);
  }
  if(A.giant){ // 잠든 거인의 정원: 클로버 무리·데이지·이끼 돌, 떠다니는 꽃가루는 mote
    const clover = new THREE.CircleGeometry(0.07, 5); clover.rotateX(-Math.PI / 2); clover.translate(0, 0.02, 0); clover.userData.flat = true;
    inst(clover, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), [0x5aa03a, 0x6ab84a, 0x4a8a32], 1.6);
    const daisy = new THREE.CylinderGeometry(0.06, 0.06, 0.015, 8); daisy.translate(0, 0.09, 0);
    inst(daisy, blooms, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.1 }), [0xffffff, 0xfff4c0, 0xffd8e8], 1.2);
    const mstone = new THREE.DodecahedronGeometry(0.1, 0); mstone.scale(1.2, 0.6, 1); mstone.translate(0, 0.03, 0);
    inst(mstone, pebs, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), [0x9a9a88, 0x7a8a5a, 0x8a9a6a], 1.3);
  }
  if(A.upfall){ // 거꾸로 흐르는 폭포: 젖은 이끼 돌·물웅덩이·위로 떠오르는 물방울은 mote
    const moss = new THREE.DodecahedronGeometry(0.1, 0); moss.scale(1.3, 0.5, 1.1); moss.translate(0, 0.03, 0);
    inst(moss, pebs, new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), [0x4a9a5a, 0x3a8a4a, 0x6ab86a], 1.3);
    const pud = new THREE.CircleGeometry(0.32, 10); pud.rotateX(-Math.PI / 2); pud.translate(0, 0.014, 0); pud.userData.flat = true;
    inst(pud, tufts.filter((_, i) => i % 6 === 2), new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.6, depthWrite: false }), [0x9ad8f0, 0xb8e8ff], 1);
    const fern = new THREE.ConeGeometry(0.05, 0.22, 4); fern.translate(0, 0.11, 0);
    inst(fern, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), [0x3a9a4a, 0x6ac06a], 1.3);
    const lily = new THREE.CircleGeometry(0.11, 8, 0.4, Math.PI * 1.8); lily.rotateX(-Math.PI / 2); lily.translate(0, 0.02, 0); lily.userData.flat = true;
    inst(lily, tufts.filter((_, i) => i % 6 === 2), new THREE.MeshStandardMaterial({ roughness: 0.5 }), [0x4ab05a, 0x6ac870], 1.2);
    const wet = new THREE.SphereGeometry(0.035, 6, 4); wet.translate(0, 0.04, 0);
    inst(wet, tufts.filter((_, i) => i % 4 === 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85 }), [0xc8f4ff, 0xffffff], 1);
  }
  if(A.desertrail){ // 별빛 사막 기차: 모래 물결 자국, 반짝이는 유리 모래, 작은 별 모양 돌
    const rip = new THREE.TorusGeometry(0.28, 0.018, 3, 14, Math.PI * 0.8); rip.rotateX(-Math.PI / 2); rip.translate(0, 0.012, 0); rip.userData.flat = true;
    inst(rip, tufts.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 1 }), [0xc8b8d8, 0xb0a0c4], 1.2);
    const gl = new THREE.OctahedronGeometry(0.04, 0); gl.translate(0, 0.04, 0);
    inst(gl, [...tufts.filter((_, i) => i % 3 === 1), ...pebs], new THREE.MeshBasicMaterial({ toneMapped: false }), [0xfff0b0, 0xd8d0ff, 0xffffff], 1.2);
    const st = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.05 : 0.12; if(i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r); else st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }); sg.rotateX(-Math.PI / 2); sg.userData.flat = true;
    inst(sg, tufts.filter((_, i) => i % 7 === 3), new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: 0x6a5020, emissiveIntensity: 0.6 }), [0xffd870, 0xffe8a0], 1);
  }
  if(A.coral){ // 산호 등대 해구: 위에서 드는 빛줄기, 작은 산호 가지·조개, 물결 빛 무늬
    const rm = new THREE.MeshBasicMaterial({ map: rayTex(), color: 0x9ae8ff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    E.rays = []; for(let i = 0; i < 6; i++){ const ry = new THREE.Mesh(new THREE.PlaneGeometry(1.8 + Math.random() * 1.4, 10), rm.clone()); ry.position.set(minX + (0.15 + 0.7 * Math.random()) * (maxX - minX), TOP + 4.6, minZ + (0.15 + 0.7 * Math.random()) * (maxZ - minZ)); ry.rotation.set(0, 0, 0.15); ry.userData = { ph: Math.random() * 6.28, o: 0.2 + Math.random() * 0.14 }; g.add(ry); E.rays.push(ry); }
    const twig = new THREE.CylinderGeometry(0.015, 0.03, 0.18, 5); twig.translate(0, 0.09, 0);
    inst(twig, tufts.filter((_, i) => i % 3 === 1), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x401818, emissiveIntensity: 0.3 }), [0xff7a7a, 0xffa86a, 0xff8ab8], 1.3);
    inst(_shellGeo, pebs.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.5 }), [0xffe8dc, 0xf8d0c0, 0xfff4ec], 1.1);
    const caust = new THREE.CircleGeometry(0.5, 7); caust.rotateX(-Math.PI / 2); caust.translate(0, 0.016, 0); caust.userData.flat = true;
    inst(caust, tufts.filter((_, i) => i % 9 === 4), new THREE.MeshBasicMaterial({ color: 0x8af0ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }), [0xffffff], 1);
  }
  if(A.cloudgarden){ // 구름 정원의 시계: 작은 튤립·디딤돌·구름 방울
    const tul = new THREE.ConeGeometry(0.06, 0.12, 5); tul.rotateX(Math.PI); tul.translate(0, 0.2, 0); const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4); stem.translate(0, 0.08, 0);
    const fl = tufts.filter((_, i) => i % 3 === 1); inst(stem, fl, new THREE.MeshStandardMaterial({ roughness: 0.9 }), [0x5a9a4a], 1.2); inst(tul, fl, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x402020, emissiveIntensity: 0.2 }), [0xff8aa8, 0xffd060, 0xffffff, 0xff6a6a], 1.2);
    const slab = new THREE.CylinderGeometry(0.13, 0.15, 0.04, 7); slab.translate(0, 0.02, 0); slab.userData.flat = true;
    inst(slab, pebs, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), [0xf0e4cc, 0xe0d4bc, 0xd8ccb0], 1.3);
    const puff = new THREE.IcosahedronGeometry(0.11, 1); puff.scale(1.3, 0.6, 1.1); puff.translate(0, 0.05, 0);
    inst(puff, tufts.filter((_, i) => i % 5 === 0), new THREE.MeshStandardMaterial({ roughness: 1, emissive: 0xfff0e0, emissiveIntensity: 0.25 }), [0xffffff, 0xf8f4ff], 1.1);
  }
  if(A.castle){ // 시간이 멈춘 성: 깨진 바닥 돌·공중에 멈춘 먼지·떨어진 톱니
    const chip = new THREE.BoxGeometry(0.16, 0.04, 0.12); chip.translate(0, 0.02, 0); chip.userData.flat = true;
    inst(chip, tufts.filter((_, i) => i % 4 === 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), [0x8a7e72, 0x7a6e64, 0xb0a494], 1.3);
    const cog = new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8); cog.translate(0, 0.015, 0); cog.userData.flat = true;
    inst(cog, pebs, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.6 }), [0xd8b060, 0xb08a48], 1.2);
  }
  if(A.rail || A.glacier){ // 얼음 기차역·빙하: 눈 더미·얼음 조각
    const snow = new THREE.SphereGeometry(0.16, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2); snow.scale(1.4, 0.5, 1.1); snow.userData.flat = true;
    inst(snow, tufts.filter((_, i) => i % 3 === 0), new THREE.MeshStandardMaterial({ roughness: 1 }), [0xffffff, 0xf0f6fc, 0xe4eef8], 1.2);
    const ice = new THREE.OctahedronGeometry(0.07); ice.scale(1, 1.6, 1); ice.translate(0, 0.06, 0);
    inst(ice, pebs.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 }), [0xcfe8ff, 0xa8d4f4, 0xe8f4ff], 1.2);
  }
  if(A.paper){ // 종이 바람 마을: 흩어진 종이 조각·작은 종이배
    const sc = new THREE.PlaneGeometry(0.16, 0.11); sc.rotateX(-Math.PI / 2); sc.translate(0, 0.012, 0); sc.userData.flat = true;
    inst(sc, tufts.filter((_, i) => i % 6 === 0), new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), [0xfff8ec, 0xf4e8d4, 0xd84a4a, 0x8ab0e0], 1.3);
    const boat = new THREE.ConeGeometry(0.08, 0.1, 3); boat.rotateZ(Math.PI); boat.scale(1.6, 1, 0.7); boat.translate(0, 0.06, 0);
    inst(boat, pebs.filter((_, i) => i % 2 === 0), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), [0xfff8ec, 0xffe0a0, 0xd84a4a], 1.2);
  }
  if(A.glass){ // 거울 숲: 은빛 이끼 방석·유리 꽃·땅에 꽂힌 거울 조각
    const moss = tufts.filter((_, i) => i % 2 === 0).map(([x, y, z, r]) => [x, y + 0.01, z, r]);
    inst(_mossGeo, moss, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2, emissive: 0x30384a, flatShading: true }), [0xdce8ee, 0xc8dcdc, 0xeef2f8, 0xbcd4d0], 1.3);
    const gm = new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.82, emissive: 0xa890ff, emissiveIntensity: 0.6, flatShading: true });
    const fl = [...blooms, ...tufts.filter((_, i) => i % 3 === 1)];
    inst(_stemGeo, fl, new THREE.MeshStandardMaterial({ color: 0xd8e4ec, metalness: 0.3, roughness: 0.3 }), [0xd8e4ec], 1.5);
    inst(_glassFlGeo, fl, gm, [0xe8dcff, 0xbfe8ff, 0xffffff, 0xd0c0ff], 1.5); E.glassMat = gm;
    const sh = pebs.map(([x, y, z, r]) => [x, y, z, r]);
    inst(_shardGeo, sh, new THREE.MeshStandardMaterial({ color: 0xeef2ff, metalness: 0.35, roughness: 0.1, emissive: 0x9a8ae0, emissiveIntensity: 0.45, flatShading: true }), [0xf4f6ff, 0xe4dcff], 1.4);
  }
  // 떠다니는 입자
  const M = A.mote; E.motes = [];
  if(M){ for(let i = 0; i < M.n; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: M.col, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.userData = { x: minX - 3 + Math.random() * (maxX - minX + 6), z: minZ - 3 + Math.random() * (maxZ - minZ + 6), y: 0.3 + Math.random() * 3, ph: Math.random() * 6.28, M, span: [minX - 4, maxX + 4] }; sp.scale.setScalar(M.size); g.add(sp); E.motes.push(sp); } }
  // 막별 빛
  if(A.hemi && E.hemi){ E.hemi.color.setHex(A.hemi[0]); E.hemi.groundColor.setHex(A.hemi[1]); E.hemi.intensity = A.hemi[2]; }
  if(A.rimC && E.rim){ E.rim.color.setHex(A.rimC); E.rim.intensity = 1.1; }
  if(A.exp && E.renderer) E.renderer.toneMappingExposure = A.exp;
}
export function updateBoardLife(t, dt){
  if(!E.motes || !E.board || !E.board.visible) return;
  if(E.crackMat) E.crackMat.color.setRGB(1, 0.32 + Math.sin(t * 2.1) * 0.1, 0.05);
  if(E.glassMat) E.glassMat.emissiveIntensity = 0.55 + Math.sin(t * 1.7) * 0.25;
  if(E.constMat) E.constMat.opacity = 0.4 + Math.sin(t * 1.3) * 0.15;
  if(E.winds) for(const w of E.winds){ const u = w.userData; const k = (t * u.sp + u.ph) % 1; w.position.set(u.x0 + (u.x1 - u.x0) * k, u.y + Math.sin(k * 9) * 0.15, u.z + Math.sin(k * 5 + u.ph * 6) * 0.3); w.material.opacity = Math.sin(k * Math.PI) * 0.55; w.lookAt(E.camera ? E.camera.position.x : w.position.x, w.position.y, E.camera ? E.camera.position.z : w.position.z + 1); }
  if(E.plank) for(const sp of E.plank){ const u = sp.userData; sp.position.set(u.x + Math.sin(t * 0.3 + u.ph) * 0.15, u.y + Math.sin(t * 1.2 + u.ph) * 0.02, u.z + Math.cos(t * 0.25 + u.ph) * 0.15); sp.material.opacity = 0.25 + 0.65 * Math.max(0, Math.sin(t * u.sp + u.ph)); }
  if(E.furnaces) for(const f of E.furnaces){ f.glow.material.opacity = 0.55 + Math.sin(t * 5 + f.ph) * 0.15 + Math.sin(t * 13 + f.ph * 2) * 0.08; }
  if(E.upLeaves) for(const m of E.upLeaves){ const u = m.userData; const k = (t * u.sp + u.ph) % 1; m.position.set(u.x + Math.sin(t * 0.8 + u.ph * 9) * u.sw, TOP + 0.05 + k * 5, u.z + Math.cos(t * 0.6 + u.ph * 7) * u.sw); m.rotation.set(t * u.rs * 0.6 + u.ph * 6, t * u.rs * 0.4, Math.sin(t * u.rs + u.ph) * 0.8); m.material.opacity = 1; m.visible = k < 0.96; }
  if(E.rays) for(const r of E.rays){ const u = r.userData; r.material.opacity = u.o * (0.6 + 0.4 * Math.sin(t * 0.5 + u.ph)); if(E.camera) r.rotation.y = Math.atan2(E.camera.position.x - r.position.x, E.camera.position.z - r.position.z); }
  if(E.prismMotes) for(const sp of E.prismMotes){ const u = sp.userData; const k = (t * u.sp + u.ph) % 1; sp.position.set(u.x + Math.sin(t * 0.6 + u.ph) * 0.5, u.y0 + Math.sin(t * 0.9 + u.ph) * 0.3, u.z + Math.cos(t * 0.5 + u.ph) * 0.4); sp.material.opacity = 0.3 + 0.6 * Math.abs(Math.sin(t * 1.5 + u.ph)); }
  if(E.glyphs) for(const sp of E.glyphs){ const u = sp.userData; const k = ((t * u.sp + u.ph) % 1); sp.position.set(u.x + Math.sin(t * 0.5 + u.ph) * 0.4, u.y0 + k * 1.6, u.z + Math.cos(t * 0.4 + u.ph) * 0.3); sp.material.opacity = 0.8 * Math.sin(k * Math.PI); }
  for(const sp of E.motes){ const u = sp.userData, M = u.M;
    const bz = 1 + (E.blizz || 0) * 4; u.y += M.rise * dt * bz; u.x += M.drift * dt * bz + Math.sin(t * 0.7 + u.ph) * 0.15 * dt; u.z += Math.cos(t * 0.5 + u.ph) * 0.12 * dt;
    if(u.y > 4) u.y = 0.2; if(u.y < 0.12) u.y = 4; if(u.x > u.span[1]) u.x = u.span[0];
    sp.position.set(u.x, u.y + Math.sin(t * 1.3 + u.ph) * 0.1, u.z);
    sp.material.opacity = M.blink ? Math.max(0, Math.sin(t * 2 + u.ph * 3)) * 0.9 : 0.35 + Math.sin(t * 2 + u.ph) * 0.2 + (u.y < 0.6 ? (u.y - 0.2) : 0); }
}
export const hexY = (q, r) => E.tileY.get(key(q, r)) ?? TOP;

/* ---------- 칸 표시(이동 범위·대상·지형 효과) ---------- */
const hexGeo = (() => { const g = new THREE.CircleGeometry(S * 0.98, 6); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 6); return g; })();
const hexLine = (() => { const pts = []; for(let i = 0; i <= 6; i++){ const a = Math.PI / 6 + i * Math.PI / 3; pts.push(new THREE.Vector3(Math.cos(a) * S * 0.93, 0, Math.sin(a) * S * 0.93)); } return new THREE.BufferGeometry().setFromPoints(pts); })();
const marks = new THREE.Group();
export function clearMarks(){ marks.clear(); if(!marks.parent) E.scene.add(marks); }
export function markHex(q, r, color, op = 0.35, edge = true){
  if(!marks.parent) E.scene.add(marks);
  const { x, z } = hexPos(q, r); const y = hexY(q, r) + 0.03;
  const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.position.set(x, y, z); marks.add(m);
  if(edge){ const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })); l.position.set(x, y + 0.01, z); marks.add(l); }
  return m;
}
/* 보스 필살기 예고 칸: 붉게 맥동하는 칸 + 안쪽으로 조여드는 테두리 (clearMarks와 따로) */
const teleG = new THREE.Group();
const _waveGeo = (() => { const g = new THREE.TorusGeometry(0.5, 0.16, 6, 14, Math.PI); g.scale(1.1, 1, 0.8); return g; })();
export function setTele(hexes, color = 0xff3b30, opt = {}){
  clearTele(); if(!teleG.parent) E.scene.add(teleG);
  if(opt.wave && hexes.length){ const cx = hexes.reduce((a, h) => a + hexPos(h.q, h.r).x, 0) / hexes.length, cz = hexes.reduce((a, h) => a + hexPos(h.q, h.r).z, 0) / hexes.length;
    for(const h of hexes){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const w = new THREE.Mesh(_waveGeo, new THREE.MeshStandardMaterial({ color: 0x7ab0ff, emissive: 0x2a5ab8, emissiveIntensity: 0.8, roughness: 0.15, transparent: true, opacity: 0.7, flatShading: true }));
      w.position.set(x, y, z); w.rotation.y = -Math.atan2(z - cz, x - cx) + Math.PI / 2; w.userData = { wave: true, y0: y, ph: Math.random() * 6 }; teleG.add(w);
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xe8f4ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(x, y + 0.6, z); f.scale.setScalar(0.9); f.userData = { wave: true, foam: true, y0: y + 0.6, ph: Math.random() * 6 }; teleG.add(f); } }
  for(const h of hexes){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r) + 0.05;
    const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xd0101a), 0.55), transparent: true, opacity: 0.55, depthWrite: false })); m.position.set(x, y, z); teleG.add(m);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })); l.position.set(x, y + 0.02, z); l.userData.shrink = true; teleG.add(l); }
}
export function clearTele(){ while(teleG.children.length){ const c = teleG.children.pop(); c.material.dispose(); } }
// 별빛 칸: 보랏빛 칸 + 떠 있는 별 결정
const starG = new THREE.Group();
const starGem = new THREE.OctahedronGeometry(0.22, 0);
const starMat = new THREE.MeshStandardMaterial({ color: 0xd8ccff, emissive: 0x9a7cff, emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.3 });
const pillarTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); return t; })();
const pillarGeo = new THREE.CylinderGeometry(0.42, 0.62, 2.6, 6, 1, true);
const flyers = [];
export function setStars(list, born, moves){
  if(!starG.parent) E.scene.add(starG);
  while(starG.children.length){ const c = starG.children.pop(); if(c.userData.own) c.traverse(o => o.material && o.material !== starMat && o.material.dispose()); }
  for(const h of list || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r) + 0.04; const g = new THREE.Group(); g.userData.own = true; g.position.set(x, y, z);
    const f = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0x7c4cff, transparent: true, opacity: 0.5, depthWrite: false })); g.add(f);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xe8dcff, transparent: true, opacity: 0.9 })); l.position.y = 0.02; g.add(l);
    const gem = new THREE.Mesh(starGem, starMat); gem.position.y = 1.1; gem.scale.set(1, 1.6, 1); g.add(gem); g.userData.gem = gem; g.userData.fill = f; g.userData.ph = Math.random() * 6;
    const pil = new THREE.Mesh(pillarGeo, new THREE.MeshBasicMaterial({ map: pillarTex, color: 0xb89cff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); pil.position.y = 1.3; pil.rotation.y = Math.PI / 6; g.add(pil); g.userData.pil = pil;
    if(born && born.some(b => b.q === h.q && b.r === h.r)) g.userData.pop = 0;
    if(moves && moves.some(m => m.to.q === h.q && m.to.r === h.r)){ g.userData.pop = -1.2; g.scale.setScalar(0.01); }
    starG.add(g); }
  for(const m of moves || []){ const a = hexPos(m.from.q, m.from.r), b = hexPos(m.to.q, m.to.r);
    const gem = new THREE.Mesh(starGem, starMat); gem.scale.set(1.3, 2, 1.3); E.scene.add(gem);
    const trail = []; for(let i = 0; i < 10; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pillarTex, color: 0xd8c8ff, transparent: true, opacity: 0.8 * (1 - i / 10), blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(0.35 * (1 - i / 14)); E.scene.add(sp); trail.push(sp); }
    flyers.push({ gem, trail, a: new THREE.Vector3(a.x, hexY(m.from.q, m.from.r) + 1.1, a.z), b: new THREE.Vector3(b.x, hexY(m.to.q, m.to.r) + 1.1, b.z), k: 0, hist: [] }); }
}
function updateFlyers(){ for(let i = flyers.length - 1; i >= 0; i--){ const f = flyers[i]; f.k += 0.016 / 0.9; const k = Math.min(1, f.k); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const p = f.a.clone().lerp(f.b, e); p.y += Math.sin(e * Math.PI) * 2.2; f.gem.position.copy(p); f.gem.rotation.y += 0.3; f.hist.unshift(p.clone()); if(f.hist.length > 10) f.hist.pop();
  f.trail.forEach((sp, j) => { const h = f.hist[Math.min(j, f.hist.length - 1)]; sp.position.copy(h); });
  if(k >= 1){ E.scene.remove(f.gem); for(const sp of f.trail){ E.scene.remove(sp); sp.material.dispose(); } flyers.splice(i, 1); } } }
function updateStars(t){ updateFlyers(); for(const g of starG.children){ const k = g.userData; k.gem.rotation.y = t * 1.6 + k.ph; k.gem.position.y = 1.05 + Math.sin(t * 2 + k.ph) * 0.12; k.fill.material.opacity = 0.45 + Math.sin(t * 3 + k.ph) * 0.12; if(k.pil){ k.pil.material.opacity = 0.5 + Math.sin(t * 2.2 + k.ph) * 0.2; k.pil.scale.set(1, 0.9 + Math.sin(t * 1.7 + k.ph) * 0.1, 1); }
  if(k.pop !== undefined && k.pop < 0){ k.pop += 0.016; g.scale.setScalar(0.01); } else if(k.pop !== undefined){ k.pop += 0.016; const p = Math.max(0, Math.min(1, k.pop * 2.5)); g.scale.setScalar(0.3 + 0.7 * p + Math.sin(p * Math.PI) * 0.3); if(p >= 1) delete k.pop; } } }
// 분화구: 검은 돌 원뿔 + 붉은 분화구, 달아오르면 둘레 칸이 주황으로 깜빡여요
const ventG = new THREE.Group(); const ventHotG = new THREE.Group(); let ventHotT = 0;
const ventRock = new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.9, flatShading: true });
const ventLava = new THREE.MeshStandardMaterial({ color: 0xc83a08, emissive: 0xff3a00, emissiveIntensity: 0.8 });
export function setVents(list){
  if(!ventG.parent) E.scene.add(ventG); if(!ventHotG.parent) E.scene.add(ventHotG);
  while(ventG.children.length) ventG.remove(ventG.children[0]); while(ventHotG.children.length){ const c = ventHotG.children.pop(); c.material.dispose(); }
  for(const h of list || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const g = new THREE.Group(); g.position.set(x, y, z);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.82, 0.75, 7, 1), ventRock); cone.position.y = 0.37; cone.castShadow = true; g.add(cone);
    const lava = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), ventLava); lava.rotation.x = -Math.PI / 2; lava.position.y = 0.76; g.add(lava);
    const pl = new THREE.PointLight(0xff6a2a, 3, 4, 1.6); pl.position.y = 1.0; g.add(pl); g.userData.pl = pl;
    ventG.add(g); }
}
export function setVentHot(hexes){
  while(ventHotG.children.length){ const c = ventHotG.children.pop(); c.material.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xff2a00, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, hexY(h.q, h.r) + 0.05, z); ventHotG.add(m); const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.95 })); l.position.set(x, hexY(h.q, h.r) + 0.07, z); ventHotG.add(l); }
}
function updateVents(t){ const hot = ventHotG.children.length > 0; for(const g of ventG.children){ g.userData.pl.intensity = hot ? 6 + Math.sin(t * 14) * 3 : 2.5 + Math.sin(t * 2 + g.position.x) * 0.6; g.position.y = g.userData.y0 === undefined ? (g.userData.y0 = g.position.y) : g.userData.y0 + (hot ? Math.sin(t * 40) * 0.02 : 0); }
  ventLava.emissiveIntensity = hot ? 1.4 + Math.sin(t * 10) * 0.5 : 0.75; for(const m of ventHotG.children) m.material.opacity = m.isLine ? 0.6 + Math.sin(t * 7) * 0.35 : 0.42 + Math.sin(t * 7) * 0.18; }
// 얼음벽: 칸 위에 솟은 푸른 얼음 기둥 무리
const wallG = new THREE.Group(); const snowG = new THREE.Group(); const wallMap = new Map();
const iceM = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x6ac8ff, emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true });
export function setWall(q, r, on){
  if(!wallG.parent) E.scene.add(wallG); const k = key(q, r); const old = wallMap.get(k);
  if(old){ wallG.remove(old); wallMap.delete(k); }
  if(!on) return;
  const { x, z } = hexPos(q, r); const g = new THREE.Group(); g.position.set(x, hexY(q, r), z);
  const R0 = [[0, 0, 1.5, 0.34], [0.32, 0.18, 1.0, 0.22], [-0.3, 0.2, 1.15, 0.24], [0.05, -0.34, 0.95, 0.22], [-0.2, -0.22, 0.7, 0.17], [0.3, -0.18, 0.75, 0.16]];
  for(const [ox, oz, h, r0] of R0){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0, r0, h, 5), iceM); c.position.set(ox, h / 2, oz); c.rotation.set(ox * 0.3, Math.random() * 3, -oz * 0.3); c.castShadow = true; g.add(c); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.14, 6), iceM); base.position.y = 0.07; g.add(base);
  g.userData.pop = 0; g.scale.setScalar(0.01); wallG.add(g); wallMap.set(k, g);
}
export function clearWalls(){ for(const g of wallMap.values()) wallG.remove(g); wallMap.clear(); }
// 눈보라 예고: 파란 줄 칸이 깜빡이고 눈발이 거세져요
export function setSnow(hexes){
  if(!snowG.parent) E.scene.add(snowG); while(snowG.children.length){ const c = snowG.children.pop(); c.material.dispose(); }
  E.blizz = hexes && hexes.length ? 1 : 0;
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0x1f5cff, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, hexY(h.q, h.r) + 0.05, z); snowG.add(m); const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })); l.position.set(x, hexY(h.q, h.r) + 0.07, z); snowG.add(l); }
}
function updateWalls(t){ for(const g of wallMap.values()){ if(g.userData.pop !== undefined){ g.userData.pop += 0.016 * 3; const p = Math.min(1, g.userData.pop); g.scale.set(1, p + Math.sin(p * Math.PI) * 0.25, 1); if(p >= 1){ delete g.userData.pop; g.scale.setScalar(1); } } }
  iceM.emissiveIntensity = 0.3 + Math.sin(t * 2) * 0.08; for(const m of snowG.children) m.material.opacity = m.isLine ? 0.6 + Math.sin(t * 6) * 0.35 : 0.36 + Math.sin(t * 6) * 0.14; }
// 빛 수정: 보라 수정 기둥 + 빛 + 곁 칸 은은한 빛, 종유석 예고 칸
const crysG = new THREE.Group(); const dripG = new THREE.Group(); const crysMap = new Map();
const crysM = new THREE.MeshStandardMaterial({ color: 0xc8b0ff, emissive: 0x8a5aff, emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.92, flatShading: true });
export function setCrystals(list, born){
  if(!crysG.parent) E.scene.add(crysG); const want = new Set((list || []).map(h => key(h.q, h.r)));
  for(const [k, g] of crysMap) if(!want.has(k)){ crysG.remove(g); crysMap.delete(k); freeLight(g.userData.pl); }
  for(const h of list || []){ const k = key(h.q, h.r); if(crysMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const g = new THREE.Group(); g.position.set(x, hexY(h.q, h.r), z);
    for(const [ox, oz, hh, r0, rz] of [[0, 0, 1.6, 0.26, 0], [0.28, 0.12, 0.95, 0.17, -0.35], [-0.26, 0.16, 1.1, 0.18, 0.3], [0.05, -0.3, 0.8, 0.15, 0.2]]){ const c = new THREE.Group(); c.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r0 * 1.1, hh, 6), crysM)); c.children[0].position.y = hh / 2; const tip = new THREE.Mesh(new THREE.ConeGeometry(r0, r0 * 1.8, 6), crysM); tip.position.y = hh + r0 * 0.9; c.add(tip); c.position.set(ox, 0, oz); c.rotation.z = rz; c.traverse(o => { if(o.isMesh) o.castShadow = true; }); g.add(c); }
    const lit = new THREE.Mesh(new THREE.RingGeometry(0.4, 2.6, 6), new THREE.MeshBasicMaterial({ color: 0x9a7aff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); lit.rotation.x = -Math.PI / 2; lit.rotation.z = Math.PI / 6; lit.position.y = 0.06; g.add(lit); g.userData.lit = lit;
    g.userData.pl = poolLight(0xa080ff, 5, 7, x, hexY(h.q, h.r) + 1.4, z); g.userData.ph = Math.random() * 6;
    if(born && born.some(b => b.q === h.q && b.r === h.r)){ g.userData.pop = 0; g.scale.setScalar(0.01); }
    crysG.add(g); crysMap.set(k, g); }
}
export function setDrip(hexes){
  if(!dripG.parent) E.scene.add(dripG); while(dripG.children.length){ const c = dripG.children.pop(); if(c.material) c.material.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, y + 0.05, z); dripG.add(m);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xe8dcff, transparent: true, opacity: 0.95 })); l.position.set(x, y + 0.07, z); dripG.add(l);
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x9a90b8, roughness: 0.6, flatShading: true })); st.rotation.x = Math.PI; st.position.set(x, y + 4.5, z); st.userData.drop = y + 4.5; dripG.add(st); }
}
function updateCrystals(t){ for(const g of crysMap.values()){ const u = g.userData; if(u.pl) u.pl.intensity = 4.5 + Math.sin(t * 2 + u.ph) * 1.2; u.lit.material.opacity = 0.13 + Math.sin(t * 2 + u.ph) * 0.05; if(u.pop !== undefined){ u.pop += 0.05; const p = Math.min(1, u.pop); g.scale.setScalar(p + Math.sin(p * Math.PI) * 0.3); if(p >= 1){ delete u.pop; g.scale.setScalar(1); } } }
  crysM.emissiveIntensity = 0.8 + Math.sin(t * 1.6) * 0.15; for(const c of dripG.children){ if(c.userData.drop !== undefined) c.position.y = c.userData.drop + Math.sin(t * 20 + c.position.x) * 0.04; else c.material.opacity = c.isLine ? 0.6 + Math.sin(t * 7) * 0.35 : 0.38 + Math.sin(t * 7) * 0.15; } }
/* 12막 잿빛 왕좌: 왕좌 기둥(곁 1칸 그늘), 깃발, 불씨 비 예고 */
const stoneM = new THREE.MeshStandardMaterial({ color: 0x3a3236, roughness: 0.75, flatShading: true }); const goldM = new THREE.MeshStandardMaterial({ color: 0xc89040, metalness: 0.7, roughness: 0.3 });
const flameM = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const shadeM = new THREE.MeshBasicMaterial({ color: 0x6ad0ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
const flames = [];
function shadeRing(){ const m = new THREE.Mesh(new THREE.RingGeometry(S * 0.9, S * 2.75, 6, 1), shadeM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.y = 0.07; return m; }
// 구름 위 도서관: 서가(바위 칸), 책 더미·독서등(숲 칸), 펼친 책(주문 페이지 칸)
const woodM = new THREE.MeshStandardMaterial({ color: 0x6a4630, roughness: 0.8, flatShading: true }); const woodM2 = new THREE.MeshStandardMaterial({ color: 0x8a5e3e, roughness: 0.8, flatShading: true });
const spineCols = [0xb8423a, 0x3a6ab8, 0x4a9a6a, 0xd8a840, 0x7a4ab8, 0xe8dcc8, 0x2a4a6a, 0xc86a3a];
const spineMs = spineCols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
const _spineG = new THREE.BoxGeometry(1, 1, 1);
function bookRow(p, w, y, z0, rand, sc = 1){ let x = -w / 2 + 0.04; while(x < w / 2 - 0.1){ const bw = (0.07 + rand() * 0.07) * sc, bh = (0.32 + rand() * 0.16) * sc; const b = new THREE.Mesh(_spineG, spineMs[Math.floor(rand() * spineMs.length)]); b.scale.set(bw, bh, 0.3 * sc); b.position.set(x + bw / 2, y + bh / 2, z0); if(rand() < 0.12) b.rotation.z = 0.25; b.castShadow = true; p.add(b); x += bw + 0.008; } }
function bookshelf(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = Math.floor(rand() * 3) * Math.PI / 3; g.add(p);
  const W = 1.5, H = 2.4, D = 0.55; const box = (w, h, d, px, py, pz, m = woodM) => { const o = new THREE.Mesh(_spineG, m); o.scale.set(w, h, d); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  box(W, 0.12, D + 0.1, 0, 0.06, 0); box(W + 0.1, 0.1, D + 0.15, 0, H, 0, woodM2); box(0.1, H, D, -W / 2, H / 2, 0); box(0.1, H, D, W / 2, H / 2, 0); box(W, H, 0.06, 0, H / 2, -D / 2 + 0.03, woodM2);
  for(let i = 0; i < 4; i++){ const sy = 0.12 + i * 0.57; if(i) box(W - 0.1, 0.06, D, 0, sy, 0); bookRow(p, W - 0.14, sy + 0.03, 0.04, rand); bookRow(p, W - 0.14, sy + 0.03, -0.12, rand); }
  if(rand() < 0.5){ const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false })); c.position.set((rand() - 0.5) * 0.8, H + 0.45, 0); c.userData.bob = rand() * 6; p.add(c); shelfGems.push(c); } }
const shelfGems = []; const lampM = new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false });
function bookStack(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  for(let k = 0; k < 2 + Math.floor(rand() * 2); k++){ const a = rand() * 6.28, r = 0.3 + rand() * 0.35; const sx = Math.cos(a) * r, sz = Math.sin(a) * r; let hy = 0;
    for(let i = 0; i < 3 + Math.floor(rand() * 4); i++){ const b = new THREE.Mesh(_spineG, spineMs[Math.floor(rand() * spineMs.length)]); const bh = 0.09 + rand() * 0.05; b.scale.set(0.42 + rand() * 0.12, bh, 0.3 + rand() * 0.08); b.position.set(sx, hy + bh / 2, sz); b.rotation.y = rand() * 6.28; b.castShadow = true; p.add(b); hy += bh; } }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.2, 5), woodM); pole.position.y = 0.6; p.add(pole); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 6, 1, true), woodM2); shade.position.y = 1.25; p.add(shade); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), lampM); bulb.position.y = 1.17; p.add(bulb); }
const bookG = new THREE.Group(); const bookMap = new Map();
const pageM = new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: 0x9fd8ff, emissiveIntensity: 0.45, roughness: 0.6, side: THREE.DoubleSide }); const coverM = new THREE.MeshStandardMaterial({ color: 0x3a5aa8, roughness: 0.6, flatShading: true });
const runeM = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
function openBook(){ const b = new THREE.Group(); const lift = new THREE.Group(); b.add(lift);
  for(const sd of [-1, 1]){ const cv = new THREE.Mesh(_spineG, coverM); cv.scale.set(0.5, 0.04, 0.66); cv.position.set(sd * 0.25, 0, 0); cv.rotation.z = -sd * 0.18; lift.add(cv); const pg = new THREE.Mesh(_spineG, pageM); pg.scale.set(0.46, 0.06, 0.6); pg.position.set(sd * 0.24, 0.05, 0); pg.rotation.z = -sd * 0.18; lift.add(pg); }
  const flip = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.58), pageM); flip.geometry.translate(0.22, 0, 0); flip.rotation.x = -Math.PI / 2; flip.position.y = 0.09; lift.add(flip); lift.userData.flip = flip;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 6), runeM.clone()); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = -0.3; b.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.42, 1.1, 6, 1, true), runeM.clone()); beam.material.opacity = 0.08; beam.position.y = 0.25; b.add(beam); b.scale.setScalar(1.3);
  b.userData = { lift, ring, beam, ph: Math.random() * 6, born: bookT, grow: 0 }; return b; }
let bookT = 0;
export function setBooks(list, e = {}){ if(!bookG.parent) E.scene.add(bookG); if(e.init){ bookG.clear(); bookMap.clear(); }
  const want = new Set((list || []).map(h => key(h.q, h.r)));
  for(const [k, b] of bookMap) if(!want.has(k)){ b.userData.dying = bookT; bookMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); if(bookMap.has(k)) continue; const b = openBook(); const { x, z } = hexPos(h.q, h.r); b.position.set(x, hexY(h.q, h.r) + 0.55, z); b.userData.born = e.init ? bookT - 5 : bookT; b.userData.fly = e.shuffle && e.old && e.old.length ? (() => { const o = e.old[Math.floor(Math.random() * e.old.length)]; const p = hexPos(o.q, o.r); return { x: p.x, z: p.z, y: hexY(o.q, o.r) + 0.55 }; })() : null; b.userData.to = { x, z, y: b.position.y }; bookG.add(b); bookMap.set(k, b); } }
function updateBooks(t){ bookT = t; for(const c of shelfGems){ c.position.y += Math.sin(t * 2 + c.userData.bob) * 0.002; c.rotation.y = t + c.userData.bob; }
  if(!bookG.children.length) return; for(const b of [...bookG.children]){ const u = b.userData; const age = t - u.born;
    if(u.dying !== undefined){ const k = (t - u.dying) / 0.45; if(k >= 1){ bookG.remove(b); continue; } b.scale.setScalar(Math.max(0.01, 1.3 * (1 - k))); b.position.y += 0.03; continue; }
    const k = Math.min(1, age / 0.7); if(u.fly){ const e = k * k * (3 - 2 * k); b.position.set(u.fly.x + (u.to.x - u.fly.x) * e, u.fly.y + (u.to.y - u.fly.y) * e + Math.sin(e * Math.PI) * 2.2, u.fly.z + (u.to.z - u.fly.z) * e); b.rotation.y = (1 - e) * 6.28; } else { b.scale.setScalar(1.3 * (0.2 + 0.8 * k)); b.position.y = u.to.y; }
    u.lift.position.y = Math.sin(t * 2.2 + u.ph) * 0.08; u.lift.rotation.y = Math.sin(t * 0.7 + u.ph) * 0.2; const fp = (t * 0.6 + u.ph) % 1; u.lift.userData.flip.rotation.z = fp < 0.5 ? -fp * 2 * Math.PI : 0;
    u.ring.rotation.z = t * 0.8; u.ring.material.opacity = 0.5 + Math.sin(t * 3 + u.ph) * 0.2; u.beam.material.opacity = 0.07 + Math.sin(t * 2.5 + u.ph) * 0.03; } }
// 잠든 별의 바다: 잠든 별(빛나는 별이 모래 위에서 천천히 숨 쉬듯 떠요, 쉬는 동안은 회색 돌별)
const dreamG = new THREE.Group(); const dreamMap = new Map();
const _star5 = (() => { const sh = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2 + Math.PI / 2; const r = i % 2 ? 0.17 : 0.4; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); g.center(); return g; })();
const dreamOnM = new THREE.MeshStandardMaterial({ color: 0xffe890, emissive: 0xffd860, emissiveIntensity: 0.9, roughness: 0.3 }); const dreamOffM = new THREE.MeshStandardMaterial({ color: 0x6a6a7a, roughness: 0.8, flatShading: true });
function dreamObj(){ const g = new THREE.Group(); const st = new THREE.Mesh(_star5, dreamOnM); st.castShadow = true; g.add(st); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffe8a0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.2); g.add(glow);
  const zs = []; for(let i = 0; i < 3; i++){ const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphZ(), color: 0xcfe0ff, transparent: true, opacity: 0, depthWrite: false })); z.scale.setScalar(0.35 + i * 0.1); g.add(z); zs.push(z); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.4; g.add(ring);
  g.userData = { st, glow, zs, ring, ph: Math.random() * 6 }; return g; }
let _zTex = null; function glyphZ(){ if(_zTex) return _zTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('z', 32, 34); return (_zTex = new THREE.CanvasTexture(c)); }
export function setDreams(list, e = {}){ if(!dreamG.parent) E.scene.add(dreamG); if(e.init){ dreamG.clear(); dreamMap.clear(); }
  const want = new Set((list || []).map(h => key(h.q, h.r))); for(const [k, o] of dreamMap) if(!want.has(k)){ dreamG.remove(o); dreamMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); let o = dreamMap.get(k); if(!o){ o = dreamObj(); const { x, z } = hexPos(h.q, h.r); o.position.set(x, hexY(h.q, h.r) + 0.55, z); dreamG.add(o); dreamMap.set(k, o); o.userData.born = performance.now(); } o.userData.on = h.on; o.userData.st.material = h.on ? dreamOnM : dreamOffM; o.userData.glow.visible = h.on; o.userData.ring.visible = h.on; } }
const sleepers = [];
export function addSleepZ(obj, alive){ const g = new THREE.Group(); g.position.y = 2.3; const zs = []; for(let i = 0; i < 3; i++){ const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphZ(), color: 0xcfe0ff, transparent: true, opacity: 0, depthWrite: false, depthTest: false })); z.renderOrder = 5; z.scale.setScalar(0.4 + i * 0.14); g.add(z); zs.push(z); }
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.5, roughness: 0.05, emissive: 0x4a7ab8 })); bub.position.set(-0.25, -0.4, 0.3); g.add(bub);
  obj.add(g); sleepers.push({ g, zs, bub, obj, alive, ph: Math.random() * 6 }); }
function updateDreams(t){ for(let i = sleepers.length - 1; i >= 0; i--){ const s = sleepers[i]; if(!s.alive() || !s.obj.parent){ s.obj.remove(s.g); sleepers.splice(i, 1); continue; } const sc = 1 / (s.obj.scale.x || 1);
    s.g.scale.setScalar(sc); s.zs.forEach((z, j) => { const k = ((t * 0.45 + j / 3 + s.ph) % 1); z.position.set(0.15 + k * 0.5 + Math.sin(k * 6) * 0.08, k * 1.0, 0); z.material.opacity = Math.sin(k * Math.PI) * 0.95; }); const b = 0.7 + ((t * 0.6 + s.ph) % 1) * 0.8; s.bub.scale.setScalar(b); s.bub.material.opacity = 0.55 * (1.5 - b); } for(const o of dreamMap.values()){ const u = o.userData; u.st.rotation.y = t * (u.on ? 0.6 : 0.1) + u.ph; u.st.rotation.x = -Math.PI / 2 + 0.35 + Math.sin(t * 0.8 + u.ph) * 0.1; u.st.position.y = u.on ? Math.sin(t * 1.2 + u.ph) * 0.12 : -0.35;
    u.glow.material.opacity = 0.45 + Math.sin(t * 1.2 + u.ph) * 0.2; u.ring.material.opacity = 0.25 + Math.sin(t * 1.2 + u.ph) * 0.15; u.ring.scale.setScalar(1 + Math.sin(t * 1.2 + u.ph) * 0.06);
    u.zs.forEach((z, i) => { const k = ((t * 0.35 + i / 3 + u.ph) % 1); z.position.set(0.3 + k * 0.4, 0.3 + k * 1.3, 0); z.material.opacity = u.on ? Math.sin(k * Math.PI) * 0.8 : 0; }); } }
// 별의 시계탑: 톱니바퀴 축(큰 놋쇠 톱니가 누워서 돌아요), 둘레 칸 화살표, 기계 기둥
const brassM = new THREE.MeshStandardMaterial({ color: 0xe0b060, metalness: 0.55, roughness: 0.3, emissive: 0x5a3a10, emissiveIntensity: 0.45, flatShading: true }); const ironM = new THREE.MeshStandardMaterial({ color: 0x5a5a6a, metalness: 0.6, roughness: 0.45, flatShading: true });
function cogMesh(r, n, h, mat){ const c = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat); body.castShadow = true; body.receiveShadow = true; c.add(body);
  for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const tth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, h, r * 0.3), mat); tth.position.set(Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08); tth.rotation.y = -a; tth.castShadow = true; c.add(tth); }
  for(let i = 0; i < 4; i++){ const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, h * 1.3, r * 0.12), ironM); sp.rotation.y = i * Math.PI / 4; sp.position.y = h * 0.1; c.add(sp); } return c; }
const hubs = new Map(); const gearG = new THREE.Group(); const arrowM = new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const _chevGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.22, -0.14); sh.lineTo(0.0, 0.0); sh.lineTo(-0.22, 0.14); sh.lineTo(-0.12, 0.0); sh.lineTo(-0.22, -0.14); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; })();
function gearHub(g, t, x, y, z){ const p = new THREE.Group(); p.position.set(x, y + TOP, z); g.add(p);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.5, 8), ironM); base.position.y = 0.25; base.castShadow = true; p.add(base);
  const cog = cogMesh(1.25, 14, 0.18, brassM); cog.position.y = 0.62; p.add(cog); const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), brassM); axle.position.y = 0.9; p.add(axle);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: 0xb8a0ff, toneMapped: false })); gem.position.y = 1.6; p.add(gem);
  hubs.set(key(t.q, t.r), { cog, gem, spin: 0, dir: 1, fast: 0 }); }
// 무지개 협곡: 물감 칸(흘러 번진 물감 얼룩+반짝이는 물감 방울), 색이 묻은 유닛의 머리 위 물방울과 발밑 색 고리
export const PAINT_COL = { r: 0xff4a5a, y: 0xffc830, b: 0x3a7aff };
const paintG = new THREE.Group(); let paintObjs = [], paintWarn = false;
const _splatGeo = (() => { const sh = new THREE.Shape(); const n = 14; for(let i = 0; i <= n; i++){ const a = i / n * Math.PI * 2; const r = 0.62 + (i % 2 ? 0.1 : -0.04) + Math.sin(i * 2.3) * 0.06; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; })();
const paintMs = {}; const paintM = c => paintMs[c] || (paintMs[c] = new THREE.MeshStandardMaterial({ color: PAINT_COL[c], roughness: 0.15, metalness: 0.05, emissive: PAINT_COL[c], emissiveIntensity: 0.25, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
function prismSpires(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const cs = [0xff5a5a, 0xffd040, 0x4a8aff, 0x4ad870, 0xb87aff];
  for(let i = 0; i < 4; i++){ const c = cs[Math.floor(rand() * cs.length)]; const h = 0.5 + rand() * 0.8; const m = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.12 + rand() * 0.08, h, 5), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.85, flatShading: true })); const a = rand() * 6.28, r = rand() * 0.4; m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); m.rotation.set((rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4); m.castShadow = true; p.add(m); } }
export function setPaints(e){ if(!paintG.parent) E.scene.add(paintG); paintG.clear(); paintObjs = []; paintWarn = !!e.warn; for(const t of e.tiles || []){ const { x, z } = hexPos(t.q, t.r); const o = new THREE.Group(); o.position.set(x, hexY(t.q, t.r) + 0.012, z); o.rotation.y = (t.q * 7 + t.r * 13) % 6;
    const sp = new THREE.Mesh(_splatGeo, paintM(t.c)); o.add(sp); for(let i = 0; i < 3; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), paintM(t.c)); const a = i * 2.1 + 0.4; d.position.set(Math.cos(a) * 0.62, 0.02, Math.sin(a) * 0.62); d.scale.y = 0.35; o.add(d); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: PAINT_COL[t.c], transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.3; gl.scale.setScalar(1.6); o.add(gl);
    o.userData = { gl, ph: Math.random() * 6 }; paintG.add(o); paintObjs.push(o); } }
export function setPaintWarn(on){ paintWarn = on; }
function updatePaints(t){ for(const o of paintObjs){ const u = o.userData; u.gl.material.opacity = paintWarn ? 0.35 + Math.max(0, Math.sin(t * 8 + u.ph)) * 0.5 : 0.25 + Math.sin(t * 1.5 + u.ph) * 0.1; } }
export function setUnitDye(obj, c){ let d = obj.userData.dye; if(!c){ if(d){ obj.remove(d); obj.userData.dye = null; } return; } if(!d){ d = new THREE.Group(); const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.1 })); drop.scale.y = 1.25; const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 10), drop.material); tip.position.y = 0.2; d.add(drop, tip);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; d.add(ring); d.userData = { drop, ring }; obj.add(d); obj.userData.dye = d; }
  const col = PAINT_COL[c]; d.userData.drop.material.color.setHex(col); d.userData.drop.material.emissive = new THREE.Color(col).multiplyScalar(0.35); d.userData.ring.material.color.setHex(col); d.userData.drop.position.y = 2.45; d.children[1].position.y = 2.65; d.userData.ring.position.y = 0.06; }
// 거꾸로 숲: 하늘에서 거꾸로 자란 나무(뿌리는 위, 잎은 아래)와 매달린 열매, 숲 칸은 커다란 버섯 무리
const barkM = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.9, flatShading: true }); const leafMs = [0x4a8a4a, 0x5aa05a, 0x3a7a4a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, emissive: 0x0a1a0a }));
const fruitM = new THREE.MeshStandardMaterial({ color: 0xff7a3a, roughness: 0.25, emissive: 0xff5a1a, emissiveIntensity: 0.55 }); const clodM = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1, flatShading: true });
function hangTree(sz, rand){ const g = new THREE.Group(); const L = 2.6 * sz;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sz, 0.12 * sz, L, 7), barkM); trunk.position.y = L / 2; trunk.castShadow = true; g.add(trunk);
  for(let i = 0; i < 4; i++){ const a = i * 1.57 + rand(); const r = new THREE.Mesh(new THREE.ConeGeometry(0.07 * sz, 1.3 * sz, 5), barkM); r.position.set(Math.cos(a) * 0.35 * sz, L + 0.45 * sz, Math.sin(a) * 0.35 * sz); r.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); g.add(r); }
  const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * sz, 0), clodM); clod.position.y = L + 0.15 * sz; clod.scale.y = 0.5; g.add(clod);
  for(let i = 0; i < 5; i++){ const a = rand() * 6.28, r = rand() * 0.45 * sz; const m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.4 + rand() * 0.3) * sz, 0), leafMs[i % 3]); m.position.set(Math.cos(a) * r, -0.1 * sz - rand() * 0.5 * sz, Math.sin(a) * r); m.castShadow = true; g.add(m); }
  return g; }
function mushPile(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const caps = [0xc84a5a, 0xe8a040, 0xb87ad8];
  for(let i = 0; i < 3; i++){ const h = 0.4 + rand() * 0.6, a = rand() * 6.28, r = i ? 0.3 + rand() * 0.2 : 0; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 6), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.8 })); st.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); p.add(st);
    const c = caps[Math.floor(rand() * 3)]; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22 + h * 0.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.18, flatShading: true })); cap.position.set(st.position.x, h, st.position.z); cap.scale.y = 0.6; cap.castShadow = true; p.add(cap);
    for(let k = 0; k < 3; k++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), new THREE.MeshBasicMaterial({ color: 0xfff8e8 })); const aa = k * 2.1 + a; d.position.set(cap.position.x + Math.cos(aa) * (0.12 + h * 0.1), h + 0.06 + h * 0.06, cap.position.z + Math.sin(aa) * (0.12 + h * 0.1)); p.add(d); } } }
function coalPile(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); // 별빛 대장간: 숯 더미와 쇳덩이, 사이로 빛나는 불씨
  const coal = new THREE.MeshStandardMaterial({ color: 0x2a2424, roughness: 0.9, flatShading: true }); const iron = new THREE.MeshStandardMaterial({ color: 0x7a7a84, metalness: 0.7, roughness: 0.4, flatShading: true });
  for(let i = 0; i < 9; i++){ const a = rand() * 6.28, r = rand() * 0.45; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + rand() * 0.12, 0), coal); c.position.set(Math.cos(a) * r, 0.08 + (0.45 - r) * 0.5, Math.sin(a) * r); c.castShadow = true; p.add(c); }
  for(let i = 0; i < 2; i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.2), iron); b.position.set(0.35 - i * 0.7, 0.08 + i * 0.1, 0.3 - i * 0.55); b.rotation.y = rand() * 3; b.castShadow = true; p.add(b); }
  const em = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: 0xff7a20, toneMapped: false })); em.position.set(0.05, 0.2, -0.05); p.add(em); }
const anvilG = new THREE.Group(); const anvilMap = new Map(); let forgeWarnOn = false;
const anvilIronM = new THREE.MeshStandardMaterial({ color: 0x585864, metalness: 0.75, roughness: 0.35, flatShading: true });
function anvilObj(){ const g = new THREE.Group(); const top = new THREE.MeshStandardMaterial({ color: 0x6a6a76, metalness: 0.8, roughness: 0.3, emissive: 0xff6a10, emissiveIntensity: 0, flatShading: true });
  const body = new THREE.Group(); body.scale.setScalar(1.7); g.add(body); const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.46), anvilIronM); base.position.y = 0.08; body.add(base);
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.28), anvilIronM); waist.position.y = 0.29; body.add(waist);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.4), top); face.position.y = 0.51; body.add(face);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48, 6), top); horn.rotation.z = Math.PI / 2; horn.position.set(0.62, 0.53, 0); body.add(horn);
  const heel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.3), top); heel.position.set(-0.45, 0.53, 0); body.add(heel);
  g.traverse(o => { if(o.isMesh) o.castShadow = true; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xff8a30, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.95; glow.scale.setScalar(2.2); g.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.03; g.add(ring);
  const pips = []; for(let i = 0; i < 3; i++){ const pp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xffb050, toneMapped: false, transparent: true })); pp.position.set((i - 1) * 0.3, 1.55, 0); g.add(pp); pips.push(pp); }
  const sparks = []; for(let i = 0; i < 6; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffd080, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.18); sp.userData.ph = Math.random(); g.add(sp); sparks.push(sp); }
  g.userData = { body, top, glow, ring, pips, sparks, heat: 0, ph: Math.random() * 6.28, rot: 0 }; return g; }
export function setAnvils(list, e = {}){ if(!anvilG.parent) E.scene.add(anvilG); if(e.init){ anvilG.clear(); anvilMap.clear(); forgeWarnOn = false; }
  const want = new Set((list || []).map(h => key(h.q, h.r))); for(const [k, o] of anvilMap) if(!want.has(k)){ anvilG.remove(o); anvilMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); let o = anvilMap.get(k); if(!o){ o = anvilObj(); const { x, z } = hexPos(h.q, h.r); o.position.set(x, hexY(h.q, h.r), z); o.rotation.y = ((h.q * 7 + h.r * 3) % 6) * Math.PI / 3 + 0.3; anvilG.add(o); anvilMap.set(k, o); if(!e.init) o.userData.drop = 1; } o.userData.heat = h.heat; }
  if(e.burst || e.took) forgeWarnOn = false; }
export function setForgeWarn(on){ forgeWarnOn = on; }
function updateAnvils(t){ for(const o of anvilMap.values()){ const u = o.userData; const h = u.heat || 0; const warn = forgeWarnOn && h >= 2; const k = h / 3;
    if(u.drop > 0){ u.drop = Math.max(0, u.drop - 0.05); u.body.position.y = u.drop * u.drop * 4; } else u.body.position.y = 0;
    u.top.emissiveIntensity = (h <= 1 ? 0.02 : h === 2 ? 0.45 : 1.5) + (warn ? Math.max(0, Math.sin(t * 9 + u.ph)) * 0.8 : 0); u.top.emissive.setHex(h >= 3 ? 0xffa040 : 0xff5a10);
    u.glow.material.opacity = k * 0.7 + (warn ? Math.max(0, Math.sin(t * 9 + u.ph)) * 0.3 : 0); u.glow.scale.setScalar(1.2 + k * 0.8 + Math.sin(t * 3 + u.ph) * 0.08);
    u.ring.material.opacity = warn ? 0.5 + Math.max(0, Math.sin(t * 9 + u.ph)) * 0.45 : 0.18 + k * 0.25; u.ring.material.color.setHex(warn ? 0xff5a2a : 0xffa040);
    u.pips.forEach((p, i) => { const on = i < h; p.material.opacity = on ? 1 : 0.22; p.material.color.setHex(on ? (h >= 3 ? 0xffe080 : 0xffa040) : 0x5a4a44); p.position.y = 1.55 + Math.sin(t * 2 + i + u.ph) * 0.05; p.rotation.y = t * 2; });
    u.sparks.forEach(sp => { const kk = (t * 0.8 + sp.userData.ph) % 1; const a = sp.userData.ph * 40; sp.position.set(Math.cos(a) * 0.4 * (1 + kk), 0.95 + kk * 1.2, Math.sin(a) * 0.4 * (1 + kk)); sp.material.opacity = h >= 3 ? (1 - kk) * 0.9 : h >= 2 ? (1 - kk) * 0.35 : 0; }); } }
function potPlant(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); // 달빛 온실: 큰 토분과 넓은 잎, 빛나는 꽃봉오리
  const pot = new THREE.MeshStandardMaterial({ color: 0xb8704a, roughness: 0.85, flatShading: true }); const leaf = new THREE.MeshStandardMaterial({ color: 0x4a9a6a, roughness: 0.7, flatShading: true, side: THREE.DoubleSide });
  const n = 1 + Math.floor(rand() * 2); for(let i = 0; i < n; i++){ const s = 0.75 + rand() * 0.4, a = rand() * 6.28, r = n > 1 ? 0.32 : 0; const q = new THREE.Group(); q.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); q.scale.setScalar(s); p.add(q);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.42, 8), pot); body.position.y = 0.21; body.castShadow = true; q.add(body); const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 8), pot); rim.position.y = 0.44; q.add(rim);
    for(let k = 0; k < 6; k++){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), leaf); const aa = k / 6 * 6.28 + rand(); lf.scale.set(0.45, 0.12, 1.2); lf.position.set(Math.cos(aa) * 0.22, 0.62 + rand() * 0.2, Math.sin(aa) * 0.22); lf.rotation.set(0.5, -aa + Math.PI / 2, 0); lf.castShadow = true; q.add(lf); }
    const bud = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false })); bud.position.y = 0.95; q.add(bud); } }
function glassHouse(g, rand, minX, maxX, minZ, maxZ){ // 판 뒤·옆에 하얀 철골 유리 온실 벽과 아치
  const frame = new THREE.MeshStandardMaterial({ color: 0xeef2f8, metalness: 0.4, roughness: 0.4, flatShading: true }); const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const cx = (minX + maxX) / 2, w = maxX - minX + 4, z0 = minZ - 2.6, H = 4.2;
  for(let i = 0; i <= 8; i++){ const x = cx - w / 2 + i * w / 8; const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, 0.12), frame); post.position.set(x, H / 2 - 0.3, z0); g.add(post); }
  for(const y of [0.9, 2.2, H - 0.3]){ const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.1), frame); bar.position.set(cx, y, z0); g.add(bar); }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, H), glass); pane.position.set(cx, H / 2 - 0.3, z0 + 0.02); g.add(pane);
  for(let i = 0; i < 5; i++){ const x = cx - w / 2 + (i + 0.5) * w / 5; const arch = new THREE.Mesh(new THREE.TorusGeometry(w / 10, 0.07, 5, 16, Math.PI), frame); arch.position.set(x, H - 0.3, z0); g.add(arch); }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xe8f0ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); moon.position.set(cx + w * 0.3, H + 3.2, z0 - 3); moon.scale.setScalar(5); g.add(moon);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false, fog: false })); disc.position.copy(moon.position); disc.position.z -= 0.1; g.add(disc); }
const flowerG = new THREE.Group(); const flowerMap = new Map(); let moonWarnOn = false;
function flowerObj(rand){ const g = new THREE.Group(); const stemM = new THREE.MeshStandardMaterial({ color: 0x4a8a5a, flatShading: true }); const pm = new THREE.MeshStandardMaterial({ color: 0xe8ecff, emissive: 0x8a9aff, emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide, flatShading: true });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 5), stemM); stem.position.y = 0.3; g.add(stem);
  const head = new THREE.Group(); head.position.y = 0.62; g.add(head); const petals = [];
  for(let i = 0; i < 6; i++){ const pv = new THREE.Group(); pv.rotation.y = i / 6 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), pm); pt.scale.set(0.55, 0.12, 1); pt.position.z = 0.16; pv.add(pt); head.add(pv); petals.push(pv); }
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xfff4a0, toneMapped: false })); head.add(core);
  for(let i = 0; i < 2; i++){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), stemM); lf.scale.set(0.4, 0.1, 1); lf.position.set(0, 0.18 + i * 0.12, 0.1); lf.rotation.y = i * 2.5; g.add(lf); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xb8c8ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.65; glow.scale.setScalar(1.3); g.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xc8d8ff, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.03; g.add(ring);
  g.scale.setScalar(1.5); g.userData = { petals, pm, glow, ring, head, ph: rand() * 6.28, open: 0.3, grow: 1 }; return g; }
export function setFlowers(list, e = {}){ if(!flowerG.parent) E.scene.add(flowerG); if(e.init){ flowerG.clear(); flowerMap.clear(); moonWarnOn = false; } const rand = rng(57);
  const want = new Set((list || []).map(h => key(h.q, h.r))); for(const [k, o] of flowerMap) if(!want.has(k)){ flowerG.remove(o); flowerMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); if(flowerMap.has(k)) continue; const o = flowerObj(rand); const { x, z } = hexPos(h.q, h.r); o.position.set(x, hexY(h.q, h.r), z); if(!e.init) o.userData.grow = 0; flowerG.add(o); flowerMap.set(k, o); } }
export function setMoonWarn(on){ moonWarnOn = on; }
function updateFlowers(t){ for(const o of flowerMap.values()){ const u = o.userData; if(u.grow < 1){ u.grow = Math.min(1, u.grow + 0.03); } o.scale.setScalar(1.5 * (0.2 + 0.8 * u.grow));
    const target = moonWarnOn ? 1 : 0.3; u.open += (target - u.open) * 0.06; u.petals.forEach(pv => { pv.rotation.x = -(1 - u.open) * 1.1 - 0.15; }); u.head.rotation.y = t * 0.3 + u.ph;
    const pulse = moonWarnOn ? Math.max(0, Math.sin(t * 6 + u.ph)) : 0; u.pm.emissiveIntensity = 0.3 + u.open * 0.5 + pulse * 0.4; u.glow.material.opacity = 0.3 + u.open * 0.35 + pulse * 0.3; u.ring.material.opacity = moonWarnOn ? 0.45 + pulse * 0.45 : 0.22; } }
const _mapleM = {}; function mapleTree(g, x, y, z, rand){ // 종이 바람 마을: 판 밖 단풍나무(붉은·주황·노란 잎 뭉치)
  const M = c => _mapleM[c] || (_mapleM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true })); const t = new THREE.Group(); t.position.set(x, y, z); const sc = 0.8 + rand() * 0.6; t.scale.setScalar(sc); g.add(t);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.9, 6), M(0x5a3a26)); tr.position.y = 0.45; tr.castShadow = true; t.add(tr); const cols = [0xd8503a, 0xe8843a, 0xf0b84a, 0xc8402e];
  for(let i = 0; i < 4; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 + rand() * 0.14, 0), M(cols[Math.floor(rand() * 4)])); const a = i / 4 * 6.28 + rand(); b.position.set(i ? Math.cos(a) * 0.26 : 0, i ? 0.95 + rand() * 0.2 : 1.3, i ? Math.sin(a) * 0.26 : 0); b.castShadow = true; t.add(b); } }
function paperScreen(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); // 종이 바람 마을: 접힌 병풍(나무 틀+종이, 붉은 해 그림)
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.8, flatShading: true }); const paper = new THREE.MeshStandardMaterial({ color: 0xfff4e4, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x302820, emissiveIntensity: 0.3 }); const sun = new THREE.MeshBasicMaterial({ color: 0xd84a4a, side: THREE.DoubleSide });
  for(let i = 0; i < 4; i++){ const pn = new THREE.Group(); const ang = (i % 2 ? -0.5 : 0.5); pn.position.set((i - 1.5) * 0.3, 0, (i % 2) * 0.12); pn.rotation.y = ang;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.9), paper); sh.position.y = 0.5; sh.castShadow = true; pn.add(sh); for(const sx of [-0.16, 0.16]){ const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.98, 0.03), wood); f.position.set(sx, 0.49, 0); pn.add(f); }
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.03), wood); tb.position.y = 0.97; pn.add(tb); if(i === 1 || i === 2){ const c = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), sun); c.position.set(i === 1 ? 0.06 : -0.06, 0.62, 0.005); pn.add(c); } p.add(pn); } }
function lanternLines(g, rand, minX, maxX, minZ, maxZ){ // 판 뒤 기둥 사이로 늘어진 줄과 종이 등불
  const pole = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.8, flatShading: true }); const lm = [0xd84a4a, 0xffb050, 0xfff4e4].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.7 })); const rope = new THREE.LineBasicMaterial({ color: 0x3a2a20 });
  E.lanterns = []; const cx = (minX + maxX) / 2, w = maxX - minX + 3, z0 = minZ - 1.8; const n = 6; const tops = [];
  for(let i = 0; i <= n; i++){ const x = cx - w / 2 + i * w / n; const h = 3.2 + rand() * 0.6; const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h + 0.4, 6), pole); pl.position.set(x, h / 2 - 0.4, z0 + (rand() - 0.5) * 0.6); pl.castShadow = true; g.add(pl); tops.push(new THREE.Vector3(x, h - 0.2, pl.position.z)); }
  for(let i = 0; i < n; i++){ const a = tops[i], b = tops[i + 1]; const pts = []; for(let k = 0; k <= 12; k++){ const t = k / 12; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 0.6, a.z + (b.z - a.z) * t)); } g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), rope));
    for(let k = 1; k < 4; k++){ const pp = pts[k * 3]; const L = new THREE.Group(); L.position.copy(pp); const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lm[(i + k) % 3]); body.scale.y = 1.25; body.position.y = -0.3; L.add(body); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 8), pole); cap.position.y = -0.04; L.add(cap); g.add(L); E.lanterns.push({ o: L, ph: rand() * 6.28 }); } } }
const craneG = new THREE.Group(); let craneObjs = [], craneWarnOn = false; const CRANE_COLS = [0xd84a4a, 0x4a7ad8, 0x4aa86a, 0xe8a030, 0x9a5ad8, 0x3ab8b8];
function craneMesh(col){ const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, flatShading: true, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.15 });
  const tri = (a, b, c) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); geo.computeVertexNormals(); return new THREE.Mesh(geo, m); };
  g.add(tri([0, 0, -0.25], [0, 0.12, 0], [0, 0, 0.25])); g.add(tri([0, 0, -0.25], [0, -0.06, 0], [0, 0, 0.25])); // 몸
  const wl = tri([0, 0.04, -0.12], [0, 0.04, 0.12], [-0.42, 0.18, 0]), wr = tri([0, 0.04, -0.12], [0, 0.04, 0.12], [0.42, 0.18, 0]); g.add(wl, wr);
  g.add(tri([0, 0, 0.2], [0, 0.03, 0.24], [0, 0.32, 0.4])); g.add(tri([0, 0.32, 0.4], [0, 0.3, 0.46], [0, 0.26, 0.5])); g.add(tri([0, 0, -0.2], [0, 0.03, -0.24], [0, 0.26, -0.44]));
  g.userData = { wl, wr, m }; g.castShadow = true; return g; }
export function setCranes(pairs, e = {}){ if(!craneG.parent) E.scene.add(craneG); craneG.clear(); craneObjs = []; if(e.init) craneWarnOn = false;
  (pairs || []).forEach((pr, i) => { const col = CRANE_COLS[i % CRANE_COLS.length]; const ends = [pr.a, pr.b].map(h => { const { x, z } = hexPos(h.q, h.r); return new THREE.Vector3(x, hexY(h.q, h.r), z); });
    for(const p of ends){ const c = craneMesh(col); c.position.set(p.x, p.y + 0.9, p.z); c.scale.setScalar(1.6); craneG.add(c);
      const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p.x, p.y + 0.03, p.z); craneG.add(ring); const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.62, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.set(p.x, p.y + 0.025, p.z); craneG.add(fill);
      craneObjs.push({ c, ring, p, ph: i * 1.3 + (p === ends[1] ? 0.7 : 0) }); }
    const mid = ends[0].clone().add(ends[1]).multiplyScalar(0.5); mid.y += 1.6 + ends[0].distanceTo(ends[1]) * 0.18; const curve = new THREE.QuadraticBezierCurve3(ends[0].clone().setY(ends[0].y + 0.9), mid, ends[1].clone().setY(ends[1].y + 0.9));
    const pts = curve.getPoints(40); const geo = new THREE.BufferGeometry().setFromPoints(pts); const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: col, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.55 })); line.computeLineDistances(); craneG.add(line); craneObjs.push({ line }); }); }
export function setCraneWarn(on){ craneWarnOn = on; }
// 구름 고래 등: 판 아래 거대한 고래 몸통·머리·꼬리·지느러미, 숨구멍과 물기둥
const _whM = {}; const WM = (c, o = {}) => _whM[c] || (_whM[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, flatShading: true }, o)));
function whaleBody(g, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, w = maxX - minX, d = maxZ - minZ; const W = new THREE.Group(); W.position.set(cx, -0.25, cz); g.add(W);
  const back = WM(0x4a5e7a), belly = WM(0xd8e0ec), dark = WM(0x2a3448);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), back); body.scale.set(w * 0.72, 2.6, d * 0.78); body.position.y = -2.6; W.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), belly); bel.scale.set(w * 0.7, 2.6, d * 0.74); bel.position.y = -2.62; W.add(bel);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), back); head.scale.set(w * 0.34, 2.4, d * 0.7); head.position.set(-w * 0.66, -2.3, 0); W.add(head);
  for(const sd of [-1, 1]){ const eye = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), dark); eye.position.set(-w * 0.78, -1.7, sd * d * 0.6); W.add(eye); const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.scale.setScalar(1.8); hl.position.set(-w * 0.8, -1.5, sd * (d * 0.6 + 0.42)); W.add(hl);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), back); fin.scale.set(1.8, 0.25, 1.1); fin.position.set(-w * 0.15, -3.0, sd * (d * 0.78 + 0.6)); fin.rotation.x = sd * 0.5; W.add(fin); E.whaleFins.push({ fin, sd }); }
  const tail = new THREE.Group(); tail.position.set(w * 0.72, -1.6, 0); W.add(tail); const stalk = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 10), back); stalk.rotation.z = Math.PI / 2; stalk.position.x = 1.6; tail.add(stalk);
  for(const sd of [-1, 1]){ const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), back); fl.scale.set(1.3, 0.22, 2.2); fl.position.set(3.8, 0.5, sd * 1.7); fl.rotation.y = sd * 0.5; tail.add(fl); }
  E.whaleTail = tail; for(let i = 0; i < 8; i++){ const gr = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.06, 0.12), belly); gr.position.set(-w * 0.2, -3.8 - i * 0.12, (i - 3.5) * 0.5); W.add(gr); } }
const holeG = new THREE.Group(); let holeObjs = [], spoutWarnOn = false;
export function setSpouts(list){ if(!holeG.parent) E.scene.add(holeG); holeG.clear(); holeObjs = []; spoutWarnOn = false;
  for(const h of list || []){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const o = new THREE.Group(); o.position.set(x, y, z); holeG.add(o);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 16), WM(0x3a4c66)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; o.add(rim);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: 0x1a2438 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.04; o.add(pit);
    const mist = []; for(let i = 0; i < 4; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xe8f4ff, transparent: true, opacity: 0.5, depthWrite: false })); sp.userData.ph = i / 4; o.add(sp); mist.push(sp); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.8, 6), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.03; o.add(ring);
    holeObjs.push({ o, mist, ring }); } }
export function setSpoutWarn(on){ spoutWarnOn = on; }
// 시간이 멈춘 성: 깨진 돌기둥(숲), 멈춘 시계 석상()), 판 뒤 성벽과 멈춘 큰 시계, 종 예고 잔상 표시
const _csM = {}; const CM = (c, o = {}) => _csM[c] || (_csM[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, flatShading: true }, o)));
function castlePillar(g, x, y, z, rand){ const st = CM(0x9a8e84), dk = CM(0x6a5e58); const h = 1.0 + rand() * 1.2;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.25, 8), dk); b.position.set(x, y + 0.12, z); b.castShadow = true; g.add(b);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, h, 10), st); c.position.set(x, y + 0.25 + h / 2, z); c.rotation.z = (rand() - 0.5) * 0.12; c.castShadow = true; g.add(c);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.3, 10, 1, false, 0, Math.PI * (1.2 + rand() * 0.6)), st); top.position.set(x + 0.04, y + 0.4 + h, z); top.rotation.set(0.3, rand() * 6, 0.2); g.add(top);
  const fall = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.7, 10), st); fall.rotation.z = Math.PI / 2; fall.rotation.y = rand() * 6; fall.position.set(x + (rand() - 0.5) * 0.9, y + 0.26, z + (rand() - 0.5) * 0.9); fall.castShadow = true; g.add(fall); }
function frozenStatue(g, x, y, z, rand){ const st = CM(0xc8bcae), dk = CM(0x8a7e72), gd = CM(0xd8b060, { metalness: 0.7, roughness: 0.3 }), face = CM(0xf4ecd8);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.35, 6), dk); ped.position.set(x, y + 0.17, z); ped.castShadow = true; g.add(ped);
  const s = new THREE.Group(); s.position.set(x, y + 0.35, z); s.rotation.y = rand() * 6; s.scale.setScalar(1.35); g.add(s);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.9, 8), st); body.position.y = 0.45; body.castShadow = true; s.add(body);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), st); hd.position.y = 1.02; s.add(hd);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), st); arm.position.set(0.18, 1.0, 0.1); arm.rotation.z = -0.5; s.add(arm);
  const clock = new THREE.Group(); clock.position.set(0.36, 1.35, 0.14); s.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 18), gd); clock.add(rim); const fc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), face); fc.position.z = 0.01; clock.add(fc); const fb = fc.clone(); fb.rotation.y = Math.PI; fb.position.z = -0.01; clock.add(fb);
  for(const [l, r] of [[0.16, 0.4], [0.11, 2.2]]){ for(const sd of [1, -1]){ const hnd = new THREE.Mesh(new THREE.BoxGeometry(0.025, l, 0.01), CM(0x2a2430)); hnd.position.set(Math.sin(r) * l / 2, Math.cos(r) * l / 2, 0.02 * sd); hnd.rotation.z = -r; clock.add(hnd); } }
  const halo = new THREE.Mesh(new THREE.RingGeometry(S * 0.66, S * 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xe8c060, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.rotation.z = Math.PI / 6; halo.position.set(x, y + 0.02, z); g.add(halo); }
function castleKeep(g0, rand, minX, maxX, minZ, maxZ){ const g = new THREE.Group(); const st = CM(0x6a5e5a), dk = CM(0x4a3e3c), gd = CM(0xd8b060, { metalness: 0.7, roughness: 0.3 }), face = CM(0xf0e4cc); const zb = minZ - 6; const cx = (minX + maxX) / 2; const w = maxX - minX + 16;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 7, 1.6), st); wall.position.set(cx, 2.6, zb); wall.receiveShadow = true; g.add(wall);
  for(let i = 0; i <= Math.floor(w / 2); i++){ const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.6), st); m.position.set(cx - w / 2 + 0.5 + i * 2, 6.6, zb); g.add(m); }
  for(const sx of [-1, 1]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 11, 10), dk); tw.position.set(cx + sx * (w / 2 - 3), 4.5, zb - 0.2); g.add(tw); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.4, 10), CM(0x4a3a5a)); rf.position.set(cx + sx * (w / 2 - 3), 11.7, zb - 0.2); g.add(rf);
    for(let k = 0; k < 3; k++){ const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false })); win.position.set(cx + sx * (w / 2 - 3), 2.5 + k * 2.6, zb + 1.85); g.add(win); } }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 12, 2.4), st); tower.position.set(cx, 5.5, zb - 0.4); g.add(tower); const tr = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4, 4), CM(0x4a3a5a)); tr.rotation.y = Math.PI / 4; tr.position.set(cx, 13.5, zb - 0.4); g.add(tr);
  const clock = new THREE.Group(); clock.position.set(cx, 8.2, zb + 0.85); g.add(clock);
  clock.add(new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), face)); const rim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.16, 8, 36), gd); clock.add(rim);
  for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.1, i % 3 ? 0.25 : 0.45, 0.05), CM(0x2a2430)); tk.position.set(Math.sin(a) * 1.6, Math.cos(a) * 1.6, 0.03); tk.rotation.z = -a; clock.add(tk); }
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.06), CM(0x2a2430)); hh.geometry.translate(0, 0.45, 0); hh.position.z = 0.06; hh.rotation.z = -0.6; clock.add(hh);
  const mh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.06), CM(0x2a2430)); mh.geometry.translate(0, 0.7, 0); mh.position.z = 0.09; mh.rotation.z = 2.4; clock.add(mh); E.keepClock = { mh, hh };
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 1.1, 12, 1, true), gd); bell.material.side = THREE.DoubleSide; bell.position.set(cx, 11.1, zb + 0.2); g.add(bell); E.keepBell = bell;
  for(let i = 0; i < 14; i++){ const sh = new THREE.Mesh(new THREE.BoxGeometry(0.15 + rand() * 0.3, 0.04, 0.15 + rand() * 0.3), CM(0x8a7e72)); sh.position.set(minX + rand() * (maxX - minX), 1.2 + rand() * 3.5, minZ - 1 + rand() * (maxZ - minZ + 2) * 0.2); sh.rotation.set(rand() * 3, rand() * 3, rand() * 3); g0.add(sh); }
  const K = 0.72, pv = new THREE.Vector3(cx, -0.35, zb), to = new THREE.Vector3(cx + (maxX - minX) * 0.1, -0.35, minZ - 2.6); g.scale.setScalar(K); g.position.copy(to).addScaledVector(pv, -K); g0.add(g); }
// 별이 자라는 들판: 별 씨앗과 칸마다 뻗은 별 덩굴(빛나는 잎·별 꽃), 수확 예고 깜박임
const vineG = new THREE.Group(); const vineMap = new Map(); let harvestOn = false;
const _vineLeafG = (() => { const g = new THREE.SphereGeometry(0.14, 6, 4); g.scale(1, 0.25, 0.55); return g; })(); const _vineStemG = new THREE.TorusGeometry(0.3, 0.035, 4, 10, Math.PI * 1.4); const _vineFlG = new THREE.OctahedronGeometry(0.06); const _vineCurlG = new THREE.TorusGeometry(0.15, 0.03, 4, 10, Math.PI * 1.6);
const vineLeafM = new THREE.MeshStandardMaterial({ color: 0x7ad86a, emissive: 0x2a6a2a, emissiveIntensity: 0.5, roughness: 0.6, flatShading: true }); const vineStemM = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: 0.7, flatShading: true });
const vineFillM = new THREE.MeshBasicMaterial({ color: 0x9ae87a, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }); const vineBudM = new THREE.MeshBasicMaterial({ color: 0xffe070, toneMapped: false });
export function setVines(list, born){ if(!vineG.parent) E.scene.add(vineG); const want = new Set((list || []).map(h => key(h.q, h.r)));
  for(const [k, o] of vineMap) if(!want.has(k)){ vineG.remove(o); vineMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); if(vineMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; const o = new THREE.Group(); o.position.set(x, y + 0.02, z); o.rotation.y = (h.q * 1.7 + h.r * 0.9) % 6;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.8, 6), vineFillM); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6 - o.rotation.y; o.add(fill);
    for(let i = 0; i < 3; i++){ const st = new THREE.Mesh(_vineStemG, vineStemM); st.rotation.set(Math.PI / 2, 0, i * 2.1); st.position.set(Math.cos(i * 2.1) * 0.35, 0.05, Math.sin(i * 2.1) * 0.35); o.add(st);
      for(let j = 0; j < 3; j++){ const lf = new THREE.Mesh(_vineLeafG, vineLeafM); const a = i * 2.1 + j * 0.7; const rr = 0.35 + j * 0.2; lf.position.set(Math.cos(a) * rr, 0.07 + j * 0.04, Math.sin(a) * rr); lf.rotation.set(0, -a, 0.3); lf.scale.setScalar(0.8 + j * 0.2); o.add(lf); }
      const fl = new THREE.Mesh(_vineFlG, vineBudM); fl.position.set(Math.cos(i * 2.1 + 1) * 0.62, 0.14, Math.sin(i * 2.1 + 1) * 0.62); o.add(fl); }
    const curl = new THREE.Mesh(_vineCurlG, vineStemM); curl.position.y = 0.05; curl.rotation.x = Math.PI / 2; o.add(curl);
    const bud = new THREE.Mesh(new THREE.OctahedronGeometry(h.seed ? 0.2 : 0.1), vineBudM); bud.position.y = h.seed ? 0.5 : 0.22; o.add(bud); if(h.seed){ const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.45, 5), vineStemM); sp.position.y = 0.22; o.add(sp); }
    o.userData = { bud, fill, ph: (h.q + h.r) * 0.7, seed: h.seed }; if(born && born.some(b => b.q === h.q && b.r === h.r)){ o.userData.pop = 0; o.scale.setScalar(0.01); }
    vineG.add(o); vineMap.set(k, o); } }
export function setHarvestWarn(on){ harvestOn = on; }
function starBarn(g, rand, minX, maxX, minZ, maxZ){ const red = CM(0x9a3a32), wood = CM(0x6a4a30), roof = CM(0x3a3a4a), straw = CM(0xd8b860), cloth = CM(0x6a5a8a), win = new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false });
  const B = new THREE.Group(); B.position.set(maxX - (maxX - minX) * 0.15, -0.35, minZ - 3.0); B.rotation.y = -0.25; g.add(B);
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3), red); body.position.y = 1.3; body.castShadow = true; B.add(body);
  for(const sd of [-1, 1]){ const r = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.15, 2.0), roof); r.position.set(0, 3.1, sd * 0.78); r.rotation.x = sd * 0.62; B.add(r); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.7), wood); door.position.set(0, 0.85, 1.51); B.add(door); const x1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.04), CM(0xf0e8d8)); x1.rotation.z = 0.9; x1.position.set(0, 0.85, 1.53); B.add(x1); const x2 = x1.clone(); x2.rotation.z = -0.9; B.add(x2);
  const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), win); lw.position.set(0, 2.2, 1.51); B.add(lw);
  for(let i = 0; i < 3; i++){ const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.8, 10), straw); hb.rotation.z = Math.PI / 2; hb.position.set(-2.8 + i * 0.6, 0.4, 1.4 - i * 0.5); B.add(hb); }
  for(let k = 0; k < 2; k++){ const S2 = new THREE.Group(); S2.position.set(minX + (maxX - minX) * (0.2 + k * 0.35), -0.35, minZ - 2.0 - k * 0.6); S2.rotation.y = (rand() - 0.5) * 0.5; g.add(S2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 5), wood); pole.position.y = 1.2; S2.add(pole); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 5), wood); arm.rotation.z = Math.PI / 2; arm.position.y = 1.7; S2.add(arm);
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.35), cloth); shirt.position.y = 1.55; S2.add(shirt); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), straw); hd.position.y = 2.25; S2.add(hd);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.4, 8), straw); hat.position.y = 2.6; S2.add(hat); for(const sd of [-1, 1]){ const tf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), straw); tf.position.set(sd * 0.85, 1.7, 0); tf.rotation.z = sd * Math.PI / 2; S2.add(tf); } } }
function updateVines(t){ for(const o of vineMap.values()){ const u = o.userData; u.bud.rotation.y = t * 1.2 + u.ph; u.bud.scale.setScalar(1 + Math.sin(t * 3 + u.ph) * 0.15 + (harvestOn ? 0.5 + Math.sin(t * 10) * 0.25 : 0)); if(u.pop !== undefined){ u.pop += 0.06; const p = Math.min(1, u.pop); o.scale.setScalar(p + Math.sin(p * Math.PI) * 0.25); if(p >= 1) delete u.pop; } }
  vineFillM.opacity = harvestOn ? 0.3 + Math.sin(t * 8) * 0.15 : 0.18; vineFillM.color.setHex(harvestOn ? 0xffe070 : 0x9ae87a); }
const tollG = new THREE.Group(); let tollObjs = [];
// 27막 노래하는 동굴: 울림돌(작은 선돌+떠도는 소리 고리), 노래 예고 칸, 판 뒤 수정 파이프 오르간
const echoG = new THREE.Group(); const echoMap = new Map(); let songOn = false; const songG = new THREE.Group();
const echoStoneM = new THREE.MeshStandardMaterial({ color: 0xa8bccc, roughness: 0.6, flatShading: true, emissive: 0x2a6a8a, emissiveIntensity: 0.55 });
const echoRuneM = new THREE.MeshBasicMaterial({ color: 0x8ad8ff, toneMapped: false });
const echoRingM = new THREE.MeshBasicMaterial({ color: 0x4ac0f0, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const echoFillM = new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
const songFillM = new THREE.MeshBasicMaterial({ color: 0x1a8ad8, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
const _echoRingG = new THREE.TorusGeometry(0.34, 0.025, 4, 24); const _echoStoneG = (() => { const g = new THREE.CylinderGeometry(0.12, 0.2, 0.75, 6); g.translate(0, 0.375, 0); return g; })();
export function setEchoes(list, born){ if(!echoG.parent) E.scene.add(echoG); const want = new Set((list || []).map(h => key(h.q, h.r)));
  for(const [k, o] of echoMap) if(!want.has(k)){ echoG.remove(o); echoMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); if(echoMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; const o = new THREE.Group(); o.position.set(x, y + 0.02, z);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.82, 6), echoFillM); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; o.add(fill);
    const ring0 = new THREE.Mesh(new THREE.RingGeometry(S * 0.7, S * 0.8, 6), echoRuneM); ring0.rotation.x = -Math.PI / 2; ring0.rotation.z = Math.PI / 6; ring0.position.y = 0.01; o.add(ring0);
    const st = new THREE.Group(); st.position.set(-S * 0.5, 0, -S * 0.32); o.add(st);
    const stone = new THREE.Mesh(_echoStoneG, echoStoneM); stone.castShadow = true; st.add(stone); const st2 = new THREE.Mesh(_echoStoneG, echoStoneM); st2.scale.set(0.7, 0.6, 0.7); st2.position.set(0.22, 0, 0.1); st2.rotation.z = -0.2; st.add(st2);
    for(let i = 0; i < 3; i++){ const rn = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.02), echoRuneM); rn.position.set(0, 0.2 + i * 0.18, 0.15); st.add(rn); }
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), echoRuneM); tip.scale.set(1.4, 2.2, 1.4); tip.position.y = 0.98; st.add(tip); const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 5, 12), echoRuneM); band.rotation.x = Math.PI / 2; band.position.y = 0.5; st.add(band); st.scale.setScalar(2.3);
    const rings = []; for(let i = 0; i < 3; i++){ const rg = new THREE.Mesh(_echoRingG, echoRingM); rg.rotation.x = Math.PI / 2; rg.position.y = 0.4; st.add(rg); rings.push(rg); }
    o.userData = { rings, ph: (h.q * 1.3 + h.r * 0.7) % 6.28, pop: born && born.some(b => b.q === h.q && b.r === h.r) ? 0 : undefined };
    echoG.add(o); echoMap.set(k, o); } }
export function setSongWarn(hexes){ songOn = !!(hexes && hexes.length); if(!songG.parent) E.scene.add(songG); while(songG.children.length){ const c = songG.children.pop(); c.geometry.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), songFillM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.12, z); m.renderOrder = 3; songG.add(m); } }
function updateEchoes(t){ for(const o of echoMap.values()){ const u = o.userData; const sp = songOn ? 2.2 : 0.8;
    u.rings.forEach((rg, i) => { const k = ((t * sp * 0.5 + i / 3 + u.ph) % 1); rg.scale.setScalar(0.6 + k * (songOn ? 3.2 : 2.0)); rg.position.y = 0.3 + k * 0.35; });
    if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); o.scale.setScalar(0.3 + 0.7 * u.pop); if(u.pop >= 1) u.pop = undefined; } }
  echoRingM.opacity = songOn ? 0.75 + Math.sin(t * 10) * 0.2 : 0.55; echoFillM.opacity = songOn ? 0.28 + Math.sin(t * 8) * 0.1 : 0.16; songFillM.opacity = 0.42 + Math.sin(t * 9) * 0.15; }
function caveOrgan(g, rand, minX, maxX, minZ, maxZ){ const rk = CM(0x3a4a58), rk2 = CM(0x4e5e6c); const cry = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0x3aa8d8, emissiveIntensity: 1.1, roughness: 0.25, flatShading: true, transparent: true, opacity: 0.9 });
  const O = new THREE.Group(); O.position.set((minX + maxX) / 2 + 1.5, -0.35, minZ - 3.4); O.rotation.y = -0.2; g.add(O);
  const back = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), rk); back.scale.set(2.4, 1.1, 0.7); back.position.set(0, 1.4, -1.2); O.add(back);
  for(let i = 0; i < 9; i++){ const h = 1.6 + Math.sin(i / 8 * Math.PI) * 3.0; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 6), cry); p.position.set((i - 4) * 0.62, h / 2, 0.3); O.add(p); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 6), cry); cap.position.set((i - 4) * 0.62, h + 0.2, 0.3); O.add(cap); const mo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.05), echoRuneM); mo.position.set((i - 4) * 0.62, 0.6, 0.56); O.add(mo); }
  E.organGlow = []; for(let i = 0; i < 3; i++){ const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0x8ad8ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(5, 5, 1); gl.position.set((i - 1) * 2, 2.6, 0.6); O.add(gl); E.organGlow.push(gl); }
  for(let k = 0; k < 10; k++){ const side = k % 2 ? 1 : -1; const x = side > 0 ? maxX + 1.6 + rand() * 2.2 : minX - 1.6 - rand() * 2.2; const z = minZ + (maxZ - minZ) * rand(); const h = 0.8 + rand() * 1.8;
    const sm = new THREE.Mesh(new THREE.ConeGeometry(0.35 + rand() * 0.3, h, 6), rand() < 0.5 ? rk : rk2); sm.position.set(x, -0.35 + h / 2, z); sm.castShadow = true; g.add(sm);
    if(rand() < 0.6){ const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 + rand() * 0.2), cry); c.scale.y = 2; c.position.set(x + 0.4, -0.1, z + 0.3); c.rotation.z = (rand() - 0.5) * 0.6; g.add(c); } }
  // 빛 버섯 무리: 판 둘레 바깥 땅에 푸른·보랏빛 갓
  const stemM = CM(0xd8e4ec), capA = new THREE.MeshBasicMaterial({ color: 0x5ad0f0, toneMapped: false }), capB = new THREE.MeshBasicMaterial({ color: 0xb08cff, toneMapped: false });
  for(let k = 0; k < 16; k++){ const a = k / 16 * Math.PI * 2 + rand() * 0.3; const cx = (minX + maxX) / 2 + Math.cos(a) * ((maxX - minX) / 2 + 2.2 + rand() * 1.5); const cz = (minZ + maxZ) / 2 + Math.sin(a) * ((maxZ - minZ) / 2 + 2.0 + rand() * 1.2);
    const n = 2 + Math.floor(rand() * 3); for(let i = 0; i < n; i++){ const h = 0.25 + rand() * 0.45; const x = cx + (rand() - 0.5) * 0.8, z = cz + (rand() - 0.5) * 0.8;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, h, 5), stemM); stem.position.set(x, -0.35 + h / 2, z); g.add(stem);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13 + rand() * 0.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), k % 3 ? capA : capB); cap.scale.y = 0.7; cap.position.set(x, -0.35 + h, z); g.add(cap); } }
  // 천장에서 내려온 종유석: 판 뒤쪽 가장자리 위
  for(let k = 0; k < 7; k++){ const x = minX - 2 + (maxX - minX + 4) * (k + rand() * 0.6) / 7; const h = 1.5 + rand() * 2.5; const sc = new THREE.Mesh(new THREE.ConeGeometry(0.3 + rand() * 0.25, h, 6), rk2); sc.rotation.x = Math.PI; sc.position.set(x, 7.5 - h / 2, minZ - 4.5 - rand() * 2); g.add(sc);
    const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), capA); drop.position.set(x, 7.5 - h - 0.12, sc.position.z); g.add(drop); }
}
// 28막 등불 축제 거리: 등불 가판대, 등불 든 이 머리 위 초롱, 풍등 예고 칸, 판 뒤 노점 줄과 떠오르는 풍등
const stallG = new THREE.Group(); const stallMap = new Map(); const festG = new THREE.Group(); const carried = [];
const lanRedM = new THREE.MeshBasicMaterial({ color: 0xff5a2a, toneMapped: false }); const lanDimM = new THREE.MeshStandardMaterial({ color: 0x5a2a24, roughness: 0.8 }); const lanGoldM = new THREE.MeshStandardMaterial({ color: 0xd8a040, metalness: 0.5, roughness: 0.4 });
const stallWoodM = new THREE.MeshStandardMaterial({ color: 0x6a4030, roughness: 0.8, flatShading: true }); const awnA = new THREE.MeshStandardMaterial({ color: 0xd8402a, roughness: 0.7, side: THREE.DoubleSide }); const awnB = new THREE.MeshStandardMaterial({ color: 0xf4e8d0, roughness: 0.7, side: THREE.DoubleSide });
const festFillA = new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }); const festFillE = new THREE.MeshBasicMaterial({ color: 0xff3a5a, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
const _lanG = (() => { const g = new THREE.SphereGeometry(0.2, 10, 8); g.scale(1, 1.25, 1); return g; })(); const _capG = new THREE.CylinderGeometry(0.1, 0.12, 0.06, 8);
function paperLantern(lit, sc = 1){ const g = new THREE.Group(); const body = new THREE.Mesh(_lanG, lit ? lanRedM : lanDimM); g.add(body); for(const sd of [-1, 1]){ const c = new THREE.Mesh(_capG, lanGoldM); c.position.y = sd * 0.25; g.add(c); }
  const ts = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.18, 4), lanGoldM); ts.position.y = -0.37; g.add(ts); g.scale.setScalar(sc); g.userData.body = body; return g; }
export function setStalls(list, born){ if(!stallG.parent) E.scene.add(stallG); const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of stallMap) if(!want.has(k)){ stallG.remove(o); stallMap.delete(k); }
  for(const [k, h] of want){ let o = stallMap.get(k); if(!o){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; o = new THREE.Group(); o.position.set(x, y, z);
      const post = new THREE.Group(); post.position.set(-S * 0.55, 0, -S * 0.3); o.add(post);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 6), stallWoodM); pole.position.y = 0.95; post.add(pole); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), stallWoodM); arm.position.set(0.28, 1.85, 0); post.add(arm);
      const lan = paperLantern(true, 1.5); lan.position.set(0.52, 1.45, 0); post.add(lan);
      const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.72, S * 0.82, 6), lanRedM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.02; o.add(ring);
      o.userData = { lan, ring, ph: (h.q * 1.7 + h.r) % 6.28, pop: born && born.some(b => b.q === h.q && b.r === h.r) ? 0 : undefined }; stallG.add(o); stallMap.set(k, o); }
    o.userData.lan.userData.body.material = h.lit ? lanRedM : lanDimM; o.userData.lan.visible = true; o.userData.ring.visible = !!h.lit; } }
export function setFestWarn(plans){ if(!festG.parent) E.scene.add(festG); while(festG.children.length){ const c = festG.children.pop(); c.geometry.dispose(); }
  for(const p of plans || []) for(const h of p.hexes){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.84, 6), p.side === 'ally' ? festFillA : festFillE); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.12, z); m.renderOrder = 3; festG.add(m); } }
export function addCarryLantern(obj, alive){ const g = paperLantern(true, 1.7); g.position.set(0.75, 2.5, 0); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xff9a40, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.setScalar(0.9); g.add(gl); obj.add(g); carried.push({ g, obj, alive, ph: Math.random() * 6 }); }
function updateStalls(t){ for(const o of stallMap.values()){ const u = o.userData; u.lan.rotation.z = Math.sin(t * 1.6 + u.ph) * 0.12; if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); o.scale.setScalar(0.3 + 0.7 * u.pop); if(u.pop >= 1) u.pop = undefined; } }
  festFillA.opacity = festFillE.opacity = 0.35 + Math.sin(t * 8) * 0.15;
  for(let i = carried.length - 1; i >= 0; i--){ const c = carried[i]; if(!c.alive() || !c.obj.parent){ c.obj.remove(c.g); carried.splice(i, 1); continue; } c.g.scale.setScalar(1.7 / (c.obj.scale.x || 1)); c.g.position.y = 2.5 + Math.sin(t * 2.4 + c.ph) * 0.08; c.g.rotation.z = Math.sin(t * 1.8 + c.ph) * 0.15; }
  if(E.skyLan) for(const L of E.skyLan){ const u = L.userData; const k = (t * u.sp + u.ph) % 1; L.position.set(u.x + Math.sin(t * 0.5 + u.ph * 6) * 0.6, -0.5 + k * 14, u.z); L.material.opacity = Math.min(1, Math.sin(k * Math.PI) * 1.6); } }
function festStreet(g, rand, minX, maxX, minZ, maxZ){
  for(let k = 0; k < 5; k++){ const B = new THREE.Group(); B.position.set(minX - 1 + (maxX - minX + 2) * (k + 0.5) / 5, -0.35, minZ - 2.6 - (k % 2) * 0.8); B.rotation.y = (rand() - 0.5) * 0.3; g.add(B);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 1.0), stallWoodM); tb.position.y = 0.45; tb.castShadow = true; B.add(tb);
    for(const sd of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), stallWoodM); p.position.set(sd * 0.95, 1.1, 0.45); B.add(p); }
    for(let i = 0; i < 6; i++){ const st = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.2), i % 2 ? awnB : awnA); st.position.set(-0.9 + i * 0.36, 2.2, 0.1); st.rotation.x = -1.0; B.add(st); }
    for(let i = 0; i < 3; i++){ const l = paperLantern(true, 1.2); l.position.set(-0.7 + i * 0.7, 1.55, 0.75); B.add(l); } }
  for(let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; const x = (minX + maxX) / 2 + Math.cos(a) * ((maxX - minX) / 2 + 2.4 + rand()); const z = (minZ + maxZ) / 2 + Math.sin(a) * ((maxZ - minZ) / 2 + 2.2 + rand()); if(z < minZ - 1.5) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 5), stallWoodM); p.position.set(x, 0.45, z); g.add(p); const l = paperLantern(true, 1.3); l.position.set(x, 1.4, z); g.add(l); }
  E.skyLan = []; for(let i = 0; i < 26; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: i % 3 ? 0xffa050 : 0xffd080, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.5 + rand() * 0.4);
    sp.userData = { x: minX - 3 + (maxX - minX + 6) * rand(), z: minZ - 3 - rand() * 6, sp: 0.04 + rand() * 0.04, ph: rand() }; g.add(sp); E.skyLan.push(sp); } }
// 29막 유리 사막의 신기루: 아른거리는 가짜 오아시스(물웅덩이+흐린 야자수), 꺼진 자리는 마른 금, 눈부심 예고 칸, 판 밖 유리 첨탑
const mrgG = new THREE.Group(); const mrgMap = new Map(); const glareG = new THREE.Group();
const mirWaterM = new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }); const mirGhostM = new THREE.MeshBasicMaterial({ color: 0x5a9a6a, transparent: true, opacity: 0.35, depthWrite: false });
const mirDryM = new THREE.MeshBasicMaterial({ color: 0x8a6a40, transparent: true, opacity: 0.45, depthWrite: false }); const glareFillM = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
const glareEdgeM = new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const glareBeamM = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const glassM = new THREE.MeshStandardMaterial({ color: 0xc8f4ff, emissive: 0x4ab0d8, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.75, flatShading: true });
export function setMirages(list, born){ if(!mrgG.parent) E.scene.add(mrgG); const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of mrgMap) if(!want.has(k)){ mrgG.remove(o); mrgMap.delete(k); }
  for(const [k, h] of want){ let o = mrgMap.get(k); if(!o){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; o = new THREE.Group(); o.position.set(x, y + 0.03, z);
      const on = new THREE.Group(); o.add(on); const pool = new THREE.Mesh(new THREE.CircleGeometry(S * 0.62, 20), mirWaterM); pool.rotation.x = -Math.PI / 2; pool.scale.set(1, 0.75, 1); on.add(pool);
      const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.7, S * 0.8, 6), glareFillM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; on.add(ring);
      const palm = new THREE.Group(); palm.position.set(-S * 0.45, 0, -S * 0.25); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.4, 5), mirGhostM); tr.position.y = 0.7; tr.rotation.z = 0.15; palm.add(tr);
      for(let i = 0; i < 5; i++){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), mirGhostM); lf.scale.set(1, 0.12, 0.3); const a = i / 5 * Math.PI * 2; lf.position.set(0.1 + Math.cos(a) * 0.3, 1.38, Math.sin(a) * 0.3); lf.rotation.set(0, -a, -0.4); palm.add(lf); } on.add(palm);
      const off = new THREE.Mesh(new THREE.RingGeometry(S * 0.2, S * 0.55, 6), mirDryM); off.rotation.x = -Math.PI / 2; o.add(off);
      o.userData = { on, off, pool, ph: (h.q * 1.1 + h.r * 0.7) % 6.28, pop: born && born.some(b => b.q === h.q && b.r === h.r) ? 0 : undefined }; mrgG.add(o); mrgMap.set(k, o); }
    o.userData.on.visible = !!h.on; o.userData.off.visible = !h.on; } }
export function setGlareWarn(hexes){ if(!glareG.parent) E.scene.add(glareG); while(glareG.children.length){ const c = glareG.children.pop(); c.geometry.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.84, 6), glareFillM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.12, z); m.renderOrder = 3; glareG.add(m);
    const rg = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.94, 6), glareEdgeM); rg.rotation.x = -Math.PI / 2; rg.rotation.z = Math.PI / 6; rg.position.set(x, y + 0.14, z); rg.renderOrder = 4; glareG.add(rg);
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.45, S * 0.72, 1.8, 6, 1, true), glareBeamM); bm.position.set(x, y + 0.95, z); bm.rotation.y = Math.PI / 6; bm.renderOrder = 4; glareG.add(bm); } }
function updateMirages(t){ for(const o of mrgMap.values()){ const u = o.userData; u.on.position.y = Math.sin(t * 2 + u.ph) * 0.05; u.pool.scale.set(1 + Math.sin(t * 3 + u.ph) * 0.06, 0.75 + Math.sin(t * 2.3 + u.ph) * 0.05, 1); u.on.children.forEach(c => { if(c.material === mirGhostM) c.position.x = -S * 0.45 + Math.sin(t * 4 + u.ph) * 0.04; });
    if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); o.scale.setScalar(0.3 + 0.7 * u.pop); if(u.pop >= 1) u.pop = undefined; } }
  mirWaterM.opacity = 0.45 + Math.sin(t * 2.5) * 0.12; mirGhostM.opacity = 0.25 + Math.sin(t * 1.7) * 0.12; glareFillM.opacity = glareG.children.length ? 0.4 + Math.sin(t * 9) * 0.18 : 0.5; glareEdgeM.opacity = 0.7 + Math.sin(t * 9) * 0.3; glareBeamM.opacity = 0.14 + Math.sin(t * 4.5) * 0.08; }
// 32막 꿈꾸는 등대 섬: 칸 위 꿈 등불(주인 없음 흰빛·아군 금빛·적 보랏빛), 꿈 물결 예고, 판 뒤 줄무늬 등대와 도는 빛, 떠오르는 꿈 방울
const dlLampG = new THREE.Group(); const dlLampMap = new Map(); const dlWarnG = new THREE.Group(); let dlBeam = null; let dlBubbles = [];
const DL_COL = { none: 0xe8e4f0, ally: 0xffd27a, enemy: 0xb88aff };
const dlPostM = new THREE.MeshStandardMaterial({ color: 0x6a5a8a, emissive: 0x2a2040, metalness: 0.35, roughness: 0.5 }); const dlWarnA = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }); const dlWarnE = new THREE.MeshBasicMaterial({ color: 0xb88aff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
export function setDreamLamps(list, took){ if(!dlLampG.parent) E.scene.add(dlLampG); const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of dlLampMap) if(!want.has(k)){ dlLampG.remove(o); dlLampMap.delete(k); }
  for(const [k, h] of want){ let o = dlLampMap.get(k); if(!o){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; o = new THREE.Group(); o.position.set(x + S * 0.4, y, z - S * 0.32);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.14, 8), dlPostM); base.position.y = 0.07; o.add(base);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.3, 8), dlPostM); post.position.y = 0.75; o.add(post);
      for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + Math.PI / 4; const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.46, 0.025), dlPostM); bar.position.set(Math.cos(a) * 0.19, 1.62, Math.sin(a) * 0.19); o.add(bar); }
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 8), dlPostM); plate.position.y = 1.39; o.add(plate);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.3, 8), dlPostM); roof.position.y = 2.0; o.add(roof); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), dlPostM); knob.position.y = 2.18; o.add(knob);
      const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.0, roughness: 0.3, transparent: true, opacity: 0.95 }); const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), gm); orb.position.set(0, 1.62, 0); o.add(orb);
      const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.74, S * 0.86, 6), rm); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(-S * 0.4, 0.06, S * 0.32); o.add(ring);
      const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.74, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.set(-S * 0.4, 0.05, S * 0.32); o.add(fill);
      const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 3.2, 12, 1, true), pm); pillar.position.y = 3.7; o.add(pillar);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, map: dlGlowTex() })); halo.position.copy(orb.position); halo.scale.setScalar(2.2); o.add(halo);
      o.userData = { orb, gm, rm, fill, pillar, halo, ph: h.q * 0.8 + h.r * 0.5, own: undefined, pop: undefined }; dlLampG.add(o); dlLampMap.set(k, o); }
    const u = o.userData; const own = h.own || 'none'; if(u.own !== own){ const c = DL_COL[own]; u.gm.color.setHex(c); u.gm.emissive.setHex(c); u.gm.emissiveIntensity = own === 'none' ? 0.6 : 1.6; u.rm.color.setHex(c); u.rm.opacity = own === 'none' ? 0.35 : 0.8; u.halo.material.color.setHex(c); u.halo.visible = own !== 'none'; u.fill.material.color.setHex(c); u.fill.visible = own !== 'none'; u.pillar.material.color.setHex(c); u.pillar.visible = own !== 'none'; if(u.own !== undefined) u.pop = 0; u.own = own; } } }
let _dlGlow = null; function dlGlowTex(){ if(_dlGlow) return _dlGlow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); _dlGlow = new THREE.CanvasTexture(c); _dlGlow.colorSpace = THREE.SRGBColorSpace; return _dlGlow; }
export function setDreamWarnZ(zones){ if(!dlWarnG.parent) E.scene.add(dlWarnG); while(dlWarnG.children.length){ const c = dlWarnG.children.pop(); c.geometry.dispose(); }
  for(const z of zones || []) for(const h of z.hexes){ const { x, z: zz } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.82, 6), z.own === 'ally' ? dlWarnA : dlWarnE); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.13 + (z.own === 'ally' ? 0 : 0.01), zz); m.renderOrder = 3; dlWarnG.add(m); } }
function updateDreamLamps(t){ for(const o of dlLampMap.values()){ const u = o.userData; u.orb.position.y = 1.62 + Math.sin(t * 2 + u.ph) * 0.04; u.halo.position.y = u.orb.position.y; u.halo.scale.setScalar(2.1 + Math.sin(t * 3 + u.ph) * 0.25); u.pillar.material.opacity = 0.12 + Math.sin(t * 2.5 + u.ph) * 0.05; u.pillar.rotation.y = t * 0.5; if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); u.orb.scale.setScalar(1 + (1 - u.pop) * 1.2); if(u.pop >= 1) u.pop = undefined; } }
  if(dlWarnG.children.length){ const k = 0.32 + Math.sin(t * 5) * 0.12; dlWarnA.opacity = k; dlWarnE.opacity = k; }
  if(dlBeam) dlBeam.rotation.y = t * 0.6;
  for(const b of dlBubbles){ b.m.position.y += 0.01 * b.v; b.m.position.x += Math.sin(t + b.ph) * 0.003; if(b.m.position.y > b.top){ b.m.position.y = b.y0; } } }
function dreamLighthouse(g, rand, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2; const wh = CM(0xf4eef4); const rd = CM(0xc86a8a); const lh = new THREE.Group(); lh.position.set(cx - (maxX - minX) * 0.25, -0.4, minZ - 5.5); g.add(lh);
  for(let i = 0; i < 5; i++){ const r0 = 1.3 - i * 0.14, r1 = 1.3 - (i + 1) * 0.14; const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1.4, 14), i % 2 ? rd : wh); c.position.y = 0.7 + i * 1.4; c.castShadow = true; lh.add(c); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffd27a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })); top.position.y = 7.45; lh.add(top); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 12), rd); cap.position.y = 8.35; lh.add(cap);
  const beam = new THREE.Group(); beam.position.y = 7.45; lh.add(beam); for(const sx of [1, -1]){ const cn = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); cn.rotation.z = sx * Math.PI / 2; cn.position.x = sx * 4.5; beam.add(cn); } dlBeam = beam;
  const sea = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshStandardMaterial({ color: 0x4a5a9a, roughness: 0.4, metalness: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(cx, -0.45, (minZ + maxZ) / 2); g.add(sea);
  const bm = new THREE.MeshStandardMaterial({ color: 0xe8e0ff, emissive: 0xc8b8ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.45, roughness: 0.1 }); for(let i = 0; i < 26; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.1 + rand() * 0.14, 8, 6), bm); const x = minX - 2 + rand() * (maxX - minX + 4), z = minZ - 3 + rand() * (maxZ - minZ + 6); const y0 = -0.2 - rand() * 2; b.position.set(x, y0 + rand() * 6, z); g.add(b); dlBubbles.push({ m: b, y0, top: 6 + rand() * 3, v: 0.6 + rand() * 0.8, ph: rand() * 6 }); } }
// 34막 반딧불 늪: 칸 위를 맴도는 반딧불 떼(다음에 날아갈 칸 화살표, 쏠 차례면 붉은 화살표), 판 뒤 늘어진 버드나무와 깜박이는 빛 알갱이
const flyG = new THREE.Group(); let flyObjs = []; let wilDots = [];
const flyArrowM = new THREE.MeshBasicMaterial({ color: 0xd8ff6a, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const flyStingM = new THREE.MeshBasicMaterial({ color: 0xff8a5a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function flyPos(q, r){ const { x, z } = hexPos(q, r); const y = E.tileY.get(key(q, r)) || TOP; return new THREE.Vector3(x, y, z); }
function flySwarm(){ const o = new THREE.Group(); const bugs = []; for(let i = 0; i < 16; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: i % 3 ? 0xd8ff6a : 0xfff0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.userData = { a: i * 0.52, r: 0.15 + (i % 4) * 0.12, h: 0.5 + (i % 5) * 0.18, sp: 0.9 + (i % 3) * 0.5 }; sp.scale.setScalar(0.22); o.add(sp); bugs.push(sp); }
  const gl = new THREE.Mesh(new THREE.CircleGeometry(S * 0.7, 18), new THREE.MeshBasicMaterial({ color: 0xc8ff6a, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.09; o.add(gl);
  const rg = new THREE.Mesh(new THREE.RingGeometry(S * 0.74, S * 0.84, 6), new THREE.MeshBasicMaterial({ color: 0xe8ff8a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); rg.rotation.x = -Math.PI / 2; rg.rotation.z = Math.PI / 6; rg.position.y = 0.1; o.add(rg);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.55, 1.8, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8ff6a, transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); col.position.y = 0.9; o.add(col);
  const ar = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 3), flyArrowM); ar.rotation.z = -Math.PI / 2; const arG = new THREE.Group(); arG.add(ar); arG.position.y = 0.2; o.add(arG); o.userData = { bugs, arG, ar, ph: Math.random() * 6 }; return o; }
export function setFlies(list, ev, reset){ if(!flyG.parent) E.scene.add(flyG); if(reset){ for(const f of flyObjs) flyG.remove(f.o); flyObjs = []; }
  const moved = new Set(); for(const m of (ev && ev.moves) || []){ const f = flyObjs.find(f => f.q === m.from.q && f.r === m.from.r && !moved.has(f)); if(f){ f.q = m.to.q; f.r = m.to.r; f.to = flyPos(m.to.q, m.to.r); moved.add(f); } }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); flyObjs = flyObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; flyG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = flyObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = flySwarm(); const p = flyPos(h.q, h.r); o.position.copy(p); flyG.add(o); f = { o, q: h.q, r: h.r, to: p, pop: 0 }; flyObjs.push(f); }
    const u = f.o.userData; const dir = flyPos(h.nq, h.nr).sub(flyPos(h.q, h.r)); const still = dir.lengthSq() < 0.01; u.arG.visible = !still; if(!still){ u.arG.rotation.y = -Math.atan2(dir.z, dir.x); u.ar.position.x = S * 0.62; } u.ar.material = h.sting ? flyStingM : flyArrowM; } }
function updateFlies(t){ for(const f of flyObjs){ const o = f.o, u = o.userData; o.position.lerp(f.to, 0.08); if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    for(const b of u.bugs){ const d = b.userData; b.position.set(Math.cos(t * d.sp + d.a + u.ph) * d.r, d.h + Math.sin(t * 2.3 + d.a * 3) * 0.12, Math.sin(t * d.sp * 1.3 + d.a + u.ph) * d.r); const k = Math.max(0, Math.sin(t * 4 + d.a * 5)); b.material.opacity = 0.5 + k * 0.5; b.scale.setScalar(0.2 + k * 0.2); }
    u.ar.position.x = S * 0.55 + Math.sin(t * 4) * 0.06; }
  flyArrowM.opacity = 0.55 + Math.sin(t * 5) * 0.2;
  for(const d of wilDots){ const k = Math.max(0, Math.sin(t * d.userData.sp + d.userData.ph)); d.material.opacity = k; } }
// 구름 정원의 시계: 해시계 돌판·바늘, 그림자 줄(진한 칸)과 다음 그림자(옅은 점선), 판 뒤 커다란 시계탑
const dialG = new THREE.Group(); let dialObjs = []; let dialTower = null;
const dialShadeM = new THREE.MeshBasicMaterial({ color: 0x1a1430, transparent: true, opacity: 0.5, depthWrite: false }); const dialEdgeM = new THREE.MeshBasicMaterial({ color: 0x4a3a7a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
const dialNextM = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const dialStoneM = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.8, flatShading: true });
const dialBrassM = new THREE.MeshStandardMaterial({ color: 0xd8a040, metalness: 0.7, roughness: 0.35, emissive: 0x3a2400, emissiveIntensity: 0.4 });
const dialTickM = new THREE.MeshBasicMaterial({ color: 0x6a5030 });
const dialHitM = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
function dialAngle(q, r, d){ const a = hexPos(q, r), b = hexPos(q + DIRS[d][0], r + DIRS[d][1]); return Math.atan2(b.z - a.z, b.x - a.x); }
function dialObj(){ const o = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.62, S * 0.7, 0.2, 18), dialStoneM); base.position.y = 0.1; base.castShadow = true; base.receiveShadow = true; o.add(base);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.55, S * 0.55, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.6 })); face.position.y = 0.22; o.add(face);
  for(let i = 0; i < 12; i++){ const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.04 : 0.06, 0.02, i % 3 ? 0.12 : 0.2), dialTickM); const a = i / 12 * Math.PI * 2; tk.position.set(Math.cos(a) * S * 0.44, 0.25, Math.sin(a) * S * 0.44); tk.rotation.y = -a + Math.PI / 2; o.add(tk); }
  const arm = new THREE.Group(); arm.position.y = 0.24; o.add(arm);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(S * 0.5, 0); sh.lineTo(0, 0.55); sh.lineTo(0, 0);
  const gn = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), dialBrassM); gn.position.z = -0.025; gn.position.x = -S * 0.1; gn.castShadow = true; arm.add(gn);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), dialBrassM); sun.position.set(-S * 0.1, 0.58, 0); arm.add(sun);
  const wsh = new THREE.Shape(); wsh.moveTo(0, -0.06); wsh.lineTo(-S * 0.52, -0.015); wsh.lineTo(-S * 0.52, 0.015); wsh.lineTo(0, 0.06); const wedge = new THREE.Mesh(new THREE.ShapeGeometry(wsh), new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.75, depthWrite: false })); wedge.rotation.x = -Math.PI / 2; wedge.position.y = 0.025; arm.add(wedge);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 3), new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.8, depthWrite: false })); tip.rotation.z = Math.PI / 2; tip.position.set(-S * 0.7, 0.04, 0); tip.scale.y = 1; arm.add(tip);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(S * 0.75, 6), dialHitM.clone()); glow.rotation.x = -Math.PI / 2; glow.rotation.z = Math.PI / 6; glow.position.y = 0.03; o.add(glow);
  o.userData = { arm, glow, shades: [], nexts: [], ang: 0, want: 0, flash: 0 }; return o; }
function hexFill(m, sc){ const f = new THREE.Mesh(new THREE.CircleGeometry(S * sc, 6), m); f.rotation.x = -Math.PI / 2; f.rotation.z = Math.PI / 6; return f; }
export function setDials(list, ev, reset){ if(!dialG.parent) E.scene.add(dialG); if(reset){ for(const d of dialObjs) dialG.remove(d.o); dialObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); dialObjs = dialObjs.filter(d => { if(want.has(key(d.q, d.r))) return true; dialG.remove(d.o); for(const x of d.extra) dialG.remove(x); return false; });
  for(const [k, h] of want){ let d = dialObjs.find(d => key(d.q, d.r) === k); if(!d){ const o = dialObj(); const p = flyPos(h.q, h.r); o.position.copy(p); dialG.add(o); d = { o, q: h.q, r: h.r, extra: [], pop: 0 }; dialObjs.push(d); d.o.userData.ang = d.o.userData.want = -dialAngle(h.q, h.r, h.d); }
    for(const x of d.extra) dialG.remove(x); d.extra = [];
    for(const [i, c] of h.hexes.entries()){ const p = flyPos(c.q, c.r); const f = hexFill(dialShadeM, 0.9 - i * 0.06); f.position.set(p.x, p.y + 0.025, p.z); dialG.add(f); d.extra.push(f); const ed = new THREE.Mesh(new THREE.RingGeometry(S * 0.84, S * 0.92, 6), dialEdgeM); ed.rotation.x = -Math.PI / 2; ed.rotation.z = Math.PI / 6; ed.position.set(p.x, p.y + 0.028, p.z); dialG.add(ed); d.extra.push(ed); }
    for(const c of h.next){ const p = flyPos(c.q, c.r); const f = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.72, 6), dialNextM); f.rotation.x = -Math.PI / 2; f.rotation.z = Math.PI / 6; f.position.set(p.x, p.y + 0.03, p.z); dialG.add(f); d.extra.push(f); }
    let w = -dialAngle(h.q, h.r, h.d); const u = d.o.userData; while(w - u.ang > Math.PI) w -= Math.PI * 2; while(w - u.ang < -Math.PI) w += Math.PI * 2; u.want = w;
    if(ev && ev.hits && ev.hits.length) u.flash = 1; } }
function updateDials(t){ for(const d of dialObjs){ const u = d.o.userData; u.ang += (u.want - u.ang) * 0.06; u.arm.rotation.y = u.ang + Math.PI; if(d.pop !== undefined){ d.pop = Math.min(1, d.pop + 1 / 25); d.o.scale.setScalar(0.2 + 0.8 * d.pop); if(d.pop >= 1) d.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.02); u.glow.material.opacity = 0.12 + Math.sin(t * 2 + d.q) * 0.06 + u.flash * 0.6; }
  dialNextM.opacity = 0.25 + Math.sin(t * 3) * 0.12; dialShadeM.opacity = 0.46 + Math.sin(t * 1.5) * 0.05;
  if(dialTower){ const u = dialTower.userData; u.hm.rotation.z = -t * 0.05; u.mm.rotation.z = -t * 0.6; u.pend.rotation.z = Math.sin(t * 2) * 0.25; } }
function gardenTower(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2 - (maxX - minX) * 0.05, -3, minZ - 5); g.add(o); dialTower = o;
  const stone = new THREE.MeshStandardMaterial({ color: 0xf0e4cc, roughness: 0.8, flatShading: true }); const roofM = new THREE.MeshStandardMaterial({ color: 0x4a7ac8, roughness: 0.6, flatShading: true });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 2.6), stone); body.position.y = 4.5; o.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.2, 3.1), stone); top.position.y = 10.4; o.add(top);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.4, 4), roofM); roof.position.y = 13.7; roof.rotation.y = Math.PI / 4; o.add(roof);
  const flag = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), dialBrassM); flag.position.y = 15.5; o.add(flag);
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.5, emissive: 0x403020, emissiveIntensity: 0.3 })); face.position.set(0, 10.4, 1.56); o.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.1, 8, 32), dialBrassM); rim.position.copy(face.position); o.add(rim);
  const hand = (len, w) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.04), dialTickM); m.position.y = len / 2; p.add(m); p.position.set(0, 10.4, 1.6); o.add(p); return p; };
  const hm = hand(0.7, 0.12), mm = hand(1.05, 0.07);
  const pend = new THREE.Group(); pend.position.set(0, 8.6, 1.35); o.add(pend); const rod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), dialBrassM); rod.position.y = -0.9; pend.add(rod); const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), dialBrassM); bob.rotation.x = Math.PI / 2; bob.position.y = -1.85; pend.add(bob);
  for(const [cx, cz, sc] of [[-2.2, 1.2, 1.6], [2.4, 0.6, 1.3], [0, 2, 1.9], [-1, -1.6, 1.4]]){ const c = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 1), cloudBushM); c.position.set(cx, 0.4, cz); c.scale.y = 0.55; o.add(c); }
  o.userData = { hm, mm, pend }; }
// 거꾸로 흐르는 폭포: 칸 위로 솟는 물기둥(반투명 원기둥+위로 오르는 물방울), 곁 1칸 물보라 고리, 판 뒤 위로 흐르는 큰 폭포 벼랑
const fallG = new THREE.Group(); let fallObjs = []; let upCliffO = null;
const fallWaterM = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.45, emissive: 0x3a8ab8, emissiveIntensity: 0.3, depthWrite: false, side: THREE.DoubleSide });
const fallCoreM = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const fallRingM = new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function fallObj(){ const o = new THREE.Group();
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 3.0, 16, 1, true), fallWaterM); col.position.y = 1.5; o.add(col);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 3.3, 12, 1, true), fallCoreM); core.position.y = 1.65; o.add(core);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), fallWaterM); cap.scale.y = 0.5; cap.position.y = 3.0; o.add(cap);
  const sprays = []; for(let i = 0; i < 10; i++){ const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })); m.userData = { a: i * 0.628, ph: i / 10 }; o.add(m); sprays.push(m); }
  const foam = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 6, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xd8f0ff, emissiveIntensity: 0.3 })); foam.rotation.x = Math.PI / 2; foam.position.y = 0.06; o.add(foam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.55, S * 1.72, 6), fallRingM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.03; o.add(ring);
  const drops = []; for(let i = 0; i < 12; i++){ const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xe8f8ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); d.userData = { a: i * 0.52, r: 0.2 + (i % 3) * 0.12, h: (i / 12) * 2.8, sp: 1 + (i % 4) * 0.3 }; d.scale.setScalar(0.18); o.add(d); drops.push(d); }
  o.userData = { col, core, cap, drops, sprays, flash: 0 }; return o; }
export function setFalls(list, ev, reset){ if(!fallG.parent) E.scene.add(fallG); if(reset){ for(const f of fallObjs) fallG.remove(f.o); fallObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); fallObjs = fallObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; fallG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = fallObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = fallObj(); o.position.copy(flyPos(h.q, h.r)); fallG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; fallObjs.push(f); }
    if(ev && ((ev.pushes || []).some(x => x.c && x.c.q === h.q && x.c.r === h.r) || (ev.heals || []).some(x => x.q === h.q && x.r === h.r))) f.o.userData.flash = 1; } }
function updateFalls(t){ for(const f of fallObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.025); u.col.scale.set(1 + u.flash * 0.6, 1 + u.flash * 0.3, 1 + u.flash * 0.6); u.col.rotation.y = t * 0.8; u.core.rotation.y = -t * 1.2; u.cap.scale.set(1 + Math.sin(t * 4) * 0.08, 0.5 + Math.sin(t * 5) * 0.08, 1 + Math.cos(t * 4) * 0.08);
    for(const m of u.sprays){ const v = m.userData; const k = (t * 0.9 + v.ph) % 1; const r = 0.5 + k * 0.7; m.position.set(Math.cos(v.a) * r, 3.0 + Math.sin(k * Math.PI) * 0.5 - k * 0.6, Math.sin(v.a) * r); m.scale.setScalar(0.25 + k * 0.45); m.material.opacity = 0.6 * (1 - k); }
    for(const d of u.drops){ const v = d.userData; const h = (v.h + t * v.sp) % 2.8; d.position.set(Math.cos(v.a + t) * (v.r + 0.25), h, Math.sin(v.a + t) * (v.r + 0.25)); d.material.opacity = 0.9 * (1 - h / 2.8); } }
  fallRingM.opacity = 0.3 + Math.sin(t * 2.5) * 0.12;
  if(upCliffO){ for(const d of upCliffO.userData.streaks){ d.position.y += d.userData.sp; if(d.position.y > 16) d.position.y = 0; d.material.opacity = 0.6 * (1 - d.position.y / 16); } } }
function upCliff(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -2, minZ - 6); g.add(o); upCliffO = o;
  const rock = new THREE.MeshStandardMaterial({ color: 0x6a7a7a, roughness: 0.9, flatShading: true }); const moss = new THREE.MeshStandardMaterial({ color: 0x4a9a52, roughness: 0.9, flatShading: true });
  for(const [x, w, h] of [[-7, 5, 14], [7, 5, 13], [-3.4, 2.4, 15], [3.4, 2.4, 15.5]]){ const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), rock); c.position.set(x, h / 2, -0.5); c.rotation.y = (x > 0 ? -1 : 1) * 0.1; o.add(c); const top = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 0.5, 3.2), moss); top.position.set(x, h, -0.5); o.add(top); }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 16), new THREE.MeshStandardMaterial({ color: 0xb8ecff, roughness: 0.1, transparent: true, opacity: 0.62, emissive: 0x5ab0e0, emissiveIntensity: 0.5, depthWrite: false, side: THREE.DoubleSide })); sheet.position.set(0, 8, 0.6); o.add(sheet);
  const streaks = []; for(let i = 0; i < 30; i++){ const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); d.position.set((Math.random() - 0.5) * 3.8, Math.random() * 16, 0.9); d.scale.set(0.25, 0.9, 1); d.userData.sp = 0.04 + Math.random() * 0.05; o.add(d); streaks.push(d); }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshStandardMaterial({ color: 0x6ac0e8, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.7 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.3, 1.8); o.add(pool);
  [0xff8a8a, 0xffc87a, 0xfff08a, 0x8ae08a, 0x8ac8ff, 0xb89aff].forEach((c, i) => { const a = new THREE.Mesh(new THREE.TorusGeometry(5.2 - i * 0.22, 0.11, 4, 40, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })); a.position.set(0, 2.2, 2.6); o.add(a); });
  o.userData = { streaks }; }
// 잠든 용의 보물 창고: 금화 더미(쌓인 동전 원뿔+왕관·보석, 반짝임), 숨결 예고는 주황 불빛 칸. 바위 칸 = 보물 상자. 판 뒤 몸을 말고 잠든 용(콧김·숨쉬는 배)
const goldG = new THREE.Group(); let goldObjs = []; let dragonO = null; const breathG = new THREE.Group(); let breathOn = false;
const hoardM = new THREE.MeshStandardMaterial({ color: 0xffc830, metalness: 0.75, roughness: 0.25, emissive: 0x5a3a00, emissiveIntensity: 0.35, flatShading: true });
function goldObj(){ const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.ConeGeometry(S * 0.62, 0.42, 9), hoardM)); o.children[0].position.y = 0.21;
  for(let i = 0; i < 8; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 10), hoardM); const a = i * 0.8; c.position.set(Math.cos(a) * S * 0.62, 0.03, Math.sin(a) * S * 0.62); c.rotation.set(0.3 * Math.sin(i), 0, 0.3 * Math.cos(i)); o.add(c); }
  const cr = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 5, 10), hoardM); cr.position.set(0.05, 0.44, 0); cr.rotation.x = 1.2; o.add(cr);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: 0xd8384a, emissive: 0xd8384a, emissiveIntensity: 0.6 })); gem.position.set(-0.15, 0.32, 0.12); o.add(gem);
  const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, toneMapped: false })); sp.position.y = 0.5; o.add(sp);
  o.userData = { sp, flash: 0 }; return o; }
export function setGolds(list, ev, reset){ if(!goldG.parent) E.scene.add(goldG); if(reset){ for(const f of goldObjs) goldG.remove(f.o); goldObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); goldObjs = goldObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; goldG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = goldObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = goldObj(); o.position.copy(flyPos(h.q, h.r)); goldG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; goldObjs.push(f); }
    if(ev && (ev.grabs || []).some(x => x.q === h.q && x.r === h.r)) f.o.userData.flash = 1; } }
export function setBreathWarn(hexes){ if(!breathG.parent) E.scene.add(breathG); breathG.clear(); breathOn = !!(hexes && hexes.length); if(!breathOn) return;
  const geo = new THREE.CircleGeometry(S * 0.92, 6); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 6); const m = new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  for(const h of hexes){ const p = flyPos(h.q, h.r); const c = new THREE.Mesh(geo, m); c.position.set(p.x, p.y + 0.05, p.z); breathG.add(c); } }
function updateGolds(t){ for(const f of goldObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.02); const k = (t * 0.7 + f.q * 0.37) % 1; u.sp.position.set(Math.cos(t + f.r) * 0.25, 0.3 + k * 0.4, Math.sin(t + f.r) * 0.25); u.sp.material.opacity = Math.sin(k * Math.PI); u.sp.scale.setScalar(1 + u.flash * 2); }
  if(breathG.children.length) breathG.children[0].material.opacity = 0.25 + 0.15 * Math.sin(t * 6);
  if(dragonO){ const d = dragonO.userData; d.belly.scale.y = 1 + Math.sin(t * (breathOn ? 2.4 : 0.8)) * 0.04; d.head.rotation.z = Math.sin(t * 0.8) * 0.03 + (breathOn ? 0.12 : 0); for(const n of d.nost) n.material.emissiveIntensity = (breathOn ? 1.6 : 0.5) + Math.sin(t * 3) * 0.3; d.eye.scale.y = breathOn ? 0.6 : 0.08; } }
function goldChest(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.8 }); const band = new THREE.MeshStandardMaterial({ color: 0xd8a830, metalness: 0.6, roughness: 0.3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.55), wood); box.position.y = 0.23; p.add(box); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 10, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.y = 0.45; p.add(lid);
  for(const x2 of [-0.3, 0.3]){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.47, 0.57), band); b.position.set(x2, 0.23, 0); p.add(b); }
  const lk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), band); lk.position.set(0, 0.4, 0.29); p.add(lk);
  for(let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), hoardM); c.position.set(-0.3 + rand() * 0.6, 0.01, 0.35 + rand() * 0.15); p.add(c); } }
function sleepingDragon(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -1.8, minZ - 9); g.add(o); dragonO = o;
  const sc = new THREE.MeshStandardMaterial({ color: 0x8a2a2a, roughness: 0.6, flatShading: true }); const bellyM = new THREE.MeshStandardMaterial({ color: 0xd8a860, roughness: 0.7, flatShading: true });
  const belly = new THREE.Group(); o.add(belly); const body = new THREE.Mesh(new THREE.SphereGeometry(4.5, 14, 10), sc); body.scale.set(1.5, 0.9, 1); body.position.y = 2.5; belly.add(body);
  for(let i = 0; i < 7; i++){ const sp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0xd8a830, roughness: 0.5, flatShading: true })); const a = -1.2 + i * 0.4; sp.position.set(Math.sin(a) * 6.2, 2.5 + Math.cos(a) * 3.8, -1); sp.rotation.z = -a; belly.add(sp); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(4, 0.9, 8, 20, Math.PI * 1.2), sc); tail.rotation.x = Math.PI / 2; tail.position.set(2, 0.4, 3); o.add(tail);
  const head = new THREE.Group(); head.position.set(-7.5, 1.6, 3); o.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 2.0), sc); head.add(skull); const snout = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.6), sc); snout.position.set(-2.0, -0.3, 0); head.add(snout);
  for(const z of [-0.6, 0.6]){ const h = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.6 })); h.position.set(0.9, 1.2, z); h.rotation.z = -0.9; head.add(h); }
  const nost = []; for(const z of [-0.4, 0.4]){ const n = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff6a1a, emissiveIntensity: 0.5 })); n.position.set(-2.9, -0.1, z); head.add(n); nost.push(n); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd040, toneMapped: false })); eye.position.set(-0.6, 0.35, 1.02); eye.scale.y = 0.08; head.add(eye);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(9, 2.2, 14), hoardM); pile.position.set(0, -0.2, 2); o.add(pile);
  o.userData = { belly, head, nost, eye }; }
// 추분 낮과 밤이 같은 메밀꽃 들판: 메밀꽃 무리(❋) = 붉은 줄기 위 하얀 꽃 뭉치 수십 개+가운데 나무 기둥에 매단 낮밤 반달 등(반은 해 노랑, 반은 밤 남색, 천천히 돎). 칸 고리 흰빛. 낮밤 맞출 때 적에게는 하얀 꽃잎 줄기가 포물선으로 날아가고(저울 기울면 보라·두 배 굵기), 다친 아군에게는 노란 햇살 알갱이가 날아감. 미리 보기 = 맞을 적 빨강(기울면 보라)+나을 아군 노랑 고리. 숲·판 밖 = 메밀꽃 덤불, 바위 = 연못 바위, 판 뒤 하얀 메밀밭 언덕+큰 보름달
const mwG = new THREE.Group(); let mwObjs = []; let mwArcs = []; const mwAimG = new THREE.Group();
const _mwM = {}; const mwM = (c, o) => _mwM[c] || (_mwM[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, flatShading: true }, o || {})));
function mwFlowers(p, n, R, rand, hMin){ const st = mwM(0x8a6a4a), fl = mwM(0xf8f6ee, { emissive: 0x3a3a3a });
  for(let i = 0; i < n; i++){ const a = rand() * 6.28, r = Math.sqrt(rand()) * R, h = hMin + rand() * 0.3; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, h, 4), st); s.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); p.add(s); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11 + rand() * 0.04, 0), fl); f.scale.y = 0.75; f.position.set(Math.cos(a) * r, h + 0.03, Math.sin(a) * r); p.add(f); } }
function mwPatchObj(seed){ const o = new THREE.Group(); let s = seed; const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280; mwFlowers(o, 34, 0.8, rand, 0.35);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 6), mwM(0x6a4a2a)); post.position.y = 0.75; o.add(post); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.04, 0.04), mwM(0x6a4a2a)); arm.position.set(0.15, 1.48, 0); o.add(arm);
  const lamp = new THREE.Group(); lamp.position.set(0.3, 1.25, 0); o.add(lamp);
  const day = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd86a, toneMapped: false })); const night = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x2a3a7a, toneMapped: false })); lamp.add(day, night);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.74, 6), new THREE.MeshBasicMaterial({ color: 0xf4f0ff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { lamp, ring, pulse: 0 }; return o; }
export function setMemils(list, ev, reset){ if(!mwG.parent) E.scene.add(mwG); if(reset){ for(const f of mwObjs) mwG.remove(f.o); mwObjs = []; for(const A of mwArcs) for(const m of A.ms) mwG.remove(m); mwArcs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); mwObjs = mwObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; mwG.remove(f.o); return false; });
  for(const [k, h] of want){ if(mwObjs.some(f => key(f.q, f.r) === k)) continue; const o = mwPatchObj(Math.abs(h.q * 131 + h.r * 71) + 7); o.position.copy(flyPos(h.q, h.r)); mwG.add(o); mwObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const B of (ev && ev.beams) || []){ const f = mwObjs.find(f => f.q === B.q && f.r === B.r); if(f) f.o.userData.pulse = 1; if(B.side !== 'ally') continue; const tgt = B.to || B.heal; if(!tgt) continue;
    const a = flyPos(B.q, B.r), b = flyPos(tgt.q, tgt.r); const p0 = new THREE.Vector3(a.x, a.y + 1.2, a.z), p2 = new THREE.Vector3(b.x, b.y + 0.8, b.z); const p1 = p0.clone().lerp(p2, 0.5); p1.y += 2.2;
    const col = B.heal ? 0xffd86a : B.big ? 0xc89af0 : 0xffffff; const n = B.big ? 22 : 14; const ms = []; for(let i = 0; i < n; i++){ const m = new THREE.Mesh(new THREE.IcosahedronGeometry(B.big ? 0.12 : 0.09, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, toneMapped: false })); m.visible = false; mwG.add(m); ms.push(m); }
    mwArcs.push({ ms, curve: new THREE.QuadraticBezierCurve3(p0, p1, p2), k: 0 }); } }
const mwArR = new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const mwArP = new THREE.MeshBasicMaterial({ color: 0xa85ae8, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const mwArY = new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setMemilAim(list){ if(!mwAimG.parent) E.scene.add(mwAimG); mwAimG.clear();
  const ring = (h, m, a, b) => { const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * a, S * b, 6), m); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); mwAimG.add(r); };
  for(const a of list || []){ if(a.to) ring(a.to, a.big ? mwArP : mwArR, a.big ? 0.5 : 0.58, 0.84); if(a.heal) ring(a.heal, mwArY, 0.6, 0.8); } }
function updateMemils(t){ for(const f of mwObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.lamp.rotation.y = t * 0.6 + f.q; u.lamp.position.y = 1.25 + Math.sin(t * 1.5 + f.r) * 0.03; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; u.lamp.scale.setScalar(1 + u.pulse * 0.5); }
  for(const A of mwArcs){ A.k += 1 / 55; A.ms.forEach((m, i) => { const k = A.k * 1.5 - i * 0.03; if(k < 0 || k > 1){ m.visible = false; return; } m.visible = true; m.position.copy(A.curve.getPoint(k)); m.position.x += Math.sin(i * 2.1 + k * 9) * 0.12; m.position.z += Math.cos(i * 1.7 + k * 7) * 0.12; m.rotation.set(k * 9 + i, k * 7, 0); m.material.opacity = k > 0.85 ? (1 - k) / 0.15 : 1; }); if(A.k >= 1){ for(const m of A.ms){ mwG.remove(m); m.geometry.dispose(); } A.dead = true; } } mwArcs = mwArcs.filter(A => !A.dead); }
function mwField(g, x, y, z, rand, s){ const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p); mwFlowers(p, 26, 0.75, rand, 0.3); }
function mwBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mwM(0xd8d8d0)); hill.scale.set(1.6, 0.25, 0.5); hill.position.set(0, -0.5, -12); o.add(hill);
  for(let i = 0; i < 16; i++){ const p = new THREE.Group(); p.position.set(-18 + i * 2.4 + rand(), 0, -4 - rand() * 3); o.add(p); mwFlowers(p, 22, 1.1, rand, 0.3); }
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false, fog: false })); moon.position.set(8, 8, -22); o.add(moon);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.25, toneMapped: false, fog: false, depthWrite: false })); glow.position.set(8, 8, -22.1); o.add(glow); }
// 백로 이슬 맺힌 포도밭: 포도 시렁(❧) = 나무 기둥 둘+가로대+철사, 위에 포도잎 덮개, 보랏빛 포도송이 셋이 매달리고 알마다 반짝이는 이슬. 칸 고리 보라. 덩굴손 = 시렁 위에서 목표 칸까지 칸 길을 따라 자라나는 초록 튜브(끝에 감긴 고리), 조이면 보라 고리가 좁아짐. 미리 보기 = 덩굴 길 초록 테두리+목표 빨강(조일 적은 보라 두껍게). 숲·판 밖 = 포도나무 줄, 바위 = 연못 바위, 판 뒤 비탈 포도밭 줄+아침 안개
const bnG = new THREE.Group(); let bnObjs = []; let bnLashes = []; const bnAimG = new THREE.Group();
const _bnM = {}; const bnM = c => _bnM[c] || (_bnM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
const bnDewM = new THREE.MeshStandardMaterial({ color: 0xf4faff, emissive: 0xc8e8ff, emissiveIntensity: 0.9, roughness: 0.05, transparent: true, opacity: 0.9 });
function bnCluster(n, s){ const c = new THREE.Group(); let i = 0; for(let row = 0; row < n; row++){ const cnt = Math.max(1, n - row); for(let j = 0; j < cnt; j++){ const a = j / cnt * Math.PI * 2 + row * 0.7; const r = cnt > 1 ? (0.11 - row * 0.012) * s : 0; const m = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 7, 5), bnM(i++ % 3 ? 0x6a3a8a : 0x8a4aa8)); m.position.set(Math.cos(a) * r, -row * 0.085 * s, Math.sin(a) * r); c.add(m); } } return c; }
function bnTrellisObj(){ const o = new THREE.Group(); const wood = bnM(0x7a5a3a);
  for(const sx of [-0.5, 0.5]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6), wood); p.position.set(sx, 0.7, 0); o.add(p); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.08), wood); bar.position.y = 1.38; o.add(bar);
  for(const z of [-0.25, 0.25]){ const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.015, 0.015), bnM(0xa8a8b0)); w.position.set(0, 1.34, z); o.add(w); }
  for(let i = 0; i < 14; i++){ const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), bnM(i % 3 ? 0x5a9a3a : 0x6aaa4a)); lf.scale.set(1.2, 0.45, 1); lf.position.set(-0.6 + (i % 7) * 0.2, 1.45 + (i % 2) * 0.06, -0.2 + Math.floor(i / 7) * 0.4); o.add(lf); }
  const vine = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.5, 0.05, 0.05), new THREE.Vector3(-0.42, 0.6, 0.12), new THREE.Vector3(-0.5, 1.1, 0.05), new THREE.Vector3(-0.2, 1.38, 0.1), new THREE.Vector3(0.3, 1.38, -0.1)]), 20, 0.03, 5), bnM(0x6a4a2a)); o.add(vine);
  const grapes = [], dews = []; for(let i = 0; i < 3; i++){ const c = bnCluster(4, 1.3); c.position.set(-0.36 + i * 0.36, 1.26, (i % 2 ? 0.12 : -0.1)); o.add(c); grapes.push(c); for(let j = 0; j < 2; j++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), bnDewM); d.position.set(c.position.x + (j ? 0.06 : -0.05), c.position.y - 0.08 - j * 0.1, c.position.z + 0.1); o.add(d); dews.push(d); } }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.5, S * 0.6, 6), new THREE.MeshBasicMaterial({ color: 0xb88ad8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.35); o.userData = { grapes, dews, ring, pulse: 0 }; return o; }
export function setGrapes(list, ev, reset){ if(!bnG.parent) E.scene.add(bnG); if(reset){ for(const f of bnObjs) bnG.remove(f.o); bnObjs = []; for(const L of bnLashes) bnG.remove(L.g); bnLashes = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); bnObjs = bnObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; bnG.remove(f.o); return false; });
  for(const [k, h] of want){ if(bnObjs.some(f => key(f.q, f.r) === k)) continue; const o = bnTrellisObj(); o.position.copy(flyPos(h.q, h.r)); o.rotation.y = (h.q * 7 + h.r * 3) % 6; bnG.add(o); bnObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const L of (ev && ev.lashes) || []){ const f = bnObjs.find(f => f.q === L.q && f.r === L.r); if(f) f.o.userData.pulse = 1; if(L.side !== 'ally' || !L.path || !L.path.length) continue;
    const st = flyPos(L.q, L.r); const pts = [new THREE.Vector3(st.x, st.y + 1.4, st.z)]; L.path.forEach((h, i) => { const p = flyPos(h.q, h.r); const last = i === L.path.length - 1; pts.push(new THREE.Vector3(p.x + (last ? 0 : Math.sin(i * 2.3) * 0.25), p.y + (last ? 0.7 : 0.35 + 0.25 * Math.sin(i * 1.7)), p.z + (last ? 0 : Math.cos(i * 2.3) * 0.25))); });
    const g = new THREE.Group(); const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24 * pts.length, 0.11, 6); const tube = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6ac84a, roughness: 0.6, transparent: true, opacity: 1 })); geo.setDrawRange(0, 0); g.add(tube);
    const tp = pts[pts.length - 1]; const coil = new THREE.Mesh(new THREE.TorusGeometry(S * 0.45, 0.06, 6, 18), new THREE.MeshStandardMaterial({ color: L.tight ? 0x8a4aa8 : 0x5aaa3a, emissive: L.tight ? 0x4a1a6a : 0x1a3a0a, roughness: 0.5, transparent: true, opacity: 1 })); coil.rotation.x = Math.PI / 2; coil.position.set(tp.x, tp.y - 0.3, tp.z); coil.visible = false; g.add(coil);
    bnG.add(g); bnLashes.push({ g, geo, tube, coil, n: geo.index.count, tight: L.tight, k: 0 }); } }
const bnArG = new THREE.MeshBasicMaterial({ color: 0x7ad05a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const bnArR = new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const bnArP = new THREE.MeshBasicMaterial({ color: 0xa85ae8, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setGrapeAim(list){ if(!bnAimG.parent) E.scene.add(bnAimG); bnAimG.clear();
  for(const a of list || []){ (a.path || []).forEach((h, i, arr) => { const last = i === arr.length - 1; const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * (last ? (a.tight ? 0.5 : 0.58) : 0.7), S * (last ? 0.84 : 0.78), 6), last ? (a.tight ? bnArP : bnArR) : bnArG); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); bnAimG.add(r); }); } }
function updateGrapes(t){ for(const f of bnObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.35 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.grapes.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.3 + i + f.q) * 0.08 + u.pulse * Math.sin(t * 20 + i) * 0.2; }); u.dews.forEach((d, i) => d.scale.setScalar(0.8 + 0.5 * Math.max(0, Math.sin(t * 2.5 + i * 1.3 + f.r)))); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const L of bnLashes){ L.k += 1 / 70; const grow = Math.min(1, L.k / 0.35); L.geo.setDrawRange(0, Math.floor(L.n * grow / 3) * 3); if(grow >= 1){ L.coil.visible = true; const s = L.tight ? 1 - 0.45 * Math.min(1, (L.k - 0.35) / 0.25) : 1; L.coil.scale.setScalar(s); L.coil.rotation.z = t * 3; }
    if(L.k > 0.75){ const a = 1 - (L.k - 0.75) / 0.25; L.tube.material.opacity = a; L.coil.material.opacity = a; } if(L.k >= 1){ bnG.remove(L.g); L.geo.dispose(); L.dead = true; } } bnLashes = bnLashes.filter(L => !L.dead); }
function bnVine(g, x, y, z, rand, s){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; p.scale.setScalar(s); g.add(p); const wood = bnM(0x7a5a3a);
  for(const sx of [-0.55, 0.55]){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 5), wood); st.position.set(sx, 0.6, 0); p.add(st); }
  const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.015, 0.015), bnM(0xa8a8b0)); w.position.y = 1.0; p.add(w);
  for(let i = 0; i < 4; i++){ const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), bnM(i % 2 ? 0x5a9a3a : 0x4a8a34)); lf.scale.set(1, 0.7, 0.8); lf.position.set(-0.45 + i * 0.3, 1.05 + rand() * 0.1, (rand() - 0.5) * 0.2); p.add(lf); }
  for(let i = 0; i < 3; i++){ const c = bnCluster(3, 0.9); c.position.set(-0.35 + i * 0.35, 0.9, 0.15); p.add(c); } }
function bnBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), bnM(0x7aa868)); hill.scale.set(1.6, 0.28, 0.5); hill.position.set(0, -0.5, -12); o.add(hill);
  for(let row = 0; row < 4; row++) for(let i = 0; i < 9; i++){ const x = -16 + i * 4 + (row % 2) * 2; const z = -4 - row * 2.2; bnVine(o, x, row * 0.55, z, rand, 1.1 - row * 0.1); }
  const mist = new THREE.MeshBasicMaterial({ color: 0xf4f6fa, transparent: true, opacity: 0.35, depthWrite: false }); for(let i = 0; i < 4; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.6), mist); m.position.set(0, 0.8 + i * 0.7, -5 - i * 2.5); o.add(m); } }
// 처서 모기 입 비뚤어지는 마당: 모기향(⍟) = 세발 받침 위 양철 접시+초록 모기향 띠(빙글 나선)+빨간 불씨, 모락모락 연기, 지금 퍼질 방향을 가리키는 연기 꼬리(회색 반투명 부채). 칸 고리 연두. 피울 때 부채꼴 칸마다 회색 연기 뭉치가 피어올라 흩어지고, 모기향이 빙글 돌아 다음 방향을 가리킴. 미리 보기 = 다음 연기 부채꼴 칸 회보라 테두리+맞을 적 빨간 고리. 숲·판 밖 = 수수, 바위 = 볏짚 더미, 판 뒤 고추 널린 멍석·흙담·노을
const mgG = new THREE.Group(); let mgObjs = []; let mgPuffs = []; const mgAimG = new THREE.Group();
const _mgM = {}; const mgM = c => _mgM[c] || (_mgM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
const mgSmokeM = () => new THREE.MeshStandardMaterial({ color: 0xd8d4e0, roughness: 1, transparent: true, opacity: 0.7, depthWrite: false });
function mgCoilObj(){ const o = new THREE.Group();
  for(let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 4), mgM(0x6a6e76)); l.position.set(Math.cos(a) * 0.22, 0.18, Math.sin(a) * 0.22); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); o.add(l); }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.05, 18), new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.5, roughness: 0.35 })); plate.position.y = 0.38; o.add(plate);
  const spin = new THREE.Group(); spin.position.y = 0.42; o.add(spin);
  const pts = []; for(let i = 0; i <= 90; i++){ const a = i / 90 * Math.PI * 6; const r = 0.05 + i / 90 * 0.28; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.02, Math.sin(a) * r)); }
  spin.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.028, 5), mgM(0x3a8a3a))); const tp = pts[pts.length - 1];
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a2a, toneMapped: false })); ember.position.copy(tp); spin.add(ember);
  const tail = new THREE.Mesh(new THREE.CircleGeometry(1.0, 12, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: 0xc8c4d8, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); tail.rotation.x = -Math.PI / 2; tail.position.y = 0.6; o.add(tail);
  const wisps = []; for(let i = 0; i < 4; i++){ const w = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), mgSmokeM()); o.add(w); wisps.push(w); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x9ad06a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.2); o.userData = { spin, ember, tail, wisps, ring, tp, pulse: 0, ang: 0, angT: 0 }; return o; }
function mgDirAng(d){ const a = hexPos(0, 0), b = hexPos(DIRS[(d + 1) % 6][0], DIRS[(d + 1) % 6][1]); return Math.atan2(b.x - a.x, b.z - a.z); }
export function setCoils(list, ev, reset){ if(!mgG.parent) E.scene.add(mgG); if(reset){ for(const f of mgObjs) mgG.remove(f.o); mgObjs = []; for(const p of mgPuffs) mgG.remove(p.m); mgPuffs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); mgObjs = mgObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; mgG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = mgObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = mgCoilObj(); o.position.copy(flyPos(h.q, h.r)); mgG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; mgObjs.push(f); o.userData.ang = o.userData.angT = mgDirAng(h.d || 0); } f.o.userData.angT = mgDirAng(h.d || 0); }
  for(const F of (ev && ev.puffs) || []){ const f = mgObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1;
    (F.hexes || []).forEach((h, i) => { const p = flyPos(h.q, h.r); for(let j = 0; j < 3; j++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.28 + Math.random() * 0.15, 7, 5), mgSmokeM()); m.position.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.3, p.z + (Math.random() - 0.5) * 0.6); m.visible = false; mgG.add(m); mgPuffs.push({ m, k: -i * 0.05 - j * 0.03 }); } }); } }
const mgArM = new THREE.MeshBasicMaterial({ color: 0xa898c8, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const mgArR = new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setCoilAim(list){ if(!mgAimG.parent) E.scene.add(mgAimG); mgAimG.clear();
  for(const a of list || []){ for(const h of a.hexes || []){ const p = flyPos(h.q, h.r); const foe = (a.foes || []).some(f => f.q === h.q && f.r === h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * (foe ? 0.58 : 0.7), S * (foe ? 0.84 : 0.78), 6), foe ? mgArR : mgArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); mgAimG.add(r); } } }
function updateCoils(t){ for(const f of mgObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.2 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    let da = u.angT - u.ang; while(da > Math.PI) da -= Math.PI * 2; while(da < -Math.PI) da += Math.PI * 2; u.ang += da * 0.06; u.tail.rotation.z = u.ang - Math.PI / 2; u.spin.rotation.y = u.ang;
    u.ember.material.color.setHSL(0.04, 1, 0.5 + 0.12 * Math.sin(t * 5 + f.q)); u.tail.material.opacity = 0.28 + u.pulse * 0.4 + 0.05 * Math.sin(t * 2);
    u.wisps.forEach((w, i) => { const k = (t * 0.35 + i / 4 + f.q * 0.1) % 1; w.position.set(Math.sin(k * 7 + i) * 0.15, 0.5 + k * 1.6, Math.cos(k * 5 + i) * 0.15); w.scale.setScalar(0.7 + k * 2.2); w.material.opacity = 0.55 * (1 - k); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const p of mgPuffs){ p.k += 1 / 50; if(p.k < 0) continue; p.m.visible = true; p.m.position.y += 0.012; p.m.scale.setScalar(1 + p.k * 1.4); p.m.material.opacity = 0.75 * (1 - p.k); if(p.k >= 1){ mgG.remove(p.m); p.dead = true; } } mgPuffs = mgPuffs.filter(p => !p.dead); }
function mgSorghum(g, x, y, z, rand, s){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; p.scale.setScalar(s); g.add(p);
  for(let i = 0; i < 5; i++){ const a = i / 5 * 6.28 + rand(), r = 0.15 + rand() * 0.25, h = 1.2 + rand() * 0.5; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, h, 5), mgM(0x7a9a4a)); st.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); p.add(st);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), mgM(i % 2 ? 0xa83a2a : 0xc84a2a)); hd.scale.set(1, 1.8, 1); hd.position.set(Math.cos(a) * r + 0.05, h + 0.05, Math.sin(a) * r); hd.rotation.z = -0.5; p.add(hd);
    const lf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.07), mgM(0x8aaa5a)); lf.position.set(Math.cos(a) * r + 0.2, h * 0.5, Math.sin(a) * r); lf.rotation.z = -0.4; p.add(lf); } }
function mgBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 9; i++){ const w = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.5), mgM(i % 2 ? 0xb8946a : 0xa8845a)); w.position.set(-15 + i * 3.7, 0.55, -6); o.add(w); const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 0.7), mgM(0x8a7a5a)); cap.position.set(-15 + i * 3.7, 1.2, -6); o.add(cap); }
  for(let i = 0; i < 3; i++){ const x = -9 + i * 9 + (rand() - 0.5) * 2; const mat = new THREE.Mesh(new THREE.BoxGeometry(4, 0.05, 2.4), mgM(0xd8b878)); mat.position.set(x, 0.05, -3); o.add(mat);
    for(let k = 0; k < 40; k++){ const pp = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 2, 5), mgM(rand() < 0.15 ? 0x3a7a2a : 0xd8301e)); pp.rotation.set(Math.PI / 2, 0, rand() * 6.28); pp.position.set(x + (rand() - 0.5) * 3.6, 0.12, -3 + (rand() - 0.5) * 2.0); o.add(pp); } } }
// 입추 첫 귀뚜라미 우는 툇마루: 귀뚜라미(⛬) = 넓은 토란잎 위 갈색 귀뚜라미(통통한 몸·접힌 날개·굵은 뒷다리·긴 더듬이), 칸 고리 호박색. 울 때 날개를 비비며 음표 고리가 퍼지고, 운 뒤 적 쪽 칸으로 폴짝(포물선). 미리 보기 = 울음 들을 적 발밑 고리(겹친 수만큼 굵게, 셋이면 빨강). 숲·판 밖 = 억새·강아지풀 덤불, 바위 = 물가 바위, 판 뒤 초가집·둥근 달·등불
const crG = new THREE.Group(); let crObjs = []; const crAimG = new THREE.Group();
const _crM = {}; const crMt = c => _crM[c] || (_crM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function crBugObj(){ const o = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.55, 10), crMt(0x4a8a3a)); leaf.rotation.x = -Math.PI / 2; leaf.scale.set(1, 1.3, 1); leaf.position.y = 0.05; o.add(leaf);
  const bug = new THREE.Group(); bug.position.y = 0.2; o.add(bug);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), crMt(0x5a3a1a)); body.scale.set(0.9, 0.7, 1.6); bug.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), crMt(0x3a2410)); head.position.set(0, 0.03, 0.34); bug.add(head);
  for(const sx of [-1, 1]){ const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); eye.position.set(sx * 0.08, 0.08, 0.43); bug.add(eye);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 4), crMt(0x3a2410)); ant.position.set(sx * 0.12, 0.3, 0.6); ant.rotation.set(1.0, 0, -sx * 0.4); bug.add(ant);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.42, 5), crMt(0x6a4a2a)); leg.position.set(sx * 0.2, 0.08, -0.12); leg.rotation.set(-0.9, 0, sx * 0.5); bug.add(leg);
    for(const z of [0.18, 0.02]){ const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), crMt(0x6a4a2a)); l2.position.set(sx * 0.17, -0.07, z); l2.rotation.z = sx * 0.9; bug.add(l2); } }
  const wings = []; for(const sx of [-1, 1]){ const w = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), crMt(0x8a6a3a)); w.scale.set(0.6, 0.18, 1.5); w.position.set(sx * 0.07, 0.13, -0.05); bug.add(w); wings.push(w); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xe8b84a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.25); o.userData = { bug, wings, ring, sing: 0 }; return o; }
export function setCrickets(list, ev, reset){ if(!crG.parent) E.scene.add(crG); if(reset){ for(const f of crObjs) crG.remove(f.o); crObjs = []; }
  const want = new Map((list || []).map(h => [String(h.id), h])); crObjs = crObjs.filter(f => { if(want.has(f.id)) return true; crG.remove(f.o); return false; });
  for(const [id, h] of want){ let f = crObjs.find(f => f.id === id); if(!f){ const o = crBugObj(); o.position.copy(flyPos(h.q, h.r)); crG.add(o); f = { o, id, q: h.q, r: h.r, pop: reset ? undefined : 0 }; crObjs.push(f); }
    else if(f.q !== h.q || f.r !== h.r){ f.hop = { a: f.o.position.clone(), b: flyPos(h.q, h.r), k: 0 }; f.q = h.q; f.r = h.r; const d = f.hop.b.clone().sub(f.hop.a); f.o.userData.bug.rotation.y = Math.atan2(d.x, d.z); } }
  for(const F of (ev && ev.songs) || []){ const f = crObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.sing = 1; } }
const crArM = [0xe8b84a, 0xf88a3a, 0xe83a3a].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
export function setCricketAim(list){ if(!crAimG.parent) E.scene.add(crAimG); crAimG.clear();
  for(const a of list || []){ const p = flyPos(a.q, a.r); const k = Math.min(3, a.k || 1); const r = new THREE.Mesh(new THREE.RingGeometry(S * (0.66 - k * 0.04), S * (0.7 + k * 0.06), 6), crArM[k - 1]); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); crAimG.add(r); } }
function updateCrickets(t){ for(const f of crObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.25 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; }
    if(f.hop){ f.hop.k = Math.min(1, f.hop.k + 1 / 22); const k = f.hop.k; f.o.position.set(f.hop.a.x + (f.hop.b.x - f.hop.a.x) * k, f.hop.a.y + (f.hop.b.y - f.hop.a.y) * k + Math.sin(k * Math.PI) * 1.1, f.hop.a.z + (f.hop.b.z - f.hop.a.z) * k); if(k >= 1) f.hop = null; }
    u.sing = Math.max(0, u.sing - 0.012); const rub = Math.sin(t * (u.sing > 0 ? 40 : 3) + f.q) * (u.sing > 0 ? 0.35 : 0.05); u.wings[0].rotation.z = rub; u.wings[1].rotation.z = -rub; u.bug.position.y = 0.2 + Math.abs(Math.sin(t * 2 + f.r)) * 0.03;
    u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.sing * 0.3; } }
function crGrass(g, x, y, z, rand, s){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; p.scale.setScalar(s); g.add(p);
  for(let i = 0; i < 9; i++){ const a = rand() * 6.28, r = rand() * 0.35, h = 0.7 + rand() * 0.7; const bl = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 4), crMt(i % 3 ? 0x8a9a4a : 0xb8a860)); bl.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); bl.rotation.set((rand() - 0.5) * 0.5, 0, (rand() - 0.5) * 0.5); p.add(bl);
    if(i % 3 === 0){ const pl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), crMt(0xe8dcc0)); pl.scale.set(0.8, 2.2, 0.8); pl.position.set(Math.cos(a) * r, h + 0.1, Math.sin(a) * r); p.add(pl); } } }
function crBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false })); moon.position.set(8, 10, -14); o.add(moon);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: 0xfff4c8, transparent: true, opacity: 0.18, toneMapped: false })); glow.position.set(8, 10, -14.1); o.add(glow);
  for(let i = 0; i < 3; i++){ const x = -11 + i * 10 + (rand() - 0.5) * 2, z = -4 - (i % 2) * 2; const h = new THREE.Group(); h.position.set(x, 0, z); o.add(h);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 1.9, 2.8), crMt(0xd8cca8)); wall.position.y = 0.95; h.add(wall);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), crMt(0xb89a5a)); roof.scale.set(1, 0.42, 0.7); roof.position.y = 1.85; h.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: 0xffd080, toneMapped: false })); win.position.set(-0.8, 1.0, 1.41); h.add(win);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false })); lamp.position.set(1.6, 1.7, 1.6); h.add(lamp); } }
// 대서 무더위 피하는 계곡 평상: 평상(⛾) = 낮은 나무 평상(다리 넷·널판 다섯·테두리)+위에 접은 부채·대접, 옆에 납작 돌 무더기, 밑으로 흐르는 계곡물 판(물결 일렁). 칸 고리 물빛. 물수제비 = 납작 돌이 평상에서 첫 적으로, 다시 적에서 적으로 낮게 통통 튕기며 튕길 때마다 물보라 고리. 미리 보기 = 튕길 길 물빛 점선+적 고리(세 번째부터 빨강). 숲·판 밖 = 느티나무, 바위 = 물가 바위, 판 뒤 바위 벼랑·작은 폭포·파라솔
const psG = new THREE.Group(); let psObjs = []; let psFlies = []; const psAimG = new THREE.Group();
const _psM = {}; const psM = c => _psM[c] || (_psM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
const psWaterM = new THREE.MeshStandardMaterial({ color: 0x6ac8e8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.75 });
function psBenchObj(){ const o = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(S * 0.72, 6), psWaterM); water.rotation.x = -Math.PI / 2; water.rotation.z = Math.PI / 6; water.position.y = 0.03; o.add(water);
  const top = new THREE.Group(); top.position.y = 0.5; o.add(top);
  for(let i = 0; i < 5; i++){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 1.3), psM(i % 2 ? 0xc8945a : 0xb8844a)); p.position.set(-0.56 + i * 0.28, 0, 0); top.add(p); }
  for(const [w, d, x, z] of [[1.5, 0.08, 0, 0.66], [1.5, 0.08, 0, -0.66], [0.08, 1.4, 0.74, 0], [0.08, 1.4, -0.74, 0]]){ const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), psM(0x7a5a32)); r.position.set(x, 0.02, z); top.add(r); }
  for(const [x, z] of [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.58], [0.66, 0.58]]){ const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), psM(0x6a4a2a)); l.position.set(x, 0.25, z); o.add(l); }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), psM(0xf4f0e8)); bowl.rotation.x = Math.PI; bowl.position.set(0.3, 0.17, 0.2); top.add(bowl);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10, 0, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: 0xf8f4e8, side: THREE.DoubleSide })); fan.rotation.x = -Math.PI / 2; fan.position.set(-0.3, 0.05, -0.15); top.add(fan);
  const stones = []; for(let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.05, 9), psM(i % 2 ? 0x8a8a84 : 0xa0a09a)); s.position.set(0.72 + (i % 2) * 0.04, 0.03 + i * 0.05, 0.52); s.rotation.y = i; o.add(s); stones.push(s); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x6ad0e8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.05; o.add(ring);
  o.scale.setScalar(1.05); o.userData = { water, top, ring, pulse: 0 }; return o; }
export function setBenches(list, ev, reset){ if(!psG.parent) E.scene.add(psG); if(reset){ for(const f of psObjs) psG.remove(f.o); psObjs = []; for(const h of psFlies) psG.remove(h.m); psFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); psObjs = psObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; psG.remove(f.o); return false; });
  for(const [k, h] of want){ if(!psObjs.find(f => key(f.q, f.r) === k)){ const o = psBenchObj(); o.position.copy(flyPos(h.q, h.r)); psG.add(o); psObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); } }
  for(const F of (ev && ev.throws) || []){ const f = psObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally' || !(F.path || []).length) continue;
    const pts = [flyPos(F.q, F.r)].concat(F.path.map(h => flyPos(h.q, h.r))); pts[0].y += 0.7; for(let i = 1; i < pts.length; i++) pts[i].y += 0.5;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.05, 10), psM(0x9a9a94)); m.position.copy(pts[0]); psG.add(m); psFlies.push({ m, pts, k: 0, seg: 0, rings: [] }); } }
const psArM = new THREE.MeshBasicMaterial({ color: 0x4ac0e8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const psArR = new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setBenchAim(list){ if(!psAimG.parent) E.scene.add(psAimG); psAimG.clear();
  for(const a of list || []){ let c = flyPos(a.q, a.r); c.y += 0.6; (a.path || []).forEach((t, i) => { const p = flyPos(t.q, t.r); p.y += 0.3; const H = 0.3 + c.distanceTo(p) * 0.08;
      for(let k = 1; k < 8; k++){ const u = k / 8; const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), psArM); d.position.set(c.x + (p.x - c.x) * u, c.y + (p.y - c.y) * u + Math.sin(u * Math.PI) * H, c.z + (p.z - c.z) * u); psAimG.add(d); }
      const last = i >= 2 && i === a.path.length - 1; const r = new THREE.Mesh(new THREE.RingGeometry(S * (last ? 0.55 : 0.6), S * (last ? 0.86 : 0.74), 6), last ? psArR : psArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y - 0.24, p.z); psAimG.add(r); c = p; }); } }
function updateBenches(t){ for(const f of psObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.05 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.water.material.opacity = 0.65 + 0.1 * Math.sin(t * 2.2 + f.q); u.water.rotation.z = Math.PI / 6 + Math.sin(t * 0.7 + f.r) * 0.04; u.top.position.y = 0.5 + u.pulse * 0.08 * Math.sin(u.pulse * 20); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of psFlies){ h.k += 1 / 16; if(h.k >= 1){ h.k = 0; h.seg++; const p = h.pts[h.seg]; if(p){ const r = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 16), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.set(p.x, p.y - 0.45, p.z); psG.add(r); h.rings.push(r); } }
    for(const r of h.rings){ r.scale.multiplyScalar(1.06); r.material.opacity *= 0.93; }
    const a = h.pts[h.seg], b = h.pts[h.seg + 1]; if(!b){ if(h.rings.every(r => r.material.opacity < 0.05)){ psG.remove(h.m); for(const r of h.rings) psG.remove(r); h.dead = true; } else h.m.visible = false; continue; }
    const k = h.k; const H = 0.3 + a.distanceTo(b) * 0.08; h.m.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * H, a.z + (b.z - a.z) * k); h.m.rotation.y += 0.5; }
  psFlies = psFlies.filter(h => !h.dead); }
function zelkova(g, x, y, z, rand, s){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; p.scale.setScalar(s * (0.85 + rand() * 0.3)); g.add(p);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.1, 7), psM(0x6a4a32)); tr.position.y = 0.55; p.add(tr);
  for(let i = 0; i < 5; i++){ const a = i / 5 * 6.28 + rand(); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + rand() * 0.15, 0), psM(i % 2 ? 0x3a8a3a : 0x4a9a42)); c.position.set(Math.cos(a) * 0.35, 1.3 + rand() * 0.3, Math.sin(a) * 0.35); p.add(c); }
  const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), psM(0x52a24a)); c.position.y = 1.7; p.add(c); }
function psBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 7; i++){ const x = -16 + i * 5.3 + (rand() - 0.5) * 1.5, h = 3 + rand() * 4; const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + rand(), 0), psM(i % 2 ? 0x8a8a82 : 0x9a9a90)); c.scale.set(1, h / 2.6, 0.8); c.position.set(x, h / 2 - 0.5, -5 - rand() * 2); o.add(c);
    if(rand() < 0.7){ const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), psM(0x3a7a3a)); tr.position.set(x + 0.5, h + 0.2, -5.5); o.add(tr); } }
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.5), new THREE.MeshStandardMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.85, emissive: 0x8ad0f0, emissiveIntensity: 0.25 })); fall.position.set(2, 2.6, -3.4); o.add(fall);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), psWaterM); pool.rotation.x = -Math.PI / 2; pool.position.set(2, 0.05, -2.2); o.add(pool);
  for(const [x, c] of [[-7, 0xf86a5a], [10, 0x4ab8e8]]){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), psM(0xeeeeee)); pole.position.set(x, 1.2, -1.5); o.add(pole); const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 10), psM(c)); um.position.set(x, 2.5, -1.5); o.add(um); } }
// 소서 장맛비 쏟아지는 처마 밑: 처마 끝(⛁) = 둥근 나무 기둥+도리+검회색 기와지붕 귀퉁이(기와 골·막새·들린 추녀 끝)+처마 끝에서 똑똑 떨어지는 물방울+댓돌(방울 자리 4개, 쌓인 만큼 파랗게 빛남). 칸 고리 하늘색. 떨어질 때 물방울이 겨눈 적에게 포물선으로 날아가 철퍽, 방울이 쌓일수록 커지고 네 방울째는 물기둥. 미리 보기 = 처마→적 파란 점선+적 고리(네 방울째면 굵은 빨강). 숲·판 밖 = 수국, 바위 = 물가 바위, 판 뒤 한옥 지붕 줄·빗줄기
const nsG = new THREE.Group(); let nsObjs = []; let nsFlies = []; const nsAimG = new THREE.Group();
const _nsM = {}; const nsM = c => _nsM[c] || (_nsM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
const nsDropM = new THREE.MeshStandardMaterial({ color: 0x9ad0f8, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.9, emissive: 0x2a6ab8, emissiveIntensity: 0.5 });
const NS_SC = 1.15; const NS_TIP = new THREE.Vector3(0.3, 1.74, 0.44);
function nsEaveObj(){ const o = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.9, 10), nsM(0x8a5a3a)); post.position.set(-0.45, 0.95, -0.35); o.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.16, 8), nsM(0x9a9a92)); foot.position.set(-0.45, 0.08, -0.35); o.add(foot);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.13, 0.15), nsM(0x7a4a2a)); beam.position.set(0, 1.86, -0.35); o.add(beam);
  const roof = new THREE.Group(); roof.position.set(0, 2.02, -0.15); roof.rotation.x = 0.42; o.add(roof);
  roof.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.25), nsM(0x3a3e48)));
  for(let i = 0; i < 8; i++){ const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 6), nsM(i % 2 ? 0x4a4e5a : 0x565a68)); tl.rotation.x = Math.PI / 2; tl.position.set(-0.84 + i * 0.24, 0.08, 0); roof.add(tl);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), nsM(0x6a6e7a)); cap.rotation.x = Math.PI / 2; cap.position.set(-0.84 + i * 0.24, 0.08, 0.64); roof.add(cap); }
  for(const sx of [-1, 1]){ const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), nsM(0x3a3e48)); tip.position.set(sx * 1.0, 0.2, 0.55); tip.rotation.z = -sx * 0.95; roof.add(tip); }
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.55), nsM(0x8a8a84)); stone.position.set(0.3, 0.07, 0.44); o.add(stone);
  const dots = []; for(let i = 0; i < 4; i++){ const m = new THREE.MeshStandardMaterial({ color: 0x5a5a58, emissive: 0x3a9af8, emissiveIntensity: 0, roughness: 0.3 }); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10), m); d.position.set(0.3 + (i - 1.5) * 0.2, 0.15, 0.44); o.add(d); dots.push(d); }
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), nsDropM); drip.scale.y = 1.5; drip.position.copy(NS_TIP); o.add(drip);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.09, 16), new THREE.MeshBasicMaterial({ color: 0xc8e8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); ripple.rotation.x = -Math.PI / 2; ripple.position.set(NS_TIP.x, 0.16, NS_TIP.z); o.add(ripple);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x8ac8f0, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(NS_SC); o.userData = { dots, drip, ripple, ring, pulse: 0, n: 0, glow: 0 }; return o; }
function nsShow(f, n){ const u = f.o.userData; if(n > u.n) u.glow = 1; u.n = n; u.dots.forEach((d, i) => { d.material.color.setHex(i < n ? (n >= 4 ? 0x3a6ad8 : 0x6ab8f8) : 0x5a5a58); d.material.emissiveIntensity = i < n ? 0.6 : 0; }); }
function nsTipPos(q, r){ const p = flyPos(q, r); return new THREE.Vector3(p.x + NS_TIP.x * NS_SC, p.y + NS_TIP.y * NS_SC, p.z + NS_TIP.z * NS_SC); }
export function setEaves(list, ev, reset){ if(!nsG.parent) E.scene.add(nsG); if(reset){ for(const f of nsObjs) nsG.remove(f.o); nsObjs = []; for(const h of nsFlies) nsG.remove(h.m); nsFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); nsObjs = nsObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; nsG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = nsObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = nsEaveObj(); o.position.copy(flyPos(h.q, h.r)); nsG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; nsObjs.push(f); } nsShow(f, h.n || 0); }
  for(const F of (ev && ev.drops) || []){ const f = nsObjs.find(f => f.q === F.q && f.r === F.r); if(f){ f.o.userData.pulse = 1; if(F.side === 'ally' && F.to) nsShow(f, F.n); } if(F.side !== 'ally' || !F.to) continue;
    const a = nsTipPos(F.q, F.r); const b = flyPos(F.to.q, F.to.r); b.y += 0.9; const m = new THREE.Mesh(new THREE.SphereGeometry(0.11 + F.n * 0.035, 10, 8), nsDropM); m.scale.set(0.85, 1.25, 0.85); m.position.copy(a); nsG.add(m); nsFlies.push({ m, a, b, k: 0 }); } }
const nsArM = new THREE.MeshBasicMaterial({ color: 0x5aa8f0, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const nsArR = new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setEaveAim(list){ if(!nsAimG.parent) E.scene.add(nsAimG); nsAimG.clear();
  for(const a of list || []){ const c = nsTipPos(a.q, a.r); const p = flyPos(a.to.q, a.to.r); const H = 0.5 + c.distanceTo(p) * 0.12; const mt = a.n >= 4 ? nsArR : nsArM;
    for(let k = 1; k < 10; k++){ const u = k / 10; const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 4), nsArM); d.position.set(c.x + (p.x - c.x) * u, c.y + (p.y + 0.9 - c.y) * u + Math.sin(u * Math.PI) * H, c.z + (p.z - c.z) * u); nsAimG.add(d); }
    const w = a.n >= 4 ? [0.55, 0.85] : [0.6, 0.6 + 0.05 * a.n + 0.08]; const r = new THREE.Mesh(new THREE.RingGeometry(S * w[0], S * w[1], 6), mt); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); nsAimG.add(r); } }
function updateEaves(t){ for(const f of nsObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(NS_SC * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015); u.glow = Math.max(0, u.glow - 0.012);
    const ph = (t * 0.9 + f.q * 0.37 + f.r * 0.21) % 1; u.drip.position.y = NS_TIP.y - ph * ph * (NS_TIP.y - 0.17); u.drip.visible = ph < 0.97; u.ripple.material.opacity = ph < 0.3 ? 0.7 * (1 - ph / 0.3) : 0; u.ripple.scale.setScalar(1 + (ph < 0.3 ? ph * 8 : 0));
    for(const d of u.dots) if(d.material.emissiveIntensity > 0) d.material.emissiveIntensity = 0.5 + u.glow * 1.2 + 0.15 * Math.sin(t * 3); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of nsFlies){ h.k += 1 / 30; const k = Math.min(1, h.k); const H = 0.5 + h.a.distanceTo(h.b) * 0.12; h.m.position.set(h.a.x + (h.b.x - h.a.x) * k, h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * H, h.a.z + (h.b.z - h.a.z) * k);
    if(h.k >= 1){ nsG.remove(h.m); h.dead = true; } } nsFlies = nsFlies.filter(h => !h.dead); }
function hydrangea(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  for(let i = 0; i < 4; i++){ const a = i / 4 * 6.28 + rand(); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.32 + rand() * 0.1, 7, 5), nsM(i % 2 ? 0x3a6a3a : 0x4a7a42)); lf.scale.y = 0.7; lf.position.set(Math.cos(a) * 0.25, 0.3, Math.sin(a) * 0.25); p.add(lf); }
  const cols = [0x7a8ae8, 0xa88ad8, 0x8ab8e8, 0xc88ac8]; const n = 3 + Math.floor(rand() * 3);
  for(let i = 0; i < n; i++){ const a = i / n * 6.28 + rand() * 0.5; const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + rand() * 0.06, 1), nsM(cols[Math.floor(rand() * cols.length)])); fl.position.set(Math.cos(a) * 0.3, 0.55 + rand() * 0.2, Math.sin(a) * 0.3); p.add(fl); } }
function nsBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 4; i++){ const x = -13 + i * 8.7 + (rand() - 0.5), z = -3 - (i % 2) * 2.5; const h = new THREE.Group(); h.position.set(x, 0, z); o.add(h);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, 3), nsM(0xece4d4)); wall.position.y = 1.1; h.add(wall);
    for(let k = 0; k < 4; k++){ const ps = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), nsM(0x7a4a2a)); ps.position.set(-2.9 + k * 1.93, 1.1, 1.55); h.add(ps); }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 7.4, 3, 1), nsM(0x3e424c)); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.scale.set(1, 1, 0.55); roof.position.y = 3.0; h.add(roof);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.25, 0.3), nsM(0x2e3038)); ridge.position.y = 4.35; h.add(ridge);
    for(const sx of [-1, 1]){ const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 6), nsM(0x3e424c)); tip.position.set(sx * 3.9, 2.4, 1.6); tip.rotation.z = -sx * 0.9; h.add(tip); } }
  const pts = []; for(let i = 0; i < 360; i++){ const x = -18 + rand() * 36, y = rand() * 10 - 0.5, z = -1 - rand() * 9; pts.push(x, y, z, x - 0.03, y + 0.45, z); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); o.add(new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: 0xd0e4f4, transparent: true, opacity: 0.35, depthWrite: false }))); }
// 하지 가장 긴 낮의 해바라기 언덕: 해바라기(✺) = 굵은 줄기+잎+큰 꽃(노란 꽃잎 두 겹+갈색 씨 판), 씨 판 위 여문 씨앗 구슬 0~3(갈색, 여물 때 반짝), 칸 고리 금색. 쏠 때 꽃이 끄덕이며 씨앗이 적마다 날아가 톡. 미리 보기 = 꽃→적 금빛 점선+적 고리. 숲·판 밖 = 해바라기, 바위 = 볏짚 더미, 판 뒤 해바라기 언덕·원두막
const hjG = new THREE.Group(); let hjObjs = []; let hjFlies = []; const hjAimG = new THREE.Group();
const _hjM = {}; const hjM = c => _hjM[c] || (_hjM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function hjFlowerObj(){ const o = new THREE.Group(); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 6), hjM(0x4a8a2a)); stem.position.y = 0.75; o.add(stem);
  for(const [y, sx] of [[0.55, 1], [0.95, -1]]){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 4), hjM(0x5aa83a)); lf.scale.set(1.6, 0.25, 0.8); lf.position.set(sx * 0.22, y, 0); lf.rotation.z = sx * 0.4; o.add(lf); }
  const head = new THREE.Group(); head.position.set(0, 1.55, 0.05); head.rotation.x = -0.5; o.add(head);
  for(let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), hjM(i % 2 ? 0xf8c83a : 0xf0a82a)); p.scale.set(1.5, 0.5, 0.25); p.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0); p.rotation.z = a; head.add(p); }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 16), hjM(0x5a3a1a)); disc.rotation.x = Math.PI / 2; disc.position.z = 0.04; head.add(disc);
  const seeds = []; for(let i = 0; i < 3; i++){ const a = Math.PI / 2 + (i - 1) * 2.1; const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a2410, emissive: 0xf8c83a, emissiveIntensity: 0, roughness: 0.4 })); b.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.12); head.add(b); seeds.push(b); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xf8c83a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.25); o.userData = { head, seeds, ring, pulse: 0, n: 0, glow: 0 }; return o; }
function hjShow(f, n){ const u = f.o.userData; if(n > u.n) u.glow = 1; u.n = n; u.seeds.forEach((b, i) => { b.visible = i < n; }); }
export function setSunflowers(list, ev, reset){ if(!hjG.parent) E.scene.add(hjG); if(reset){ for(const f of hjObjs) hjG.remove(f.o); hjObjs = []; for(const h of hjFlies) hjG.remove(h.m); hjFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); hjObjs = hjObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; hjG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = hjObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = hjFlowerObj(); o.position.copy(flyPos(h.q, h.r)); hjG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; hjObjs.push(f); } hjShow(f, h.n || 0); }
  for(const F of (ev && ev.shots) || []){ const f = hjObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue;
    (F.hits || []).forEach((t, i) => { const a = flyPos(F.q, F.r); a.y += 2.0; const b = flyPos(t.q, t.r); b.y += 0.9; const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false })); m.scale.set(0.8, 1.3, 0.8); m.position.copy(a); hjG.add(m); hjFlies.push({ m, a, b, k: -i * 0.18 }); }); } }
const hjArM = new THREE.MeshBasicMaterial({ color: 0xf8c83a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setSunflowerAim(list){ if(!hjAimG.parent) E.scene.add(hjAimG); hjAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); for(const t of a.foes || []){ const p = flyPos(t.q, t.r); const H = 0.6 + c.distanceTo(p) * 0.15;
      for(let k = 1; k < 10; k++){ const u = k / 10; const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 4), hjArM); d.position.set(c.x + (p.x - c.x) * u, c.y + 2.0 + (p.y - c.y) * u + Math.sin(u * Math.PI) * H - u * 1.1, c.z + (p.z - c.z) * u); hjAimG.add(d); }
      const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.78, 6), hjArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); hjAimG.add(r); } } }
function updateSunflowers(t){ for(const f of hjObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.25 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015); u.glow = Math.max(0, u.glow - 0.012);
    u.head.rotation.x = -0.5 + u.pulse * 0.5 * Math.sin(u.pulse * 12); u.head.rotation.y = Math.sin(t * 0.4 + f.q) * 0.25; for(const b of u.seeds) b.material.emissiveIntensity = 0.25 + u.glow * 1.2; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of hjFlies){ h.k += 1 / 30; if(h.k < 0){ h.m.visible = false; continue; } h.m.visible = true; const k = Math.min(1, h.k); const H = 0.6 + h.a.distanceTo(h.b) * 0.15; h.m.position.set(h.a.x + (h.b.x - h.a.x) * k, h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * H, h.a.z + (h.b.z - h.a.z) * k);
    if(h.k >= 1){ hjG.remove(h.m); h.dead = true; } } hjFlies = hjFlies.filter(h => !h.dead); }
function hjBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hjM(0x9aac50)); hill.scale.set(1.6, 0.3, 0.5); hill.position.set(0, 0, -9); o.add(hill);
  for(let r = 0; r < 3; r++) for(let i = 0; i < 18; i++){ const x = -15 + i * 1.75 + (r % 2) * 0.8; const z = -2.5 - r * 1.6; const h = 1.2 + rand() * 0.5 + r * 0.3; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 5), hjM(0x4a8a2a)); st.position.set(x, h / 2, z); o.add(st); const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), hjM(0xf8c83a)); fl.rotation.x = Math.PI / 2.5; fl.position.set(x, h, z + 0.08); o.add(fl); const ce = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), hjM(0x5a3a1a)); ce.rotation.x = Math.PI / 2.5; ce.position.set(x, h + 0.01, z + 0.12); o.add(ce); }
  const hut = new THREE.Group(); hut.position.set(9, 0, -8); o.add(hut); for(const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 5), hjM(0x6a4a2a)); p.position.set(x, 1.3, z); hut.add(p); }
  const fl = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 2.0), hjM(0x8a6a3a)); fl.position.y = 1.0; hut.add(fl); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.0, 4), hjM(0xc8a860)); rf.rotation.y = Math.PI / 4; rf.position.y = 3.0; hut.add(rf); }
// 망종 모내기 한창인 들녘: 낫 꽂은 볏단(⚚) = 누런 볏단(끈 묶음)+위에 꽂힌 낫(나무 자루+휜 날)+발치 모 다발, 칸 고리 연두. 벨 때 낫이 빙글빙글 날아가 적을 베고 돌아옴, 익은 보리(절반 아래)면 금빛 큰 폭발, 쓰러뜨리면 아군에게 초록 반짝. 미리 보기 = 볏단→적 금빛 점선 포물선+적 고리(익으면 굵은 빨강). 숲·판 밖 = 보리 다발, 바위 = 볏짚 더미, 판 뒤 무논·모 줄·허수아비
const mjG = new THREE.Group(); let mjObjs = []; let mjFlies = []; const mjAimG = new THREE.Group();
const _mjM = {}; const mjM = c => _mjM[c] || (_mjM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
function mjSickle(){ const s = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.5, 6), mjM(0x8a5a2a)); h.position.y = -0.25; s.add(h); const bl = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 4, 12, Math.PI * 0.9), mjM(0xd8dce0)); bl.position.set(0.2, 0.02, 0); bl.rotation.z = Math.PI * 0.55; bl.scale.set(1, 1, 0.4); s.add(bl); return s; }
function reapObj(){ const o = new THREE.Group(); const sheaf = new THREE.Group(); o.add(sheaf);
  for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 3), mjM(0xd8b050)); st.position.set(Math.cos(a) * 0.14, 0.47, Math.sin(a) * 0.14); st.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); sheaf.add(st); const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 3), mjM(0xe8c050)); ear.scale.set(0.8, 2, 0.8); ear.position.set(Math.cos(a) * 0.22, 0.98, Math.sin(a) * 0.22); sheaf.add(ear); }
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 4, 12), mjM(0x9a6a2a)); tie.rotation.x = Math.PI / 2; tie.position.y = 0.5; sheaf.add(tie);
  const sk = mjSickle(); sk.position.set(0.05, 1.15, 0); sk.rotation.z = -0.3; o.add(sk);
  for(const [x, z] of [[0.45, 0.25], [-0.42, 0.3]]){ const md = new THREE.Group(); md.position.set(x, 0, z); o.add(md); for(let i = 0; i < 5; i++){ const l = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.01), mjM(0x6ac84a)); l.position.set(Math.cos(i) * 0.03, 0.2, Math.sin(i) * 0.03); l.rotation.z = (i - 2) * 0.15; md.add(l); } }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x8ad84a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { sk, ring, pulse: 0 }; return o; }
export function setReaps(list, ev, reset){ if(!mjG.parent) E.scene.add(mjG); if(reset){ for(const f of mjObjs) mjG.remove(f.o); mjObjs = []; for(const h of mjFlies) mjG.remove(h.m); mjFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); mjObjs = mjObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; mjG.remove(f.o); return false; });
  for(const [k, h] of want){ if(mjObjs.some(f => key(f.q, f.r) === k)) continue; const o = reapObj(); o.position.copy(flyPos(h.q, h.r)); mjG.add(o); mjObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.cuts) || []){ const f = mjObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally' || !F.to) continue; const a = flyPos(F.q, F.r); a.y += 1.5; const b = flyPos(F.to.q, F.to.r); b.y += 1.0; const m = mjSickle(); m.scale.setScalar(1.8); m.position.copy(a); mjG.add(m); mjFlies.push({ m, a, b, k: 0 }); } }
const mjArM = new THREE.MeshBasicMaterial({ color: 0xf8c83a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const mjRipeM = new THREE.MeshBasicMaterial({ color: 0xf04a2a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setReapAim(list){ if(!mjAimG.parent) E.scene.add(mjAimG); mjAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const p = flyPos(a.to.q, a.to.r); const H = 1.0 + c.distanceTo(p) * 0.2;
    for(let k = 1; k < 12; k++){ const u = k / 12; const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), mjArM); d.position.set(c.x + (p.x - c.x) * u, c.y + 1.2 + (p.y - c.y) * u + Math.sin(u * Math.PI) * H - u * 0.8, c.z + (p.z - c.z) * u); mjAimG.add(d); }
    const r = new THREE.Mesh(new THREE.RingGeometry(S * (a.ripe ? 0.55 : 0.6), S * (a.ripe ? 0.84 : 0.76), 6), a.ripe ? mjRipeM : mjArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); mjAimG.add(r); } }
function updateReaps(t){ for(const f of mjObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.012);
    u.sk.visible = u.pulse < 0.3; u.sk.rotation.z = -0.3 + Math.sin(t * 1.5 + f.q) * 0.05; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of mjFlies){ h.k += 1 / 40; const k = h.k <= 0.5 ? h.k * 2 : 2 - h.k * 2; const H = 1.0 + h.a.distanceTo(h.b) * 0.2; h.m.position.set(h.a.x + (h.b.x - h.a.x) * k, h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * H, h.a.z + (h.b.z - h.a.z) * k); h.m.rotation.z = h.k * 30; h.m.rotation.y = Math.atan2(h.b.x - h.a.x, h.b.z - h.a.z);
    if(h.k >= 1){ mjG.remove(h.m); h.dead = true; } } mjFlies = mjFlies.filter(h => !h.dead); }
function mjBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const wM = new THREE.MeshStandardMaterial({ color: 0x9ac0c8, roughness: 0.1, metalness: 0.2 }); for(let r = 0; r < 2; r++){ const pad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.06, 3.2), wM); pad.position.set(0, 0.05, -3.6 - r * 3.6); o.add(pad); const ridge = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 0.3), mjM(0x8a6a44)); ridge.position.set(0, 0.15, -1.9 - r * 3.6); o.add(ridge);
    for(let i = 0; i < 26; i++) for(let j = 0; j < 4; j++){ const sd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.04), mjM(0x6ac84a)); sd.position.set(-16 + i * 1.3, 0.2, -2.5 - r * 3.6 - j * 0.7); o.add(sd); } }
  for(let i = 0; i < 2; i++){ const sc = new THREE.Group(); sc.position.set(-6 + i * 12 + rand(), 0, -9); o.add(sc); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 5), mjM(0x6a4a2a)); pole.position.y = 1.2; sc.add(pole); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 5), mjM(0x6a4a2a)); arm.rotation.z = Math.PI / 2; arm.position.y = 1.7; sc.add(arm); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mjM(0xe8d8a8)); hd.position.y = 2.45; sc.add(hd); const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.3, 10), mjM(0xc8a860)); hat.position.y = 2.72; sc.add(hat); const cl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.2), mjM(i ? 0x8a4a3a : 0x4a6a8a)); cl.position.y = 1.5; sc.add(cl); } }
// 소만 보리 익는 물레방앗간: 맷돌(⛭) = 받침 나무판+아래 맷돌+손잡이 달린 윗 맷돌(돌아감)+둘레 보리 낟알, 칸 고리 금빛. 갈 때 윗돌이 빠르게 돌고 하얀 가루가 2칸까지 퍼짐, 곁 적엔 별(기절) 폭발. 미리 보기 = 2칸 둘레 금빛 점선+맞을 적 고리(곁 적은 굵은 빨간 고리). 숲·판 밖 = 보리 다발, 바위 = 볏짚 더미, 판 뒤 물레방앗간·보리밭
const smG = new THREE.Group(); let smObjs = []; let smDust = []; const smAimG = new THREE.Group();
const _smM = {}; const smM = c => _smM[c] || (_smM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
function smBarley(g, x, y, z, rand, sc = 1){ const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(sc * (0.85 + rand() * 0.3)); g.add(p);
  for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2 + rand(); const r = 0.1 + rand() * 0.15; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.9, 3), smM(0xc8a850)); st.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r); st.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); p.add(st);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 3), smM(0xe0b84a)); ear.scale.set(0.8, 2.2, 0.8); ear.position.set(Math.cos(a) * (r + 0.07), 0.95, Math.sin(a) * (r + 0.07)); p.add(ear); } return p; }
function millObj(){ const o = new THREE.Group(); const board = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 8), smM(0x8a5a2a)); board.position.y = 0.04; o.add(board);
  const low = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.24, 16), smM(0x8a8a84)); low.position.y = 0.2; o.add(low);
  const top = new THREE.Group(); top.position.y = 0.44; o.add(top); top.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.24, 16), smM(0x9a9a92))); const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 8), smM(0x3a3a36)); top.add(hole);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), smM(0x6a4a2a)); hd.position.set(0.36, 0.3, 0); top.add(hd);
  for(let i = 0; i < 10; i++){ const a = i * 0.63; const gr = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 3), smM(0xe0c060)); gr.position.set(Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56); o.add(gr); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xf8c83a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.35); o.userData = { top, ring, pulse: 0, spin: 0 }; return o; }
export function setMills(list, ev, reset){ if(!smG.parent) E.scene.add(smG); if(reset){ for(const f of smObjs) smG.remove(f.o); smObjs = []; for(const d of smDust) smG.remove(d.m); smDust = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); smObjs = smObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; smG.remove(f.o); return false; });
  for(const [k, h] of want){ if(smObjs.some(f => key(f.q, f.r) === k)) continue; const o = millObj(); o.position.copy(flyPos(h.q, h.r)); smG.add(o); smObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.grinds) || []){ const f = smObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue; const c = flyPos(F.q, F.r); const R = flyPos(F.q + 2, F.r).distanceTo(c);
    const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32), new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, c.y + 0.12, c.z); smG.add(m); smDust.push({ m, k: 0, R }); } }
const smArM = new THREE.MeshBasicMaterial({ color: 0xf8b83a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const smBigM = new THREE.MeshBasicMaterial({ color: 0xf04a2a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setMillAim(list){ if(!smAimG.parent) E.scene.add(smAimG); smAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const R = flyPos(a.q + 2, a.r).distanceTo(c) + S * 0.4; for(let k = 0; k < 36; k += 2){ const ang = k / 36 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.07), smArM); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; smAimG.add(d); }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * (h.big ? 0.55 : 0.6), S * (h.big ? 0.82 : 0.76), 6), h.big ? smBigM : smArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); smAimG.add(r); } } }
function updateMills(t){ for(const f of smObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.35 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.012);
    u.spin += 0.01 + u.pulse * 0.25; u.top.rotation.y = u.spin; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const d of smDust){ d.k += 1 / 40; const k = Math.min(1, d.k); d.m.scale.setScalar(0.3 + k * d.R); d.m.material.opacity = 0.85 * (1 - k); if(d.k >= 1){ smG.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); d.dead = true; } } smDust = smDust.filter(d => !d.dead); }
function smBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let r = 0; r < 3; r++) for(let i = 0; i < 14; i++) smBarley(o, -16 + i * 2.4 + rand(), 0, -3 - r * 1.3, rand, 1.5);
  const mill = new THREE.Group(); mill.position.set(-8, 0, -8.5); o.add(mill); const hut = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.6), smM(0xc8a878)); hut.position.y = 1.1; mill.add(hut); const roof = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), smM(0xb89a5a)); roof.scale.set(1.0, 0.55, 0.8); roof.position.y = 2.1; mill.add(roof);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 6, 18), smM(0x6a4a2a)); wheel.position.set(1.9, 1.3, 0); wheel.rotation.y = Math.PI / 2; mill.add(wheel); for(let i = 0; i < 8; i++){ const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1), smM(0x6a4a2a)); sp.position.set(1.9, 1.3, 0); sp.rotation.x = i / 8 * Math.PI; mill.add(sp); }
  const water = new THREE.Mesh(new THREE.BoxGeometry(30, 0.05, 1.2), new THREE.MeshStandardMaterial({ color: 0x5aa8d8, roughness: 0.2 })); water.position.set(0, 0.05, -7); o.add(water); }
// 입하 이팝꽃 흐드러진 고갯길: 이팝나무(✽) = 받침 흙+갈색 줄기+하얀 꽃구름 덩이(쌀밥처럼 소복)+떨어지는 꽃잎, 칸 고리 하양·연두. 흩날릴 때 꽃잎이 감쌀 아군에게 날아가고 맞는 적엔 하얀 폭발. 미리 보기 = 3칸 둘레 하얀 점선+맞을 적 빨간 고리+감쌀 아군 발밑 하얀 작은 고리. 숲·판 밖 = 이팝나무, 바위 = 개울 돌, 판 뒤 돌담 고갯길·서낭당 돌무더기·주막
const ipG = new THREE.Group(); let ipObjs = []; let ipFlies = []; const ipAimG = new THREE.Group();
const _ipM = {}; const ipM = c => _ipM[c] || (_ipM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
function ipTree(g, x, y, z, rand, sc = 1){ const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(sc * (0.85 + rand() * 0.3)); g.add(p); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.0, 6), ipM(0x6a5a4a)); tr.position.y = 0.5; p.add(tr);
  for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.05, 0), ipM(i % 3 ? 0xfbfbf4 : 0xeef0e4)); b.position.set(Math.cos(a) * 0.32, 1.15 + (i % 2) * 0.18, Math.sin(a) * 0.32); p.add(b); }
  const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), ipM(0x6a9a4a)); lf.position.y = 0.95; p.add(lf); return p; }
function ipaeObj(){ const o = new THREE.Group(); const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.12, 10), ipM(0x7a6a4a)); soil.position.y = 0.06; o.add(soil);
  ipTree(o, 0, 0.08, 0, () => 0.5, 1.25); const petals = []; const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }); for(let i = 0; i < 7; i++){ const pt = new THREE.Mesh(new THREE.CircleGeometry(0.05, 5), pm); o.add(pt); petals.push(pt); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xf8fff0, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { petals, ring, pulse: 0 }; return o; }
export function setIpaes(list, ev, reset){ if(!ipG.parent) E.scene.add(ipG); if(reset){ for(const f of ipObjs) ipG.remove(f.o); ipObjs = []; for(const h of ipFlies) ipG.remove(h.m); ipFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); ipObjs = ipObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; ipG.remove(f.o); return false; });
  for(const [k, h] of want){ if(ipObjs.some(f => key(f.q, f.r) === k)) continue; const o = ipaeObj(); o.position.copy(flyPos(h.q, h.r)); ipG.add(o); ipObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.blooms) || []){ const f = ipObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue; const a = flyPos(F.q, F.r); a.y += 1.8;
    for(const t of [...F.guards, ...F.hits]){ const b = flyPos(t.q, t.r); b.y += 1.0; for(let i = 0; i < 3; i++){ const m = new THREE.Mesh(new THREE.CircleGeometry(0.09, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(a); ipG.add(m); ipFlies.push({ m, a, b, k: -i * 0.12, sp: Math.random() * 6 }); } } } }
const ipArM = new THREE.MeshBasicMaterial({ color: 0xf8fff0, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ipFoeM = new THREE.MeshBasicMaterial({ color: 0xf04a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setIpaeAim(list){ if(!ipAimG.parent) E.scene.add(ipAimG); ipAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const R = flyPos(a.q + 3, a.r).distanceTo(c) + S * 0.4; for(let k = 0; k < 48; k += 2){ const ang = k / 48 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.07), ipArM); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; ipAimG.add(d); }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), ipFoeM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); ipAimG.add(r); }
    for(const h of a.guards){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.4, S * 0.5, 6), ipArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); ipAimG.add(r); } } }
function updateIpaes(t){ for(const f of ipObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.petals.forEach((p, i) => { const k = (t * 0.25 + i / 7) % 1; p.position.set(Math.cos(i * 2.3 + t) * (0.3 + k * 0.3), 1.6 - k * 1.5, Math.sin(i * 2.3 + t) * (0.3 + k * 0.3)); p.rotation.set(t * 2 + i, t + i, 0); p.material.opacity = 0.9 * Math.sin(k * Math.PI); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of ipFlies){ h.k += 1 / 35; const k = Math.max(0, Math.min(1, h.k)); h.m.position.set(h.a.x + (h.b.x - h.a.x) * k + Math.sin(k * 8 + h.sp) * 0.2, h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * 0.6, h.a.z + (h.b.z - h.a.z) * k); h.m.rotation.set(k * 9 + h.sp, k * 5, 0); h.m.material.opacity = h.k < 0 ? 0 : 1 - Math.max(0, k - 0.8) * 5; if(h.k >= 1){ ipG.remove(h.m); h.m.geometry.dispose(); h.m.material.dispose(); h.dead = true; } } ipFlies = ipFlies.filter(h => !h.dead); }
function ipBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let r = 0; r < 3; r++){ const hill = new THREE.Mesh(new THREE.SphereGeometry(7 + r * 2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ipM(r % 2 ? 0x7a9a5a : 0x8aaa66)); hill.scale.set(1.6, 0.45 + r * 0.12, 0.7); hill.position.set(-12 + r * 12, 0, -8 - r * 1.5); o.add(hill); }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 0.8, 0.6), ipM(0x9a9284)); wall.position.set(0, 0.4, -3); o.add(wall);
  for(let i = 0; i < 6; i++){ const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 - i * 0.06, 0), ipM(0x8a847a)); st.position.set(8, 0.4 + i * 0.6, -5.5); o.add(st); }
  const hut = new THREE.Group(); hut.position.set(-6, 0, -6); o.add(hut); const hw = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.6, 2.2), ipM(0xe8dcc0)); hw.position.y = 0.8; hut.add(hw); const roof = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ipM(0xc8a860)); roof.scale.set(1.05, 0.5, 0.75); roof.position.y = 1.5; hut.add(roof);
  for(let i = 0; i < 5; i++) ipTree(o, -14 + i * 7 + rand() * 2, 0, -4.5 - rand() * 2, rand, 1.8); }
// 곡우 봄비 머금은 차밭: 차나무 싹(❦) = 둥근 진초록 차나무 덤불+연두 새순+위에 떠 있는 작은 비구름과 빗방울, 칸 고리 청록. 비 올 때 2칸 안으로 빗방울이 쏟아지고, 새 싹은 톡 솟아남. 미리 보기 = 2칸 둘레 청록 점선+맞을 적 고리+돋아날 칸 연두 점선 고리. 숲·판 밖 = 차나무 덤불, 바위 = 개울 돌, 판 뒤 계단식 차밭·물안개
const gwG = new THREE.Group(); let gwObjs = []; let gwDrops = []; const gwAimG = new THREE.Group();
const _gwM = {}; const gwM = c => _gwM[c] || (_gwM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function gwBush(g, x, y, z, rand, sc = 1){ const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(sc * (0.85 + rand() * 0.3)); g.add(p);
  for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), gwM(i % 2 ? 0x2a6a32 : 0x3a7a3a)); b.position.set(Math.cos(a) * 0.17, 0.2 + (i % 2) * 0.05, Math.sin(a) * 0.17); p.add(b); }
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), gwM(0x3a8a3a)); top.position.y = 0.36; p.add(top); for(let i = 0; i < 4; i++){ const a = i * 1.6; const bud = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 3), gwM(0xb8f07a)); bud.scale.set(0.6, 1.4, 0.6); bud.position.set(Math.cos(a) * 0.15, 0.55, Math.sin(a) * 0.15); p.add(bud); } return p; }
function sproutObj(){ const o = new THREE.Group(); const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 10), gwM(0x5a4a32)); soil.position.y = 0.05; o.add(soil);
  const bush = gwBush(o, 0, 0.05, 0, () => 0.5, 1.5); const cloud = new THREE.Group(); cloud.position.y = 1.65; o.add(cloud); const cm = new THREE.MeshStandardMaterial({ color: 0xe8eef4, roughness: 1, transparent: true, opacity: 0.9 });
  for(const [x, z, r] of [[0, 0, 0.24], [0.2, 0.05, 0.18], [-0.2, -0.03, 0.18]]){ const c = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), cm); c.position.set(x, 0, z); c.scale.y = 0.7; cloud.add(c); }
  const drops = []; const dm = new THREE.MeshBasicMaterial({ color: 0x6ac8f8, transparent: true, opacity: 0.8 }); for(let i = 0; i < 4; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), dm); d.scale.y = 1.8; cloud.add(d); drops.push(d); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x2ab89a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.25); o.userData = { bush, cloud, drops, ring, pulse: 0 }; return o; }
export function setSprouts(list, ev, reset){ if(!gwG.parent) E.scene.add(gwG); if(reset){ for(const f of gwObjs) gwG.remove(f.o); gwObjs = []; for(const d of gwDrops) gwG.remove(d.m); gwDrops = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); gwObjs = gwObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; gwG.remove(f.o); return false; });
  for(const [k, h] of want){ if(gwObjs.some(f => key(f.q, f.r) === k)) continue; const o = sproutObj(); o.position.copy(flyPos(h.q, h.r)); gwG.add(o); gwObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.rains) || []){ const f = gwObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue; const c = flyPos(F.q, F.r); const R = flyPos(F.q + 2, F.r).distanceTo(c);
    for(let i = 0; i < 26; i++){ const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R; const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.9 })); m.scale.y = 2.2; m.position.set(c.x + Math.cos(a) * rr, c.y + 3 + Math.random() * 1.5, c.z + Math.sin(a) * rr); gwG.add(m); gwDrops.push({ m, y0: c.y + 0.1, v: 0.09 + Math.random() * 0.05 }); } } }
const gwArM = new THREE.MeshBasicMaterial({ color: 0x2ab89a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const gwGrowM = new THREE.MeshBasicMaterial({ color: 0x9af05a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setSproutAim(list){ if(!gwAimG.parent) E.scene.add(gwAimG); gwAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const R = flyPos(a.q + 2, a.r).distanceTo(c) + S * 0.4; for(let k = 0; k < 36; k += 2){ const ang = k / 36 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.07), gwArM); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; gwAimG.add(d); }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), gwArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); gwAimG.add(r); }
    if(a.grow){ const p = flyPos(a.grow.q, a.grow.r); for(let k = 0; k < 12; k += 2){ const ang = k / 12 * Math.PI * 2; const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), gwGrowM); d.position.set(p.x + Math.cos(ang) * S * 0.5, p.y + 0.1, p.z + Math.sin(ang) * S * 0.5); gwAimG.add(d); } const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 5), gwGrowM); sp.position.set(p.x, p.y + 0.3, p.z); gwAimG.add(sp); } } }
function updateSprouts(t){ for(const f of gwObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.25 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.cloud.position.y = 1.65 + Math.sin(t * 1.5 + f.q) * 0.06; u.cloud.scale.setScalar(0.55 + u.pulse * 0.85); u.cloud.children[0].material.opacity = 0.35 + u.pulse * 0.6; u.drops.forEach((d, i) => { const k = (t * 0.9 + i / 4) % 1; d.position.set(Math.cos(i * 1.7) * 0.18, -0.1 - k * 1.1, Math.sin(i * 1.7) * 0.12); d.material.opacity = (0.25 + u.pulse * 0.6) * (1 - k); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const d of gwDrops){ d.m.position.y -= d.v; if(d.m.position.y <= d.y0){ gwG.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); d.dead = true; } } gwDrops = gwDrops.filter(d => !d.dead); }
function gwBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let r = 0; r < 4; r++){ const step = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6 + r * 0.7, 1.6), gwM(0x6a5a3a)); step.position.set(0, (0.6 + r * 0.7) / 2, -3 - r * 1.8); o.add(step); for(let i = 0; i < 12; i++) gwBush(o, -15 + i * 2.7 + rand() * 0.4, 0.6 + r * 0.7, -3 - r * 1.8, rand, 1.3); }
  const mm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }); for(let i = 0; i < 5; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(3 + rand() * 2, 10, 6), mm); m.scale.set(2, 0.35, 0.6); m.position.set(-12 + i * 6, 3.5 + rand(), -9 - rand() * 2); o.add(m); } }
// 청명 버들피리 부는 들판: 버들피리(♬) = 칸 위 흙무더기에 꽂힌 큰 연두 버들피리(껍질 무늬)+둘레 버들잎+떠오르는 음표, 칸 고리 연두. 울릴 때 음표가 홀린 적에게 날아가고, 홀린 적→부딪칠 적으로 주황 충격. 미리 보기 = 연두 점선(피리→홀릴 적)+주황 화살표(홀린 적→부딪칠 적)+고리. 숲·판 밖 = 버드나무, 바위 = 개울 돌, 판 뒤 보리밭·버드나무·무덤 둔덕
const cmG = new THREE.Group(); let cmObjs = []; let cmFlies = []; const cmAimG = new THREE.Group();
const _cmM = {}; const cmM = c => _cmM[c] || (_cmM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function cmWillow(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(0.8 + rand() * 0.3); g.add(p); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.4, 6), cmM(0x6a5a3a)); tr.position.y = 0.7; p.add(tr);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), cmM(0x8ac85a)); top.scale.set(1, 0.6, 1); top.position.y = 1.5; p.add(top);
  for(let k = 0; k < 9; k++){ const a = k / 9 * Math.PI * 2 + rand(); const br = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 1.1, 3), cmM(0xa8d870)); br.position.set(Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5); br.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); p.add(br); } }
function pipeObj(){ const o = new THREE.Group(); const mound = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cmM(0x7a6a4a)); mound.scale.y = 0.4; o.add(mound);
  const pipe = new THREE.Group(); pipe.rotation.z = 0.18; o.add(pipe); pipe.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.3, 10), cmM(0x9ac85a))); pipe.children[0].position.y = 0.75;
  for(let i = 0; i < 4; i++){ const b = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 4, 12), cmM(0x6a8a3a)); b.rotation.x = Math.PI / 2; b.position.y = 0.3 + i * 0.25; pipe.add(b); }
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.08, 10), cmM(0xf4f8e0)); mouth.position.y = 1.42; pipe.add(mouth);
  for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 3), cmM(0x8ad85a)); lf.scale.set(0.4, 0.2, 1.6); lf.position.set(Math.cos(a) * 0.38, 0.14, Math.sin(a) * 0.38); lf.rotation.y = -a; o.add(lf); }
  const notes = []; for(let i = 0; i < 3; i++){ const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex(), color: 0x6ac83a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); n.scale.setScalar(0.6); o.add(n); notes.push(n); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x7ad83a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { pipe, notes, ring, pulse: 0 }; return o; }
export function setPipes(list, ev, reset){ if(!cmG.parent) E.scene.add(cmG); if(reset){ for(const f of cmObjs) cmG.remove(f.o); cmObjs = []; for(const h of cmFlies) cmG.remove(h.m); cmFlies = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); cmObjs = cmObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; cmG.remove(f.o); return false; });
  for(const [k, h] of want){ if(cmObjs.some(f => key(f.q, f.r) === k)) continue; const o = pipeObj(); o.position.copy(flyPos(h.q, h.r)); cmG.add(o); cmObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const T of (ev && ev.tunes) || []){ const f = cmObjs.find(f => f.q === T.q && f.r === T.r); if(f) f.o.userData.pulse = 1; if(T.side !== 'ally' || !T.v) continue; const a = flyPos(T.q, T.r); a.y += 1.6; const b = flyPos(T.v.q, T.v.r); b.y += 1.2;
    for(let i = 0; i < 4; i++){ const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex(), color: i % 2 ? 0x6ac83a : 0xf8c83a, transparent: true, depthWrite: false, toneMapped: false })); m.scale.setScalar(0.95); m.position.copy(a); cmG.add(m); cmFlies.push({ m, a, b, k: -i * 0.15 }); } } }
const cmArM = new THREE.MeshBasicMaterial({ color: 0x6ad83a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const cmBumpM = new THREE.MeshBasicMaterial({ color: 0xf88a2a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setPipeAim(list){ if(!cmAimG.parent) E.scene.add(cmAimG); cmAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const p = flyPos(a.v.q, a.v.r);
    for(let k = 1; k < 10; k++){ const u = k / 10; const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), cmArM); d.position.set(c.x + (p.x - c.x) * u, c.y + 0.9 + Math.sin(u * Math.PI) * 0.6, c.z + (p.z - c.z) * u); cmAimG.add(d); }
    const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.78, 6), cmArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); cmAimG.add(r);
    if(a.w){ const w = flyPos(a.w.q, a.w.r); const r2 = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.78, 6), cmBumpM); r2.rotation.x = -Math.PI / 2; r2.rotation.z = Math.PI / 6; r2.position.set(w.x, w.y + 0.06, w.z); cmAimG.add(r2);
      const hold = new THREE.Group(); hold.position.set((p.x + w.x) / 2, p.y + 0.15, (p.z + w.z) / 2); hold.rotation.y = Math.atan2(w.x - p.x, w.z - p.z); const ln = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, p.distanceTo(w) * 0.5), cmBumpM); hold.add(ln); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 3), cmBumpM); cn.rotation.x = Math.PI / 2; cn.position.z = p.distanceTo(w) * 0.3; hold.add(cn); cmAimG.add(hold); } } }
function updatePipes(t){ for(const f of cmObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.pipe.rotation.z = 0.18 + Math.sin(t * 9) * 0.05 * u.pulse; u.notes.forEach((n, i) => { const k = (t * 0.35 + i / 3) % 1; n.position.set(0.3 + Math.sin(k * 6 + i) * 0.2, 1.6 + k * 1.0, 0); n.material.opacity = Math.sin(k * Math.PI) * (0.7 + u.pulse * 0.3); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of cmFlies){ h.k += 1 / 35; const k = Math.max(0, Math.min(1, h.k)); h.m.position.set(h.a.x + (h.b.x - h.a.x) * k, h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * 0.8, h.a.z + (h.b.z - h.a.z) * k); h.m.material.opacity = h.k < 0 ? 0 : 1 - Math.max(0, k - 0.8) * 5; if(h.k >= 1){ cmG.remove(h.m); h.m.material.dispose(); h.dead = true; } } cmFlies = cmFlies.filter(h => !h.dead); }
function cmBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let r = 0; r < 4; r++){ const row = new THREE.Mesh(new THREE.BoxGeometry(32, 0.25, 0.7), cmM(r % 2 ? 0x7ab84a : 0x8ac85a)); row.position.set(0, 0.12, -3 - r * 1.1); o.add(row); }
  for(let i = 0; i < 3; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), cmM(0x9ac86a)); m.scale.y = 0.6; m.position.set(-10 + i * 2.6, 0, -9.5 - rand()); o.add(m); }
  for(let i = 0; i < 4; i++) cmWillow(o, -2 + i * 4 + rand(), 0, -9 - rand() * 2, rand); }
// 춘분 해와 달이 반반인 마당: 해달 장대(◐) = 받침돌+장대+위에 반은 해(금색·햇살) 반은 달(남색·별)인 둥근 판, 칸 고리 금색. 다음 라운드가 낮이면 해 쪽이 빛나고 밤이면 달 쪽이 빛나요. 비출 때 해면 금빛 고리, 달이면 푸른 고리가 3칸까지 퍼짐. 미리 보기 = 3칸 둘레 점선(낮 금색·밤 남색)+맞을 적 고리. 숲·판 밖 = 꽃나무, 바위 = 장독, 판 뒤 초가·큰 해와 달
const cnG = new THREE.Group(); let cnObjs = []; let cnWaves = []; const cnAimG = new THREE.Group(); let cnNext = 'day';
const _cnM = {}; const cnM = c => _cnM[c] || (_cnM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function halfObj(){ const o = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 8), cnM(0x9a9080)); base.position.y = 0.11; o.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6), cnM(0x8a5a2a)); pole.position.y = 1.05; o.add(pole);
  const disc = new THREE.Group(); disc.position.y = 2.05; o.add(disc);
  const sunM = new THREE.MeshStandardMaterial({ color: 0xf8b83a, emissive: 0xf89a1a, emissiveIntensity: 0.3, side: THREE.DoubleSide }); const moonM = new THREE.MeshStandardMaterial({ color: 0x3a4a9a, emissive: 0x6a8aff, emissiveIntensity: 0.2, side: THREE.DoubleSide });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20, Math.PI / 2, Math.PI), sunM); disc.add(sun); const moon = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20, -Math.PI / 2, Math.PI), moonM); disc.add(moon);
  const rays = new THREE.Group(); disc.add(rays); for(let i = 0; i < 6; i++){ const a = Math.PI / 2 + (i + 0.5) / 6 * Math.PI; const r = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), sunM); r.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); r.rotation.z = a - Math.PI / 2; rays.add(r); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: 0xfff8c8 })); star.position.set(0.22, 0.15, 0.03); disc.add(star);
  const cres = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), new THREE.MeshBasicMaterial({ color: 0xfff4c0, side: THREE.DoubleSide })); cres.position.set(0.24, -0.12, 0.02); disc.add(cres);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xf8b83a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { disc, sunM, moonM, rays, ring, pulse: 0 }; return o; }
export function setHalves(list, ev, reset){ if(!cnG.parent) E.scene.add(cnG); if(reset){ for(const f of cnObjs) cnG.remove(f.o); cnObjs = []; for(const w of cnWaves) cnG.remove(w.m); cnWaves = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); cnObjs = cnObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; cnG.remove(f.o); return false; });
  for(const [k, h] of want){ if(cnObjs.some(f => key(f.q, f.r) === k)) continue; const o = halfObj(); o.position.copy(flyPos(h.q, h.r)); cnG.add(o); cnObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.shines) || []){ const f = cnObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue; const c = flyPos(F.q, F.r); const R = flyPos(F.q + 3, F.r).distanceTo(c);
    const cols = F.ph === 'both' ? [0xf8c84a, 0x6a8aff] : F.ph === 'night' ? [0x6a8aff, 0x6a8aff] : [0xf8c84a, 0xf8c84a];
    cols.forEach((col, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, c.y + 0.1, c.z); cnG.add(m); cnWaves.push({ m, k: -i * 0.25, R }); }); } }
export function setHalfAim(list){ if(!cnAimG.parent) E.scene.add(cnAimG); cnAimG.clear(); if(list && list.length) cnNext = list[0].ph;
  for(const a of list || []){ const mat = new THREE.MeshBasicMaterial({ color: a.ph === 'night' ? 0x4a6aff : 0xf8a81a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const c = flyPos(a.q, a.r); const R = flyPos(a.q + 3, a.r).distanceTo(c) + S * 0.4;
    for(let k = 0; k < 48; k += 2){ const ang = k / 48 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.07), mat); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; cnAimG.add(d); }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), mat); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); cnAimG.add(r); } } }
function updateHalves(t){ for(const f of cnObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    const day = cnNext !== 'night'; u.sunM.emissiveIntensity = (day ? 0.7 + 0.2 * Math.sin(t * 3) : 0.1) + u.pulse; u.moonM.emissiveIntensity = (day ? 0.1 : 0.6 + 0.2 * Math.sin(t * 3)) + u.pulse; u.rays.rotation.z = t * 0.3;
    u.disc.rotation.y = E.camera ? Math.atan2(E.camera.position.x - f.o.position.x, E.camera.position.z - f.o.position.z) : 0; u.disc.scale.setScalar(1 + u.pulse * 0.3); u.ring.material.color.setHex(day ? 0xf8b83a : 0x5a7aff); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const w of cnWaves){ w.k += 1 / 40; const k = Math.max(0, Math.min(1, w.k)); w.m.scale.setScalar(0.3 + k * w.R); w.m.material.opacity = 0.8 * (1 - k) * (w.k > 0 ? 1 : 0); if(w.k >= 1){ cnG.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); w.dead = true; } } cnWaves = cnWaves.filter(w => !w.dead); }
function cnBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), new THREE.MeshBasicMaterial({ color: 0xffc84a })); sun.position.set(-11, 9, -16); o.add(sun);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.0, 28), new THREE.MeshBasicMaterial({ color: 0xe8ecff })); moon.position.set(11, 9, -16); o.add(moon); const sh = new THREE.Mesh(new THREE.CircleGeometry(1.8, 28), new THREE.MeshBasicMaterial({ color: 0x9ab8e0 })); sh.position.set(11.8, 9.4, -15.9); o.add(sh);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 0.5), cnM(0xd8c8a8)); wall.position.set(0, 0.6, -3); o.add(wall); const cap = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.2, 0.9), cnM(0x4a4a4a)); cap.position.set(0, 1.3, -3); o.add(cap);
  const hut = new THREE.Group(); hut.position.set(2, 0, -8); o.add(hut); const hw = new THREE.Mesh(new THREE.BoxGeometry(5, 2, 2.8), cnM(0xece0c8)); hw.position.y = 1; hut.add(hw); const roof = new THREE.Mesh(new THREE.SphereGeometry(2.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), cnM(0xc8a860)); roof.scale.set(1.05, 0.5, 0.7); roof.position.y = 1.9; hut.add(roof);
  for(let i = 0; i < 5; i++){ const j = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rand() * 0.2, 10, 8), cnM(0x5a3a2a)); j.scale.y = 1.2; j.position.set(-9 + i * 1.3, 0.6, -5); o.add(j); } }
// 경칩 개구리 깨는 논두렁: 개구리 굴(⍥) = 흙 둔덕+검은 굴 입구+빼꼼 내다보는 개구리+냉이 잎, 칸 고리 연두. 뛰어나갈 때 개구리가 포물선으로 날아가 적 위에 내려앉고 흙탕 고리. 미리 보기 = 연두 점선 포물선+내려앉을 적 큰 고리+곁 적 작은 고리. 숲·판 밖 = 갈대, 바위 = 볏짚 더미, 판 뒤 다랑논·초가·허수아비
const gcG = new THREE.Group(); let gcObjs = []; let gcHops = []; const gcAimG = new THREE.Group();
const _gcM = {}; const gcM = c => _gcM[c] || (_gcM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function gcFrog(sc = 1){ const f = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), gcM(0x5ab83a)); body.scale.set(1, 0.7, 1.15); f.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), gcM(0xe8f0b0)); belly.scale.set(1, 0.6, 1); belly.position.set(0, -0.05, 0.08); f.add(belly);
  for(const sd of [-1, 1]){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), gcM(0x5ab83a)); e.position.set(sd * 0.1, 0.13, 0.12); f.add(e); const w = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), gcM(0xffffff)); w.position.set(sd * 0.1, 0.15, 0.17); f.add(w); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), gcM(0x111111)); pu.position.set(sd * 0.1, 0.16, 0.215); f.add(pu);
    const leg = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), gcM(0x4aa02a)); leg.scale.set(0.7, 0.5, 1.4); leg.position.set(sd * 0.17, -0.08, -0.06); f.add(leg); }
  f.scale.setScalar(sc); return f; }
function burrowObj(){ const o = new THREE.Group(); const mound = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gcM(0x7a5a3a)); mound.scale.y = 0.5; o.add(mound);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14), new THREE.MeshBasicMaterial({ color: 0x1a120a })); hole.position.set(0, 0.2, 0.42); hole.rotation.x = -0.5; o.add(hole);
  const frog = gcFrog(1.7); frog.position.set(0, 0.24, 0.48); o.add(frog);
  for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2 + 0.6; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 3), gcM(0x6ab83a)); lf.scale.set(0.5, 0.25, 1.4); lf.position.set(Math.cos(a) * 0.55, 0.2, Math.sin(a) * 0.5 - 0.05); lf.rotation.y = -a; o.add(lf); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x7ad83a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.4); o.userData = { frog, ring, pulse: 0 }; return o; }
export function setBurrows(list, ev, reset){ if(!gcG.parent) E.scene.add(gcG); if(reset){ for(const f of gcObjs) gcG.remove(f.o); gcObjs = []; for(const h of gcHops) gcG.remove(h.m); gcHops = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); gcObjs = gcObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; gcG.remove(f.o); return false; });
  for(const [k, h] of want){ if(gcObjs.some(f => key(f.q, f.r) === k)) continue; const o = burrowObj(); o.position.copy(flyPos(h.q, h.r)); gcG.add(o); gcObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const L of (ev && ev.leaps) || []){ const f = gcObjs.find(f => f.q === L.q && f.r === L.r); if(f) f.o.userData.pulse = 1; if(L.side !== 'ally' || !L.to) continue; const a = flyPos(L.q, L.r); const b = flyPos(L.to.q, L.to.r); const m = gcFrog(1.6); m.position.copy(a); gcG.add(m); gcHops.push({ m, a, b, k: 0 }); } }
const gcArM = new THREE.MeshBasicMaterial({ color: 0x7ad83a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setBurrowAim(list){ if(!gcAimG.parent) E.scene.add(gcAimG); gcAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const p = flyPos(a.to.q, a.to.r); const H = 1.2 + c.distanceTo(p) * 0.25;
    for(let k = 1; k < 12; k++){ const u = k / 12; const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), gcArM); d.position.set(c.x + (p.x - c.x) * u, c.y + 0.3 + (p.y - c.y) * u + Math.sin(u * Math.PI) * H, c.z + (p.z - c.z) * u); gcAimG.add(d); }
    const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.82, 6), gcArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); gcAimG.add(r);
    for(const h of a.splash){ const q = flyPos(h.q, h.r); const r2 = new THREE.Mesh(new THREE.RingGeometry(S * 0.5, S * 0.6, 6), gcArM); r2.rotation.x = -Math.PI / 2; r2.rotation.z = Math.PI / 6; r2.position.set(q.x, q.y + 0.06, q.z); gcAimG.add(r2); } } }
function updateBurrows(t){ for(const f of gcObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.4 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.02);
    const pk = Math.max(0, Math.sin(t * 1.3 + f.q * 1.7)); u.frog.position.y = 0.2 + pk * 0.16 + u.pulse * 0.3; u.frog.rotation.z = Math.sin(t * 3 + f.r) * 0.08 * pk; u.frog.visible = u.pulse < 0.6; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const h of gcHops){ h.k += 1 / 30; const k = Math.min(1, h.k); const H = 1.6 + h.a.distanceTo(h.b) * 0.3; h.m.position.set(h.a.x + (h.b.x - h.a.x) * k, h.a.y + 0.3 + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * H, h.a.z + (h.b.z - h.a.z) * k); h.m.rotation.y = Math.atan2(h.b.x - h.a.x, h.b.z - h.a.z); h.m.rotation.x = (k - 0.5) * 1.2;
    if(h.k >= 1.4){ gcG.remove(h.m); h.dead = true; } } gcHops = gcHops.filter(h => !h.dead); }
function gcBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const wM = new THREE.MeshStandardMaterial({ color: 0x8ab8c8, roughness: 0.1, metalness: 0.2 });
  for(let i = 0; i < 3; i++){ const pad = new THREE.Mesh(new THREE.BoxGeometry(32, 0.06, 2.4), wM); pad.position.set(0, 0.05 + i * 0.5, -3.5 - i * 2.6); o.add(pad); const ridge = new THREE.Mesh(new THREE.BoxGeometry(32, 0.5 + i * 0.5, 0.3), gcM(0x8a6a44)); ridge.position.set(0, (0.5 + i * 0.5) / 2, -2.2 - i * 2.6); o.add(ridge); }
  const hut = new THREE.Group(); hut.position.set(-9, 1.5, -11); o.add(hut); const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 1.8, 2.6), gcM(0xe8dcc0)); wall.position.y = 0.9; hut.add(wall); const roof = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), gcM(0xc8a860)); roof.scale.set(1.1, 0.55, 0.8); roof.position.y = 1.7; hut.add(roof);
  for(let i = 0; i < 2; i++){ const sc = new THREE.Group(); sc.position.set(4 + i * 6 + rand(), 0.5, -6.1 - i * 2.6); o.add(sc); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), gcM(0x6a4a2a)); pole.position.y = 1.1; sc.add(pole); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), gcM(0x6a4a2a)); arm.rotation.z = Math.PI / 2; arm.position.y = 1.6; sc.add(arm); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), gcM(0xe8d8a8)); hd.position.y = 2.2; sc.add(hd); const hat = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.3, 10), gcM(0xc8a860)); hat.position.y = 2.45; sc.add(hat); const cl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.2), gcM(i ? 0x8a4a3a : 0x4a6a8a)); cl.position.y = 1.4; sc.add(cl); } }
// 우수 얼음 풀리는 개울: 물구멍(⏚) = 칸 위 갈라진 하얀 얼음판+가운데 파란 물구멍+떠오르는 물방울+징검돌, 칸 고리 청록. 솟을 때 물기둥이 치솟고 물결 고리가 3칸까지 퍼짐. 미리 보기 = 3칸 둘레 청록 점선+맞을 적 고리+끌려올 적 발밑 화살표. 숲·판 밖 = 갈대, 바위 = 개울 돌, 판 뒤 흐르는 개울·물레방아·버드나무
const gsG = new THREE.Group(); let gsObjs = []; let gsWaves = []; const gsAimG = new THREE.Group();
const _gsM = {}; const gsM = c => _gsM[c] || (_gsM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, flatShading: true }));
const gsIceM = new THREE.MeshStandardMaterial({ color: 0xeef8ff, roughness: 0.15, transparent: true, opacity: 0.85, flatShading: true }); const gsWaterM = new THREE.MeshStandardMaterial({ color: 0x2a8ac8, roughness: 0.1, metalness: 0.2, emissive: 0x0a3a6a, emissiveIntensity: 0.4 });
function thawObj(){ const o = new THREE.Group(); for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + 0.3; const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.08, 3), gsIceM); sh.position.set(Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5); sh.rotation.y = -a + Math.PI / 2; o.add(sh); }
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 18), gsWaterM); water.position.y = 0.05; o.add(water);
  const bubbles = []; for(let i = 0; i < 5; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.8 })); o.add(b); bubbles.push(b); }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); col.position.y = 0.7; o.add(col);
  for(const [x, z] of [[0.62, 0.3], [-0.55, -0.35]]){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.14, 7), gsM(0x9a9488)); st.position.set(x, 0.08, z); o.add(st); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x1ab8a8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.6); o.userData = { bubbles, col, ring, pulse: 0 }; return o; }
export function setThaws(list, ev, reset){ if(!gsG.parent) E.scene.add(gsG); if(reset){ for(const f of gsObjs) gsG.remove(f.o); gsObjs = []; for(const w of gsWaves) gsG.remove(w.m); gsWaves = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); gsObjs = gsObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; gsG.remove(f.o); return false; });
  for(const [k, h] of want){ if(gsObjs.some(f => key(f.q, f.r) === k)) continue; const o = thawObj(); o.position.copy(flyPos(h.q, h.r)); gsG.add(o); gsObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.flows) || []){ const f = gsObjs.find(f => f.q === F.q && f.r === F.r); if(f) f.o.userData.pulse = 1; if(F.side !== 'ally') continue; const c = flyPos(F.q, F.r); const R = flyPos(F.q + 3, F.r).distanceTo(c);
    for(let i = 0; i < 2; i++){ const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: 0x5ad8ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, c.y + 0.1, c.z); gsG.add(m); gsWaves.push({ m, k: -i * 0.25, R }); } } }
const gsArM = new THREE.MeshBasicMaterial({ color: 0x1ab8a8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setThawAim(list){ if(!gsAimG.parent) E.scene.add(gsAimG); gsAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); const R = flyPos(a.q + 3, a.r).distanceTo(c) + S * 0.4; for(let k = 0; k < 48; k += 2){ const ang = k / 48 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.07), gsArM); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; gsAimG.add(d); }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), gsArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); gsAimG.add(r);
      if(h.pull){ const hold = new THREE.Group(); hold.position.set(p.x + (c.x - p.x) * 0.35, p.y + 0.12, p.z + (c.z - p.z) * 0.35); hold.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 3), gsArM); cn.rotation.x = Math.PI / 2; hold.add(cn); hold.scale.set(1, 0.35, 1); gsAimG.add(hold); } } } }
function updateThaws(t){ for(const f of gsObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.6 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    u.bubbles.forEach((b, i) => { const k = (t * 0.5 + i / 5) % 1; b.position.set(Math.cos(i * 2.1) * 0.18, 0.08 + k * 0.5, Math.sin(i * 2.1) * 0.18); b.material.opacity = 0.8 * (1 - k); }); u.col.material.opacity = Math.min(0.8, u.pulse * 1.2); u.col.scale.set(1, 0.3 + u.pulse * 1.8, 1); u.col.position.y = 0.2 + u.pulse * 1.2; u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const w of gsWaves){ w.k += 1 / 40; const k = Math.max(0, Math.min(1, w.k)); w.m.scale.setScalar(0.3 + k * w.R); w.m.material.opacity = 0.8 * (1 - k) * (w.k > 0 ? 1 : 0); if(w.k >= 1){ gsG.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); w.dead = true; } } gsWaves = gsWaves.filter(w => !w.dead); }
function gsBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const brook = new THREE.Mesh(new THREE.BoxGeometry(34, 0.06, 2.2), gsWaterM); brook.position.set(0, 0.05, -4.5); o.add(brook); for(let i = 0; i < 9; i++){ const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.4 + rand() * 0.4, 0.45, 0.1, 5), gsIceM); fl.position.set(-14 + i * 3.5 + rand(), 0.1, -4.5 + (rand() - 0.5) * 1.2); o.add(fl); }
  const mill = new THREE.Group(); mill.position.set(9, 0, -7.5); o.add(mill); const hut = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 2.4), gsM(0xb89a6a)); hut.position.y = 1; mill.add(hut); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.4, 1.2, 4), gsM(0x8a7a4a)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.8); rf.position.y = 2.6; mill.add(rf);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 6, 16), gsM(0x6a4a2a)); wheel.position.set(-1.7, 1.2, 0.4); wheel.rotation.y = Math.PI / 2; mill.add(wheel);
  for(let i = 0; i < 4; i++){ const wl = new THREE.Group(); wl.position.set(-12 + i * 5 + rand(), 0, -8.5 - rand()); o.add(wl); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.4, 6), gsM(0x6a5a3a)); tr.position.y = 1.2; wl.add(tr); for(let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 3), gsM(0xa8c86a)); br.position.set(Math.cos(a) * 0.6, 1.6, Math.sin(a) * 0.6); br.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); wl.add(br); } } }
// 입춘 대길 붙이는 한옥 대문: 대문(⛫) = 칸 위 기둥 둘+문짝 둘(입춘대길·건양다경 종이)+기와 지붕, 칸 고리 빨강. 복이 내릴 때 문짝이 활짝 열리고 금빛·매화 꽃잎이 포물선으로 둘러싸인 아군에게 날아감. 미리 보기 = 대문→아군 금색 점선+아군 금색 고리+혼날 적 빨간 고리. 숲·판 밖 = 매화나무, 바위·판 밖 = 장독, 판 뒤 한옥 담장·솟을대문
const mnG = new THREE.Group(); let mnObjs = []; let mnFly = []; const mnAimG = new THREE.Group();
const _mnM = {}; const mnM = c => _mnM[c] || (_mnM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
const _mnTex = {}; function mnTex(txt){ if(_mnTex[txt]) return _mnTex[txt]; const c = document.createElement('canvas'); c.width = 64; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#f8f0dc'; x.fillRect(0, 0, 64, 192); x.strokeStyle = '#c83a3a'; x.lineWidth = 6; x.strokeRect(3, 3, 58, 186);
  x.fillStyle = '#1a1a1a'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...txt].forEach((ch, i) => x.fillText(ch, 32, 30 + i * 44)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_mnTex[txt] = new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); }
function gateObj(){ const o = new THREE.Group(); const wm = mnM(0x8a3a2a);
  for(const sx of [-0.55, 0.55]){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), wm); p.position.set(sx, 0.75, 0); p.castShadow = true; o.add(p); }
  const doors = []; ['입춘대길', '건양다경'].forEach((txt, i) => { const sx = i ? 1 : -1; const hinge = new THREE.Group(); hinge.position.set(sx * 0.49, 0, 0); o.add(hinge); const d = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.2, 0.05), mnM(0xa85a3a)); d.position.set(-sx * 0.24, 0.66, 0); hinge.add(d);
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.66), mnTex(txt)); pp.position.set(-sx * 0.24, 0.72, 0.03); hinge.add(pp); hinge.userData.sx = sx; doors.push(hinge); });
  for(const sz of [-1, 1]){ const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.34), mnM(0x4a4a5a)); roof.position.set(0, 1.62, sz * 0.14); roof.rotation.x = sz * 0.45; o.add(roof); } const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.07), mnM(0xf4f0e4)); ridge.position.y = 1.7; o.add(ridge); const beam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.16), wm); beam.position.y = 1.5; o.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xe83a3a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { doors, ring, pulse: 0 }; return o; }
export function setGates(list, ev, reset){ if(!mnG.parent) E.scene.add(mnG); if(reset){ for(const f of mnObjs) mnG.remove(f.o); mnObjs = []; for(const R of mnFly) mnG.remove(R.m); mnFly = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); mnObjs = mnObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; mnG.remove(f.o); return false; });
  for(const [k, h] of want){ if(mnObjs.some(f => key(f.q, f.r) === k)) continue; const o = gateObj(); o.position.copy(flyPos(h.q, h.r)); mnG.add(o); mnObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const B_ of (ev && ev.blesses) || []){ const f = mnObjs.find(f => f.q === B_.q && f.r === B_.r); if(f) f.o.userData.pulse = 1; if(!B_.to) continue; const a = flyPos(B_.q, B_.r), b = flyPos(B_.to.q, B_.to.r);
    for(let i = 0; i < 14; i++){ const m = new THREE.Mesh(i % 2 ? new THREE.OctahedronGeometry(0.08, 0) : new THREE.CircleGeometry(0.11, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd84a : 0xffb8cc, side: THREE.DoubleSide, toneMapped: false })); m.position.set(a.x, a.y + 1.3, a.z); mnG.add(m); mnFly.push({ m, a, b, k: -i * 0.035, j: ((i % 7) - 3) * 0.13 }); } } }
const mnArM = new THREE.MeshBasicMaterial({ color: 0xf8b81a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const mnFoeM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setGateAim(list){ if(!mnAimG.parent) E.scene.add(mnAimG); mnAimG.clear();
  for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.to.q, a.to.r); const n = Math.max(3, Math.round(p0.distanceTo(p1) / 0.35)); for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.09), mnArM); d.position.lerpVectors(p0, p1, k); d.position.y += 1.2 + Math.sin(k * Math.PI) * 0.7; mnAimG.add(d); }
    const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), mnArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p1.x, p1.y + 0.06, p1.z); mnAimG.add(r);
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const fr = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), mnFoeM); fr.rotation.x = -Math.PI / 2; fr.rotation.z = Math.PI / 6; fr.position.set(p.x, p.y + 0.06, p.z); mnAimG.add(fr); } } }
function updateGates(t){ for(const f of mnObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.015);
    const open = Math.min(1, u.pulse * 2.5) * 0.9; u.doors.forEach(h => { h.rotation.y = -h.userData.sx * (0.08 + open); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const R of mnFly){ R.k += 1 / 26; const k = Math.max(0, Math.min(1, R.k)); R.m.position.set(R.a.x + (R.b.x - R.a.x) * k + Math.sin(k * 9 + R.j * 10) * 0.12, R.a.y + 1.3 + (R.b.y - R.a.y) * k + Math.sin(k * Math.PI) * 1.0 - k * 0.6, R.a.z + (R.b.z - R.a.z) * k + R.j * Math.sin(k * Math.PI)); R.m.rotation.x += 0.2; R.m.rotation.y += 0.15; if(R.k >= 1){ mnG.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); R.dead = true; } } mnFly = mnFly.filter(R => !R.dead); }
function mnBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 1.4, 0.5), mnM(0xd8ccb0)); wall.position.set(0, 0.7, -4.5); o.add(wall); const wr = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.2, 0.9), mnM(0x3a3a48)); wr.position.set(0, 1.5, -4.5); o.add(wr);
  const gate = new THREE.Group(); gate.position.set(0, 0, -4.6); o.add(gate); for(const sx of [-1.2, 1.2]){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), mnM(0x8a3a2a)); p.position.set(sx, 1.6, 0); gate.add(p); const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 0.1), mnM(0x6a3a22)); d.position.set(sx / 2, 1.3, 0.05); gate.add(d); const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.08), mnTex(sx < 0 ? '입춘대길' : '건양다경')); pp.position.set(sx / 2, 1.7, 0.11); gate.add(pp); }
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.6, 1.1, 4), mnM(0x3a3a48)); gr.rotation.y = Math.PI / 4; gr.scale.set(1.3, 1, 0.5); gr.position.y = 3.7; gate.add(gr);
  for(let i = 0; i < 3; i++){ const h = new THREE.Group(); h.position.set(-12 + i * 12 + (i === 1 ? 7 : 0), 0, -8 - rand()); o.add(h); const w = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.8, 2.2), mnM(0xe8dcc4)); w.position.y = 0.9; h.add(w); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.2, 1.4, 4), mnM(0x3a3a48)); rf.rotation.y = Math.PI / 4; rf.scale.set(1.15, 1, 0.65); rf.position.y = 2.5; h.add(rf); } }
// 대한 얼음 축제 열린 강가: 얼음 조각상(⛋) = 칸 위 얼음 받침+단계별 모양(1 거친 덩이·2 반쯤 깎은 몸통·3 다 깎은 두루미)+단계 구슬 셋, 칸 고리 하늘색. 깨질 때 얼음 조각이 여섯 줄로 날아가 맞힘. 미리 보기 = 이번에 깨질 조각상의 줄 하늘색 점선+맞을 적 고리. 숲·판 밖 = 눈 소나무, 바위 = 눈 바위, 판 뒤 얼음 축제 깃발·얼음 성문
const jgG = new THREE.Group(); let jgObjs = []; let jgShards = []; const jgAimG = new THREE.Group();
const jgIceM = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, emissive: 0x3a7aa8, emissiveIntensity: 0.25, flatShading: true });
const _jgM = {}; const jgM = c => _jgM[c] || (_jgM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
const jgOn = new THREE.MeshBasicMaterial({ color: 0x3ac8ff, toneMapped: false }), jgOff = new THREE.MeshBasicMaterial({ color: 0x5a6a7a, toneMapped: false });
function sculptObj(){ const o = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.22, 6), jgIceM); base.position.y = 0.11; o.add(base);
  const s1 = new THREE.Group(); const blk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.6), jgIceM); blk.position.y = 0.67; blk.rotation.y = 0.3; blk.castShadow = true; s1.add(blk); o.add(s1);
  const s2 = new THREE.Group(); const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), jgIceM); b2.scale.set(1, 1.3, 0.9); b2.position.y = 0.72; s2.add(b2); const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), jgIceM); h2.position.set(0.12, 1.25, 0.1); s2.add(h2); o.add(s2);
  const s3 = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), jgIceM); body.scale.set(1, 0.8, 1.4); body.position.y = 0.72; s3.add(body); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 6), jgIceM); neck.position.set(0, 1.12, 0.3); neck.rotation.x = 0.5; s3.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), jgIceM); head.position.set(0, 1.45, 0.5); s3.add(head); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd83a3a })); crown.position.set(0, 1.55, 0.5); s3.add(crown); const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 5), jgIceM); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.45, 0.66); s3.add(beak);
    for(const sx of [-1, 1]){ const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.4), jgIceM); w.position.set(sx * 0.4, 0.95, -0.05); w.rotation.z = sx * 0.6; s3.add(w); } for(const sx of [-0.1, 0.1]){ const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 4), jgIceM); lg.position.set(sx, 0.38, 0); s3.add(lg); } o.add(s3);
  const pips = []; for(let i = 0; i < 3; i++){ const pp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), jgOff); pp.position.set(-0.22 + i * 0.22, 0.28, 0.5); o.add(pp); pips.push(pp); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x3ac8ff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.6); o.userData = { stages: [s1, s2, s3], pips, ring, pulse: 0, st: 1 }; return o; }
function jgShow(o, st){ const u = o.userData; u.st = st; u.stages.forEach((g, i) => { g.visible = i === Math.max(0, Math.min(2, st - 1)); }); u.pips.forEach((pp, i) => { pp.material = i < st ? jgOn : jgOff; }); }
export function setSculpts(list, ev, reset){ if(!jgG.parent) E.scene.add(jgG); if(reset){ for(const f of jgObjs) jgG.remove(f.o); jgObjs = []; for(const R of jgShards) jgG.remove(R.m); jgShards = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); jgObjs = jgObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; jgG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = jgObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = sculptObj(); o.position.copy(flyPos(h.q, h.r)); jgG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; jgObjs.push(f); } jgShow(f.o, h.st || 1); }
  for(const C of (ev && ev.carves) || []){ const f = jgObjs.find(f => f.q === C.q && f.r === C.r); if(f) f.o.userData.pulse = 1; if(!C.burst) continue; const a = flyPos(C.q, C.r);
    for(let d = 0; d < 6; d++){ const end = flyPos(C.q + DIRS[d][0] * 2, C.r + DIRS[d][1] * 2); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), jgIceM); m.position.set(a.x, a.y + 1.0, a.z); jgG.add(m); jgShards.push({ m, a: a.clone(), b: end, k: 0, sp: 1 / 14 }); }
    for(const h of C.hits){ const end = flyPos(h.q, h.r); for(let n = 0; n < 3; n++){ const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), jgIceM); m.position.set(a.x, a.y + 1.0, a.z); jgG.add(m); jgShards.push({ m, a: a.clone(), b: end, k: -n * 0.12, sp: 1 / 18 }); } } } }
const jgArM = new THREE.MeshBasicMaterial({ color: 0x1aa8ff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setSculptAim(list){ if(!jgAimG.parent) E.scene.add(jgAimG); jgAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); for(const R of a.rays){ let prev = c; for(const h of R.path){ const p = flyPos(h.q, h.r); const nd = Math.max(3, Math.round(prev.distanceTo(p) / 0.4)); for(let i = 1; i < nd; i++){ const k = i / nd; const d = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.07), jgArM); d.position.lerpVectors(prev, p, k); d.position.y += 0.1; d.rotation.y = Math.atan2(p.x - prev.x, p.z - prev.z) + Math.PI / 2; jgAimG.add(d); } prev = p; }
      const p = flyPos(R.hit.q, R.hit.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), jgArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); jgAimG.add(r); } } }
function updateSculpts(t){ for(const f of jgObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.6 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.025);
    u.stages.forEach(g => { g.rotation.y = Math.sin(t * 0.6 + f.q) * 0.15; g.position.x = Math.sin(t * 40) * 0.04 * u.pulse; }); jgIceM.emissiveIntensity = 0.25 + 0.1 * Math.sin(t * 2); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const R of jgShards){ R.k += R.sp; const k = Math.max(0, Math.min(1, R.k)); R.m.position.set(R.a.x + (R.b.x - R.a.x) * k, R.a.y + 1.0 + (R.b.y - R.a.y) * k + Math.sin(k * Math.PI) * 0.5 - k * 0.4, R.a.z + (R.b.z - R.a.z) * k); R.m.rotation.x += 0.3; R.m.rotation.z += 0.2; if(R.k >= 1){ jgG.remove(R.m); R.m.geometry.dispose(); R.dead = true; } } jgShards = jgShards.filter(R => !R.dead); }
function jgBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const gate = new THREE.Group(); gate.position.set(0, 0, -7); o.add(gate); for(const sx of [-3, 3]){ const tw = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 1.6), jgIceM); tw.position.set(sx, 2.1, 0); gate.add(tw); const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 4), jgIceM); cap.rotation.y = Math.PI / 4; cap.position.set(sx, 4.8, 0); gate.add(cap); }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 1.2), jgIceM); arch.position.y = 3.7; gate.add(arch);
  const cols = [0xd83a3a, 0x3a6ab8, 0xf8c83a, 0x3a9a5a, 0xffffff]; for(let i = 0; i < 9; i++){ const x = -13 + i * 3.2 + (i > 3 ? 2.5 : 0); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), jgM(0x6a5a4a)); pole.position.set(x, 1.6, -4.5 - rand()); o.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ color: cols[i % 5], side: THREE.DoubleSide })); fl.position.set(x + 0.4, 2.9, pole.position.z); o.add(fl); } }
// 소한 글 읽는 서당: 서안(⊞) = 칸 위 낮은 나무 책상+펼친 천자문 책+벼루·붓, 위에 다음에 읽을 글자 배지(천 하늘색·지 갈색·현 보라). 읽을 때 책장이 펄럭이고 글자가 떠올라 맞을 적에게 날아감. 미리 보기 = 맞을 적 고리(글자 색)+천이면 2칸 둘레 점선 원. 숲·판 밖 = 눈 소나무, 바위·판 밖 = 장독, 판 뒤 서당 기와집·대숲
const cjG = new THREE.Group(); let cjObjs = []; let cjFly = []; const cjAimG = new THREE.Group();
const _cjM = {}; const cjM = c => _cjM[c] || (_cjM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true }));
const CJ_CH = ['천', '지', '현'], CJ_COL = ['#3a9aff', '#a86a2a', '#7a3ab8'], CJ_HEX = [0x3a9aff, 0xa86a2a, 0x7a3ab8];
const _cjTex = []; function cjTex(i){ if(_cjTex[i]) return _cjTex[i]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill(); g.lineWidth = 9; g.strokeStyle = CJ_COL[i]; g.stroke();
  g.fillStyle = CJ_COL[i]; g.font = 'bold 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(CJ_CH[i], 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_cjTex[i] = t); }
function deskObj(){ const o = new THREE.Group(); const wm = cjM(0x7a4a2a);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.6), wm); top.position.y = 0.42; top.castShadow = true; o.add(top); for(const sx of [-0.46, 0.46]){ const lg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.52), wm); lg.position.set(sx, 0.2, 0); o.add(lg); const curl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), wm); curl.rotation.x = Math.PI / 2; curl.position.set(sx * 1.08, 0.47, 0); o.add(curl); }
  const pages = []; for(const sx of [-1, 1]){ const pg = new THREE.Group(); pg.position.set(0, 0.47, 0); o.add(pg); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.4), cjM(0xf8f0dc)); sh.position.x = sx * 0.16; pg.add(sh); for(let r = 0; r < 3; r++){ const ln = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.3), cjM(0x2a2a2a)); ln.position.set(sx * (0.08 + r * 0.08), 0.01, 0); pg.add(ln); } pg.userData.sx = sx; pages.push(pg); }
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.22), cjM(0x2a2a30)); stone.position.set(0.38, 0.49, 0.12); o.add(stone); const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), cjM(0xc8a860)); brush.rotation.z = Math.PI / 2; brush.position.set(-0.3, 0.48, 0.22); o.add(brush);
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: cjTex(0), depthTest: false, transparent: true })); badge.scale.setScalar(0.6); badge.position.y = 1.55; badge.renderOrder = 5; o.add(badge);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x8a5ad8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.35); o.userData = { pages, badge, ring, pulse: 0 }; return o; }
export function setDesks(list, ev, reset){ if(!cjG.parent) E.scene.add(cjG); if(reset){ for(const f of cjObjs) cjG.remove(f.o); cjObjs = []; for(const R of cjFly) cjG.remove(R.m); cjFly = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); cjObjs = cjObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; cjG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = cjObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = deskObj(); o.position.copy(flyPos(h.q, h.r)); cjG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; cjObjs.push(f); } f.o.userData.badge.material.map = cjTex(h.i || 0); f.o.userData.badge.material.needsUpdate = true; }
  for(const R of (ev && ev.reads) || []){ const f = cjObjs.find(f => f.q === R.q && f.r === R.r); if(f) f.o.userData.pulse = 1; if(R.i < 0) continue; const a = flyPos(R.q, R.r);
    for(const h of R.hits){ const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cjTex(R.i), depthTest: false, transparent: true })); m.scale.setScalar(0.5); m.renderOrder = 6; m.position.set(a.x, a.y + 1.6, a.z); cjG.add(m); cjFly.push({ m, a, b: flyPos(h.q, h.r), k: 0 }); } } }
const cjAimM = CJ_HEX.map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
export function setDeskAim(list){ if(!cjAimG.parent) E.scene.add(cjAimG); cjAimG.clear();
  for(const a of list || []){ const m = cjAimM[a.i] || cjAimM[0]; const c = flyPos(a.q, a.r);
    if(a.i === 0) for(const rr of [2, 3]){ const R = flyPos(a.q + rr, a.r).distanceTo(c); for(let k = 0; k < 36; k++){ if(k % 2) continue; const ang = k / 36 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.07), m); d.position.set(c.x + Math.cos(ang) * R, c.y + 0.08, c.z + Math.sin(ang) * R); d.rotation.y = -ang; cjAimG.add(d); } }
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), m); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); cjAimG.add(r); } } }
function updateDesks(t){ for(const f of cjObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.35 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.02);
    u.pages.forEach(pg => { pg.rotation.z = -pg.userData.sx * (0.12 + Math.abs(Math.sin(u.pulse * 14)) * 0.9 * u.pulse); }); u.badge.position.y = 1.55 + Math.sin(t * 2 + f.q) * 0.06 + u.pulse * 0.3; u.badge.scale.setScalar(0.6 * (1 + u.pulse * 0.5)); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.r) + u.pulse * 0.25; }
  for(const R of cjFly){ R.k = Math.min(1, R.k + 1 / 26); R.m.position.set(R.a.x + (R.b.x - R.a.x) * R.k, R.a.y + 1.6 + (R.b.y - R.a.y) * R.k + Math.sin(R.k * Math.PI) * 0.6 - R.k * 0.6, R.a.z + (R.b.z - R.a.z) * R.k); R.m.material.rotation = Math.sin(t * 8) * 0.2; if(R.k >= 1){ cjG.remove(R.m); R.m.material.dispose(); R.dead = true; } } cjFly = cjFly.filter(R => !R.dead); }
function cjBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hall = new THREE.Group(); hall.position.set(0, 0, -7); o.add(hall); const base = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 3.4), cjM(0x9a8a7a)); base.position.y = 0.3; hall.add(base); const floor = new THREE.Mesh(new THREE.BoxGeometry(13, 0.12, 3), cjM(0x8a5a3a)); floor.position.y = 0.66; hall.add(floor);
  for(let i = 0; i < 7; i++){ const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), cjM(0x6a3a2a)); col.position.set(-6 + i * 2, 1.8, 1.2); hall.add(col); if(i < 6){ const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.06), cjM(0xf0e8d4)); door.position.set(-5 + i * 2, 1.6, -0.6); hall.add(door); } }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.2, 2.2, 4), cjM(0x3a3a48)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.9, 1, 0.75); roof.position.y = 4.0; hall.add(roof); const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.0, 0.9, 4), cjM(0xffffff)); sn.rotation.y = Math.PI / 4; sn.scale.set(1.9, 1, 0.75); sn.position.y = 4.8; hall.add(sn);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.08), cjM(0x2a2a30)); sign.position.set(0, 3.0, 1.45); hall.add(sign);
  for(let i = 0; i < 14; i++){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 5 + rand() * 2, 6), cjM(i % 2 ? 0x4a7a3a : 0x5a8a4a)); st.position.set(-14 + i * 0.5 + (i > 6 ? 21 : 0), 2.8, -9 + rand()); o.add(st); } }
// 대설 군고구마 익는 장터: 군고구마 통(⛀) = 칸 위 검은 드럼통 화덕+주황 불빛 문+연통 연기+위에 놓인 고구마, 칸 고리 주황. 나눌 때 고구마가 포물선으로 가장 지친 아군에게 날아가고 곁 적에게 하얀 김. 미리 보기 = 통→아군 주황 점선 포물선+아군 발밑 초록 고리+김 맞을 적 빨간 고리. 숲 = 장작더미, 바위 = 눈 바위, 판 밖 눈 소나무, 판 뒤 천막 좌판·등불
const grG = new THREE.Group(); let grObjs = []; let grFly = []; let grPuffs = []; const grPuffGeo = new THREE.SphereGeometry(0.09, 6, 4); const grAimG = new THREE.Group();
const _grM = {}; const grM = c => _grM[c] || (_grM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function roastObj(){ const o = new THREE.Group(); const dm = grM(0x2a2a2e);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 14), dm); drum.rotation.z = Math.PI / 2; drum.position.y = 0.48; drum.castShadow = true; o.add(drum);
  for(const sx of [-0.3, 0.3]){ const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.03, 5, 16), grM(0x4a4a50)); hoop.rotation.y = Math.PI / 2; hoop.position.set(sx, 0.48, 0); o.add(hoop); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.6), dm); leg.position.set(sx, 0.06, 0); o.add(leg); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false })); door.position.set(0, 0.48, 0.365); o.add(door);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), dm); pipe.position.set(0.32, 1.2, -0.12); o.add(pipe);
  const yams = []; for(let i = 0; i < 3; i++){ const y = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), grM(0x7a2a4a)); y.scale.set(0.8, 0.8, 1.6); y.position.set(-0.2 + i * 0.16, 0.88, 0.05 * (i - 1)); y.rotation.y = 0.4 * i; o.add(y); yams.push(y); }
  const smoke = []; for(let i = 0; i < 4; i++){ const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd8d0c8, transparent: true, opacity: 0.5, depthWrite: false })); o.add(w); smoke.push(w); }
  const light = new THREE.PointLight(0xff8a3a, 1.2, 2.6); light.position.set(0, 0.6, 0.6); o.add(light);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.4); o.userData = { door, smoke, ring, yams, light, pulse: 0 }; return o; }
export function setRoasts(list, ev, reset){ if(!grG.parent) E.scene.add(grG); if(reset){ for(const f of grObjs) grG.remove(f.o); grObjs = []; for(const R of grFly) grG.remove(R.m); grFly = []; for(const pf of grPuffs){ grG.remove(pf); pf.material.dispose(); } grPuffs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); grObjs = grObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; grG.remove(f.o); return false; });
  for(const [k, h] of want){ if(grObjs.some(f => key(f.q, f.r) === k)) continue; const o = roastObj(); o.position.copy(flyPos(h.q, h.r)); grG.add(o); grObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const T of (ev && ev.tosses) || []){ const f = grObjs.find(f => f.q === T.q && f.r === T.r); if(f) f.o.userData.pulse = 1; if(!T.to) continue; const m = new THREE.Group(); const y = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), grM(0x7a2a4a)); y.scale.set(0.8, 0.8, 1.6); m.add(y); const in_ = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc83a, toneMapped: false })); in_.position.y = 0.06; m.add(in_);
    m.position.copy(flyPos(T.q, T.r)); grG.add(m); grFly.push({ m, a: flyPos(T.q, T.r), b: flyPos(T.to.q, T.to.r), k: 0 }); } }
const grArM = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const grMateM = new THREE.MeshBasicMaterial({ color: 0x5ad86a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const grFoeM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setRoastAim(list){ if(!grAimG.parent) E.scene.add(grAimG); grAimG.clear();
  for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.to.q, a.to.r); const n = Math.max(3, Math.round(p0.distanceTo(p1) / 0.35)); for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.09), grArM); d.position.lerpVectors(p0, p1, k); d.position.y += 1.0 + Math.sin(k * Math.PI) * 0.8; grAimG.add(d); }
    const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), grMateM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p1.x, p1.y + 0.06, p1.z); grAimG.add(r);
    for(const h of a.foes){ const p = flyPos(h.q, h.r); const fr = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), grFoeM); fr.rotation.x = -Math.PI / 2; fr.rotation.z = Math.PI / 6; fr.position.set(p.x, p.y + 0.06, p.z); grAimG.add(fr); } } }
function updateRoasts(t){ for(const f of grObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.4 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.02);
    u.door.material.color.setHSL(0.07, 1, 0.5 + 0.08 * Math.sin(t * 5 + f.q) + u.pulse * 0.2); u.light.intensity = 1.1 + 0.3 * Math.sin(t * 4 + f.r) + u.pulse * 1.5; u.yams.forEach((y, i) => { y.position.y = 0.88 + Math.abs(Math.sin(u.pulse * 10 + i)) * 0.25 * u.pulse; });
    u.smoke.forEach((w, i) => { const k = (t * 0.35 + i / 4) % 1; w.position.set(0.32 + Math.sin(t + i) * 0.08 * k, 1.6 + k * 1.1, -0.12); w.material.opacity = 0.5 * (1 - k); w.scale.setScalar(0.8 + k * 1.6); }); u.ring.material.opacity = 0.6 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.25; }
  for(const R of grFly){ R.k = Math.min(1, R.k + 1 / 24); R.m.position.set(R.a.x + (R.b.x - R.a.x) * R.k, R.a.y + 1.0 + (R.b.y - R.a.y) * R.k + Math.sin(R.k * Math.PI) * 1.4, R.a.z + (R.b.z - R.a.z) * R.k); R.m.rotation.x += 0.2; R.m.rotation.y += 0.15; const pf = new THREE.Mesh(grPuffGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false })); pf.position.copy(R.m.position); pf.userData.life = 1; grG.add(pf); grPuffs.push(pf); if(R.k >= 1){ grG.remove(R.m); R.dead = true; } } grFly = grFly.filter(R => !R.dead);
  for(const pf of grPuffs){ pf.userData.life -= 0.035; pf.material.opacity = Math.max(0, pf.userData.life) * 0.7; pf.scale.setScalar(1 + (1 - pf.userData.life) * 1.5); pf.position.y += 0.012; if(pf.userData.life <= 0){ grG.remove(pf); pf.material.dispose(); pf.userData.dead = true; } } grPuffs = grPuffs.filter(pf => !pf.userData.dead); }
function grBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o); const cols = [0xc83a2a, 0x3a6ab8, 0xe8a83a, 0x3a8a5a];
  for(let i = 0; i < 5; i++){ const h = new THREE.Group(); h.position.set(-12 + i * 6 + rand(), 0, -5 - rand() * 2); o.add(h); const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.4), grM(0x8a6a4a)); tbl.position.y = 0.45; h.add(tbl);
    for(const sx of [-1.5, 1.5]) for(const sz of [-0.6, 0.6]){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), grM(0x5a4a3a)); pole.position.set(sx, 1.2, sz); h.add(pole); }
    const aw = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 1.8), grM(cols[i % 4])); aw.position.y = 2.42; aw.rotation.x = 0.12; h.add(aw); const sn = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.7), grM(0xffffff)); sn.position.y = 2.53; sn.rotation.x = 0.12; h.add(sn);
    for(let k = 0; k < 4; k++){ const it = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), grM([0x7a2a4a, 0xe8a84a, 0xc83a2a, 0x8a5a2a][(i + k) % 4])); it.position.set(-1.1 + k * 0.7, 1.0, 0.2); h.add(it); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb84a, toneMapped: false })); lamp.position.set(0, 2.1, 0.8); lamp.scale.y = 1.3; h.add(lamp); } }
// 소설 첫눈 오는 기와 골목: 눈 더미(⬣) = 칸 위 둥근 눈 언덕+눈덩이 둘+꽂힌 빗자루, 칸 고리 하늘색. 굴릴 때 눈덩이가 줄을 따라 커지며 굴러가 부딪히면 눈보라. 미리 보기 = 굴러갈 줄 하늘색 화살표(점점 크게)+맞을 적 고리. 숲·판 밖 = 눈 소나무, 바위 = 눈 바위, 판 뒤 눈 덮인 기와집 줄과 가로등
const sbG = new THREE.Group(); let sbObjs = []; let sbRollers = []; const sbAimG = new THREE.Group();
const _sbM = {}; const sbM = c => _sbM[c] || (_sbM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function pileObj(){ const o = new THREE.Group(); const mound = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), sbM(0xf8fbff)); mound.scale.y = 0.55; o.add(mound);
  const balls = []; for(let i = 0; i < 2; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 - i * 0.06, 1), sbM(0xffffff)); b.position.set(-0.15 + i * 0.32, 0.42 + i * 0.05, 0.1 - i * 0.2); b.castShadow = true; o.add(b); balls.push(b); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5), sbM(0x8a6a3a)); st.position.set(0.3, 0.55, -0.25); st.rotation.z = -0.3; o.add(st); const br = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 8), sbM(0xc8a860)); br.position.set(0.44, 1.02, -0.25); br.rotation.z = Math.PI - 0.3; o.add(br);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.76, 6), new THREE.MeshBasicMaterial({ color: 0x2a8aff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.55); o.userData = { balls, ring, pulse: 0 }; return o; }
export function setPiles(list, ev, reset){ if(!sbG.parent) E.scene.add(sbG); if(reset){ for(const f of sbObjs) sbG.remove(f.o); sbObjs = []; for(const R of sbRollers) sbG.remove(R.m); sbRollers = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); sbObjs = sbObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; sbG.remove(f.o); return false; });
  for(const [k, h] of want){ if(sbObjs.some(f => key(f.q, f.r) === k)) continue; const o = pileObj(); o.position.copy(flyPos(h.q, h.r)); sbG.add(o); sbObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const R of (ev && ev.rolls) || []){ const f = sbObjs.find(f => f.q === R.q && f.r === R.r); if(f) f.o.userData.pulse = 1; if(!R.path.length) continue; const pts = [flyPos(R.q, R.r), ...R.path.map(h => flyPos(h.q, h.r))]; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), sbM(R.side === 'ally' ? 0xffffff : 0xb8c0d0)); m.castShadow = true; m.position.copy(pts[0]); sbG.add(m); sbRollers.push({ m, pts, k: 0 }); } }
const sbArM = new THREE.MeshBasicMaterial({ color: 0x3a9aff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setPileAim(list){ if(!sbAimG.parent) E.scene.add(sbAimG); sbAimG.clear();
  for(const a of list || []){ let prev = flyPos(a.q, a.r); a.path.forEach((h, i) => { const p = flyPos(h.q, h.r); const last = i === a.path.length - 1; if(!last){ const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.14, p.z); hold.rotation.y = Math.atan2(p.x - prev.x, p.z - prev.z); const ch = new THREE.Mesh(new THREE.ConeGeometry(0.2 + i * 0.05, 0.5, 3), sbArM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); sbAimG.add(hold); }
      else { const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), sbArM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); sbAimG.add(r); } prev = p; }); } }
function updatePiles(t){ for(const f of sbObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.55 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } u.pulse = Math.max(0, u.pulse - 0.02); u.balls.forEach((b, i) => { b.position.y = 0.42 + i * 0.05 + Math.abs(Math.sin(u.pulse * 12 + i)) * 0.2 * u.pulse; }); u.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.3; }
  for(const R of sbRollers){ R.k += 1 / 16; const seg = Math.min(R.pts.length - 1.001, R.k); const i = Math.floor(seg), fr = seg - i; const a = R.pts[i], b = R.pts[i + 1]; R.m.position.set(a.x + (b.x - a.x) * fr, a.y + 0.25 + 0.12 * seg, a.z + (b.z - a.z) * fr); R.m.scale.setScalar(1 + seg * 0.35); R.m.rotation.x += 0.25; if(R.k >= R.pts.length - 1){ sbG.remove(R.m); R.dead = true; } } sbRollers = sbRollers.filter(R => !R.dead); }
function sbBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 4; i++){ const h = new THREE.Group(); h.position.set(-10 + i * 6.5 + rand(), 0, -6 - rand() * 2); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 2), sbM(0xd8ccb8)); wall.position.y = 0.75; h.add(wall);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.6, 1.2, 4), sbM(0x3a3a48)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.8); roof.position.y = 2.05; h.add(roof); const snow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.5, 0.5, 4), sbM(0xffffff)); snow.rotation.y = Math.PI / 4; snow.scale.set(1.15, 1, 0.8); snow.position.y = 2.5; h.add(snow);
    for(let k = 0; k < 5; k++){ const ic = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 5), sbM(0xd8f0ff)); ic.rotation.x = Math.PI; ic.position.set(-1.6 + k * 0.8, 1.3, 1.45); h.add(ic); } }
  for(let i = 0; i < 3; i++){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), sbM(0x2a2a30)); pole.position.set(-6 + i * 7, 1.5, -3.5); o.add(pole); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd88a, toneMapped: false })); lamp.position.set(-6 + i * 7, 3.05, -3.5); o.add(lamp); } }
// 입동 김장하는 장독대: 김장 대야(❖) = 칸 위 큰 빨간 고무 대야+속 넣은 배추 넷+양념 그릇, 칸 고리 빨강. 양념이 돌 때 대야가 들썩이고 빨간 양념 가루가 줄을 따라 튐. 미리 보기 = 대야→줄 아군 빨간 점선+맞을 적 고리. 숲 = 장작더미, 바위·판 밖 = 장독, 판 뒤 초가·장독대·널린 고추
const kjG = new THREE.Group(); let kjObjs = []; const kjAimG = new THREE.Group();
const _kjM = {}; const kjM = c => _kjM[c] || (_kjM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, flatShading: true }));
function kjObj(){ const o = new THREE.Group(); const tm = kjM(0xd83a3a); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.36, 18, 1, true), tm); tm.side = THREE.DoubleSide; body.position.y = 0.2; body.castShadow = true; o.add(body); const bot = new THREE.Mesh(new THREE.CircleGeometry(0.48, 18), tm); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.03; o.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 22), kjM(0xb82a2a)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.38; o.add(rim);
  const fill = new THREE.Group(); fill.position.y = 0.3; o.add(fill); for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; const cb = new THREE.Group(); cb.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26); cb.rotation.set(1.2, a, 0); fill.add(cb);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), kjM(0xc83a2a)); head.scale.set(0.9, 1.4, 0.8); cb.add(head); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 8), kjM(0xf4f0d8)); st.position.y = -0.24; cb.add(st); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 4), kjM(0x8ac85a)); lf.scale.set(1.1, 0.7, 0.35); lf.position.set(0, 0.22, 0.08); cb.add(lf); for(let r = 0; r < 3; r++){ const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.3, 0.02), kjM(0xf4f0d8)); rib.position.set(-0.07 + r * 0.07, -0.02, 0.135); rib.rotation.z = (r - 1) * 0.25; cb.add(rib); } }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.1, 10), kjM(0xf4f0e8)); bowl.position.set(0.55, 0.05, 0.5); o.add(bowl); const paste = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), kjM(0xb81a1a)); paste.position.set(0.55, 0.09, 0.5); o.add(paste);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  for(const c of [body, bot, rim, fill]){ c.scale.multiplyScalar(1.25); c.position.y *= 1.25; }
  o.userData = { fill, ring, pulse: 0 }; return o; }
let kjFlakes = [];
export function setKimjangs(list, ev, reset){ if(!kjG.parent) E.scene.add(kjG); if(reset){ for(const f of kjObjs) kjG.remove(f.o); kjObjs = []; for(const d of kjFlakes) kjG.remove(d.m); kjFlakes = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); kjObjs = kjObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; kjG.remove(f.o); return false; });
  for(const [k, h] of want){ if(kjObjs.some(f => key(f.q, f.r) === k)) continue; const o = kjObj(); o.position.copy(flyPos(h.q, h.r)); kjG.add(o); kjObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const P of (ev && ev.passes) || []){ const f = kjObjs.find(f => f.q === P.q && f.r === P.r); if(f) f.o.userData.pulse = 1; if(P.side !== 'ally') continue; const pts = [{ q: P.q, r: P.r }, ...P.chain]; for(let i = 0; i < pts.length - 1; i++){ const a = flyPos(pts[i].q, pts[i].r), b = flyPos(pts[i + 1].q, pts[i + 1].r); for(let k = 0; k < 6; k++){ const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), kjM(k % 2 ? 0xd81a1a : 0xf84a2a)); m.position.copy(a); kjG.add(m); kjFlakes.push({ m, a, b, k: -i * 0.25 - k * 0.04 }); } }
    for(const h of P.hits){ const last = P.chain.length ? P.chain.reduce((b, c) => (Math.abs(c.q - h.q) + Math.abs(c.r - h.r) < Math.abs(b.q - h.q) + Math.abs(b.r - h.r)) ? c : b) : P; const a = flyPos(last.q, last.r), b = flyPos(h.q, h.r); for(let k = 0; k < 5; k++){ const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), kjM(0xd81a1a)); m.position.copy(a); kjG.add(m); kjFlakes.push({ m, a, b, k: -pts.length * 0.25 - k * 0.04 }); } } } }
const kjLineM = new THREE.LineDashedMaterial({ color: 0xd82a1a, dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0.95 }); const kjMateM = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const kjHitM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setKimjangAim(list){ if(!kjAimG.parent) E.scene.add(kjAimG); kjAimG.clear();
  for(const a of list || []){ const pts = [{ q: a.q, r: a.r }, ...a.chain].map(h => { const p = flyPos(h.q, h.r); return new THREE.Vector3(p.x, p.y + 0.3, p.z); }); if(pts.length > 1){ const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), kjLineM); ln.computeLineDistances(); kjAimG.add(ln); }
    for(const c of a.chain){ const p = flyPos(c.q, c.r); const r = new THREE.Mesh(new THREE.CircleGeometry(S * 0.55, 6), kjMateM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.045, p.z); kjAimG.add(r); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), kjHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); kjAimG.add(r); } } }
function updateKimjangs(t){ for(const f of kjObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.pulse = Math.max(0, u.pulse - 0.02); u.fill.position.y = 0.3 * 1.25 + Math.abs(Math.sin(u.pulse * 14)) * 0.2 * u.pulse; u.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 2 + f.q) + u.pulse * 0.3; }
  for(const F of kjFlakes){ F.k += 1 / 40; const k = Math.max(0, Math.min(1, F.k)); F.m.position.set(F.a.x + (F.b.x - F.a.x) * k, F.a.y + 0.5 + Math.sin(k * Math.PI) * 0.8, F.a.z + (F.b.z - F.a.z) * k); F.m.rotation.x += 0.3; F.m.visible = F.k > 0; if(F.k >= 1){ kjG.remove(F.m); F.dead = true; } } kjFlakes = kjFlakes.filter(F => !F.dead); }
function kjBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 3; i++){ const h = new THREE.Group(); h.position.set(-9 + i * 8 + rand() * 1.5, 0, -7 - rand() * 2); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 2), kjM(0xe8dcc0)); wall.position.y = 0.7; h.add(wall);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kjM(0xb8a070)); roof.scale.set(1.0, 0.55, 0.75); roof.position.y = 1.35; h.add(roof);
    for(let k = 0; k < 8; k++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 5), kjM(0xc81a1a)); c.position.set(-1.4 + k * 0.4, 2.1, 0.9); c.rotation.z = Math.PI / 2; h.add(c); } }
  const plat = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 2.4), kjM(0x8a8a8a)); plat.position.set(1, 0.2, -4.5); o.add(plat); for(let i = 0; i < 7; i++){ const j = new THREE.Mesh(new THREE.SphereGeometry(0.5 - (i % 3) * 0.1, 10, 8), kjM(0x4a2a1a)); j.scale.y = 1.25; j.position.set(-2 + i * 1.0, 0.85 - (i % 3) * 0.1, -4.5 + (i % 2) * 0.5); o.add(j); const lid = new THREE.Mesh(new THREE.SphereGeometry(0.3 - (i % 3) * 0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), kjM(0x3a2010)); lid.scale.y = 0.4; lid.position.set(-2 + i * 1.0, 1.4 - (i % 3) * 0.22, -4.5 + (i % 2) * 0.5); o.add(lid); } }
// 상강 서리 내린 국화 정원: 서리 국화(✾) = 칸 위 갈색 화분+노란 국화 덤불, 칸 고리 하늘색. 둘레 반지름 R 안 칸에 하얀 서리 깔개(반짝임). 퍼질 때 서리가 바깥으로 번지는 충격파. 미리 보기 = 다음 반지름 칸 옅은 하늘색+맞을 적 고리. 숲·판 밖 = 단풍나무, 바위 = 서리 바위, 판 뒤 기와 담장과 국화 화분 줄
const gkG = new THREE.Group(); let gkObjs = []; const gkAimG = new THREE.Group();
const _gkM = {}; const gkM = c => _gkM[c] || (_gkM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
const gkFrostM = new THREE.MeshBasicMaterial({ color: 0xf0f8ff, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function mumObj(){ const o = new THREE.Group(); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.42, 10), gkM(0x8a5a3a)); pot.position.y = 0.21; pot.castShadow = true; o.add(pot); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 5, 14), gkM(0x6a4028)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.42; o.add(rim);
  const bush = new THREE.Group(); bush.position.y = 0.5; o.add(bush); const cols = [0xf8d84a, 0xf8c81a, 0xfff0a0]; for(let i = 0; i < 16; i++){ const a = i * 2.4, rr = 0.1 + (i % 4) * 0.08; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11 + (i % 3) * 0.02, 0), gkM(cols[i % 3])); b.position.set(Math.cos(a) * rr, 0.12 + (i % 5) * 0.07, Math.sin(a) * rr); bush.add(b); }
  for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2 + 0.3, rr = i ? 0.2 : 0; const hd = new THREE.Group(); hd.position.set(Math.cos(a) * rr, i ? 0.36 : 0.46, Math.sin(a) * rr); bush.add(hd); for(let k = 0; k < 10; k++){ const pa = k / 10 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.12), gkM(i % 3 === 1 ? 0xf8f8ff : 0xf8c81a)); pt.position.set(Math.cos(pa) * 0.07, 0, Math.sin(pa) * 0.07); pt.rotation.set(-0.5, -pa + Math.PI / 2, 0); hd.add(pt); } const ce = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), gkM(0xd88a1a)); ce.position.y = 0.02; hd.add(ce); }
  for(let i = 0; i < 5; i++){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), gkM(0x3a7a3a)); lf.scale.set(1, 0.3, 0.55); lf.position.set(Math.cos(i * 1.3) * 0.3, 0.06, Math.sin(i * 1.3) * 0.3); bush.add(lf); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  for(const c of [pot, rim, bush]){ c.scale.multiplyScalar(1.5); c.position.y *= 1.5; }
  const frost = new THREE.Group(); o.userData = { bush, ring, frost, R: -1, pulse: 0 }; return o; }
function gkFrostFill(f, R){ const u = f.o.userData; if(u.R === R) return; u.R = R; gkG.remove(u.frost); u.frost = new THREE.Group(); gkG.add(u.frost);
  for(let dq = -R; dq <= R; dq++) for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){ if(!dq && !dr) continue; const q = f.q + dq, r = f.r + dr; if(!E.tileY.has(key(q, r))) continue; const p = flyPos(q, r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), gkFrostM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.03, p.z); u.frost.add(m);
    for(let k = 0; k < 2; k++){ const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); sp.position.set(p.x + Math.cos(q * 3 + r + k * 2.5) * 0.4, p.y + 0.08, p.z + Math.sin(q + r * 3 + k * 2.5) * 0.4); sp.userData.ph = q * 1.7 + r + k; u.frost.add(sp); } } }
export function setMums(list, ev, reset){ if(!gkG.parent) E.scene.add(gkG); if(reset){ for(const f of gkObjs){ gkG.remove(f.o); gkG.remove(f.o.userData.frost); } gkObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); gkObjs = gkObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; gkG.remove(f.o); gkG.remove(f.o.userData.frost); return false; });
  for(const [k, h] of want){ let f = gkObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = mumObj(); o.position.copy(flyPos(h.q, h.r)); gkG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; gkObjs.push(f); } gkFrostFill(f, h.R || 0); }
  for(const b of (ev && ev.blooms) || []){ const f = gkObjs.find(f => f.q === b.q && f.r === b.r); if(f) f.o.userData.pulse = 1; } }
const gkZoneM = new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const gkHitM = new THREE.MeshBasicMaterial({ color: 0x2a8aff, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setMumAim(list){ if(!gkAimG.parent) E.scene.add(gkAimG); gkAimG.clear();
  for(const a of list || []){ const R = a.R; for(let dq = -R; dq <= R; dq++) for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){ const d = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)); if(d !== R) continue; const q = a.q + dq, r = a.r + dr; if(!E.tileY.has(key(q, r))) continue; const p = flyPos(q, r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), gkZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.04, p.z); gkAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), gkHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); gkAimG.add(r); } } }
function updateMums(t){ for(const f of gkObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.pulse = Math.max(0, u.pulse - 0.02); u.bush.scale.setScalar(1.5 * (1 + 0.25 * u.pulse + Math.sin(t * 1.4 + f.q) * 0.03)); u.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 2 + f.r) + u.pulse * 0.3;
    for(const c of u.frost.children) if(c.userData.ph !== undefined) c.scale.setScalar(0.4 + Math.abs(Math.sin(t * 2 + c.userData.ph)) * 1.1); } gkFrostM.opacity = 0.45 + Math.sin(t * 1.2) * 0.08; }
function gkBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 1.6, 0.6), gkM(0xd8ccb8)); wall.position.set(0, 0.8, -5); o.add(wall); const roof = new THREE.Mesh(new THREE.BoxGeometry(31, 0.3, 1.1), gkM(0x3a3a44)); roof.position.set(0, 1.75, -5); o.add(roof);
  const cols = [0xf8d84a, 0xf4f4ff, 0xa86ad8, 0xe88a3a]; for(let i = 0; i < 12; i++){ const x = -13 + i * 2.4; const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.5, 8), gkM(0x8a5a3a)); pot.position.set(x, 0.25, -4.2); o.add(pot); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), gkM(cols[i % 4])); b.position.set(x, 0.8, -4.2); o.add(b); }
  for(let i = 0; i < 4; i++) mapleTree(o, -10 + i * 7 + rand() * 2, 0, -7 - rand() * 2, rand); }
// 추석 보름달 강강술래 언덕: 달맞이 원(✪) = 칸 위 빛나는 보름달 원판+손잡고 도는 한복 아이 여섯, 칸 고리 금색. 돌 때 아이들이 빨리 돌고 금빛 고리가 퍼짐. 미리 보기 = 맞을 적 금색 고리+옮겨질 칸 쪽 화살표. 숲·판 밖 = 감나무, 바위 = 항아리, 판 뒤 큰 보름달과 언덕
const ggG = new THREE.Group(); let ggObjs = []; const ggAimG = new THREE.Group();
const _ggM = {}; const ggM = c => _ggM[c] || (_ggM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function circleObj(){ const o = new THREE.Group(); const kidS = 1.4; const disk = new THREE.Mesh(new THREE.CircleGeometry(S * 0.55, 20), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })); disk.rotation.x = -Math.PI / 2; disk.position.y = 0.05; o.add(disk);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xf8c84a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const spin = new THREE.Group(); o.add(spin); const cols = [0xd83a3a, 0x3a6ad8, 0xf8d84a, 0xe85a8a, 0x3aa86a, 0x8a4ad8]; const kids = [];
  for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const kd = new THREE.Group(); kd.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68); kd.rotation.y = -a; kd.scale.setScalar(kidS); spin.add(kd);
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 8), ggM(cols[i])); skirt.position.y = 0.2; kd.add(skirt); const top = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), ggM(0xf8f0e0)); top.position.y = 0.42; kd.add(top);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), ggM(0xf0c8a8)); head.position.y = 0.56; kd.add(head); const hr = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), ggM(0x1a1410)); hr.position.y = 0.57; kd.add(hr); kids.push(kd); }
  for(let i = 0; i < 6; i++){ const a = (i + 0.5) / 6 * Math.PI * 2; const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.03), ggM(0xf8f0e0)); arm.position.set(Math.cos(a) * 0.66, 0.4 * kidS, Math.sin(a) * 0.66); arm.rotation.y = -a + Math.PI / 2; spin.add(arm); }
  o.userData = { spin, kids, ring, disk, fast: 0 }; return o; }
export function setCircles(list, ev, reset){ if(!ggG.parent) E.scene.add(ggG); if(reset){ for(const f of ggObjs) ggG.remove(f.o); ggObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); ggObjs = ggObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; ggG.remove(f.o); return false; });
  for(const [k, h] of want){ if(ggObjs.some(f => key(f.q, f.r) === k)) continue; const o = circleObj(); o.position.copy(flyPos(h.q, h.r)); ggG.add(o); ggObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const sp of (ev && ev.spins) || []){ const f = ggObjs.find(f => f.q === sp.q && f.r === sp.r); if(f) f.o.userData.fast = sp.side === 'ally' ? 1 : -1; } }
const ggHitM = new THREE.MeshBasicMaterial({ color: 0xffb81a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ggArcM = new THREE.LineDashedMaterial({ color: 0xffd84a, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.95 });
export function setCircleAim(list){ if(!ggAimG.parent) E.scene.add(ggAimG); ggAimG.clear();
  for(const a of list || []){ const c = flyPos(a.q, a.r); for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), ggHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); ggAimG.add(r);
      if(!f.to) continue; const t2 = flyPos(f.to.q, f.to.r); const a0 = Math.atan2(p.z - c.z, p.x - c.x), a1 = Math.atan2(t2.z - c.z, t2.x - c.x); let da = a1 - a0; while(da > Math.PI) da -= Math.PI * 2; while(da < -Math.PI) da += Math.PI * 2; const R0 = Math.hypot(p.x - c.x, p.z - c.z), R1 = Math.hypot(t2.x - c.x, t2.z - c.z);
      const pts = []; for(let i = 0; i <= 14; i++){ const k = i / 14; const aa = a0 + da * k, RR = R0 + (R1 - R0) * k; pts.push(new THREE.Vector3(c.x + Math.cos(aa) * RR, Math.max(p.y, t2.y) + 0.35, c.z + Math.sin(aa) * RR)); } const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ggArcM); ln.computeLineDistances(); ggAimG.add(ln);
      const e = pts[pts.length - 1], b = pts[pts.length - 3]; const hold = new THREE.Group(); hold.position.copy(e); hold.rotation.y = Math.atan2(e.x - b.x, e.z - b.z); const ch = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 3), ggHitM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.4, 1); ggAimG.add(hold); } } }
function updateCircles(t){ for(const f of ggObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    const sp = Math.abs(u.fast); u.fast *= 0.985; u.spin.rotation.y -= 0.008 + sp * 0.12; u.kids.forEach((kd, i) => { kd.position.y = Math.abs(Math.sin(t * (4 + sp * 8) + i)) * (0.04 + sp * 0.12); }); u.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 2 + f.q) + sp * 0.3; u.disk.material.opacity = 0.6 + 0.2 * Math.sin(t * 1.5 + f.r) + sp * 0.2; } }
function ggBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: 0xfff0b8, toneMapped: false })); moon.position.set(3, 7.5, -12); o.add(moon); const halo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.25, toneMapped: false, depthWrite: false })); halo.position.set(3, 7.5, -12.1); o.add(halo);
  for(let i = 0; i < 5; i++){ const h = new THREE.Mesh(new THREE.SphereGeometry(4 + rand() * 2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ggM(i % 2 ? 0x3a4a2a : 0x2a3a22)); h.scale.y = 0.45; h.position.set(-14 + i * 7, -0.2, -8 - rand() * 2); o.add(h); }
  for(let i = 0; i < 4; i++) gjTree(o, -9 + i * 6 + rand() * 2, 0, -4 - rand() * 2, rand); }
// 백중 호미씻이 잔치 마당: 풍물 북(⊜) = 나무 받침 위 옆으로 누운 빨간 북+삼태극 북면+장단 표시 구슬 셋(켜진 만큼 금색), 칸 고리 금색. 울릴 때 북이 통통 튀고 장단이 셀수록 크게. 미리 보기 = 2칸 범위 금색 칸+맞을 적 주황 고리. 숲·판 밖 = 옥수수, 바위 = 볏짚 더미, 판 뒤 초가·농기
const pmG = new THREE.Group(); let pmObjs = []; const pmAimG = new THREE.Group();
const _pmM = {}; const pmM = c => _pmM[c] || (_pmM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
const pmOn = new THREE.MeshBasicMaterial({ color: 0xffd84a, toneMapped: false }), pmOff = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.8 });
const _pmNum = []; function pmNumTex(n){ if(_pmNum[n]) return _pmNum[n]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = n >= 3 ? '#d83a3a' : n > 0 ? '#f8b81a' : '#6a6058'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff8e0'; g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_pmNum[n] = t); }
function drumObj(){ const o = new THREE.Group(); for(const sx of [-1, 1]) for(const sz of [-1, 1]){ const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.75, 5), pmM(0x6a4a2a)); lg.position.set(sx * 0.3, 0.36, sz * 0.22); lg.rotation.z = -sx * 0.15; o.add(lg); }
  const drum = new THREE.Group(); drum.position.y = 1.0; o.add(drum); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.52, 14), pmM(0xb83a2a)); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for(const sx of [-1, 1]){ const head = new THREE.Mesh(new THREE.CircleGeometry(0.44, 16), pmM(0xf0e4c8)); head.position.x = sx * 0.265; head.rotation.y = sx * Math.PI / 2; drum.add(head);
    const cols = [0xd83a3a, 0x3a6ad8, 0xf8d84a]; for(let i = 0; i < 3; i++){ const wedge = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10, i * Math.PI * 2 / 3, Math.PI * 2 / 3), new THREE.MeshBasicMaterial({ color: cols[i], side: THREE.DoubleSide })); wedge.position.x = sx * 0.27; wedge.rotation.y = sx * Math.PI / 2; drum.add(wedge); }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 5, 18), pmM(0x2a2a2a)); rim.position.x = sx * 0.26; rim.rotation.y = Math.PI / 2; drum.add(rim); }
  const pips = []; for(let i = 0; i < 3; i++){ const pp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), pmOff); pp.position.set(-0.3 + i * 0.3, 1.85, 0); o.add(pp); pips.push(pp); }
  const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: pmNumTex(0), depthTest: false, transparent: true })); num.scale.setScalar(0.55); num.position.y = 2.4; num.renderOrder = 5; o.add(num);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xf8c84a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  for(const l of o.children) if(l.geometry && l.geometry.type === 'CylinderGeometry' && l !== drum) l.scale.set(1.3, 1.25, 1.3); drum.scale.setScalar(1.3);
  o.userData = { drum, pips, ring, num, hit: 0, beat: 0 }; return o; }
export function setDrums(list, ev, reset){ if(!pmG.parent) E.scene.add(pmG); if(reset){ for(const f of pmObjs) pmG.remove(f.o); pmObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); pmObjs = pmObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; pmG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = pmObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = drumObj(); o.position.copy(flyPos(h.q, h.r)); pmG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; pmObjs.push(f); } f.o.userData.beat = h.beat || 0; f.o.userData.pips.forEach((pp, i) => { pp.material = i < f.o.userData.beat ? pmOn : pmOff; }); f.o.userData.num.material.map = pmNumTex(Math.min(3, f.o.userData.beat)); f.o.userData.num.material.needsUpdate = true; }
  for(const b of (ev && ev.beats) || []){ const f = pmObjs.find(f => f.q === b.q && f.r === b.r); if(!f) continue; f.o.userData.hit = 1; f.o.userData.big = b.big ? 1 : 0; f.o.userData.pips.forEach((pp, i) => { pp.material = i < b.beat ? pmOn : pmOff; }); } }
const pmZoneM = new THREE.MeshBasicMaterial({ color: 0xffc81a, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const pmHitM = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setDrumAim(list){ if(!pmAimG.parent) E.scene.add(pmAimG); pmAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.9, 6), pmZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); pmAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), pmHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); pmAimG.add(r); } } }
function updateDrums(t){ for(const f of pmObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.hit = Math.max(0, u.hit - 0.02); const k = u.hit * (1 + (u.big || 0)); u.drum.position.y = 1.0 + Math.abs(Math.sin(u.hit * 18)) * 0.25 * k; u.drum.scale.setScalar(1.3 * (1 + 0.15 * k)); u.num.scale.setScalar(0.55 * (1 + 0.5 * k)); u.drum.rotation.x = Math.sin(t * (1.5 + u.beat) + f.q) * 0.04 * (1 + u.beat);
    u.pips.forEach((pp, i) => { pp.position.y = 1.85 + (i < u.beat ? Math.sin(t * (3 + u.beat * 2) + i) * 0.05 : 0); }); u.ring.material.opacity = 0.45 + 0.12 * u.beat + 0.1 * Math.sin(t * (2 + u.beat) + f.r); } }
function pmBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 4; i++){ const h = new THREE.Group(); h.position.set(-9 + i * 6 + rand() * 1.5, 0, -6 - rand() * 2); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 2), pmM(0xe8dcc0)); wall.position.y = 0.7; h.add(wall);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), pmM(0xc8a860)); roof.scale.set(1.0, 0.55, 0.75); roof.position.y = 1.35; h.add(roof); const door = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), pmM(0x6a4a2a)); door.position.set(0, 0.5, 1.01); h.add(door); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 6, 7), pmM(0x6a4a2a)); pole.position.set(2, 3, -4); o.add(pole); const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshStandardMaterial({ color: 0xf8f4e8, side: THREE.DoubleSide })); flag.position.set(2.75, 4.0, -4); o.add(flag);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xd83a3a }); for(const yy of [2.35, 5.65]){ const e = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.02), edgeM); e.position.set(2.75, yy, -3.99); o.add(e); }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 6), pmM(0xd83a3a)); tip.position.set(2, 6.4, -4); o.add(tip); }
// 칠석 오작교 은하수 강: 까치 둥지(⋈) = 칸 위 짧은 나무 기둥+나뭇가지 둥지+둘레를 도는 까치 셋, 칸 고리 하늘색. 날 때 까치가 표적까지 날아갔다 둥지로 돌아옴. 미리 보기 = 둥지→표적 점선 호+끌려올 칸 화살표+표적 고리. 숲·판 밖 = 갈대, 바위 = 빛나는 별돌, 판 뒤 은하수 띠와 오작교
const okG = new THREE.Group(); let okObjs = []; let okFlyers = []; const okAimG = new THREE.Group();
const _okM = {}; const okM = c => _okM[c] || (_okM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function okStar(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), new THREE.MeshStandardMaterial({ color: 0x8a90c8, roughness: 0.4, emissive: 0x3a4aa8, emissiveIntensity: 0.6, flatShading: true })); r.position.y = 0.3; r.scale.y = 0.75; p.add(r);
  const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false })); s.position.set(0.1, 0.62, 0.05); p.add(s); return p; }
function okBird(){ const b = new THREE.Group(); const bk = okM(0x1a1a22), wh = okM(0xf8f8f8), bl = okM(0x2a4ab8); const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bk); body.scale.set(0.9, 0.85, 1.4); b.add(body); const belly = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), wh); belly.position.set(0, -0.04, 0.03); b.add(belly); const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 5), bk); head.position.set(0, 0.07, 0.17); b.add(head); const bill = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 4), okM(0x2a2a2a)); bill.rotation.x = Math.PI / 2; bill.position.set(0, 0.07, 0.28); b.add(bill);
  const wings = []; for(const sx of [-1, 1]){ const w = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.14), sx < 0 ? bl : bl); w.position.set(sx * 0.18, 0.03, 0); const pt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.1), wh); pt.position.set(-sx * 0.05, 0.005, 0); w.add(pt); b.add(w); wings.push(w); } const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.46), bl); tail.position.set(0, 0.04, -0.36); b.add(tail); b.userData.wings = wings; return b; }
function nestObj(){ const o = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 7), okM(0x5a3a22)); post.position.y = 0.55; post.castShadow = true; o.add(post);
  const nest = new THREE.Group(); nest.position.y = 1.12; o.add(nest); for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 4), okM(i % 2 ? 0x8a6a42 : 0x6a4a2a)); st.position.set(Math.cos(a) * 0.3, (i % 3) * 0.04, Math.sin(a) * 0.3); st.rotation.set(Math.PI / 2, a + 0.6, 0.3); nest.add(st); }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.18, 10), okM(0x7a5a32)); nest.add(bowl);
  const birds = []; for(let i = 0; i < 3; i++){ const b = okBird(); b.scale.setScalar(1.5); b.userData.ph = i / 3; o.add(b); birds.push(b); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { birds, ring }; return o; }
export function setNests(list, ev, reset){ if(!okG.parent) E.scene.add(okG); if(reset){ for(const f of okObjs) okG.remove(f.o); okObjs = []; for(const d of okFlyers) okG.remove(d.b); okFlyers = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); okObjs = okObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; okG.remove(f.o); return false; });
  for(const [k, h] of want){ if(okObjs.some(f => key(f.q, f.r) === k)) continue; const o = nestObj(); o.position.copy(flyPos(h.q, h.r)); okG.add(o); okObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const F of (ev && ev.flights) || []){ if(!F.tgt) continue; const a = flyPos(F.q, F.r), b = flyPos(F.tgt.q, F.tgt.r), c = flyPos(F.to.q, F.to.r); for(let i = 0; i < 5; i++){ const bd = okBird(); bd.scale.setScalar(1.6); bd.position.set(a.x, a.y + 1.3, a.z); okG.add(bd); okFlyers.push({ b: bd, a, t1: b, t2: c, k: -i * 0.06, side: F.side }); } } }
const okArcM = new THREE.LineDashedMaterial({ color: 0x2a6ad8, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.95 }); const okPathM = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const okHitM = new THREE.MeshBasicMaterial({ color: 0x2a6ad8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setNestAim(list){ if(!okAimG.parent) E.scene.add(okAimG); okAimG.clear();
  for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.tgt.q, a.tgt.r); const pts = []; for(let i = 0; i <= 20; i++){ const k = i / 20; pts.push(new THREE.Vector3(p0.x + (p1.x - p0.x) * k, p0.y + 1.2 + Math.sin(k * Math.PI) * 1.6, p0.z + (p1.z - p0.z) * k)); } const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), okArcM); ln.computeLineDistances(); okAimG.add(ln);
    const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), okHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p1.x, p1.y + 0.06, p1.z); okAimG.add(r);
    let prev = p1; for(const h of a.path){ const p = flyPos(h.q, h.r); const ang = Math.atan2(p.x - prev.x, p.z - prev.z); const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.14, p.z); hold.rotation.y = ang; const ch = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 3), okPathM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); okAimG.add(hold); prev = p; } } }
function updateNests(t){ for(const f of okObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.q);
    u.birds.forEach(b => { const a = t * 1.6 + b.userData.ph * Math.PI * 2; b.position.set(Math.cos(a) * 0.75, 1.75 + Math.sin(t * 3 + b.userData.ph * 6) * 0.12, Math.sin(a) * 0.65); b.rotation.y = -a; b.userData.wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 18 + b.userData.ph * 5) * 0.6 * (i ? -1 : 1); }); }); }
  for(const F of okFlyers){ F.k += 1 / 70; const k = Math.max(0, F.k); const b = F.b; let x, y, z;
    if(k < 0.45){ const s = k / 0.45; x = F.a.x + (F.t1.x - F.a.x) * s; z = F.a.z + (F.t1.z - F.a.z) * s; y = F.a.y + 1.3 + Math.sin(s * Math.PI) * 1.8 - s * 0.4; }
    else { const s = (k - 0.45) / 0.55; x = F.t2.x + (F.a.x - F.t2.x) * s; z = F.t2.z + (F.a.z - F.t2.z) * s; y = F.t2.y + 0.9 + Math.sin(s * Math.PI) * 1.2 + s * 0.4; }
    b.lookAt(x, y, z); b.position.set(x, y, z); b.userData.wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 22 + F.k * 40) * 0.7 * (i ? -1 : 1); }); if(F.k >= 1){ okG.remove(b); F.dead = true; } }
  okFlyers = okFlyers.filter(F => !F.dead); }
function okBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const sm = new THREE.MeshBasicMaterial({ color: 0xf0f4ff, toneMapped: false }); for(let i = 0; i < 140; i++){ const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.05 + rand() * 0.06, 0), sm); const k = rand(); st.position.set(-16 + k * 32, 3 + rand() * 7 + Math.sin(k * 3) * 1.5, -8 - rand() * 5); o.add(st); }
  const band = new THREE.Mesh(new THREE.PlaneGeometry(36, 2.2), new THREE.MeshBasicMaterial({ color: 0x6a7ad8, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false })); band.position.set(0, 6, -10); band.rotation.z = 0.18; o.add(band);
  for(let i = 0; i < 18; i++){ const b = okBird(); b.scale.setScalar(2.2); const k = i / 17; b.position.set(-7 + k * 14, 3.2 + Math.sin(k * Math.PI) * 1.6, -7); b.rotation.y = Math.PI / 2; o.add(b); } }
// 단오 그네 뛰는 창포 마을: 그네(⊼) = 칸 위 기둥 둘+가로대+줄 둘+발판, 줄이 좌우(DIRS 0·3 방향)로 흔들림, 칸 고리 분홍. 미리 보기 = 아군이 탄 그네의 좌우 줄(분홍)+맞을 적 고리. 숲·판 밖 = 창포 덤불, 바위 = 물가 돌, 판 뒤 기와집·느티나무·그네
const swG = new THREE.Group(); let swObjs = []; const swAimG = new THREE.Group();
const _swM = {}; const swM = c => _swM[c] || (_swM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
function swIris(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  for(let i = 0; i < 9; i++){ const a = i / 9 * 6.28; const l = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.9 + rand() * 0.4, 4), swM(i % 2 ? 0x3a8a4a : 0x4a9a52)); l.position.set(Math.cos(a) * 0.18, 0.45, Math.sin(a) * 0.18); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); l.scale.z = 0.3; p.add(l); }
  for(let i = 0; i < 2; i++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), swM(0x8a4ad8)); f.position.set((i - 0.5) * 0.25, 0.95 + i * 0.1, 0); p.add(f); } return p; }
function swingObj(){ const o = new THREE.Group(); const w = swM(0x8a5a32); const ax = new THREE.Group(); o.add(ax);
  for(const sz of [-0.62, 0.62]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 6), w); p.position.set(0, 1.1, sz); p.castShadow = true; ax.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 6), w); bar.rotation.x = Math.PI / 2; bar.position.y = 2.15; ax.add(bar); const sash = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.16), swM(0xe85a8a)); sash.position.set(0, 1.9, 0.62); ax.add(sash); const sash2 = sash.clone(); sash2.position.z = -0.62; ax.add(sash2);
  const pend = new THREE.Group(); pend.position.y = 2.15; ax.add(pend); const rope = swM(0xe8d8a8); for(const sz of [-0.22, 0.22]){ const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.75, 4), rope); r.position.set(0, -0.88, sz); pend.add(r); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.66), swM(0xc83a3a)); seat.position.y = -1.75; pend.add(seat); for(let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.35, 4), swM(0x3a8a4a)); b.position.set(0, -1.5 + i * 0.4, 0.24); b.rotation.x = 0.3; pend.add(b); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xff4a94, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  ax.scale.setScalar(1.3); o.userData = { pend, ring, kick: 0 }; return o; }
export function setSwings(list, ev, reset){ if(!swG.parent) E.scene.add(swG); if(reset){ for(const f of swObjs) swG.remove(f.o); swObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); swObjs = swObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; swG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = swObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = swingObj(); o.position.copy(flyPos(h.q, h.r)); const p1 = flyPos(h.q + DIRS[0][0], h.r + DIRS[0][1]); o.rotation.y = Math.atan2(p1.x - o.position.x, p1.z - o.position.z) - Math.PI / 2; swG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; swObjs.push(f); } f.ride = h.ride; }
  for(const W of (ev && ev.swings) || []){ const f = swObjs.find(f => f.q === W.q && f.r === W.r); if(f) f.o.userData.kick = 1; } }
const swZoneM = new THREE.MeshBasicMaterial({ color: 0xff4a94, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const swHitM = new THREE.MeshBasicMaterial({ color: 0xc8106a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setSwingAim(list){ if(!swAimG.parent) E.scene.add(swAimG); swAimG.clear();
  for(const a of list || []){ const p0 = flyPos(a.q, a.r); for(const z of a.line){ const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), swZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); swAimG.add(m);
      const ang = Math.atan2(p.x - p0.x, p.z - p0.z); const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.14, p.z); hold.rotation.y = ang; const ch = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 3), swHitM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); swAimG.add(hold); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), swHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); swAimG.add(r); } } }
function updateSwings(t){ for(const f of swObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.kick = Math.max(0, u.kick - 0.006);
    const amp = (f.ride === 'ally' ? 0.45 : f.ride ? 0.3 : 0.12) + u.kick * 1.1; u.pend.rotation.z = Math.sin(t * 2.2 + f.q) * amp; u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.q); } }
function swBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 3; i++){ const h = new THREE.Group(); h.position.set(-8 + i * 7, 0, -5 - (i % 2)); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 1.5, 2), swM(0xf0e8d8)); wall.position.y = 0.75; h.add(wall);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.9, 1.1, 4, 1), swM(0x3a3a42)); roof.scale.set(1.6, 1, 0.95); roof.rotation.y = Math.PI / 4; roof.position.y = 2.0; h.add(roof); }
  const tree = new THREE.Group(); tree.position.set(9, 0, -7); o.add(tree); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3, 8), swM(0x6a4a2a)); tr.position.y = 1.5; tree.add(tr); for(let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), swM(0x3a7a3a)); c.position.set((rand() - 0.5) * 1.8, 3.4 + rand() * 0.8, (rand() - 0.5) * 1.4); tree.add(c); } }
// 봄비 내리는 모내기 논: 비구름 = 칸 위 2.4 높이 회색 구름 덩어리+떨어지는 빗줄기+바닥 하늘색 고리(구름 id별로 움직임), 미리 보기 = 다음에 흘러갈 칸과 둘레(파랑)+화살표+맞을 적 고리. 숲·판 밖 = 갈대, 바위 = 물가 돌, 판 뒤 다랑논과 초가
const bmG = new THREE.Group(); let bmObjs = []; let bmDrops = []; const bmAimG = new THREE.Group();
const _bmM = {}; const bmM = c => _bmM[c] || (_bmM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }));
const bmRainM = new THREE.MeshBasicMaterial({ color: 0xc8e4ff, transparent: true, opacity: 0.75, toneMapped: false, depthWrite: false });
function bmCloudObj(){ const o = new THREE.Group(); const top = new THREE.Group(); top.position.y = 3.1; o.add(top); const cm = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 1, flatShading: true, emissive: 0x303840, emissiveIntensity: 0.4 });
  for(const [x, y, z, r] of [[0, 0, 0, 0.55], [0.5, -0.05, 0.1, 0.42], [-0.5, -0.05, -0.05, 0.44], [0.15, 0.28, -0.1, 0.42], [-0.2, 0.05, 0.38, 0.36], [0.25, 0, -0.4, 0.36]]){ const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 7), cm); b.position.set(x, y, z); b.castShadow = true; top.add(b); }
  const rain = []; for(let i = 0; i < 14; i++){ const d = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.025), bmRainM); d.userData = { x: (Math.random() - 0.5) * 1.2, z: (Math.random() - 0.5) * 1.2, ph: Math.random() }; o.add(d); rain.push(d); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0x4a9ae8, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(S * 0.7, 18), new THREE.MeshBasicMaterial({ color: 0x2a4a6a, transparent: true, opacity: 0.22, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03; o.add(shade);
  o.userData = { top, rain, ring, pour: 0 }; return o; }
export function setBmClouds(list, ev, reset){ if(!bmG.parent) E.scene.add(bmG); if(reset){ for(const f of bmObjs) bmG.remove(f.o); bmObjs = []; for(const d of bmDrops) bmG.remove(d); bmDrops = []; }
  const want = new Map((list || []).map(h => [h.id, h])); bmObjs = bmObjs.filter(f => { if(want.has(f.id)) return true; bmG.remove(f.o); return false; });
  for(const [id, h] of want){ let f = bmObjs.find(f => f.id === id); if(!f){ const o = bmCloudObj(); o.position.copy(flyPos(h.q, h.r)); bmG.add(o); f = { o, id, pop: reset ? undefined : 0 }; bmObjs.push(f); } f.q = h.q; f.r = h.r; }
  for(const W of (ev && ev.rains) || []){ const f = bmObjs.find(f => f.id === W.id); if(!f) continue; f.o.userData.pour = W.side === 'ally' ? 1 : 0.6; } }
const bmZoneM = new THREE.MeshBasicMaterial({ color: 0x2a7aff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const bmHitM = new THREE.MeshBasicMaterial({ color: 0x0a3ac8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setBmAim(list){ if(!bmAimG.parent) E.scene.add(bmAimG); bmAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), bmZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); bmAimG.add(m); }
    if(a.next.q !== a.q || a.next.r !== a.r){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.next.q, a.next.r); const ang = Math.atan2(p1.x - p0.x, p1.z - p0.z); const hold = new THREE.Group(); hold.position.set((p0.x + p1.x) / 2, Math.max(p0.y, p1.y) + 0.16, (p0.z + p1.z) / 2); hold.rotation.y = ang; const ch = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.72, 3), bmHitM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); bmAimG.add(hold); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), bmHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); bmAimG.add(r); } } }
function updateBmClouds(t){ for(const f of bmObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    const p = flyPos(f.q, f.r); f.o.position.lerp(p, 0.06); u.pour = Math.max(0, u.pour - 0.008); u.top.position.y = 3.1 + Math.sin(t * 0.8 + f.id) * 0.08; u.top.rotation.y = Math.sin(t * 0.3 + f.id) * 0.2; u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.id);
    u.rain.forEach(d => { const k = (t * (1.4 + u.pour * 2) + d.userData.ph) % 1; d.position.set(d.userData.x * (1 + u.pour * 0.5), 2.8 - k * 2.8, d.userData.z * (1 + u.pour * 0.5)); d.scale.y = 1 + u.pour * 1.5; }); } }
function bmBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 4; i++){ const terr = new THREE.Mesh(new THREE.BoxGeometry(30, 0.4, 2.2), bmM(i % 2 ? 0x6a8a5a : 0x7a9a6a)); terr.position.set(0, 0.2 + i * 0.45, -2 - i * 2); o.add(terr); }
  for(let i = 0; i < 2; i++){ const h = new THREE.Group(); h.position.set(-6 + i * 11, 1.9, -10); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 1.8), bmM(0xe8dcc8)); wall.position.y = 0.65; h.add(wall); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.5, 1.0, 4, 1), bmM(0xc8a868)); roof.scale.set(1.6, 1, 0.95); roof.rotation.y = Math.PI / 4; roof.position.y = 1.75; h.add(roof); } }
// 정월 대보름 쥐불놀이 들판: 쥐불 깡통(❂) = 칸 가운데 말뚝에 철사로 매달려 빙빙 도는 불씨 깡통+불티 꼬리, 칸 고리 주황. 미리 보기 = 아군이 지키는 깡통의 불 바퀴 범위(주황)+맞을 적 고리. 돌 때 불 바퀴가 퍼짐. 숲·판 밖 = 장작더미, 바위 = 볏짚 더미, 판 뒤 큰 보름달과 타오르는 달집
const jbG = new THREE.Group(); let jbObjs = []; let jbSparks = []; const jbAimG = new THREE.Group();
const _jbM = {}; const jbM = c => _jbM[c] || (_jbM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
const jbGlowM = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }); const jbSparkM = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 1, toneMapped: false, depthWrite: false });
function canObj(){ const o = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.3, 6), jbM(0x6a4a2a)); post.position.y = 0.65; post.castShadow = true; o.add(post);
  const arm = new THREE.Group(); arm.position.y = 1.25; o.add(arm); const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 4), jbM(0x5a5a5a)); wire.rotation.z = Math.PI / 2; wire.position.x = 0.37; arm.add(wire);
  const can = new THREE.Group(); can.position.x = 0.75; can.scale.setScalar(1.5); arm.add(can); const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.42, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })); can.add(tin);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), jbGlowM); can.add(core); for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), jbGlowM); d.position.set(Math.cos(a) * 0.235, (i % 3 - 1) * 0.12, Math.sin(a) * 0.235); can.add(d); }
  const light = new THREE.PointLight(0xff8a3a, 2.2, 4.2); can.add(light);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { arm, can, ring, spin: 0, light }; return o; }
export function setCans(list, ev, reset){ if(!jbG.parent) E.scene.add(jbG); if(reset){ for(const f of jbObjs) jbG.remove(f.o); jbObjs = []; for(const d of jbSparks) jbG.remove(d); jbSparks = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); jbObjs = jbObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; jbG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = jbObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = canObj(); o.position.copy(flyPos(h.q, h.r)); jbG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; jbObjs.push(f); } f.R = h.R; }
  for(const W of (ev && ev.whirls) || []){ const f = jbObjs.find(f => f.q === W.q && f.r === W.r); if(!f) continue; f.o.userData.spin = 1; if(W.side !== 'ally') continue; const c = f.o.position;
    for(let i = 0; i < 36; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), jbSparkM.clone()); const a = i / 36 * 6.28; d.position.set(c.x, c.y + 0.5, c.z); d.userData = { vx: Math.cos(a) * (0.06 + W.R * 0.025), vz: Math.sin(a) * (0.06 + W.R * 0.025), vy: 0.03, life: 1 }; jbG.add(d); jbSparks.push(d); } } }
const jbZoneM = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const jbHitM = new THREE.MeshBasicMaterial({ color: 0xc8200a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setCanAim(list){ if(!jbAimG.parent) E.scene.add(jbAimG); jbAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), jbZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); jbAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), jbHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); jbAimG.add(r); } } }
function updateCans(t){ for(const f of jbObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.spin = Math.max(0, u.spin - 0.012);
    const sp = 0.9 + (f.R || 0) * 0.9 + u.spin * 10; u.arm.rotation.y += sp * 0.016; u.arm.rotation.z = -0.25 - u.spin * 0.6; u.light.intensity = 1.1 + Math.sin(t * 13 + f.q) * 0.25 + u.spin * 2; u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.q);
    if(Math.random() < 0.25 + (f.R || 0) * 0.12){ const w = new THREE.Vector3(); u.can.getWorldPosition(w); const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 3), jbSparkM.clone()); d.position.copy(w); d.userData = { vx: (Math.random() - 0.5) * 0.01, vz: (Math.random() - 0.5) * 0.01, vy: 0.006, life: 0.7 }; jbG.add(d); jbSparks.push(d); } }
  for(const d of jbSparks){ const v = d.userData; v.life -= 0.02; v.vy -= 0.0008; d.position.x += v.vx; d.position.z += v.vz; d.position.y += v.vy; d.material.opacity = Math.max(0, v.life); if(v.life <= 0){ jbG.remove(d); d.material.dispose(); v.dead = true; } } jbSparks = jbSparks.filter(d => !d.userData.dead); }
function jbBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 12), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false })); moon.position.set(-5, 7, -9); o.add(moon);
  const dal = new THREE.Group(); dal.position.set(5, 0, -6); o.add(dal); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 8), jbM(0xc8a050)); cone.position.y = 1.6; dal.add(cone);
  for(let i = 0; i < 4; i++){ const fl = new THREE.Mesh(new THREE.ConeGeometry(0.6 - i * 0.1, 1.4 + i * 0.3, 6), new THREE.MeshBasicMaterial({ color: [0xff5a1a, 0xff8a2a, 0xffb040, 0xffe080][i], toneMapped: false })); fl.position.set((rand() - 0.5) * 0.6, 3.0 + i * 0.3, (rand() - 0.5) * 0.6); dal.add(fl); }
  for(let i = 0; i < 4; i++){ const hill = new THREE.Mesh(new THREE.SphereGeometry(3 + rand() * 1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), jbM(0x3a3a2a)); hill.scale.y = 0.4; hill.position.set(-12 + i * 8, 0, -10 - rand() * 2); o.add(hill); } }
// 설날 연날리기 강둑: 얼레(⚐) = 칸 가운데 말뚝에 꽂힌 나무 얼레+파란 고리, 방패연은 다음에 꽂힐 자리 위 하늘에 떠서 연줄로 얼레와 이어짐. 꽂힐 때 연이 휙 내려왔다 다시 떠오름. 미리 보기 = 꽂힐 자리와 둘레(파랑)+맞을 적 고리. 숲·바위·판 밖은 눈 덮인 소나무·바위, 판 뒤 얼어붙은 강
const ynG = new THREE.Group(); let ynObjs = []; let ynBits = []; const ynAimG = new THREE.Group();
const _ynM = {}; const ynM = c => _ynM[c] || (_ynM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function ynKite(){ const k = new THREE.Group(); const paper = new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x3a3a3a, emissiveIntensity: 0.3 });
  const sh = new THREE.Shape(); sh.moveTo(-0.45, -0.58); sh.lineTo(0.45, -0.58); sh.lineTo(0.45, 0.58); sh.lineTo(-0.45, 0.58); sh.lineTo(-0.45, -0.58); const hole = new THREE.Path(); hole.absarc(0, 0.05, 0.17, 0, Math.PI * 2, true); sh.holes.push(hole);
  k.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), paper));
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xd83a3a, side: THREE.DoubleSide, toneMapped: false })); top.position.set(0, 0.38, 0.01); k.add(top);
  const cols = [0xd83a3a, 0xf8c03a, 0x3a9a5a, 0x3a7ad8]; for(let i = 0; i < 4; i++){ const st = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.07), new THREE.MeshBasicMaterial({ color: cols[i], side: THREE.DoubleSide, toneMapped: false })); st.position.set(0, -0.32 - i * 0.07, 0.01); k.add(st); }
  const stick = ynM(0x8a6a4a); for(const [w, h, x, y, rz] of [[0.025, 1.16, 0, 0, 0], [0.92, 0.025, 0, 0.56, 0], [0.025, 1.46, 0, 0, 0.66], [0.025, 1.46, 0, 0, -0.66]]){ const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), stick); b.position.set(x, y, -0.01); b.rotation.z = rz; k.add(b); }
  k.scale.setScalar(1.7); return k; }
function reelObj(){ const o = new THREE.Group(); const w = ynM(0x9a6a3a), w2 = ynM(0x6a4426);
  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.6, 6), w2); stake.position.y = 0.3; o.add(stake);
  const reel = new THREE.Group(); reel.position.y = 0.62; o.add(reel); for(const sx of [-0.22, 0.22]){ const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 6), w); plate.rotation.z = Math.PI / 2; plate.position.x = sx; reel.add(plate); }
  for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 4), w2); bar.rotation.z = Math.PI / 2; bar.position.set(0, Math.cos(a) * 0.24, Math.sin(a) * 0.24); reel.add(bar); }
  const yarn = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.38, 10), ynM(0xf4ecdc)); yarn.rotation.z = Math.PI / 2; reel.add(yarn);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0x2a6ad8, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const kite = ynKite(); const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x3a3a3a }));
  o.userData = { reel, ring, kite, str }; return o; }
const _ynV = new THREE.Vector3();
export function setYeons(list, ev, reset){ if(!ynG.parent) E.scene.add(ynG); if(reset){ for(const f of ynObjs){ ynG.remove(f.o); ynG.remove(f.o.userData.kite); ynG.remove(f.o.userData.str); } ynObjs = []; for(const d of ynBits) ynG.remove(d); ynBits = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); ynObjs = ynObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; ynG.remove(f.o); ynG.remove(f.o.userData.kite); ynG.remove(f.o.userData.str); return false; });
  for(const [k, h] of want){ let f = ynObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = reelObj(); o.position.copy(flyPos(h.q, h.r)); ynG.add(o); ynG.add(o.userData.kite); ynG.add(o.userData.str); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; ynObjs.push(f); const p = flyPos(h.next.q, h.next.r); o.userData.kite.position.set(p.x, p.y + 4.0, p.z); }
    f.next = h.next; }
  for(const D of (ev && ev.dives) || []){ const f = ynObjs.find(f => f.q === D.q && f.r === D.r); if(!f) continue; f.dive = 0; f.spot = D.spot; f.side = D.side; } }
const ynZoneM = new THREE.MeshBasicMaterial({ color: 0x2a7aff, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ynHitM = new THREE.MeshBasicMaterial({ color: 0x0a3ac8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setYeonAim(list){ if(!ynAimG.parent) E.scene.add(ynAimG); ynAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), ynZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); ynAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), ynHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); ynAimG.add(r); } } }
function updateYeons(t){ for(const f of ynObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.q); const k = u.kite;
    if(f.dive !== undefined && f.spot){ f.dive += 1 / 45; const sp = flyPos(f.spot.q, f.spot.r); const ph = f.dive < 0.4 ? f.dive / 0.4 : f.dive < 0.55 ? 1 : 1 - (f.dive - 0.55) / 0.45; const y = sp.y + 4.0 - ph * 3.3; _ynV.set(sp.x, y, sp.z); k.position.lerp(_ynV, 0.25); u.reel.rotation.x += 0.4;
      if(f.dive >= 0.4 && !f.burst){ f.burst = true; for(let i = 0; i < 18; i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), ynM([0xd83a3a, 0xf8c03a, 0x3a9a5a, 0x3a7ad8][i % 4])); b.position.set(sp.x, sp.y + 0.8, sp.z); const a = i / 18 * 6.28; b.userData = { vx: Math.cos(a) * 0.05, vz: Math.sin(a) * 0.05, vy: 0.07 + Math.random() * 0.04, y0: sp.y, spin: Math.random() * 0.3 }; ynG.add(b); ynBits.push(b); } }
      if(f.dive >= 1){ f.dive = undefined; f.burst = false; } }
    else if(f.next){ const p = flyPos(f.next.q, f.next.r); _ynV.set(p.x + Math.sin(t * 0.9 + f.q) * 0.25, p.y + 4.0 + Math.sin(t * 1.3 + f.r) * 0.15, p.z); k.position.lerp(_ynV, 0.03); }
    k.rotation.set(-0.35, Math.sin(t * 0.7 + f.q) * 0.25, Math.sin(t * 1.1 + f.r) * 0.18); k.lookAt(E.camera ? E.camera.position : k.position); k.rotation.z += Math.sin(t * 1.1 + f.r) * 0.18;
    const pos = u.str.geometry.attributes.position; pos.setXYZ(0, f.o.position.x, f.o.position.y + 0.62, f.o.position.z); pos.setXYZ(1, k.position.x, k.position.y - 0.6, k.position.z); pos.needsUpdate = true; }
  for(const d of ynBits){ const v = d.userData; v.vy -= 0.005; d.position.x += v.vx; d.position.z += v.vz; d.position.y += v.vy; d.rotation.x += v.spin; d.rotation.y += v.spin; if(d.position.y < v.y0 + 0.05){ ynG.remove(d); v.dead = true; } } ynBits = ynBits.filter(d => !d.userData.dead); }
function ynBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), new THREE.MeshStandardMaterial({ color: 0xcfe4f4, roughness: 0.25, metalness: 0.1 })); ice.rotation.x = -Math.PI / 2; ice.position.set(0, 0.02, -3); o.add(ice);
  for(let i = 0; i < 4; i++){ const hill = new THREE.Mesh(new THREE.SphereGeometry(3 + rand() * 1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), ynM(0xf0f4f8)); hill.scale.y = 0.45; hill.position.set(-12 + i * 8, 0, -8 - rand() * 2); o.add(hill); }
  for(let i = 0; i < 3; i++){ const kk = ynKite(); kk.position.set(-6 + i * 6, 4.5 + rand() * 1.5, -6); kk.rotation.z = (rand() - 0.5) * 0.5; kk.scale.setScalar(0.9); o.add(kk); } }
// 동지 팥죽 끓는 부엌: 가마솥(⊗) = 칸 가운데 벽돌 아궁이 위 검은 가마솥+팥죽+김, 미리 보기 = 아군이 지키는 솥의 2칸 범위(팥색)+맞을 적 고리, 뿌릴 때 팥죽 방울이 사방으로. 숲 = 장작더미, 바위 = 장독. 판 뒤 초가·굴뚝 연기
const djG = new THREE.Group(); let djObjs = []; let djDrops = []; const djAimG = new THREE.Group();
const _djM = {}; const djM = c => _djM[c] || (_djM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
const djJukM = new THREE.MeshStandardMaterial({ color: 0x8a2a2a, roughness: 0.4, emissive: 0x3a0a0a, emissiveIntensity: 0.4 });
function djWood(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  for(let r = 0; r < 3; r++) for(let i = 0; i < 4 - r; i++){ const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), djM(i % 2 ? 0x8a5a32 : 0x6a4426)); l.rotation.z = Math.PI / 2; l.position.set(0, 0.1 + r * 0.19, (i - (3 - r) / 2) * 0.2); l.castShadow = true; p.add(l); }
  const sn = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.3), djM(0xffffff)); sn.position.y = 0.58; p.add(sn); return p; }
function patObj(){ const o = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.32, 8), djM(0x9a5a3a)); base.position.y = 0.16; base.castShadow = true; o.add(base);
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false })); fire.position.set(0, 0.14, 0.66); o.add(fire);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.45, metalness: 0.5 }); const pot = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 8, 0, Math.PI * 2, Math.PI / 2.4, Math.PI / 1.8), iron); pot.position.y = 0.62; pot.castShadow = true; o.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 18), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 0.76; o.add(rim); const juk = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), djJukM); juk.rotation.x = -Math.PI / 2; juk.position.y = 0.72; o.add(juk);
  for(let i = 0; i < 5; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), djM(0xf8f0e0)); const a = i * 1.3; b.position.set(Math.cos(a) * 0.3, 0.75, Math.sin(a) * 0.3); o.add(b); }
  const steam = []; for(let i = 0; i < 5; i++){ const st = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); st.userData.ph = i / 5; o.add(st); steam.push(st); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xc83a2a, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { steam, ring, juk, stir: 0, fire }; return o; }
export function setPats(list, ev, reset){ if(!djG.parent) E.scene.add(djG); if(reset){ for(const f of djObjs) djG.remove(f.o); djObjs = []; for(const d of djDrops) djG.remove(d); djDrops = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); djObjs = djObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; djG.remove(f.o); return false; });
  for(const [k, h] of want){ if(djObjs.some(f => key(f.q, f.r) === k)) continue; const o = patObj(); o.position.copy(flyPos(h.q, h.r)); djG.add(o); djObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const P of (ev && ev.splashes) || []){ const f = djObjs.find(f => f.q === P.q && f.r === P.r); if(!f) continue; f.o.userData.stir = 1; if(P.side !== 'ally') continue; const c = f.o.position;
    for(let i = 0; i < 26; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.05, 6, 4), djJukM); d.position.set(c.x, c.y + 0.8, c.z); const a = i / 26 * 6.28 + Math.random() * 0.2, sp = 0.05 + Math.random() * 0.04; d.userData = { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 0.08 + Math.random() * 0.04, y0: c.y }; djG.add(d); djDrops.push(d); } } }
const djZoneM = new THREE.MeshBasicMaterial({ color: 0xc83a2a, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const djHitM = new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setPatAim(list){ if(!djAimG.parent) E.scene.add(djAimG); djAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), djZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); djAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), djHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); djAimG.add(r);
      if(f.d >= 0){ const p2 = flyPos(f.q + DIRS[f.d][0], f.r + DIRS[f.d][1]); const ang = Math.atan2(p2.x - p.x, p2.z - p.z); const hold = new THREE.Group(); hold.position.set(p.x + (p2.x - p.x) * 0.72, p.y + 0.14, p.z + (p2.z - p.z) * 0.72); hold.rotation.y = ang; const ch = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.72, 3), djHitM); ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); djAimG.add(hold); } } } }
function updatePats(t){ for(const f of djObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.stir = Math.max(0, u.stir - 0.02); u.juk.rotation.z = t * (1 + u.stir * 8);
    u.steam.forEach(st => { const k = (t * 0.4 + st.userData.ph) % 1; st.position.set(Math.sin(t + st.userData.ph * 6) * 0.2, 0.9 + k * 1.6, Math.cos(t * 0.7 + st.userData.ph * 5) * 0.12); st.scale.setScalar(0.7 + k * 1.6 + u.stir * 1.5); st.material.opacity = 0.6 * (1 - k); }); u.fire.scale.y = 0.8 + Math.sin(t * 9 + f.q) * 0.2; u.ring.material.opacity = 0.55 + 0.15 * Math.sin(t * 3 + f.q); }
  for(const d of djDrops){ const v = d.userData; v.vy -= 0.006; d.position.x += v.vx; d.position.z += v.vz; d.position.y += v.vy; if(d.position.y < v.y0 + 0.05){ djG.remove(d); v.dead = true; } } djDrops = djDrops.filter(d => !d.userData.dead); }
function djBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 3; i++){ const h = new THREE.Group(); h.position.set(-8 + i * 7, 0, -4 - (i % 2)); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.6, 2), djM(0xe8dcc8)); wall.position.y = 0.8; h.add(wall);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.8, 1.2, 4, 1), djM(0xc8a868)); roof.scale.set(1.7, 1, 0.95); roof.rotation.y = Math.PI / 4; roof.position.y = 2.1; h.add(roof); const snow = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.7, 0.5, 4, 1), djM(0xffffff)); snow.scale.set(1.7, 1, 0.95); snow.rotation.y = Math.PI / 4; snow.position.y = 2.55; h.add(snow);
    for(let j = 0; j < 2; j++){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); w.position.set(-1 + j * 2, 0.9, 1.01); h.add(w); }
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.2, 6), djM(0x8a6a5a)); ch.position.set(1.6, 2.3, -0.5); h.add(ch); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false })); moon.position.set(4, 6, -7); o.add(moon); }
// 눈 내리는 우체국 언덕: 우체통(✉) = 칸 구석 빨간 둥근 우체통(눈 모자)+고리, 편지 = 하얀 봉투가 맞힐 적들을 차례로 튕겨 날아감, 미리 보기 = 우체통→적→적 빨간 점선. 숲 = 눈 소나무, 바위 = 눈 바위. 판 뒤 우체국·종탑
const poG = new THREE.Group(); let poObjs = []; let poFly = []; let poTrail = []; const poTrailM = [0xffffff, 0xffd0d0].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); const poAimG = new THREE.Group();
const _poM = {}; const poM = c => _poM[c] || (_poM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, flatShading: true }));
function poBox(sc = 1){ const o = new THREE.Group(); o.scale.setScalar(sc); const red = poM(0xd83a3a); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.95, 14), red); body.position.y = 0.48; body.castShadow = true; o.add(body);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), red); top.position.y = 0.95; o.add(top); const snow = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 4, 0, Math.PI * 2, 0, Math.PI / 3), poM(0xffffff)); snow.position.y = 1.0; o.add(snow);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), poM(0x2a2a2a)); slot.position.set(0, 0.75, 0.3); o.add(slot); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.06, 14), poM(0xf0c040)); band.position.y = 0.12; o.add(band); return o; }
function mailObj(){ const o = new THREE.Group(); const box = poBox(1.35); box.position.set(-S * 0.42, 0, -S * 0.36); o.add(box);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.78, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xc81a2a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { box, ring, jolt: 0 }; return o; }
function poEnvelope(){ const e = new THREE.Group(); const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.28), poM(0xfffaf0)); e.add(p); const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.1), poM(0xd83a3a)); st.position.set(0.13, 0.005, -0.07); e.add(st); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.03), poM(0xc8a878)); fl.position.set(0, 0.006, 0.04); fl.rotation.y = 0; e.add(fl); return e; }
export function setMails(list, ev, reset){ if(!poG.parent) E.scene.add(poG); if(reset){ for(const f of poObjs) poG.remove(f.o); poObjs = []; for(const f of poFly) poG.remove(f); poFly = []; for(const f of poTrail) poG.remove(f); poTrail = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); poObjs = poObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; poG.remove(f.o); return false; });
  for(const [k, h] of want){ if(poObjs.some(f => key(f.q, f.r) === k)) continue; const o = mailObj(); o.position.copy(flyPos(h.q, h.r)); poG.add(o); poObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const D of (ev && ev.sends) || []){ const f = poObjs.find(f => f.q === D.q && f.r === D.r); if(f) f.o.userData.jolt = 1; const pts = [flyPos(D.q, D.r), ...D.hops.map(h => flyPos(h.q, h.r))]; const e = poEnvelope(); e.scale.setScalar(D.side === 'ally' ? 2.1 : 1.5); e.position.copy(pts[0]); e.userData = { pts, k: 0 }; poG.add(e); poFly.push(e); } }
const poAimM = new THREE.MeshBasicMaterial({ color: 0xd83a3a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setMailAim(list){ if(!poAimG.parent) E.scene.add(poAimG); poAimG.clear(); for(const a of list || []){ const pts = [flyPos(a.q, a.r), ...a.hops.map(h => flyPos(h.q, h.r))];
    for(let s = 0; s < pts.length - 1; s++){ const p0 = pts[s], p1 = pts[s + 1]; const n = Math.max(3, Math.round(p0.distanceTo(p1) / 0.35)); for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.08), poAimM); d.position.lerpVectors(p0, p1, k); d.position.y += 0.9 + Math.sin(k * Math.PI) * 0.6; poAimG.add(d); } }
    for(const h of a.hops){ const p = flyPos(h.q, h.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), poAimM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); poAimG.add(r); } } }
function updateMails(t){ for(const f of poObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.jolt = Math.max(0, u.jolt - 0.03); u.box.position.y = Math.abs(Math.sin(t * 18)) * 0.15 * u.jolt; u.ring.material.opacity = 0.45 + 0.15 * Math.sin(t * 3 + f.q); }
  for(const e of poFly){ const d = e.userData; d.k += 1 / 22; const seg = Math.min(d.pts.length - 2, Math.floor(d.k)); const k = Math.min(1, d.k - seg); const p0 = d.pts[seg], p1 = d.pts[seg + 1]; e.position.set(p0.x + (p1.x - p0.x) * k, p0.y + 1.0 + (p1.y - p0.y) * k + Math.sin(k * Math.PI) * 0.9, p0.z + (p1.z - p0.z) * k); e.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z); e.rotation.z = Math.sin(t * 12) * 0.3; if(d.k >= d.pts.length - 1){ poG.remove(e); d.dead = true; } else { const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), poTrailM[poTrail.length % 2].clone()); tr.position.copy(e.position); tr.rotation.set(Math.random() * 3, Math.random() * 3, 0); tr.userData.life = 1; poG.add(tr); poTrail.push(tr); } }
  poFly = poFly.filter(e => !e.userData.dead);
  for(const tr of poTrail){ tr.userData.life -= 0.04; tr.material.opacity = Math.max(0, tr.userData.life) * 0.9; tr.position.y -= 0.01; if(tr.userData.life <= 0){ poG.remove(tr); tr.geometry.dispose(); tr.material.dispose(); tr.userData.dead = true; } } poTrail = poTrail.filter(tr => !tr.userData.dead); }
function poBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(8, 2.6, 2), poM(0xe8d8c4)); hall.position.set(-3, 1.3, -4); o.add(hall); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.5, 1.2, 4, 1), poM(0x8a2a2a)); roof.scale.set(3.8, 1, 1); roof.rotation.y = Math.PI / 4; roof.position.set(-3, 3.2, -4); o.add(roof);
  const snowR = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.15, 2.4), poM(0xffffff)); snowR.position.set(-3, 2.68, -4); o.add(snowR); for(let i = 0; i < 5; i++){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false })); w.position.set(-6 + i * 1.5, 1.3, -2.99); o.add(w); }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.5, 1.4), poM(0xe8d8c4)); tower.position.set(2.5, 2.25, -4.2); o.add(tower); const tr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.4, 4), poM(0x8a2a2a)); tr.position.set(2.5, 5.2, -4.2); tr.rotation.y = Math.PI / 4; o.add(tr); const bell = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), poM(0xf0c040)); bell.position.set(2.5, 3.9, -3.45); o.add(bell);
  for(let i = 0; i < 5; i++){ const b = poBox(1.2); b.position.set(-8 + i * 4 + rand(), 0, -1.5); o.add(b); }
  for(let i = 0; i < 10; i++) snowPine(o, -14 + i * 3 + rand(), 0, -6 - rand() * 2, rand); }
// 감나무 마을 까치밥: 감나무(♣) = 칸 구석 감나무(주홍 감)+고리, 찍힌 자리 = 주홍(아군 편)/보라(적 편) 둘레 1칸 표시+가운데 감 아이콘, 떨어질 때 홍시가 나무에서 포물선으로 날아가 철퍼덕. 숲 = 감나무, 바위 = 장독. 판 뒤 기와집·까치
const gjG = new THREE.Group(); let gjObjs = []; let gjFly = []; let gjSplats = []; const gjMarkG = new THREE.Group();
const _gjM = {}; const gjM = c => _gjM[c] || (_gjM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
const gjFruitM = new THREE.MeshStandardMaterial({ color: 0xf07a20, roughness: 0.4, emissive: 0x802a00, emissiveIntensity: 0.35 });
function gjTree(g, x, y, z, rand, sc = 1){ const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(sc * (0.85 + rand() * 0.3)); g.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.0, 6), gjM(0x4a3020)); tr.position.y = 0.5; tr.rotation.z = (rand() - 0.5) * 0.25; tr.castShadow = true; t.add(tr);
  for(let i = 0; i < 4; i++){ const br = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.6, 4), gjM(0x4a3020)); const a = i / 4 * 6.28 + rand(); br.position.set(Math.cos(a) * 0.18, 1.05, Math.sin(a) * 0.18); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); t.add(br); }
  const leaf = [0xc8782a, 0xd89a3a, 0xa86a2a]; for(let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + rand() * 0.1, 0), gjM(leaf[i])); const a = i / 3 * 6.28; b.position.set(Math.cos(a) * 0.25, 1.25 + rand() * 0.15, Math.sin(a) * 0.25); t.add(b); }
  for(let i = 0; i < 7; i++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), gjFruitM); const a = i / 7 * 6.28 + rand(); f.scale.y = 0.8; f.position.set(Math.cos(a) * 0.42, 1.05 + rand() * 0.45, Math.sin(a) * 0.42); t.add(f); } return t; }
function gamObj(){ const o = new THREE.Group(); let v = 7; const rnd = () => (v = (v * 9301 + 49297) % 233280) / 233280; const tree = gjTree(o, -S * 0.4, 0, -S * 0.36, rnd, 1.9);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0xf07a20, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { tree, ring, shake: 0 }; return o; }
const gjAllyM = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), gjFoeM = new THREE.MeshBasicMaterial({ color: 0x8a3ad8, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function gjMarks(marks){ if(!gjMarkG.parent) E.scene.add(gjMarkG); gjMarkG.clear(); const seen = new Set();
  for(const m of marks || []){ const mat = m.side === 'ally' ? gjAllyM : gjFoeM; for(const h of [{ q: m.tq, r: m.tr }, ...neighbors(m.tq, m.tr)]){ const k = key(h.q, h.r) + m.side; if(seen.has(k) || !E.tileY.has(key(h.q, h.r))) continue; seen.add(k); const p = flyPos(h.q, h.r); const d = new THREE.Mesh(new THREE.CircleGeometry(S * 0.88, 6), mat); d.rotation.x = -Math.PI / 2; d.rotation.z = Math.PI / 6; d.position.set(p.x, p.y + 0.04, p.z); gjMarkG.add(d); }
    const p = flyPos(m.tq, m.tr); const f = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), gjFruitM); f.scale.y = 0.8; f.position.set(p.x, p.y + 2.6, p.z); f.userData.bob = 1; gjMarkG.add(f); const st = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 6), new THREE.MeshBasicMaterial({ color: m.side === 'ally' ? 0xff7a1a : 0x8a3ad8, toneMapped: false })); st.rotation.x = Math.PI; st.position.set(p.x, p.y + 2.1, p.z); gjMarkG.add(st); } }
export function setGams(list, marks, ev, reset){ if(!gjG.parent) E.scene.add(gjG); if(reset){ for(const f of gjObjs) gjG.remove(f.o); gjObjs = []; for(const f of gjFly) gjG.remove(f); gjFly = []; for(const f of gjSplats) gjG.remove(f); gjSplats = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); gjObjs = gjObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; gjG.remove(f.o); return false; });
  for(const [k, h] of want){ if(gjObjs.some(f => key(f.q, f.r) === k)) continue; const o = gamObj(); o.position.copy(flyPos(h.q, h.r)); gjG.add(o); gjObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  gjMarks(marks);
  for(const D of (ev && ev.drops) || []){ const f = gjObjs.find(f => f.q === D.q && f.r === D.r); if(f) f.o.userData.shake = 1; const a = flyPos(D.q, D.r), b = flyPos(D.tq, D.tr); const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), gjFruitM); m.position.set(a.x, a.y + 1.6, a.z); m.userData = { a: a.clone(), b: b.clone(), k: 0, tq: D.tq, tr: D.tr }; gjG.add(m); gjFly.push(m); } }
function updateGams(t){ for(const f of gjObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.shake = Math.max(0, u.shake - 0.02); u.tree.rotation.z = Math.sin(t * 20) * 0.08 * u.shake + Math.sin(t * 1.2 + f.q) * 0.02; u.ring.material.opacity = 0.45 + 0.15 * Math.sin(t * 3 + f.q); }
  for(const c of gjMarkG.children) if(c.userData.bob) c.position.y += Math.sin(t * 4) * 0.004;
  for(const m of gjFly){ const d = m.userData; d.k += 1 / 30; const k = Math.min(1, d.k); m.position.set(d.a.x + (d.b.x - d.a.x) * k, d.a.y + 1.6 * (1 - k) + Math.sin(k * Math.PI) * 1.4 + 0.2, d.a.z + (d.b.z - d.a.z) * k); if(d.k >= 1){ gjG.remove(m); d.dead = true; gjSplat(d.b); } }
  for(const sp of gjSplats){ sp.userData.life -= 1 / 600; sp.children.forEach(c => { c.material.opacity = Math.max(0, sp.userData.life) * 0.75; }); if(sp.userData.life <= 0){ gjG.remove(sp); sp.userData.dead = true; } } gjSplats = gjSplats.filter(sp => !sp.userData.dead);
  gjFly = gjFly.filter(m => !m.userData.dead); }
function gjSplat(p){ const o = new THREE.Group(); o.position.set(p.x, p.y + 0.05, p.z); o.userData.life = 1; const mk = (r, x, z) => { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 9), new THREE.MeshBasicMaterial({ color: 0xe85a10, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })); c.rotation.x = -Math.PI / 2; c.position.set(x, 0, z); o.add(c); };
  mk(S * 0.45, 0, 0); for(let i = 0; i < 7; i++){ const a = i / 7 * 6.28 + Math.random() * 0.5, r = S * (0.5 + Math.random() * 0.45); mk(S * (0.08 + Math.random() * 0.1), Math.cos(a) * r, Math.sin(a) * r); } gjG.add(o); gjSplats.push(o); }
function gjBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 4; i++){ const h = new THREE.Group(); h.position.set(-9 + i * 5.5, 0, -3.5 - (i % 2) * 1.2); o.add(h); const wall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 1.8), gjM(0xf0e4cc)); wall.position.y = 0.7; h.add(wall); for(let j = 0; j < 3; j++){ const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.14), gjM(0x6a4a2a)); post.position.set(-1.6 + j * 1.6, 0.7, 0.92); h.add(post); }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.6, 1.0, 4, 1), gjM(0x4a5060)); roof.scale.set(1.6, 1, 0.9); roof.rotation.y = Math.PI / 4; roof.position.y = 1.85; h.add(roof); }
  for(let i = 0; i < 8; i++) gjTree(o, -12 + i * 3.2 + rand(), 0, -1.5 - rand() * 1.5, rand, 1.5); }
// 가을 운동회 운동장: 박 바구니(⊛) = 칸 구석 흰 장대 위 하얀 박+칸 바닥에 오자미 칸 3개(들어간 만큼 청색), 터질 때 박이 두 쪽으로 열리며 꽃가루. 숲 = 노란 은행나무, 바위 = 타이어 더미. 판 뒤 학교·천막·만국기
const sdG = new THREE.Group(); let sdObjs = []; let sdBits = [];
const _sdM = {}; const sdM = c => _sdM[c] || (_sdM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: true }));
function sdGinkgo(g, x, y, z, rand, sc = 1){ const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(sc * (0.8 + rand() * 0.4)); g.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1.0, 6), sdM(0x6a4a2a)); tr.position.y = 0.5; tr.castShadow = true; t.add(tr);
  const cols = [0xf0c030, 0xf8d040, 0xe8b020]; for(let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.12, 0.6, 7), sdM(cols[i])); b.position.y = 0.95 + i * 0.35; b.castShadow = true; t.add(b); } return t; }
function sdTires(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const cols = [0x2a2a2a, 0x3a3a3a]; const paint = [0xe83a3a, 0x2a6ae8, 0xf0c040, 0xffffff];
  for(let i = 0; i < 3; i++){ const t = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.12, 6, 12), sdM(i === 1 ? paint[Math.floor(rand() * 4)] : cols[i % 2])); t.rotation.x = Math.PI / 2; t.position.set((rand() - 0.5) * 0.1, 0.12 + i * 0.22, (rand() - 0.5) * 0.1); t.castShadow = true; p.add(t); } return p; }
const sdPipOff = sdM(0x8a7a60), sdPipOn = new THREE.MeshStandardMaterial({ color: 0x2a6ae8, roughness: 0.6, emissive: 0x1a3a8a, emissiveIntensity: 0.4 });
function bakObj(){ const o = new THREE.Group(); const pole = new THREE.Group(); pole.position.set(-S * 0.45, 0, -S * 0.35); pole.scale.setScalar(1.45); o.add(pole);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.0, 6), sdM(0xf4f4f4)); st.position.y = 1.0; st.castShadow = true; pole.add(st); for(let i = 0; i < 4; i++){ const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 6), sdM(i % 2 ? 0x2a6ae8 : 0xe83a3a)); band.position.y = 0.3 + i * 0.4; pole.add(band); }
  const bak = new THREE.Group(); bak.position.y = 2.2; pole.add(bak); const halves = []; for(const sx of [-1, 1]){ const h = new THREE.Group(); bak.add(h); const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, sx > 0 ? 0 : Math.PI, Math.PI), sdM(0xf4ecd4)); m.castShadow = true; h.add(m); halves.push(h); }
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.02, 4, 18), sdM(0xc8a870)); seam.rotation.y = Math.PI / 2; bak.add(seam); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 5), sdM(0x6a8a3a)); cap.position.y = 0.4; bak.add(cap);
  const pips = []; const plate = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0x3a3226, transparent: true, opacity: 0.45, depthWrite: false })); plate.rotation.x = -Math.PI / 2; plate.position.set(S * 0.2, 0.03, S * 0.25); o.add(plate);
  for(let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), sdPipOff); b.scale.set(1, 0.65, 1); b.position.set(S * 0.2 + (i - 1) * 0.26, 0.09, S * 0.25); o.add(b); pips.push(b); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0x2a6ae8, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { bak, halves, pips, ring, open: 0, n: 0 }; return o; }
export function setBaks(list, ev, reset){ if(!sdG.parent) E.scene.add(sdG); if(reset){ for(const f of sdObjs) sdG.remove(f.o); sdObjs = []; for(const b of sdBits) sdG.remove(b); sdBits = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); sdObjs = sdObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; sdG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = sdObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = bakObj(); o.position.copy(flyPos(h.q, h.r)); sdG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; sdObjs.push(f); } const u = f.o.userData; u.n = h.n; u.pips.forEach((p, i) => { p.material = i < h.n ? sdPipOn : sdPipOff; }); }
  const cols = [0xe83a3a, 0x2a6ae8, 0xf0c040, 0x3aa84a, 0xffffff, 0xff8ac0];
  for(const P of (ev && ev.pops) || []){ const f = sdObjs.find(f => f.q === P.q && f.r === P.r); if(!f) continue; f.o.userData.open = 1; const c = new THREE.Vector3(); f.o.userData.bak.getWorldPosition(c);
    for(let i = 0; i < 40; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, toneMapped: false })); m.position.copy(c); const a = Math.random() * 6.28, sp = 0.03 + Math.random() * 0.05; m.userData = { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 0.05 + Math.random() * 0.06, life: 1, spin: Math.random() * 0.4 }; sdG.add(m); sdBits.push(m); } } }
const sdAimG = new THREE.Group(); const sdZoneM = new THREE.MeshBasicMaterial({ color: 0xffa800, transparent: true, opacity: 0.36, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const sdHitM = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setBakAim(list){ if(!sdAimG.parent) E.scene.add(sdAimG); sdAimG.clear(); const seen = new Set();
  for(const a of list || []){ for(const z of a.zone){ const k = key(z.q, z.r); if(seen.has(k)) continue; seen.add(k); const p = flyPos(z.q, z.r); const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.9, 6), sdZoneM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.035, p.z); sdAimG.add(m); }
    for(const f of a.foes){ const p = flyPos(f.q, f.r); const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.78, 6), sdHitM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.set(p.x, p.y + 0.06, p.z); sdAimG.add(r); } } }
function updateBaks(t){ for(const f of sdObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.open = Math.max(0, u.open - 0.008); const op = Math.min(1, u.open * 3); u.halves[0].rotation.z = op * 1.1; u.halves[1].rotation.z = -op * 1.1; u.bak.rotation.z = Math.sin(t * 2 + f.q) * 0.05 * (1 + u.n); u.ring.material.opacity = 0.4 + 0.15 * u.n + 0.1 * Math.sin(t * 3 + f.r); }
  for(const m of sdBits){ const d = m.userData; d.vy -= 0.003; m.position.x += d.vx; m.position.z += d.vz; m.position.y += d.vy; d.vx *= 0.97; d.vz *= 0.97; if(d.vy < -0.02) d.vy = -0.02; m.rotation.x += d.spin; m.rotation.y += d.spin * 0.6; d.life -= 0.008; if(d.life <= 0){ sdG.remove(m); d.dead = true; } }
  sdBits = sdBits.filter(m => !m.userData.dead); }
function sdBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const school = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 1.6), sdM(0xe8dcc4)); school.position.set(-2, 1.6, -5); o.add(school); for(let i = 0; i < 10; i++) for(let j = 0; j < 2; j++){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), sdM(0x6a9ac8)); w.position.set(-8.2 + i * 1.4, 1.0 + j * 1.3, -4.19); o.add(w); }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), sdM(0xffffff)); clock.position.set(-2, 3.6, -4.15); o.add(clock); const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), sdM(0xe8dcc4)); tower.position.set(-2, 3.6, -4.9); o.add(tower);
  for(const [tx, c] of [[5, 0xe83a3a], [8, 0x2a6ae8]]){ const tent = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.8, 4), sdM(c)); tent.position.set(tx, 2.1, -2); tent.rotation.y = Math.PI / 4; o.add(tent); for(const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 4), sdM(0xd8d8d8)); p.position.set(tx + px, 0.85, -2 + pz); o.add(p); } }
  const cols = [0xe83a3a, 0x2a6ae8, 0xf0c040, 0x3aa84a, 0xffffff]; for(let L = 0; L < 2; L++) for(let i = 0; i < 26; i++){ const f = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), new THREE.MeshStandardMaterial({ color: cols[(i + L) % 5], side: THREE.DoubleSide })); f.position.set(-12 + i * 1.0, 3.2 + L * 0.6 - Math.sin(i / 25 * Math.PI) * 0.6, -1 - L * 2); o.add(f); } }
// 여름밤 수박 원두막: 수박(◒) = 칸 위 줄무늬 큰 수박+덩굴 잎(익으면 연두 고리가 빛남), 쪼개진 수박은 빨간 반쪽 둘+새싹(다시 익는 중). 쪼갤 때 까만 수박씨가 적에게 포물선으로 날아감. 숲 = 옥수수, 바위 = 짚단. 판 뒤 원두막·느티나무·달
const wmG = new THREE.Group(); let wmObjs = []; let wmSeeds = [];
const _wmM = {}; const wmM = c => _wmM[c] || (_wmM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
function wmCorn(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const n = 3 + Math.floor(rand() * 2);
  for(let i = 0; i < n; i++){ const a = i / n * 6.28 + rand(), r = 0.12 + rand() * 0.12, h = 1.0 + rand() * 0.4; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, h, 5), wmM(0x5a8a3a)); st.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); st.castShadow = true; p.add(st);
    for(let j = 0; j < 3; j++){ const lf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.55, 4), wmM(0x6aa04a)); lf.position.set(Math.cos(a) * r, 0.3 + j * 0.25, Math.sin(a) * r); lf.rotation.set(0, j * 2.1 + a, 1.1); p.add(lf); }
    const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.22, 5), wmM(0xe8c84a)); cob.position.set(Math.cos(a) * r + 0.05, h * 0.65, Math.sin(a) * r); cob.rotation.z = 0.4; p.add(cob); } return p; }
function wmMelon(sc){ const o = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.42 * sc, 14, 10), wmM(0x2e9a3e)); b.scale.set(1, 0.82, 1.12); b.position.y = 0.34 * sc; b.castShadow = true; o.add(b);
  for(let i = 0; i < 8; i++){ const s1 = new THREE.Mesh(new THREE.TorusGeometry(0.425 * sc, 0.03 * sc, 4, 16, Math.PI), wmM(0x10501c)); s1.scale.set(1, 0.82, 1.12); s1.position.y = 0.34 * sc; s1.rotation.set(0, i / 8 * Math.PI, 0); o.add(s1); }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 5), wmM(0x4a6a2a)); stem.position.y = 0.7 * sc; stem.rotation.z = 0.5; o.add(stem); return o; }
function wmObj(){ const o = new THREE.Group(); const whole = wmMelon(1.35); o.add(whole);
  for(let i = 0; i < 4; i++){ const lf = new THREE.Mesh(new THREE.CircleGeometry(0.22, 6), wmM(0x4a9a3a)); lf.material.side = THREE.DoubleSide; const a = i * 1.6 + 0.4; lf.position.set(Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62); lf.rotation.set(-Math.PI / 2 + 0.3, 0, a); o.add(lf); }
  const split = new THREE.Group(); o.add(split); const rindM = wmM(0x2e9a3e), fleshM = new THREE.MeshStandardMaterial({ color: 0xff3a50, roughness: 0.5, emissive: 0x801020, emissiveIntensity: 0.35 });
  split.scale.setScalar(1.45); for(const sx of [-1, 1]){ const h = new THREE.Group(); h.position.set(sx * 0.32, 0.02, 0); h.rotation.z = sx * 1.25; split.add(h); const rind = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), rindM); rind.rotation.x = Math.PI; rind.position.y = 0.34; h.add(rind); const fl = new THREE.Mesh(new THREE.CircleGeometry(0.31, 14), fleshM); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.345; h.add(fl);
    for(let j = 0; j < 5; j++){ const sd = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 3), wmM(0x101010)); const a = j * 1.25; sd.position.set(Math.cos(a) * 0.17, 0.355, Math.sin(a) * 0.17); h.add(sd); } }
  const sprout = new THREE.Group(); split.add(sprout); for(let i = 0; i < 2; i++){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), wmM(0x8ad05a)); lf.scale.set(1, 0.35, 0.6); lf.position.set(i ? 0.08 : -0.08, 0.22, 0); lf.rotation.z = i ? -0.5 : 0.5; sprout.add(lf); } const sst = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.2, 4), wmM(0x6aa04a)); sst.position.y = 0.1; sprout.add(sst);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0xa8ff6a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { whole, split, ring, flash: 0, ripe: true }; return o; }
export function setMelons(list, ev, reset){ if(!wmG.parent) E.scene.add(wmG); if(reset){ for(const f of wmObjs) wmG.remove(f.o); wmObjs = []; for(const sd of wmSeeds) wmG.remove(sd); wmSeeds = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); wmObjs = wmObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; wmG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = wmObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = wmObj(); o.position.copy(flyPos(h.q, h.r)); wmG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; wmObjs.push(f); } const u = f.o.userData; u.ripe = !!h.ripe; u.whole.visible = u.ripe; u.split.visible = !u.ripe; }
  for(const H of (ev && ev.harvests) || []){ const f = wmObjs.find(f => f.q === H.q && f.r === H.r); if(f) f.o.userData.flash = 1; const a = flyPos(H.q, H.r);
    for(const t of H.seeds || []){ const b = flyPos(t.q, t.r); for(let i = 0; i < 5; i++){ const sd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), wmM(0x141414)); sd.scale.set(0.7, 0.7, 1.2); sd.position.set(a.x, a.y + 0.6, a.z); sd.userData = { a: a.clone(), b: b.clone(), k: -i * 0.06, j: (Math.random() - 0.5) * 0.4 }; wmG.add(sd); wmSeeds.push(sd); } } } }
const wmAimG = new THREE.Group(); const wmAimM = new THREE.MeshBasicMaterial({ color: 0xff3a50, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const wmSeedAimM = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, toneMapped: false });
export function setMelonAim(list){ if(!wmAimG.parent) E.scene.add(wmAimG); wmAimG.clear(); const rung = new Set(); for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.tq, a.tr); const n = Math.max(4, Math.round(p0.distanceTo(p1) / 0.4));
    for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 4), i % 2 ? wmAimM : wmSeedAimM); d.scale.set(0.8, 0.8, 1.2); d.position.lerpVectors(p0, p1, k); d.position.y += 0.6 + Math.sin(k * Math.PI) * 1.6; wmAimG.add(d); }
    const kk = key(a.tq, a.tr); if(rung.has(kk)) continue; rung.add(kk); const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), wmAimM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p1.x, p1.y + 0.06, p1.z); wmAimG.add(ring); } }
function updateMelons(t){ for(const f of wmObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.flash = Math.max(0, u.flash - 0.02); u.ring.visible = u.ripe || u.flash > 0; u.ring.material.opacity = 0.45 + 0.2 * Math.sin(t * 3 + f.q) + u.flash * 0.4; u.whole.scale.y = 1 + Math.sin(t * 2 + f.r) * 0.02; }
  for(const sd of wmSeeds){ const d = sd.userData; d.k += 1 / 32; const k = Math.max(0, Math.min(1, d.k)); sd.position.set(d.a.x + (d.b.x - d.a.x) * k + d.j * Math.sin(k * Math.PI), d.a.y + 0.6 + (d.b.y - d.a.y + 0.3) * k + Math.sin(k * Math.PI) * 1.6, d.a.z + (d.b.z - d.a.z) * k); sd.rotation.x += 0.3; if(d.k >= 1.05){ wmG.remove(sd); d.dead = true; } }
  wmSeeds = wmSeeds.filter(sd => !sd.userData.dead); }
function wmBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const hut = new THREE.Group(); hut.position.set(-4, 0, -2.5); o.add(hut); for(const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6), wmM(0x6a4a2a)); post.position.set(px, 1.2, pz); hut.add(post); }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), wmM(0x9a7040)); floor.position.y = 1.1; hut.add(floor); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), wmM(0xc8a860)); roof.position.y = 2.9; roof.rotation.y = Math.PI / 4; hut.add(roof);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd070, toneMapped: false })); lamp.position.set(0, 2.15, 0.9); hut.add(lamp);
  const tree = new THREE.Group(); tree.position.set(5, 0, -3); o.add(tree); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.6, 7), wmM(0x4a3a2a)); tr.position.y = 1.3; tree.add(tr); for(let i = 0; i < 6; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 + rand() * 0.5, 1), wmM(0x2a5a2e)); const a = i / 6 * 6.28; b.position.set(i ? Math.cos(a) * 1.2 : 0, i ? 2.8 + rand() * 0.5 : 3.6, i ? Math.sin(a) * 1.0 : 0); tree.add(b); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false })); moon.position.set(1, 6, -6); o.add(moon);
  for(let i = 0; i < 18; i++) wmCorn(o, -14 + i * 1.6 + rand() * 0.5, 0, -5 - rand() * 2, rand); }
// 벚꽃 흩날리는 강둑: 벚나무(✿) = 칸 구석의 큰 분홍 벚나무+고리(아군이 곁을 지키면 빛남), 꽃잎 길 = 칸 위 분홍 꽃잎 깔개(남은 라운드만큼 진하게), 깔릴 때 꽃잎이 줄을 따라 흩날림. 숲 = 벚나무, 바위 = 강돌. 판 뒤 강물과 벚나무 줄
const cbG = new THREE.Group(); let cbObjs = []; let cbCarpet = new Map(); let cbFly = [];
const _cbM = {}; const cbM = c => _cbM[c] || (_cbM[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
function cbTree(g, x, y, z, rand, sc = 1){ const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(sc * (0.8 + rand() * 0.4)); g.add(t); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.95, 6), cbM(0x5a3a2a)); tr.position.y = 0.47; tr.rotation.z = (rand() - 0.5) * 0.2; tr.castShadow = true; t.add(tr);
  const cols = [0xffc8d8, 0xffb0c8, 0xffe0ea, 0xffa8c0]; for(let i = 0; i < 5; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + rand() * 0.14, 1), cbM(cols[Math.floor(rand() * 4)])); const a = i / 5 * 6.28 + rand(); b.position.set(i ? Math.cos(a) * 0.3 : 0, i ? 1.0 + rand() * 0.2 : 1.32, i ? Math.sin(a) * 0.3 : 0); b.castShadow = true; t.add(b); } return t; }
function cbObj(){ const o = new THREE.Group(); let v = 5; const rnd = () => (v = (v * 9301 + 49297) % 233280) / 233280; const tree = cbTree(o, -S * 0.42, 0, -S * 0.38, rnd, 1.35);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0xff7aa8, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { tree, ring, flash: 0 }; return o; }
const cbPetalM = [new THREE.MeshBasicMaterial({ color: 0xff8ab4, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), new THREE.MeshBasicMaterial({ color: 0xffc0d8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })];
function cbCarpetObj(){ const o = new THREE.Group(); const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), new THREE.MeshBasicMaterial({ color: 0xff9ac0, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = 0.03; o.add(fill);
  for(let i = 0; i < 14; i++){ const p = new THREE.Mesh(new THREE.CircleGeometry(0.09, 5), cbPetalM[i % 2]); const a = Math.random() * 6.28, r = Math.random() * S * 0.75; p.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); p.rotation.set(-Math.PI / 2, 0, Math.random() * 6); o.add(p); } o.userData.fill = fill; return o; }
const cbAimG = new THREE.Group(); const cbAimM = new THREE.MeshBasicMaterial({ color: 0xff4a94, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setSakAim(list){ if(!cbAimG.parent) E.scene.add(cbAimG); cbAimG.clear(); for(const a of list || []){ const p0 = flyPos(a.q, a.r);
    for(const h of a.line){ const p = flyPos(h.q, h.r); const ang = Math.atan2(p.x - p0.x, p.z - p0.z); const ch = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.52, 3), cbAimM); ch.rotation.x = Math.PI / 2; const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.12, p.z); hold.rotation.y = ang; hold.add(ch); hold.scale.set(1, 0.3, 1); cbAimG.add(hold); } } }
export function setSakuras(list, petals, ev, reset){ if(!cbG.parent) E.scene.add(cbG); if(reset){ for(const f of cbObjs) cbG.remove(f.o); cbObjs = []; for(const c of cbCarpet.values()) cbG.remove(c); cbCarpet.clear(); for(const f of cbFly) cbG.remove(f); cbFly = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); cbObjs = cbObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; cbG.remove(f.o); return false; });
  for(const [k, h] of want){ if(cbObjs.some(f => key(f.q, f.r) === k)) continue; const o = cbObj(); o.position.copy(flyPos(h.q, h.r)); cbG.add(o); cbObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  const pw = new Map((petals || []).map(p => [key(p.q, p.r), p])); for(const [k, c] of [...cbCarpet]) if(!pw.has(k)){ cbG.remove(c); cbCarpet.delete(k); }
  for(const [k, p] of pw){ let c = cbCarpet.get(k); if(!c){ c = cbCarpetObj(); c.position.copy(flyPos(p.q, p.r)); cbG.add(c); cbCarpet.set(k, c); } c.userData.fill.material.opacity = p.n >= 2 ? 0.4 : 0.2; }
  for(const L of (ev && ev.lays) || []){ const f = cbObjs.find(f => f.q === L.q && f.r === L.r); if(f) f.o.userData.flash = 1; const a = flyPos(L.q, L.r); for(const h of L.line){ const b = flyPos(h.q, h.r); for(let i = 0; i < 6; i++){ const p = new THREE.Mesh(new THREE.CircleGeometry(0.1, 5), cbPetalM[i % 2]); p.position.set(a.x, a.y + 1.4, a.z); p.userData = { a: a.clone(), b: b.clone(), k: -i * 0.05 - Math.random() * 0.1, spin: Math.random() * 0.3 + 0.1 }; cbG.add(p); cbFly.push(p); } } } }
function updateSakuras(t){ for(const f of cbObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } u.flash = Math.max(0, u.flash - 0.02); u.ring.material.opacity = 0.5 + 0.15 * Math.sin(t * 3 + f.q) + u.flash * 0.45; u.tree.rotation.z = Math.sin(t * 1.3 + f.q) * 0.03; }
  for(const p of cbFly){ const d = p.userData; d.k += 1 / 40; const k = Math.max(0, Math.min(1, d.k)); p.position.set(d.a.x + (d.b.x - d.a.x) * k, d.a.y + 1.4 * (1 - k) + 0.1 + Math.sin(k * Math.PI) * 0.6, d.a.z + (d.b.z - d.a.z) * k + Math.sin(t * 5 + d.spin * 20) * 0.1); p.rotation.x += d.spin; p.rotation.y += d.spin * 0.7; if(d.k >= 1.1){ cbG.remove(p); d.dead = true; } }
  cbFly = cbFly.filter(p => !p.userData.dead); }
function cbBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(46, 3.5), new THREE.MeshStandardMaterial({ color: 0x5ab0d8, roughness: 0.2, metalness: 0.2 })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.03, -1.5); o.add(river);
  for(let i = 0; i < 20; i++) cbTree(o, -15 + i * 1.6 + rand() * 0.5, 0, -4 - rand() * 2.5, rand, 1.2); }
// 얼음 낚시 호수: 얼음 구멍(⊚) = 얼음 테두리+검푸른 물+빨강·흰 찌(입질이 오면 까딱까딱)+작은 의자+꽂힌 낚싯대, 입질 표시 물고기 두 마리. 월척이면 물고기가 포물선으로 날아가 철썩. 판 뒤 알록달록 낚시 천막
const fhG = new THREE.Group(); let fhObjs = []; let fhFlights = [];
const fhIceM = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.4, flatShading: true }); const fhWaterM = new THREE.MeshStandardMaterial({ color: 0x0e3a5a, roughness: 0.1, metalness: 0.3, emissive: 0x0a2a4a, emissiveIntensity: 0.4 });
const fhFishM = new THREE.MeshStandardMaterial({ color: 0x5ab0e8, roughness: 0.3, metalness: 0.4, emissive: 0x1a5a8a, emissiveIntensity: 0.4 });
function fhFish(sc = 1){ const f = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), fhFishM); b.scale.set(1.8, 0.8, 0.5); f.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 3), fhFishM); tl.rotation.z = Math.PI / 2; tl.position.x = -0.36; f.add(tl); f.scale.setScalar(sc); return f; }
function fhObj(){ const o = new THREE.Group(); const hole = new THREE.Group(); hole.position.set(S * 0.12, 0, S * 0.1); hole.scale.setScalar(1.35); o.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 16), fhIceM); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.06; hole.add(rim); const wat = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), fhWaterM); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.04; hole.add(wat);
  const bob = new THREE.Group(); bob.position.set(0.1, 0.1, 0); hole.add(bob); const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe83a3a })); bob.add(b1); const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff })); bob.add(b2);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.1, 5), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); rod.position.set(-0.45, 0.45, -0.2); rod.rotation.z = -0.7; hole.add(rod);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xf08a2a })); stool.position.set(-S * 0.55, 0.3, S * 0.3); o.add(stool); for(const dx of [-0.1, 0.1]){ const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0x5a5a62 })); lg.position.set(-S * 0.55 + dx, 0.15, S * 0.3); o.add(lg); }
  const pips = []; const pg = new THREE.Group(); pg.position.set(-S * 0.45, 1.25, -S * 0.42); o.add(pg); const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.5), new THREE.MeshBasicMaterial({ color: 0x14304a, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false })); plate.position.z = -0.05; pg.add(plate); for(let i = 0; i < 2; i++){ const f = fhFish(1.05); f.position.x = (i - 0.5) * 0.58; pg.add(f); f.traverse(m => { if(m.material){ m.material = new THREE.MeshBasicMaterial({ color: 0x5a6a7a, transparent: true, opacity: 0.5, toneMapped: false }); } }); pips.push(f); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0x3aa8e8, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { bob, pips, pg, ring, flash: 0, bite: 0 }; return o; }
const fhAimG = new THREE.Group(); const fhAimM = new THREE.MeshBasicMaterial({ color: 0x2aa8ff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export function setFishAim(list){ if(!fhAimG.parent) E.scene.add(fhAimG); fhAimG.clear(); for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.tq, a.tr); const n = Math.max(4, Math.round(p0.distanceTo(p1) / 0.4));
    for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), fhAimM); d.position.lerpVectors(p0, p1, k); d.position.y += 0.5 + Math.sin(k * Math.PI) * 2.0; fhAimG.add(d); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), fhAimM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p1.x, p1.y + 0.06, p1.z); fhAimG.add(ring); } }
export function setFishes(list, ev, reset){ if(!fhG.parent) E.scene.add(fhG); if(reset){ for(const f of fhObjs) fhG.remove(f.o); fhObjs = []; for(const fl of fhFlights) fhG.remove(fl.m); fhFlights = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); fhObjs = fhObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; fhG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = fhObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = fhObj(); o.position.copy(flyPos(h.q, h.r)); fhG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; fhObjs.push(f); }
    const u = f.o.userData; u.bite = h.bite; u.pips.forEach((pp, i) => pp.traverse(m => { if(m.material){ m.material.color.setHex(i < h.bite ? 0x5ad0ff : 0x5a6a7a); m.material.opacity = i < h.bite ? 1 : 0.5; } })); }
  for(const c of (ev && ev.catches) || []){ const f = fhObjs.find(f => f.q === c.q && f.r === c.r); if(f) f.o.userData.flash = 1; const m = fhFish(1.6); const a = flyPos(c.q, c.r).clone(), b = flyPos(c.tq, c.tr).clone(); m.position.copy(a); fhG.add(m); fhFlights.push({ m, a, b, k: 0 }); } }
function updateFishes(t){ for(const f of fhObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.bob.position.y = 0.1 + (u.bite >= 1 ? Math.max(-0.08, Math.sin(t * 7 + f.q) * 0.06) : Math.sin(t * 1.5 + f.q) * 0.015); u.pg.quaternion.copy(E.camera.quaternion); u.pg.position.y = 1.25 + Math.sin(t * 2 + f.r) * 0.05; u.flash = Math.max(0, u.flash - 0.02); u.ring.material.opacity = (u.bite >= 1 ? 0.6 + 0.25 * Math.sin(t * 5) : 0.5) + u.flash * 0.4; }
  for(const fl of fhFlights){ fl.k += 1 / 30; const k = Math.min(1, fl.k); fl.m.position.set(fl.a.x + (fl.b.x - fl.a.x) * k, fl.a.y + (fl.b.y - fl.a.y) * k + 0.5 + Math.sin(k * Math.PI) * 2.6, fl.a.z + (fl.b.z - fl.a.z) * k); fl.m.rotation.z = -Math.PI * 2 * k; fl.m.rotation.y = Math.atan2(fl.b.x - fl.a.x, fl.b.z - fl.a.z) - Math.PI / 2; if(fl.k >= 1.25){ fhG.remove(fl.m); fl.dead = true; } }
  fhFlights = fhFlights.filter(fl => !fl.dead); }
function fhBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(44, 14), new THREE.MeshStandardMaterial({ color: 0xd6ecf6, roughness: 0.3 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 0.02, -5); o.add(lake);
  const cols = [0xf08a2a, 0x3a8aff, 0xe83a3a, 0x5ac05a, 0xf0c030]; for(let i = 0; i < 8; i++){ const tent = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.3, 4), new THREE.MeshStandardMaterial({ color: cols[i % 5], flatShading: true })); tent.position.set(-14 + i * 4 + rand() * 1.5, 0.65, -2 - rand() * 6); tent.rotation.y = rand() * 1.5; o.add(tent); } }
// 눈썰매 타는 언덕: 썰매 출발대(◢) = 나무 썰매(굽은 날 두 개+널빤지+끈)+동쪽을 가리키는 파란 화살표 고리. 판 뒤 깃발 꽂힌 썰매 언덕과 눈사람
const slG = new THREE.Group(); let slObjs = [];
const slWoodM = new THREE.MeshStandardMaterial({ color: 0xc8402e, roughness: 0.6 }); const slRunM = new THREE.MeshStandardMaterial({ color: 0x4a4e58, roughness: 0.35, metalness: 0.6 }); const slArrowM = new THREE.MeshBasicMaterial({ color: 0x3a8aff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function slObj(){ const o = new THREE.Group(); const sled = new THREE.Group(); sled.position.y = 0.06; o.add(sled);
  for(const sd of [-1, 1]){ const run = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 5, 10, Math.PI / 2), slRunM); run.position.set(0.48, 0.12, sd * 0.24); run.rotation.z = -Math.PI / 2; sled.add(run); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.05), slRunM); bar.position.set(0, 0.02, sd * 0.24); sled.add(bar); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), slRunM); for(const x of [-0.3, 0.3]){ const l = leg.clone(); l.position.set(x, 0.1, sd * 0.24); sled.add(l); } }
  for(let i = 0; i < 4; i++){ const sl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.62), slWoodM); sl.position.set(-0.33 + i * 0.22, 0.19, 0); sled.add(sl); }
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf0d080 })); rope.position.set(0.58, 0.24, 0); rope.rotation.set(Math.PI / 2, 0, Math.PI / 2); sled.add(rope);
  const arrow = new THREE.Group(); arrow.position.y = 0.05; o.add(arrow); for(let i = 0; i < 2; i++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 3), slArrowM); c.rotation.set(0, 0, -Math.PI / 2); c.position.x = S * 0.62 + i * 0.26; const h = new THREE.Group(); h.scale.set(1, 1, 0.35); h.rotation.x = -Math.PI / 2; h.add(c); arrow.add(h); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0x3a8aff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { sled, arrow, ring, flash: 0 }; return o; }
const slAimG = new THREE.Group(); const slAimM = { ally: new THREE.MeshBasicMaterial({ color: 0x2a7aff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), foe: new THREE.MeshBasicMaterial({ color: 0xd83a3a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), none: new THREE.MeshBasicMaterial({ color: 0x6a9ad8, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }) };
export function setSledAim(list){ if(!slAimG.parent) E.scene.add(slAimG); slAimG.clear(); for(const a of list || []){ const m = slAimM[a.who || 'none']; const p0 = flyPos(a.q, a.r);
    for(let k = 1; k <= a.n; k++){ const p = flyPos(a.q + DIRS[a.d][0] * k, a.r + DIRS[a.d][1] * k); const ang = Math.atan2(p.x - p0.x, p.z - p0.z); const ch = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 3), m); ch.rotation.x = Math.PI / 2; const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.1, p.z); hold.rotation.y = ang; hold.add(ch); hold.scale.set(1, 0.3, 1); slAimG.add(hold); }
    if(a.hit){ const p = flyPos(a.hit.q, a.hit.r); const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.76, 6), m); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p.x, p.y + 0.06, p.z); slAimG.add(ring); } } }
export function setSleds(list, ev, reset){ if(!slG.parent) E.scene.add(slG); if(reset){ for(const f of slObjs) slG.remove(f.o); slObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); slObjs = slObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; slG.remove(f.o); return false; });
  for(const [k, h] of want){ if(slObjs.some(f => key(f.q, f.r) === k)) continue; const o = slObj(); const p = flyPos(h.q, h.r); const a = hexPos(h.q, h.r), b = hexPos(h.q + 1, h.r); o.position.copy(p); o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); slG.add(o); slObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  for(const r of (ev && ev.rides) || []){ const f = slObjs.find(f => f.q === r.from.q && f.r === r.from.r); if(f) f.o.userData.flash = 1; } }
function updateSleds(t){ for(const f of slObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.arrow.position.x = ((t * 0.6) % 1) * 0.25; u.flash = Math.max(0, u.flash - 0.02); u.ring.material.opacity = 0.55 + 0.15 * Math.sin(t * 3 + f.q) + u.flash * 0.4; u.sled.position.x = u.flash * 0.3; } }
function slBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 4); g.add(o); const sn = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), sn); hill.scale.set(1.8, 0.45, 0.6); hill.position.z = -4; o.add(hill);
  for(let i = 0; i < 7; i++){ const x = -12 + i * 4 + rand(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0x5a4a3a })); pole.position.set(x, 0.7 + 1.5, -1.5 - rand() * 2); o.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshBasicMaterial({ color: [0xe83a3a, 0x3a8aff, 0xf0c030][i % 3], side: THREE.DoubleSide })); fl.position.set(x + 0.26, 1.25 + 1.5, pole.position.z); o.add(fl); }
  for(let i = 0; i < 4; i++){ const sm = new THREE.Group(); sm.position.set(-9 + i * 6 + rand() * 2, 0, 0.5 - rand()); [[0.45, 0.4], [0.3, 1.0]].forEach(([r, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), sn); b.position.y = y; sm.add(b); }); o.add(sm); } }
// 고추잠자리 단풍 들판: 갈대 횃대(⚘) = 갈대 줄기 셋+부들 이삭, 위에 빨간 고추잠자리가 날갯짓하며 떠 있음. 돌진하면 잠자리가 줄을 따라 쌩 날아갔다 돌아옴. 숲 = 단풍나무, 바위 = 낙엽 쌓인 바위. 판 뒤 단풍 언덕
const dfG = new THREE.Group(); let dfObjs = []; let dfDashes = []; let dfTrail = [];
const dfReedM = new THREE.MeshStandardMaterial({ color: 0xb8a060, roughness: 0.8 }); const dfHeadM = new THREE.MeshStandardMaterial({ color: 0x6a3a22, roughness: 0.9 });
const dfBodyM = new THREE.MeshStandardMaterial({ color: 0xe83a2a, emissive: 0x801a10, emissiveIntensity: 0.5, roughness: 0.4 }); const dfWingM = new THREE.MeshBasicMaterial({ color: 0xf8f4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
function dfFly(){ const f = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.6, 6), dfBodyM); body.rotation.x = Math.PI / 2; f.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), dfBodyM); head.position.z = 0.32; f.add(head);
  const wings = []; for(const sd of [-1, 1]) for(const zz of [0.1, -0.02]){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), dfWingM); w.geometry.translate(0.21, 0, 0); const h = new THREE.Group(); h.position.set(0, 0.03, zz); h.scale.x = sd; h.add(w); w.rotation.x = -Math.PI / 2; f.add(h); wings.push(h); }
  f.userData.wings = wings; f.scale.setScalar(2.3); return f; }
function dfObj(){ const o = new THREE.Group(); const reeds = new THREE.Group(); reeds.position.set(-S * 0.42, 0, -S * 0.38); o.add(reeds);
  for(let i = 0; i < 3; i++){ const h = 1.3 + i * 0.25; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 5), dfReedM); st.position.set((i - 1) * 0.14, h / 2, (i % 2) * 0.1); st.rotation.z = (i - 1) * 0.12; reeds.add(st); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 7), dfHeadM); hd.position.set((i - 1) * 0.14 + (i - 1) * 0.12 * h * -0.5, h - 0.05, (i % 2) * 0.1); reeds.add(hd); }
  const fly = dfFly(); fly.position.set(-S * 0.42, 2.0, -S * 0.38); o.add(fly);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0xe8503a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { fly, ring, flash: 0, home: fly.position.clone() }; return o; }
export function setDrags(list, ev, reset){ if(!dfG.parent) E.scene.add(dfG); if(reset){ for(const f of dfObjs) dfG.remove(f.o); dfObjs = []; dfDashes = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); dfObjs = dfObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; dfG.remove(f.o); return false; });
  for(const [k, h] of want){ if(dfObjs.some(f => key(f.q, f.r) === k)) continue; const o = dfObj(); o.position.copy(flyPos(h.q, h.r)); dfG.add(o); dfObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); } }
const dfAimG = new THREE.Group(); const dfAimM = { true: new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), false: new THREE.MeshBasicMaterial({ color: 0xb01a3a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }) };
export function setDragAim(list){ if(!dfAimG.parent) E.scene.add(dfAimG); dfAimG.clear(); for(const a of list || []){ const m = dfAimM[!!a.ally]; const p0 = flyPos(a.q, a.r);
    for(let k = 1; k <= a.len; k++){ const p = flyPos(a.q + DIRS[a.d][0] * k, a.r + DIRS[a.d][1] * k); const ang = Math.atan2(p.x - p0.x, p.z - p0.z);
      const ch = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 3), m); ch.rotation.set(Math.PI / 2, 0, 0); const hold = new THREE.Group(); hold.position.set(p.x, p.y + 0.14, p.z); hold.rotation.y = ang; ch.rotation.x = Math.PI / 2; hold.add(ch); hold.scale.set(1, 0.35, 1); dfAimG.add(hold); }
    for(const h of a.hits){ const p = flyPos(h.q, h.r); const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.74, 6), m); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p.x, p.y + 0.06, p.z); dfAimG.add(ring); } } }
export function dragDashFx(dash){ const f = dfObjs.find(f => f.q === dash.q && f.r === dash.r); if(!f) return; const ex = dash.q + DIRS[dash.d][0] * dash.len, er = dash.r + DIRS[dash.d][1] * dash.len; const to = flyPos(ex, er).clone(); to.y += 1.0; to.sub(f.o.position);
  f.o.userData.flash = 1; dfDashes.push({ f, to, k: 0 }); }
function updateDrags(t){ for(const f of dfObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    for(const w of u.fly.userData.wings) w.rotation.z = Math.sin(t * 40 + w.position.z * 20) * 0.5; u.flash = Math.max(0, u.flash - 0.02); u.ring.material.opacity = 0.55 + 0.2 * Math.sin(t * 3 + f.q) + u.flash * 0.4;
    if(!dfDashes.some(d => d.f === f)){ u.fly.position.set(u.home.x + Math.sin(t * 1.3 + f.r) * 0.2, u.home.y + Math.sin(t * 2.1 + f.q) * 0.12, u.home.z + Math.cos(t * 1.1 + f.q) * 0.2); u.fly.rotation.y = t * 0.6 + f.q; } }
  for(const d of dfDashes){ d.k += 1 / 36; const u = d.f.o.userData; if(Math.floor(d.k * 36) % 2 === 0){ const tr = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); tr.position.copy(u.fly.position).add(d.f.o.position); tr.userData.life = 24; dfG.add(tr); dfTrail.push(tr); } const go = d.k < 0.5 ? d.k * 2 : 2 - d.k * 2; const e = go * go * (3 - 2 * go); u.fly.position.set(u.home.x + (d.to.x - u.home.x) * e, u.home.y + (d.to.y - u.home.y) * e, u.home.z + (d.to.z - u.home.z) * e); u.fly.rotation.y = Math.atan2(d.to.x - u.home.x, d.to.z - u.home.z) + (d.k < 0.5 ? 0 : Math.PI); }
  dfDashes = dfDashes.filter(d => d.k < 1);
  for(const tr of dfTrail){ tr.userData.life--; tr.material.opacity = 0.8 * tr.userData.life / 24; tr.scale.setScalar(tr.userData.life / 24); if(tr.userData.life <= 0){ dfG.remove(tr); tr.userData.dead = true; } } dfTrail = dfTrail.filter(tr => !tr.userData.dead); }
function dfRock(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0x8a7e72, roughness: 0.9, flatShading: true })); rk.scale.set(1.1, 0.8, 1); rk.position.y = 0.45; rk.castShadow = true; p.add(rk);
  const cols = [0xd8503a, 0xe8843a, 0xf0b84a]; for(let i = 0; i < 9; i++){ const lf = new THREE.Mesh(new THREE.CircleGeometry(0.12, 5), new THREE.MeshStandardMaterial({ color: cols[i % 3], side: THREE.DoubleSide, flatShading: true })); const a = rand() * 6.28, r = 0.5 + rand() * 0.3; lf.position.set(Math.cos(a) * r, 0.05 + rand() * 0.04, Math.sin(a) * r); lf.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.4, 0, rand() * 6); p.add(lf); } }
function dfBack(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o);
  for(let i = 0; i < 22; i++) mapleTree(o, -15 + i * 1.4 + rand() * 0.6, 0, -rand() * 3.5, rand); }
// 계단식 녹차 밭: 차나무(♧) = 칸 가장자리를 두른 작은 차 덤불 다섯+찻잎 표시 세 장(딴 만큼 밝게), 햇차를 우리면 김이 솟아요. 숲 = 둥근 차 이랑, 바위 = 돌 축대+위 이랑. 판 뒤 층층 차밭 언덕
const tfG = new THREE.Group(); let tfObjs = []; let tfSteam = [];
const tfLeafM = new THREE.MeshStandardMaterial({ color: 0x3a8a34, roughness: 0.75, flatShading: true }); const tfLeafM2 = new THREE.MeshStandardMaterial({ color: 0x5aa83e, roughness: 0.75, flatShading: true });
const tfSoilM = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.95 }); const tfStoneM = new THREE.MeshStandardMaterial({ color: 0x9a8e7a, roughness: 0.9, flatShading: true });
const tfSteamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
function tfBush(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = Math.PI / 6 + (rand() < 0.5 ? 0 : Math.PI / 3); g.add(p);
  for(let i = -1; i <= 1; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 6), i === 0 ? tfLeafM2 : tfLeafM); b.scale.set(1, 0.72, 0.85); b.position.set(i * 0.5, 0.3, (rand() - 0.5) * 0.1); b.castShadow = true; p.add(b);
    const tp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 5), tfLeafM2); tp.scale.set(1, 0.6, 1); tp.position.set(i * 0.5 + 0.08, 0.58, 0.05); p.add(tp); }
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.7), tfSoilM); soil.position.y = 0.04; p.add(soil); }
function tfWall(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  for(let row = 0; row < 3; row++) for(let i = 0; i < 4; i++){ const w = 0.36 + rand() * 0.12; const st = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, 0.5), tfStoneM); st.position.set(-0.62 + i * 0.42 + (row % 2) * 0.2, 0.13 + row * 0.27, (rand() - 0.5) * 0.08); st.rotation.y = (rand() - 0.5) * 0.15; st.castShadow = true; p.add(st); }
  const top = new THREE.Group(); top.position.y = 0.8; p.add(top); tfBush(top, 0, 0, 0, rand); }
function teaObj(){ const o = new THREE.Group(); const bushes = [];
  for(let i = 0; i < 5; i++){ const a = Math.PI * 0.62 + i / 5 * Math.PI * 1.55; const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 7), i % 2 ? tfLeafM2 : tfLeafM); b.scale.set(1, 0.95, 1); b.position.set(Math.cos(a) * S * 0.64, 0.3, Math.sin(a) * S * 0.64); b.castShadow = true; o.add(b); bushes.push(b);
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({ color: 0xc8f080, emissive: 0x6aa83a, emissiveIntensity: 0.4 })); bud.position.set(b.position.x, 0.62, b.position.z); bud.scale.setScalar(1.4); o.add(bud); }
  const pips = []; const pg = new THREE.Group(); pg.position.set(-S * 0.5, 1.15, -S * 0.42); o.add(pg); const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.42), new THREE.MeshBasicMaterial({ color: 0x24401c, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false })); plate.position.z = -0.01; pg.add(plate);
  for(let i = 0; i < 3; i++){ const m = new THREE.MeshBasicMaterial({ color: 0x5a6a50, transparent: true, opacity: 0.45, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }); const lf = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), m); lf.scale.set(0.62, 1, 1); lf.position.x = (i - 1) * 0.3; lf.rotation.z = (i - 1) * -0.35; pg.add(lf); pips.push(lf); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.82, S * 0.94, 6), new THREE.MeshBasicMaterial({ color: 0x5ac03a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), new THREE.MeshBasicMaterial({ color: 0xa8f040, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = 0.035; o.add(fill);
  o.userData = { pips, pg, ring, fill, flash: 0 }; return o; }
export function setTeas(list, ev, reset){ if(!tfG.parent) E.scene.add(tfG); if(reset){ for(const f of tfObjs) tfG.remove(f.o); tfObjs = []; for(const sm of tfSteam) tfG.remove(sm); tfSteam = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); tfObjs = tfObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; tfG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = tfObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = teaObj(); o.position.copy(flyPos(h.q, h.r)); tfG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; tfObjs.push(f); }
    const u = f.o.userData; u.leaf = h.leaf; u.pips.forEach((pp, i) => { const on = i < h.leaf; pp.material.color.setHex(on ? (h.leaf >= 2 ? 0xb8ff50 : 0x8ae04a) : 0x5a6a50); pp.material.opacity = on ? 1 : 0.55; pp.scale.setScalar(on ? 1.15 : 0.9); pp.scale.x *= 0.62; }); u.ring.material.color.setHex(h.leaf >= 2 ? 0xa8f040 : 0x5ac03a); u.fill.material.opacity = [0, 0.1, 0.22, 0.3][h.leaf] || 0; }
  for(const b of (ev && ev.brews) || []){ const f = tfObjs.find(f => f.q === b.q && f.r === b.r); if(!f) continue; f.o.userData.flash = 1; const p = f.o.position;
    for(let i = 0; i < 8; i++){ const sm = new THREE.Mesh(new THREE.SphereGeometry(0.22 + Math.random() * 0.12, 8, 6), tfSteamM.clone()); sm.position.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.5 + i * 0.12, p.z + (Math.random() - 0.5) * 0.6); sm.userData = { life: 70 + i * 6, vy: 0.025 + Math.random() * 0.015, max: 70 + i * 6 }; tfG.add(sm); tfSteam.push(sm); } } }
function updateTeas(t){ for(const f of tfObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.pg.position.y = 1.15 + Math.sin(t * 2 + f.q) * 0.06; u.pg.quaternion.copy(E.camera.quaternion); u.flash = Math.max(0, u.flash - 0.015); u.ring.material.opacity = (u.leaf >= 2 ? 0.55 + 0.3 * Math.sin(t * 5) : 0.5) + u.flash * 0.4; }
  for(const sm of tfSteam){ const d = sm.userData; d.life--; sm.position.y += d.vy; sm.scale.setScalar(1 + (1 - d.life / d.max) * 1.8); sm.material.opacity = 0.6 * (d.life / d.max); if(d.life <= 0){ tfG.remove(sm); d.dead = true; } }
  tfSteam = tfSteam.filter(sm => !sm.userData.dead); }
function tfBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3); g.add(o); let v = 23; const rnd = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  for(let i = 0; i < 5; i++){ const w = 34 - i * 4; const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, 1.6), tfSoilM); tier.position.set(0, 0.35 + i * 0.7, -i * 1.6); o.add(tier);
    for(let k = 0; k < Math.floor(w / 1.7); k++) tfBush(o, -w / 2 + 0.9 + k * 1.7, 0.7 + i * 0.7, -i * 1.6 + 0.3, rnd); } }
// 대숲 바람 소리 길: 대나무(숲 칸 = 성긴 대나무, 바위 칸 = 빽빽한 대나무 덤불, 흔들림), 바람길 줄 칸마다 옅은 바람 줄무늬, 바람 예고 = 줄 위 흰 화살표, 바람이 불면 댓잎이 줄을 따라 휩쓸려 감. 판 뒤 끝없는 대숲
let bamGroveO = null; let bambooSway = []; const gustG = new THREE.Group(); let gustLeaves = [];
const gustArrowM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
const leafM = new THREE.MeshStandardMaterial({ color: 0x8ac858, side: THREE.DoubleSide, roughness: 0.7 });
function bambooStand(g, x, y, z, rand, dense){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const n = dense ? 9 : 4; const green = [0x6a9a4a, 0x7aaa52, 0x5a8a3e];
  for(let i = 0; i < n; i++){ const h = (dense ? 2.4 : 1.8) + rand() * 1.4; const a = rand() * 6.28, r = rand() * (dense ? 0.6 : 0.5); const st = new THREE.Group(); st.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.add(st);
    const m = new THREE.MeshStandardMaterial({ color: green[i % 3], roughness: 0.5 }); const seg = 4; for(let k = 0; k < seg; k++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, h / seg - 0.02, 7), m); c.position.y = (k + 0.5) * h / seg; st.add(c); const nd = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 7), new THREE.MeshStandardMaterial({ color: 0x4a7a32 })); nd.position.y = (k + 1) * h / seg; st.add(nd); }
    for(let k = 0; k < 3; k++){ const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.08), leafM); lf.position.set(Math.cos(k * 2.1) * 0.2, h - 0.2 - k * 0.25, Math.sin(k * 2.1) * 0.2); lf.rotation.set(0.3, k * 2.1, -0.4); st.add(lf); }
    st.userData.ph = rand() * 6; bambooSway.push(st); } }
function laneMarks(g, battle){ const rows = new Set(battle.laneRows ? battle.laneRows() : []); const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false });
  for(const t of battle.tiles.values()){ if(!rows.has(t.row) || t.t === 'rock') continue; const p = flyPos(t.q, t.r); for(const dz of [-0.25, 0, 0.25]){ const st = new THREE.Mesh(new THREE.PlaneGeometry(S * 1.2, 0.05), m); st.rotation.x = -Math.PI / 2; st.position.set(p.x + (dz * 0.6), p.y + 0.04, p.z + dz); g.add(st); } } }
export function setGustWarn(w){ if(!gustG.parent) E.scene.add(gustG); for(const c of [...gustG.children]) if(c.userData.arrow) gustG.remove(c); if(!w || !B_ref.battle) return; const battle = B_ref.battle;
  const rows = new Set(w.rows); const sx = w.d === 0 ? 1 : -1;
  const byRow = new Map(); for(const t of battle.tiles.values()){ if(!rows.has(t.row) || t.t === 'rock') continue; if(!byRow.has(t.row)) byRow.set(t.row, []); byRow.get(t.row).push(t); }
  const pick = []; for(const ts of byRow.values()){ ts.sort((a, b) => (a.q + a.r / 2) - (b.q + b.r / 2)); ts.forEach((t, i) => { if(i % 4 === 1) pick.push(t); }); }
  for(const t of pick){ const p = flyPos(t.q, t.r); const a = new THREE.Group(); a.position.set(p.x, p.y + 0.12, p.z); a.scale.setScalar(1.7); a.userData.arrow = true;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.09), gustArrowM); a.add(bar); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 3), gustArrowM); tip.rotation.set(Math.PI / 2, 0, -Math.PI / 2 * sx); tip.position.x = 0.35 * sx; a.add(tip); gustG.add(a); } }
export function gustLeavesFx(rows, d){ const battle = B_ref.battle; if(!battle) return; const sx = d === 0 ? 1 : -1; const rs = new Set(rows);
  for(const t of battle.tiles.values()){ if(!rs.has(t.row)) continue; const p = flyPos(t.q, t.r); for(let i = 0; i < 2; i++){ const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.07), leafM); lf.position.set(p.x - sx * 2, p.y + 0.5 + Math.random() * 0.9, p.z + (Math.random() - 0.5) * 0.8); lf.userData = { vx: sx * (0.12 + Math.random() * 0.06), life: 50 + Math.random() * 20, spin: Math.random() * 0.4 }; gustG.add(lf); gustLeaves.push(lf); } } }
const B_ref = { battle: null };
function updateGusts(t){ gustArrowM.opacity = 0.5 + 0.35 * Math.sin(t * 5);
  for(const st of bambooSway){ st.rotation.z = Math.sin(t * 1.4 + st.userData.ph) * 0.04; st.rotation.x = Math.cos(t * 1.1 + st.userData.ph) * 0.03; }
  for(const lf of gustLeaves){ lf.position.x += lf.userData.vx; lf.position.y += Math.sin(t * 6 + lf.userData.spin * 10) * 0.01; lf.rotation.x += lf.userData.spin; lf.rotation.y += lf.userData.spin * 0.7; lf.userData.life--; if(lf.userData.life <= 0){ gustG.remove(lf); lf.userData.dead = true; } }
  gustLeaves = gustLeaves.filter(l => !l.userData.dead); }
function groveBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 2.5); g.add(o); bamGroveO = o; let v = 11; const rnd = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  for(let i = 0; i < 16; i++) bambooStand(o, -14 + i * 1.8 + rnd() * 0.6, 0, -rnd() * 3, rnd, 1); }
// 비눗방울 빨래터: 빨래통(칸 구석 나무통+거품, 정적), 비눗방울(무지갯빛 투명 공, 둥실 떠서 칸 사이를 이동, 터지면 커지며 사라짐), 바위 칸 = 빨래 바위(방망이·개킨 빨래). 판 뒤 빨랫줄·개울
const soapG = new THREE.Group(); let soapObjs = []; let lineO = null;
const soapAimG = new THREE.Group(); const soapAimM = new THREE.MeshBasicMaterial({ color: 0xff6ac8, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
export function setSoapAim(list){ if(!soapAimG.parent) E.scene.add(soapAimG); soapAimG.clear(); for(const a of list || []){ const p0 = flyPos(a.q, a.r), p1 = flyPos(a.tq, a.tr); const n = Math.max(3, Math.round(p0.distanceTo(p1) / 0.45));
    for(let i = 1; i < n; i++){ const k = i / n; const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), soapAimM); d.position.lerpVectors(p0, p1, k); d.position.y += 0.9 + Math.sin(k * Math.PI) * 0.35; soapAimG.add(d); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.74, 6), soapAimM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p1.x, p1.y + 0.05, p1.z); soapAimG.add(ring); } }
const soapM = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.55, roughness: 0.02, metalness: 0.3, emissive: 0x5a9ae8, emissiveIntensity: 0.55, depthWrite: false });
function soapObj(){ const o = new THREE.Group(); const b = new THREE.Group(); b.position.y = 0.95; o.add(b); b.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), soapM.clone()));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 6, 32), new THREE.MeshBasicMaterial({ color: 0xff8ad8, transparent: true, opacity: 0.85 })); const rim2 = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 6, 32), new THREE.MeshBasicMaterial({ color: 0x8ae8ff, transparent: true, opacity: 0.8 })); rim2.rotation.x = Math.PI / 2; b.add(rim2); b.add(rim); rim.userData.spin = 1;
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(-0.18, 0.2, 0.28); hl.scale.set(1, 0.6, 0.4); b.add(hl);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: 0x3a5a7a, transparent: true, opacity: 0.18, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; o.add(sh);
  o.scale.setScalar(1.15); o.userData = { b, rim }; return o; }
export function setSoaps(list, ev, reset){ if(!soapG.parent) E.scene.add(soapG); if(reset){ for(const f of soapObjs) soapG.remove(f.o); soapObjs = []; }
  for(const m of (ev && ev.moves) || []){ const f = soapObjs.find(f => f.id === m.id && !f.gone); if(f){ f.from = f.o.position.clone(); f.to = flyPos(m.to.q, m.to.r); f.mk = 0; } }
  for(const p of (ev && ev.pops) || []){ const f = soapObjs.find(f => f.id === p.id && !f.gone); if(f){ if(f.to){ f.o.position.copy(f.to); f.to = null; } f.gone = 1; } }
  const want = new Set((list || []).map(h => h.id)); for(const f of soapObjs) if(!want.has(f.id) && !f.gone) f.gone = 1;
  const born = new Map(((ev && ev.born) || []).map(b => [b.id, b]));
  for(const h of list || []){ if(soapObjs.find(f => f.id === h.id)) continue; const o = soapObj(); o.position.copy(flyPos(h.q, h.r)); soapG.add(o); const f = { id: h.id, o };
    const b = born.get(h.id); if(b && b.tq !== undefined){ f.from = flyPos(b.tq, b.tr); f.to = flyPos(h.q, h.r); f.mk = 0; o.position.copy(f.from); o.scale.setScalar(0.2); f.grow = 0; } else if(!reset){ o.scale.setScalar(0.2); f.grow = 0; } soapObjs.push(f); } }
function updateSoaps(t){ soapAimM.opacity = 0.55 + 0.3 * Math.sin(t * 5); for(const f of soapObjs){ const o = f.o, u = o.userData; u.b.position.y = 0.95 + Math.sin(t * 2 + f.id) * 0.1; u.rim.rotation.x = t * 1.5 + f.id; u.rim.rotation.y = t * 0.9;
    if(f.to){ f.mk = Math.min(1, f.mk + 0.03); o.position.lerpVectors(f.from, f.to, f.mk); o.position.y += Math.sin(f.mk * Math.PI) * 0.4; if(f.mk >= 1) f.to = null; }
    if(f.grow !== undefined){ f.grow = Math.min(1, f.grow + 0.04); o.scale.setScalar(1.15 * (0.2 + 0.8 * f.grow)); if(f.grow >= 1) f.grow = undefined; }
    if(f.gone && !f.to){ f.gone++; o.scale.multiplyScalar(1.07); u.b.children[0].material.opacity *= 0.82; if(f.gone > 14){ soapG.remove(o); f.dead = true; } } }
  soapObjs = soapObjs.filter(f => !f.dead);
  if(lineO) for(const sh of lineO.userData.sheets) sh.rotation.x = Math.sin(t * 2 + sh.userData.ph) * 0.18; }
function tubObj(g, h){ const p = flyPos(h.q, h.r); const o = new THREE.Group(); o.position.set(p.x - S * 0.3, p.y, p.z - S * 0.34); o.scale.setScalar(1.3); g.add(o); const wood = new THREE.MeshStandardMaterial({ color: 0xa87a4a, roughness: 0.85 }); const band = new THREE.MeshStandardMaterial({ color: 0x5a5a62, roughness: 0.5, metalness: 0.4 });
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.4, 14, 1, true), wood); tub.material.side = THREE.DoubleSide; tub.position.y = 0.2; o.add(tub);
  for(const yy of [0.08, 0.32]){ const b = new THREE.Mesh(new THREE.TorusGeometry(0.4 - yy * 0.15, 0.02, 4, 18), band); b.rotation.x = Math.PI / 2; b.position.y = yy; o.add(b); }
  const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (i % 3) * 0.03, 8, 6), fm); f.position.set(Math.cos(a) * 0.24 * (i % 2 ? 1 : 0.5), 0.4 + (i % 3) * 0.04, Math.sin(a) * 0.24 * (i % 2 ? 1 : 0.5)); o.add(f); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.9, 6), new THREE.MeshBasicMaterial({ color: 0x7ac8f0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p.x, p.y + 0.03, p.z); g.add(ring); }
function washRock(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const rk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x9aa098, roughness: 0.9, flatShading: true })); rk.position.y = 0.14; rk.scale.set(1.2, 1, 0.9); p.add(rk);
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.12), new THREE.MeshStandardMaterial({ color: 0xb08a5a })); bat.position.set(0.05, 0.31, 0.15); bat.rotation.y = 0.4; p.add(bat);
  const cl = [0xffffff, 0xa8d8ff, 0xffc8e0][Math.floor(rand() * 3)]; for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : cl, roughness: 0.9 })); c.position.set(-0.2, 0.31 + i * 0.06, -0.12); c.rotation.y = i * 0.15; p.add(c); } }
function laundryBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3.5); g.add(o); lineO = o; const sheets = []; const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 });
  const creek = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.6), new THREE.MeshStandardMaterial({ color: 0x7ac0e0, roughness: 0.1, metalness: 0.1 })); creek.rotation.x = -Math.PI / 2; creek.position.set(0, 0.03, 1.2); o.add(creek);
  const cols = [0xffffff, 0xa8d8ff, 0xffc8e0, 0xfff0a0, 0xc8f0c0];
  for(const [x1, x2, zz] of [[-10, -2, 0], [1, 9, -0.8]]){ for(const px of [x1, x2]){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), wood); pole.position.set(px, 1.6, zz); o.add(pole); }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, x2 - x1, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); rope.rotation.z = Math.PI / 2; rope.position.set((x1 + x2) / 2, 3.0, zz); o.add(rope);
    for(let i = 0; i < 5; i++){ const hold = new THREE.Group(); hold.position.set(x1 + 0.9 + i * (x2 - x1 - 1.8) / 4, 3.0, zz); const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshStandardMaterial({ color: cols[(i + (zz ? 2 : 0)) % cols.length], side: THREE.DoubleSide, roughness: 0.9 })); sh.position.y = -0.65; hold.add(sh); hold.userData.ph = i + zz * 3; o.add(hold); sheets.push(hold); } }
  o.userData = { sheets }; }
// 연꽃 징검다리 연못: 물결 돌(넓적한 돌+퍼지는 물결 고리), 다음 라운드 물결 고리 칸 미리 보기(하늘색), 바위 칸 = 연잎 바위, 숲 = 갈대. 판 뒤 정자·버드나무·연잎 못
const ripG = new THREE.Group(); let ripObjs = []; let pondO = null; const ripWarnG = new THREE.Group();
const ripWarnM = new THREE.MeshBasicMaterial({ color: 0x5ad0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const ripWaveM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
function ripObj(){ const o = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.16, 9), new THREE.MeshStandardMaterial({ color: 0x9aa4a0, roughness: 0.85, flatShading: true })); st.position.y = 0.08; o.add(st);
  const water = new THREE.Mesh(new THREE.CircleGeometry(S * 0.85, 24), new THREE.MeshStandardMaterial({ color: 0x5ab0d0, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.7 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.03; o.add(water);
  const waves = []; for(let i = 0; i < 3; i++){ const w = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 32), ripWaveM.clone()); w.rotation.x = -Math.PI / 2; w.position.y = 0.05; w.userData.ph = i / 3; o.add(w); waves.push(w); }
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12, 0.3, Math.PI * 1.8), new THREE.MeshStandardMaterial({ color: 0x4a9a5a, side: THREE.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.set(0.45, 0.06, 0.3); o.add(pad);
  const lotus = new THREE.Group(); lotus.position.set(0.45, 0.08, 0.3); o.add(lotus); for(let i = 0; i < 6; i++){ const pt = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({ color: 0xffb0d0 })); pt.scale.set(0.6, 1.4, 0.6); const a = i / 6 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.06, 0.08, Math.sin(a) * 0.06); pt.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); lotus.add(pt); }
  o.userData = { waves }; return o; }
export function setRipples(list, ev, reset){ if(!ripG.parent) E.scene.add(ripG); if(reset){ for(const f of ripObjs) ripG.remove(f.o); ripObjs = []; }
  const want = new Map((list || []).map(h => [h.q + ',' + h.r, h]));
  for(const [k, h] of want){ if(ripObjs.find(f => f.k === k)) continue; const o = ripObj(); o.position.copy(flyPos(h.q, h.r)); ripG.add(o); const f = { k, o }; if(!reset){ f.pop = 0; o.scale.setScalar(0.2); } ripObjs.push(f); }
  for(const g of (ev && ev.rings) || []){ const f = ripObjs.find(f => f.k === g.q + ',' + g.r); if(f) f.burst = { R: g.R, k: 0 }; } }
export function setRippleWarn(rings){ if(!ripWarnG.parent) E.scene.add(ripWarnG); ripWarnG.clear(); const seen = new Set();
  for(const g of rings || []) for(const h of g.hexes){ const k = h.q + ',' + h.r; if(seen.has(k)) continue; seen.add(k); const p = flyPos(h.q, h.r); const m = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.84, 6), ripWarnM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.05, p.z); ripWarnG.add(m); } }
function updateRipples(t){ ripWarnM.opacity = 0.25 + 0.15 * Math.sin(t * 3);
  for(const f of ripObjs){ const o = f.o;
    for(const w of o.userData.waves){ const k = (t * 0.35 + w.userData.ph) % 1; const sc = 0.3 + k * 0.6; w.scale.setScalar(sc); w.material.opacity = 0.6 * (1 - k); }
    if(f.burst){ f.burst.k = Math.min(1, f.burst.k + 0.025); if(!f.bw){ f.bw = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); f.bw.rotation.x = -Math.PI / 2; f.bw.position.y = 0.1; o.add(f.bw); }
      const R = f.burst.R * S * 1.73 * f.burst.k + 0.3; f.bw.scale.setScalar(R / o.scale.x); f.bw.material.opacity = 0.9 * (1 - f.burst.k * 0.7); if(f.burst.k >= 1){ o.remove(f.bw); f.bw = null; f.burst = null; } }
    if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 20); o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; } }
  if(pondO) for(const w of pondO.userData.strands) w.rotation.z = Math.sin(t * 1.2 + w.userData.ph) * 0.08; }
function pondRock(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0x8a9490, roughness: 0.9, flatShading: true })); rk.scale.set(1.2, 0.7, 1); rk.position.y = 0.25; p.add(rk);
  for(let i = 0; i < 3; i++){ const pad = new THREE.Mesh(new THREE.CircleGeometry(0.2 + rand() * 0.08, 12, 0.3, Math.PI * 1.8), new THREE.MeshStandardMaterial({ color: 0x4a9a5a, side: THREE.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.set(Math.cos(i * 2.1) * 0.6, 0.04, Math.sin(i * 2.1) * 0.6); p.add(pad); }
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffb0d0 })); fl.scale.set(1, 0.8, 1); fl.position.set(0.6, 0.1, 0); p.add(fl); }
function reedClump(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const rm = new THREE.MeshStandardMaterial({ color: 0x6a9a4a, roughness: 0.8 }); const cat = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.9 });
  for(let i = 0; i < 14; i++){ const h = 0.8 + rand() * 0.7; const a = rand() * 6.28, r = rand() * 0.55; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, h, 4), rm); st.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); st.rotation.set((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3); p.add(st);
    if(i % 3 === 0){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6), cat); c.position.set(st.position.x, h - 0.05, st.position.z); p.add(c); } } }
function pondBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 4); g.add(o); pondO = o; const strands = [];
  const pond = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshStandardMaterial({ color: 0x5aa8c8, roughness: 0.1, metalness: 0.1 })); pond.rotation.x = -Math.PI / 2; pond.scale.set(2.2, 0.6, 1); pond.position.set(0, 0.02, -1); o.add(pond);
  for(let i = 0; i < 14; i++){ const pad = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12, 0.3, Math.PI * 1.8), new THREE.MeshStandardMaterial({ color: 0x4a9a5a, side: THREE.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.set(-10 + i * 1.5, 0.04, -1 + Math.sin(i * 1.7) * 1.5); o.add(pad); }
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: 0.8 }); const roofM = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.7, flatShading: true });
  const pav = new THREE.Group(); pav.position.set(6, 0, -1.5); o.add(pav); const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 2.6), new THREE.MeshStandardMaterial({ color: 0xd8cbb0 })); base.position.y = 0.15; pav.add(base);
  for(const [px, pz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8), wood); c.position.set(px, 1.2, pz); pav.add(c); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.9, 4), roofM); roof.rotation.y = Math.PI / 4; roof.position.y = 2.5; pav.add(roof);
  for(const [wx, wz] of [[-6, -1.2], [-3, -2.4], [9.5, -0.8]]){ const tr = new THREE.Group(); tr.position.set(wx, 0, wz); o.add(tr); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 2.4, 7), new THREE.MeshStandardMaterial({ color: 0x5a4a3a })); trunk.position.y = 1.2; tr.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8ab858, roughness: 0.9, flatShading: true })); crown.position.y = 2.6; crown.scale.set(1.2, 0.8, 1.2); tr.add(crown);
    for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; const sd = new THREE.Group(); sd.position.set(Math.cos(a) * 1.1, 2.4, Math.sin(a) * 1.1); const ln = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), new THREE.MeshStandardMaterial({ color: 0x9ac868 })); ln.position.y = -0.7; sd.add(ln); sd.userData.ph = i + wx; tr.add(sd); strands.push(sd); } }
  o.userData = { strands }; }
// 팽이 도는 장날 마당: 팽이(원뿔 몸통+색 띠, 빙글빙글 자전·흔들림, 채찍질되면 길을 따라 굴러감), 바위 칸 = 줄무늬 차양 좌판. 판 뒤 만국기 줄·좌판 줄
const topG = new THREE.Group(); let topObjs = []; let buntO = null;
const topAimG = new THREE.Group(); const topAimM = new THREE.MeshBasicMaterial({ color: 0xff6a10, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); const topAimFoeM = new THREE.MeshBasicMaterial({ color: 0xd81a4a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
export function setTopAim(list){ if(!topAimG.parent) E.scene.add(topAimG); topAimG.clear(); for(const a of list || []){ const m = a.ally ? topAimM : topAimFoeM; let prev = flyPos(a.q, a.r); a.path.forEach((h, i) => { const to = flyPos(h.q, h.r); const len = prev.distanceTo(to);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len * 0.7, 0.03, 0.14), m); bar.position.set((prev.x + to.x) / 2, Math.max(prev.y, to.y) + 0.08, (prev.z + to.z) / 2); bar.rotation.y = -Math.atan2(to.z - prev.z, to.x - prev.x); topAimG.add(bar);
    if(i === a.path.length - 1){ const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 3), m); tip.rotation.z = -Math.PI / 2; const hold = new THREE.Group(); hold.add(tip); tip.position.x = len * 0.35; hold.position.copy(bar.position); hold.rotation.y = bar.rotation.y; tip.rotation.x = Math.PI / 2; topAimG.add(hold);
      if(h.hit){ const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.6, S * 0.75, 6), m); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(to.x, to.y + 0.05, to.z); topAimG.add(ring); } } prev = to; }); } }
const TOP_COL = [[0xd83a3a, 0xf8e070], [0x3a6ad8, 0xf8f0e0], [0x3a9a5a, 0xf0a030], [0xe8a030, 0x8a3ab8]];
function topObj(q, r){ const c = TOP_COL[Math.abs(q * 5 + r * 3) % TOP_COL.length]; const o = new THREE.Group(); const sp = new THREE.Group(); o.add(sp);
  const pts = [[0, 0], [0.05, 0.04], [0.3, 0.32], [0.42, 0.5], [0.4, 0.58], [0.12, 0.64], [0.06, 0.66]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.MeshStandardMaterial({ color: c[0], roughness: 0.35, side: THREE.DoubleSide }); sp.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 16), m));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 24), new THREE.MeshStandardMaterial({ color: c[1], roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = 0.52; sp.add(band);
  for(let i = 0; i < 4; i++){ const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.36), new THREE.MeshStandardMaterial({ color: c[1] })); st.position.y = 0.62; st.rotation.y = i * Math.PI / 4; sp.add(st); }
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); knob.position.y = 0.74; sp.add(knob);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.72, S * 0.86, 6), new THREE.MeshBasicMaterial({ color: 0xf8c040, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.scale.setScalar(1.3); o.userData = { sp, ring, ph: q + r }; return o; }
export function setTops(list, ev, reset){ if(!topG.parent) E.scene.add(topG); if(reset){ for(const f of topObjs) topG.remove(f.o); topObjs = []; }
  for(const sp of (ev && ev.spins) || []){ const fk = sp.from.q + ',' + sp.from.r; const f = topObjs.find(f => f.k === fk && !f.moving); if(!f) continue; f.k = sp.to.q + ',' + sp.to.r; f.moving = true; f.path = [f.o.position.clone(), ...sp.path.map(h => flyPos(h.q, h.r))]; if(sp.hit && !sp.path.length) f.path.push(flyPos(sp.hit.q, sp.hit.r).lerp(f.o.position, 0.6)); f.path.push(flyPos(sp.to.q, sp.to.r)); f.seg = 0; f.k0 = 0; }
  const want = new Map((list || []).map(h => [h.q + ',' + h.r, h]));
  for(const f of topObjs) if(!want.has(f.k)) f.gone = 1;
  for(const [k, h] of want){ if(topObjs.find(f => f.k === k && !f.gone)) continue; const o = topObj(h.q, h.r); o.position.copy(flyPos(h.q, h.r)); topG.add(o); const f = { k, o }; if(!reset){ f.pop = 0; o.scale.setScalar(0.2); } topObjs.push(f); } }
function updateTops(t){ topAimM.opacity = 0.55 + 0.3 * Math.sin(t * 5); topAimFoeM.opacity = 0.55 + 0.3 * Math.sin(t * 5); for(const f of topObjs){ const o = f.o, u = o.userData;
    u.sp.rotation.y = t * (f.moving ? 30 : 9) + u.ph; u.sp.rotation.z = Math.sin(t * 2.2 + u.ph) * 0.08; u.sp.rotation.x = Math.cos(t * 1.7 + u.ph) * 0.06; u.ring.material.opacity = 0.45 + 0.2 * Math.sin(t * 3 + u.ph);
    if(f.moving){ f.k0 += 0.09; while(f.k0 >= 1 && f.seg < f.path.length - 1){ f.k0 -= 1; f.seg++; } if(f.seg >= f.path.length - 1){ o.position.copy(f.path[f.path.length - 1]); f.moving = false; } else o.position.lerpVectors(f.path[f.seg], f.path[f.seg + 1], f.k0); }
    if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 20); o.scale.setScalar(1.3 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; }
    if(f.gone){ f.gone++; o.scale.multiplyScalar(0.85); if(f.gone > 16){ topG.remove(o); f.dead = true; } } }
  topObjs = topObjs.filter(f => !f.dead);
  if(buntO) for(const fl of buntO.userData.flags) fl.rotation.x = Math.sin(t * 3 + fl.userData.ph) * 0.25; }
function marketStall(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 });
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.7), wood); tbl.position.y = 0.5; p.add(tbl);
  for(const [lx, lz] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5), wood); l.position.set(lx, 0.55, lz); p.add(l); }
  const ac = [0xd83a3a, 0x3a6ad8, 0x3a9a5a][Math.floor(rand() * 3)];
  for(let i = 0; i < 5; i++){ const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.85), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf8f4ea : ac, roughness: 0.8 })); st.position.set(-0.44 + i * 0.22, 1.12, 0); st.rotation.x = 0.18; p.add(st); }
  for(let i = 0; i < 4; i++){ const gd = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.1, 8, 6) : new THREE.BoxGeometry(0.16, 0.12, 0.16), new THREE.MeshStandardMaterial({ color: [0xf0a030, 0xd83a3a, 0x9ac858, 0xf8e070][i], roughness: 0.6 })); gd.position.set(-0.3 + i * 0.2, 0.6, (rand() - 0.5) * 0.3); p.add(gd); } }
function marketBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 3.5); g.add(o); buntO = o; const flags = []; const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9 });
  const xs = [-9, -3, 3, 9]; for(const px of xs){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), wood); pole.position.set(px, 2.1, 0); o.add(pole); }
  const cols = [0xd83a3a, 0xf8e070, 0x3a6ad8, 0x3a9a5a, 0xf0a030, 0xffffff];
  for(let s2 = 0; s2 < xs.length - 1; s2++){ const a = xs[s2], b = xs[s2 + 1]; for(let i = 1; i < 10; i++){ const k = i / 10; const fx = a + (b - a) * k; const fy = 4.0 - Math.sin(k * Math.PI) * 0.7;
      const fl = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.18, 0, 0), new THREE.Vector3(0.18, 0, 0), new THREE.Vector3(0, -0.42, 0)]), new THREE.MeshBasicMaterial({ color: cols[(i + s2) % cols.length], side: THREE.DoubleSide })); fl.position.set(fx, fy, 0); fl.userData.ph = i + s2 * 3; o.add(fl); flags.push(fl); } }
  const rnd = (() => { let v = 7; return () => (v = (v * 9301 + 49297) % 233280) / 233280; })();
  for(let i = 0; i < 5; i++){ marketStall(o, -8 + i * 4, 0, -1.6, rnd); }
  o.userData = { flags }; }
// 도자기 가마 마을: 도자기(흙빛 몸통+유약 띠, 가마에서 포물선으로 날아와 놓임, 깨지면 사라짐), 가마(칸 구석 벽돌 돔+불빛 입구+굴뚝), 바위 칸 = 항아리 더미. 판 뒤 기와집·언덕 오름가마·연기
const potG = new THREE.Group(); let potObjs = []; let kilnLights = []; let villO = null;
const POT_COL = [[0xb8643a, 0x3a8a9a], [0xd8c8a8, 0x2a5a9a], [0x8a4a2a, 0xe8c050], [0xc89a6a, 0x5a9a5a]];
function potObj(q, r){ const c = POT_COL[Math.abs(q * 3 + r * 5) % POT_COL.length]; const o = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: c[0], roughness: 0.55 }); m.side = THREE.DoubleSide; const gl = new THREE.MeshStandardMaterial({ color: c[1], roughness: 0.15, metalness: 0.1 });
  const pts = [[0, 0], [0.24, 0.02], [0.38, 0.2], [0.4, 0.42], [0.3, 0.66], [0.17, 0.78], [0.16, 0.88], [0.22, 0.93]].map(([x, y]) => new THREE.Vector2(x, y));
  o.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), m));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 24), gl); band.rotation.x = Math.PI / 2; band.position.y = 0.42; o.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), gl); band2.rotation.x = Math.PI / 2; band2.position.y = 0.66; o.add(band2);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.72, S * 0.86, 6), new THREE.MeshBasicMaterial({ color: 0xe8843a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { ring }; return o; }
function potPlace(q, r){ const p = flyPos(q, r); const { x, z } = hexPos(q, r); return new THREE.Vector3(p.x + S * 0.42, p.y, p.z - S * 0.3); }
export function setPots(list, ev, reset){ if(!potG.parent) E.scene.add(potG); if(reset){ for(const f of potObjs) potG.remove(f.o); potObjs = []; }
  const want = new Map((list || []).map(h => [h.q + ',' + h.r, h])); const born = new Map(((ev && ev.born) || []).map(b => [b.q + ',' + b.r, b]));
  for(const f of potObjs) if(!want.has(f.k) && !f.gone){ f.gone = 1; }
  for(const [k, h] of want){ if(potObjs.find(f => f.k === k && !f.gone)) continue; const o = potObj(h.q, h.r); const to = potPlace(h.q, h.r); o.position.copy(to); potG.add(o); const f = { k, o, to };
    const b = born.get(k); if(b && b.kq !== undefined){ f.from = flyPos(b.kq, b.kr).add(new THREE.Vector3(0, 0.8, 0)); f.fly = 0; o.position.copy(f.from); } else if(!reset){ f.pop = 0; o.scale.setScalar(0.2); } potObjs.push(f); } }
function updatePots(t){ for(const f of potObjs){ const o = f.o;
    if(f.fly !== undefined){ f.fly = Math.min(1, f.fly + 1 / 40); o.position.lerpVectors(f.from, f.to, f.fly); o.position.y += Math.sin(f.fly * Math.PI) * 2.2; o.rotation.y = f.fly * 8; if(f.fly >= 1){ f.fly = undefined; o.position.copy(f.to); o.rotation.y = 0; } }
    else if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 20); o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    if(f.gone){ f.gone += 1; o.scale.multiplyScalar(0.82); o.rotation.z += 0.3; if(f.gone > 18){ potG.remove(o); f.dead = true; } }
    else o.userData.ring.material.opacity = 0.45 + 0.2 * Math.sin(t * 3 + o.position.x); }
  potObjs = potObjs.filter(f => !f.dead);
  for(const l of kilnLights) l.material.emissiveIntensity = 1.1 + 0.4 * Math.sin(t * 5 + l.userData.ph) + 0.2 * Math.sin(t * 13 + l.userData.ph);
  if(villO) for(const p of villO.userData.puffs){ p.userData.k = (p.userData.k + 0.004) % 1; const k = p.userData.k; p.position.set(p.userData.x + k * 0.8, p.userData.y + k * 2.2, p.userData.z); p.scale.setScalar(0.4 + k * 1.2); p.material.opacity = 0.5 * (1 - k); } }
const brickM = new THREE.MeshStandardMaterial({ color: 0xb0623e, roughness: 0.9, flatShading: true });
function kilnObj(g, h){ const p = flyPos(h.q, h.r); const o = new THREE.Group(); o.position.set(p.x - S * 0.28, p.y, p.z - S * 0.32); o.scale.setScalar(1.55); g.add(o);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brickM); dome.scale.set(1, 0.9, 1.2); o.add(dome); for(const yy of [0.12, 0.26]){ const band = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.42 * 0.42 - (yy / 0.9) ** 2) * 1.0, 0.02, 4, 20), new THREE.MeshStandardMaterial({ color: 0xd8b080, roughness: 0.8 })); band.rotation.x = Math.PI / 2; band.scale.set(1, 1.2, 1); band.position.y = yy; o.add(band); }
  const fire = new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a10, emissiveIntensity: 1.2 }); const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12, 0, Math.PI), fire); mouth.position.set(0, 0.01, 0.53); const arch = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd8b080, roughness: 0.8 })); arch.position.set(0, 0.01, 0.52); o.add(arch); o.add(mouth); fire.userData = {}; mouth.userData.ph = h.q + h.r; kilnLights.push(mouth);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 8), brickM); ch.position.set(0, 0.5, -0.3); o.add(ch);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(p.x, p.y + 0.03, p.z); g.add(ring); }
function potStack(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  for(const [dx, dz, sc] of [[0, 0, 1.1], [0.42, 0.2, 0.75], [-0.3, 0.35, 0.65], [0.1, -0.4, 0.8]]){ if(sc < 0.7 && rand() < 0.4) continue; const c = POT_COL[Math.floor(rand() * POT_COL.length)];
    const pts = [[0, 0], [0.22, 0.03], [0.32, 0.22], [0.3, 0.45], [0.18, 0.6], [0.2, 0.66]].map(([a, b]) => new THREE.Vector2(a * sc, b * sc));
    const m = new THREE.MeshStandardMaterial({ color: c[0], roughness: 0.6, side: THREE.DoubleSide }); const j = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), m); j.position.set(dx, 0, dz); p.add(j);
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.31 * sc, 0.02, 5, 16), new THREE.MeshStandardMaterial({ color: c[1], roughness: 0.2 })); b.rotation.x = Math.PI / 2; b.position.set(dx, 0.3 * sc, dz); p.add(b); } }
function potteryBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 4.5); g.add(o); villO = o; const puffs = [];
  const wall = new THREE.MeshStandardMaterial({ color: 0xf2e6d0, roughness: 0.9 }); const roofM = new THREE.MeshStandardMaterial({ color: 0x3a3a44, roughness: 0.7, flatShading: true }); const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.9 });
  for(const [hx, hz, sc] of [[-7, 0, 1], [-4, -1.2, 0.85], [5, -0.6, 0.9]]){ const h = new THREE.Group(); h.position.set(hx, 0, hz); h.scale.setScalar(sc); o.add(h);
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.6), wall); w.position.y = 0.65; h.add(w); for(const px of [-1.25, 0, 1.25]){ const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.12), wood); post.position.set(px, 0.65, 0.81); h.add(post); }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.9, 1.0, 4, 1), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1.25, 1, 0.75); roof.position.y = 1.75; h.add(roof);
    for(const sd of [-1, 1]){ const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 5), roofM); tip.position.set(sd * 1.7, 1.35, 0); tip.rotation.z = -sd * 1.1; h.add(tip); } }
  const hill = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8aa860, roughness: 1, flatShading: true })); hill.scale.set(1.4, 0.55, 0.8); hill.position.set(1, -0.2, -3); o.add(hill);
  for(let i = 0; i < 5; i++){ const seg = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), brickM); seg.scale.set(1, 0.8, 0.9); seg.position.set(-1.6 + i * 0.95, 0.3 + i * 0.32, -1.8 - i * 0.12); o.add(seg);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a10, emissiveIntensity: 1.2 })); f.position.set(seg.position.x, seg.position.y, seg.position.z + 0.55); f.userData.ph = i; o.add(f); kilnLights.push(f); }
  const smokeM = () => new THREE.MeshBasicMaterial({ color: 0xe8e0d8, transparent: true, opacity: 0.4, depthWrite: false });
  for(let i = 0; i < 6; i++){ const pf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), smokeM()); pf.userData = { x: 2.6, y: 1.9, z: -2.4, k: i / 6 }; o.add(pf); puffs.push(pf); }
  o.userData = { puffs }; }
// 구름 양털 목장: 구름 양(몽글한 흰 털+검은 얼굴·다리, 칸 사이를 통통 뛰어 이동), 우리(나무 울타리 칸), 바위 칸 = 건초 더미, 숲 = 기본 나무(구름 덤불은 양과 헷갈려서 뺌). 판 뒤 빨간 헛간·돌아가는 풍차
const sheepG = new THREE.Group(); let sheepObjs = []; let farmO = null;
const woolM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }); const sheepFace = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 });
function sheepObj(){ const o = new THREE.Group(); const b = new THREE.Group(); b.position.y = 0.55; o.add(b);
  for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const w = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), woolM); w.position.set(Math.cos(a) * 0.3, (i % 3) * 0.08, Math.sin(a) * 0.22); b.add(w); }
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), woolM); top.position.y = 0.15; b.add(top);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), sheepFace); head.scale.set(1, 1.1, 0.9); head.position.set(0.48, 0.12, 0); b.add(head);
  for(const sd of [-1, 1]){ const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), sheepFace); ear.scale.set(0.6, 0.6, 1.6); ear.position.set(0.46, 0.2, sd * 0.17); b.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); eye.position.set(0.6, 0.16, sd * 0.07); b.add(eye); }
  const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), woolM); tuft.position.set(0.48, 0.3, 0); b.add(tuft);
  const legs = []; for(const [lx, lz] of [[0.2, 0.14], [0.2, -0.14], [-0.2, 0.14], [-0.2, -0.14]]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.38, 6), sheepFace); l.position.set(lx, 0.19, lz); o.add(l); legs.push(l); }
  o.scale.setScalar(1.25); o.userData = { b, legs, hop: 0, from: null, to: null, pen: 0 }; return o; }
export function setSheep(list, ev, reset){ if(!sheepG.parent) E.scene.add(sheepG); if(reset){ for(const f of sheepObjs) sheepG.remove(f.o); sheepObjs = []; }
  const want = new Map((list || []).map(h => [h.id, h])); const penned = new Set(((ev && ev.pens) || []).map(p => p.id));
  for(const f of sheepObjs){ if(!want.has(f.id) && !f.o.userData.pen){ if(penned.has(f.id)){ const pp = ev.pens.find(p => p.id === f.id); f.o.userData.to = flyPos(pp.q, pp.r); f.o.userData.from = f.o.position.clone(); f.o.userData.hop = 1; } f.o.userData.pen = 1; } }
  for(const [id, h] of want){ let f = sheepObjs.find(f => f.id === id); if(!f || f.o.userData.pen){ if(f){ sheepG.remove(f.o); sheepObjs = sheepObjs.filter(x => x !== f); } const o = sheepObj(); o.position.copy(flyPos(h.q, h.r)); o.rotation.y = Math.PI; sheepG.add(o); f = { id, o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; sheepObjs.push(f); continue; }
    if(f.q !== h.q || f.r !== h.r){ const u = f.o.userData; u.from = f.o.position.clone(); u.to = flyPos(h.q, h.r); u.hop = 1; f.o.rotation.y = -Math.atan2(u.to.z - u.from.z, u.to.x - u.from.x); f.q = h.q; f.r = h.r; } } }
const sheepAimG = new THREE.Group(); const aimM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); const aimPenM = new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
export function setSheepAim(list){ if(!sheepAimG.parent) E.scene.add(sheepAimG); sheepAimG.clear(); for(const a of list || []){ let prev = flyPos(a.q, a.r); a.path.forEach((h, i) => { const to = flyPos(h.q, h.r); const len = prev.distanceTo(to); const m = h.pen ? aimPenM : aimM;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len * 0.7, 0.03, 0.12), m); bar.position.set((prev.x + to.x) / 2, Math.max(prev.y, to.y) + 0.08, (prev.z + to.z) / 2); bar.rotation.y = -Math.atan2(to.z - prev.z, to.x - prev.x); sheepAimG.add(bar);
    if(i === a.path.length - 1){ const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 3), m); tip.rotation.z = -Math.PI / 2; const hold = new THREE.Group(); hold.add(tip); tip.position.x = len * 0.35; hold.position.copy(bar.position); hold.rotation.y = bar.rotation.y; tip.rotation.x = Math.PI / 2; sheepAimG.add(hold);
      const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.55, S * 0.68, 6), m); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(to.x, to.y + 0.05, to.z); sheepAimG.add(ring); } prev = to; }); } }
function updateSheep(t){ aimM.opacity = 0.55 + 0.3 * Math.sin(t * 4); aimPenM.opacity = 0.6 + 0.3 * Math.sin(t * 6); for(const f of sheepObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(1.25 * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; }
    if(u.hop > 0){ u.hop = Math.max(0, u.hop - 0.035); const k = 1 - u.hop; f.o.position.lerpVectors(u.from, u.to, k); f.o.position.y += Math.sin(k * Math.PI) * 0.6; for(const l of u.legs) l.rotation.x = Math.sin(k * 20) * 0.5; }
    else { u.b.position.y = 0.55 + Math.abs(Math.sin(t * 2 + f.id)) * 0.04; u.b.rotation.z = Math.sin(t * 1.3 + f.id) * 0.05; if(u.pen){ f.o.scale.multiplyScalar(0.94); if(f.o.scale.x < 0.05){ sheepG.remove(f.o); f.dead = true; } } } }
  sheepObjs = sheepObjs.filter(f => !f.dead);
  if(farmO){ farmO.userData.blades.rotation.z = t * 0.8; } }
function penFence(g, h){ const p = flyPos(h.q, h.r); const o = new THREE.Group(); o.position.copy(p); g.add(o); const wood = new THREE.MeshStandardMaterial({ color: 0xa87a4a, roughness: 0.85 });
  const corners = []; for(let i = 0; i < 6; i++){ const a = Math.PI / 6 + i * Math.PI / 3; corners.push([Math.cos(a) * S * 0.88, Math.sin(a) * S * 0.88]); }
  for(let i = 0; i < 6; i++){ const [x1, z1] = corners[i], [x2, z2] = corners[(i + 1) % 6]; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 6), wood); post.position.set(x1, 0.3, z1); o.add(post);
    const len = Math.hypot(x2 - x1, z2 - z1); for(const yy of [0.22, 0.45]){ const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.04), wood); rail.position.set((x1 + x2) / 2, yy, (z1 + z2) / 2); rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1); o.add(rail); } }
  const hay = new THREE.Mesh(new THREE.CircleGeometry(S * 0.8, 6), new THREE.MeshStandardMaterial({ color: 0xe8d088, roughness: 1 })); hay.rotation.x = -Math.PI / 2; hay.rotation.z = Math.PI / 6; hay.position.y = 0.03; o.add(hay); }
function hayBale(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const hm = new THREE.MeshStandardMaterial({ color: 0xe0c070, roughness: 1, flatShading: true });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.6, 14), hm); b.rotation.z = Math.PI / 2; b.position.y = 0.42; p.add(b);
  for(const sd of [-1, 1]){ const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 14), new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 1 })); face.position.set(sd * 0.305, 0.42, 0); face.rotation.y = sd * Math.PI / 2; p.add(face); }
  if(rand() < 0.5){ const b2 = b.clone(); b2.position.set(0.1, 0.42, 0.75); p.add(b2); } }
function farmBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, minZ - 4); g.add(o); farmO = o;
  const red = new THREE.MeshStandardMaterial({ color: 0xc8443a, roughness: 0.8 }); const white = new THREE.MeshStandardMaterial({ color: 0xf8f4ea, roughness: 0.8 });
  const barn = new THREE.Group(); barn.position.set(-6, 0, 0); o.add(barn); const bw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.4), red); bw.position.y = 1.1; barn.add(bw);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 2.5, 4, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6a3a2a, flatShading: true })); roof.rotation.set(0, 0, Math.PI / 2); roof.rotation.x = Math.PI / 2; roof.rotation.order = 'XYZ'; roof.position.y = 2.2; roof.scale.set(1, 1, 0.7); barn.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), white); door.position.set(0, 0.7, 1.21); barn.add(door); for(const r of [0.6, -0.6]){ const x = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.02), red); x.rotation.z = r * 1.4; x.position.set(0, 0.7, 1.22); barn.add(x); }
  const mill = new THREE.Group(); mill.position.set(7, 0, -1); o.add(mill); const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 4.2, 10), white); tower.position.y = 2.1; mill.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.9, 10), red); cap.position.y = 4.6; mill.add(cap); const blades = new THREE.Group(); blades.position.set(0, 4.0, 0.75); mill.add(blades);
  for(let i = 0; i < 4; i++){ const bl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 0.04), white); bl.position.y = 1.1; const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; arm.add(bl); blades.add(arm); }
  o.userData = { blades }; }
// 달토끼 떡방아 언덕: 떡방아(나무 절구+하얀 떡+떡메), 보름달 예고 때 금빛 고리가 숨 쉬고 떡메가 들썩, 잔치 때 쿵. 판 뒤 커다란 보름달(떡방아 찧는 토끼 그림자)·별·언덕 실루엣
const mortarG = new THREE.Group(); let mortarObjs = []; let moonO = null; let mortarWarn = false;
const mortarWood = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.8, flatShading: true }); const mochiM = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6, emissive: 0x332a20, emissiveIntensity: 0.3 });
function mortarObj(){ const o = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.75, 14), mortarWood); body.position.y = 0.38; o.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.06, 6, 18), new THREE.MeshStandardMaterial({ color: 0x5a3a20 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.75; o.add(rim);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 6, 18), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); band.rotation.x = Math.PI / 2; band.position.y = 0.3; o.add(band);
  const mochi = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 8), mochiM); mochi.scale.y = 0.45; mochi.position.y = 0.78; o.add(mochi);
  const pest = new THREE.Group(); pest.position.set(0.15, 0.85, 0); o.add(pest); const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0xc8a070 })); handle.position.set(0.55, 0.45, 0); handle.rotation.z = -1.0; pest.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0xb8865a, roughness: 0.7, flatShading: true })); head.rotation.z = Math.PI / 2 - 1.0; head.position.set(0.02, 0.1, 0); pest.add(head);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.92, 6), new THREE.MeshBasicMaterial({ color: 0xffd860, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const zone = new THREE.Mesh(new THREE.CircleGeometry(S * 2.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe890, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); zone.rotation.x = -Math.PI / 2; zone.position.y = 0.03; o.add(zone);
  const inner = new THREE.Group(); inner.scale.setScalar(1.4); for(const c of [body, rim, band, mochi, pest]){ o.remove(c); inner.add(c); } o.add(inner);
  o.userData = { pest, ring, zone, mochi, bonk: 0 }; return o; }
export function setMortars(list, ev, reset){ if(!mortarG.parent) E.scene.add(mortarG); if(reset){ for(const f of mortarObjs) mortarG.remove(f.o); mortarObjs = []; mortarWarn = false; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); mortarObjs = mortarObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; mortarG.remove(f.o); return false; });
  for(const [k, h] of want){ if(mortarObjs.some(f => key(f.q, f.r) === k)) continue; const o = mortarObj(); o.position.copy(flyPos(h.q, h.r)); o.rotation.y = (h.q * 7 + h.r * 3) % 6; mortarG.add(o); mortarObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); }
  if(ev){ mortarWarn = !!ev.warn; for(const h of [...(ev.feasts || []), ...(ev.foeFeasts || [])]){ const f = mortarObjs.find(f => f.q === h.q && f.r === h.r); if(f) f.o.userData.bonk = 1; } } }
function updateMortars(t){ for(const f of mortarObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.bonk = Math.max(0, u.bonk - 0.02); const lift = mortarWarn ? 0.25 + 0.2 * Math.abs(Math.sin(t * 3 + f.q)) : 0; u.pest.rotation.z = lift - (u.bonk > 0.85 ? (u.bonk - 0.85) * 4 : 0); u.mochi.scale.y = 0.45 - u.bonk * 0.15; u.mochi.scale.x = u.mochi.scale.z = 1 + u.bonk * 0.2;
    u.ring.material.opacity = mortarWarn ? 0.6 + 0.3 * Math.sin(t * 5) : 0.4; u.ring.material.color.setHex(mortarWarn ? 0xffe060 : 0xd8b860); u.zone.material.opacity = mortarWarn ? 0.08 + 0.04 * Math.sin(t * 3) : u.bonk * 0.25; }
  if(moonO){ const d = moonO.userData; d.arm.rotation.z = -0.6 + Math.abs(Math.sin(t * 2.2)) * 1.1; d.halo.material.opacity = 0.18 + 0.06 * Math.sin(t * 0.8) + (mortarWarn ? 0.15 : 0); } }
function moonRise(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set(minX + 3, 2.6, minZ - 5); o.scale.setScalar(0.55); g.add(o); moonO = o;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshBasicMaterial({ color: 0xfff4c8, toneMapped: false })); o.add(moon);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })); halo.position.z = -0.1; o.add(halo);
  const sh = new THREE.MeshBasicMaterial({ color: 0xd8c890, toneMapped: false }); const rab = new THREE.Group(); rab.position.set(-0.8, -1.2, 0.05); o.add(rab);
  const bd = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), sh); bd.scale.set(0.8, 1, 1); rab.add(bd); const hd = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), sh); hd.position.set(0.2, 1.1, 0); rab.add(hd);
  for(const sd of [-1, 1]){ const ear = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), sh); ear.scale.set(1, 3.2, 1); ear.position.set(0.15 + sd * 0.18, 1.95, 0); ear.rotation.z = -sd * 0.15; rab.add(ear); }
  const mor = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), sh); mor.position.set(1.9, -0.5, 0); rab.add(mor); const arm = new THREE.Group(); arm.position.set(0.5, 0.5, 0.01); rab.add(arm);
  const stick = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.14), sh); stick.position.x = 0.9; arm.add(stick); const mh = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.6), sh); mh.position.x = 1.8; arm.add(mh);
  const pts = []; for(let i = 0; i < 260; i++) pts.push((Math.random() - 0.5) * 90, Math.random() * 22 - 4, -6 - Math.random() * 6); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); o.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, toneMapped: false })));
  o.userData = { arm, halo }; }
// 모래성 바닷가: 모래성(탑 넷+가운데 성채+깃발: 아군 파랑·적 빨강·주인 없음 흰색), 숲 = 야자수, 바위 = 불가사리 바위. 판 뒤 바다·밀려오는 파도·파라솔·갈매기
const sandG = new THREE.Group(); let sandObjs = []; let seaO = null;
const sandM = new THREE.MeshStandardMaterial({ color: 0xd8ac6a, roughness: 0.95, flatShading: true }); const FLAG_COL = { '1': 0x3a8aff, '-1': 0xff4a4a, '0': 0xf4f4f4 };
function sandObj(){ const o = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.7, S * 0.78, 0.3, 6), sandM); base.rotation.y = Math.PI / 6; base.position.y = 0.15; o.add(base);
  for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + Math.PI / 4; const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.65, 10), sandM); tw.position.set(Math.cos(a) * 0.52, 0.6, Math.sin(a) * 0.52); o.add(tw);
    for(let j = 0; j < 4; j++){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.09), sandM); const b = j / 4 * Math.PI * 2; c.position.set(tw.position.x + Math.cos(b) * 0.17, 0.97, tw.position.z + Math.sin(b) * 0.17); o.add(c); } }
  const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 1.05, 12), sandM); keep.position.y = 0.8; o.add(keep); const roof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.4, 12), sandM); roof.position.y = 1.52; o.add(roof);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a4a })); pole.position.y = 2.0; o.add(pole);
  const fg = new THREE.Group(); fg.position.y = 2.25; o.add(fg); const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.34), new THREE.MeshBasicMaterial({ color: 0xf4f4f4, side: THREE.DoubleSide, toneMapped: false })); flag.position.x = 0.29; fg.add(flag);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.84, S * 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.86, 6), new THREE.MeshBasicMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = 0.035; o.add(fill);
  o.userData = { fg, flag, ring, fill, flash: 0 }; return o; }
export function setSands(list, ev, reset){ if(!sandG.parent) E.scene.add(sandG); if(reset){ for(const f of sandObjs) sandG.remove(f.o); sandObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); sandObjs = sandObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; sandG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = sandObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = sandObj(); o.position.copy(flyPos(h.q, h.r)); sandG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; sandObjs.push(f); }
    const u = f.o.userData; const c = FLAG_COL[String(h.own || 0)]; if(u.own !== h.own){ if(u.own !== undefined) u.flash = 1; u.own = h.own; } u.flag.material.color.setHex(c); u.ring.material.color.setHex(h.own ? c : 0x7a5a2a); u.fill.material.color.setHex(c); u.fill.material.opacity = h.own ? 0.22 : 0; }
  for(const sh of (ev && ev.shots) || []){ const f = sandObjs.find(f => f.q === sh.fq && f.r === sh.fr); if(f) f.o.userData.flash = Math.max(f.o.userData.flash, 0.6); } }
function updateSands(t){ for(const f of sandObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.fg.rotation.y = Math.sin(t * 2.2 + f.q) * 0.35; u.flag.rotation.y = Math.sin(t * 6 + f.r) * 0.25; u.flash = Math.max(0, u.flash - 0.02); u.ring.material.opacity = (u.own ? 0.7 : 0.6) + u.flash * 0.3; u.fg.scale.setScalar(1 + u.flash * 0.5); }
  if(seaO){ const d = seaO.userData; d.foams.forEach((fm, i) => { const k = (t * 0.18 + i / d.foams.length) % 1; fm.position.z = d.z0 - 9 + k * 9; fm.material.opacity = 0.75 * Math.sin(k * Math.PI); fm.scale.x = 0.8 + k * 0.4; });
    d.gulls.forEach((gl, i) => { const a = t * 0.35 + i * 2.1; gl.position.set(Math.cos(a) * (6 + i * 2), 5.5 + i * 0.8 + Math.sin(t * 1.2 + i) * 0.3, d.z0 - 4 + Math.sin(a) * 2.5); gl.rotation.y = -a; for(const w of gl.children) w.rotation.z = w.userData.sd * (0.4 + Math.sin(t * 7 + i) * 0.35); }); } }
function palmTree(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; p.scale.setScalar(0.8 + rand() * 0.35); g.add(p);
  const bark = new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.9, flatShading: true }); const lean = 0.18 + rand() * 0.15; let px = 0, py = 0;
  for(let i = 0; i < 6; i++){ const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.09 - i * 0.006, 0.11 - i * 0.006, 0.36, 7), bark); px += Math.sin(lean) * 0.36 * (i / 6); py += 0.34; seg.position.set(px, py, 0); seg.rotation.z = -lean * (i / 6); p.add(seg); }
  const leafM = new THREE.MeshStandardMaterial({ color: 0x3aa04a, roughness: 0.7, side: THREE.DoubleSide, flatShading: true });
  for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const lf = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.24, 4, 1), leafM); const pos = lf.geometry.attributes.position; for(let k = 0; k < pos.count; k++){ const lx = pos.getX(k); pos.setY(k, pos.getY(k) * (1 - Math.abs(lx) * 0.8)); pos.setZ(k, -(lx + 0.5) * (lx + 0.5) * 0.35); } lf.geometry.computeVertexNormals(); lf.geometry.translate(0.5, 0, 0);
    const holder = new THREE.Group(); holder.position.set(px, py + 0.12, 0); holder.rotation.y = a; p.add(holder); lf.rotation.x = -Math.PI / 2; const tilt = new THREE.Group(); tilt.rotation.z = -0.3; tilt.add(lf); holder.add(tilt); }
  for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); c.position.set(px + Math.cos(i * 2.1) * 0.1, py, Math.sin(i * 2.1) * 0.1); p.add(c); } }
function seaRock(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.95, flatShading: true })); b.scale.set(1.1, 0.7, 0.9); b.position.y = 0.3; p.add(b);
  const sf = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.07 : 0.18; i ? sf.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sf.moveTo(r, 0); }
  const st = new THREE.Mesh(new THREE.ShapeGeometry(sf), new THREE.MeshStandardMaterial({ color: 0xff7a4a, side: THREE.DoubleSide })); st.position.set(0.12, 0.62, 0.1); st.rotation.x = -1.2; p.add(st);
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4a7a5a, roughness: 1 })); moss.scale.set(1.2, 0.2, 0.9); moss.position.set(-0.2, 0.05, 0.25); p.add(moss); }
function beachSea(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.75, 0); g.add(o); seaO = o;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), new THREE.MeshStandardMaterial({ color: 0x2a8ad0, roughness: 0.15, metalness: 0.2 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, minZ - 18); o.add(sea);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(90, 3), new THREE.MeshStandardMaterial({ color: 0x5ac0d8, roughness: 0.2, transparent: true, opacity: 0.8 })); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.01, minZ - 3.5); o.add(wet);
  const foams = []; for(let i = 0; i < 5; i++){ const fm = new THREE.Mesh(new THREE.BoxGeometry(40, 0.04, 0.25), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, toneMapped: false })); fm.position.y = 0.03; o.add(fm); foams.push(fm); }
  const um = new THREE.Group(); um.position.set(-8, 0, minZ - 1.5); o.add(um); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 })); pl.position.y = 1.3; um.add(pl);
  for(let i = 0; i < 8; i++){ const sl = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 8, 1, true, i / 8 * Math.PI * 2, Math.PI / 4), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff4a5a : 0xffffff, side: THREE.DoubleSide })); sl.position.y = 2.6; um.add(sl); }
  const big = sandObj(); big.scale.setScalar(2.4); big.position.set(7, 0, minZ - 2); big.userData.flag.material.color.setHex(0x3a8aff); o.add(big);
  const gulls = []; const gm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); for(let i = 0; i < 3; i++){ const gl = new THREE.Group(); for(const sd of [-1, 1]){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.12), gm); w.geometry.translate(sd * 0.3, 0, 0); w.userData.sd = sd; gl.add(w); } o.add(gl); gulls.push(gl); }
  o.userData = { foams, gulls, z0: minZ - 3 }; }
// 김 오르는 온천 골짜기: 온천(돌 테두리+옥빛 물+피어오르는 김), 바위 칸 = 눈 얹은 바위, 숲 = 눈 소나무. 판 뒤 눈 덮인 산·목욕집·붉은 등불·김 기둥
const springG = new THREE.Group(); let springObjs = []; let valleyO = null; const chillSet = new Set(); const chillM = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, toneMapped: false });
export function setUnitChill(obj, on){ let d = obj.userData.chill; if(!on){ if(d){ springG.remove(d); obj.userData.chill = null; chillSet.delete(d); } return; } if(d) return;
  if(!springG.parent) E.scene.add(springG); d = new THREE.Group(); d.userData.obj = obj;
  for(let i = 0; i < 3; i++){ const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), chillM); arm.rotation.z = i * Math.PI / 3; d.add(arm); for(const sd of [-1, 1]){ const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), chillM); tip.position.set(Math.cos(i * Math.PI / 3) * sd * 0.24, Math.sin(i * Math.PI / 3) * sd * 0.24, 0); tip.rotation.z = i * Math.PI / 3 + Math.PI / 2; d.add(tip); } }
  springG.add(d); obj.userData.chill = d; chillSet.add(d); }
const springWater = new THREE.MeshStandardMaterial({ color: 0x5ad0c8, emissive: 0x2a8a88, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.92 });
const springStone = new THREE.MeshStandardMaterial({ color: 0x7a7e80, roughness: 0.9, flatShading: true }); const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
function springObj(){ const o = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.8, S * 0.8, 0.08, 6), springWater); w.rotation.y = Math.PI / 6; w.position.y = 0.05; o.add(w);
  for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.04, 0), springStone); st.position.set(Math.cos(a) * S * 0.82, 0.08, Math.sin(a) * S * 0.82); st.scale.y = 0.6; st.rotation.y = a * 3; o.add(st); }
  const rip = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })); rip.rotation.x = -Math.PI / 2; rip.position.y = 0.1; o.add(rip);
  const puffs = []; for(let i = 0; i < 4; i++){ const pf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), steamM.clone()); pf.userData.ph = i / 4; pf.userData.dx = (i % 2 ? 1 : -1) * 0.25; o.add(pf); puffs.push(pf); }
  o.userData = { rip, puffs }; return o; }
export function setSprings(list, ev, reset){ if(!springG.parent) E.scene.add(springG); if(reset){ for(const f of springObjs) springG.remove(f.o); springObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); springObjs = springObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; springG.remove(f.o); return false; });
  for(const [k, h] of want){ if(springObjs.some(f => key(f.q, f.r) === k)) continue; const o = springObj(); o.position.copy(flyPos(h.q, h.r)); springG.add(o); springObjs.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); } }
function updateSprings(t){ for(const f of springObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 30); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    const k = (t * 0.4 + f.q * 0.13) % 1; u.rip.scale.setScalar(1 + k * 2.6); u.rip.material.opacity = 0.5 * (1 - k);
    for(const pf of u.puffs){ const a = (t * 0.32 + pf.userData.ph + f.r * 0.07) % 1; pf.position.set(pf.userData.dx + Math.sin(t + pf.userData.ph * 6) * 0.15, 0.25 + a * 1.9, Math.cos(t * 0.8 + pf.userData.ph * 5) * 0.15); pf.scale.setScalar(0.6 + a * 1.4); pf.material.opacity = 0.42 * Math.sin(a * Math.PI); } }
  for(const d of chillSet){ const ob = d.userData.obj; if(!ob.parent || !ob.visible){ d.visible = false; continue; } d.visible = true; ob.getWorldPosition(d.position); d.position.y += 1.75 + Math.sin(t * 2.5) * 0.06; d.position.x -= 0.62; d.quaternion.copy(E.camera.quaternion); d.rotateZ(t * 0.8); d.scale.setScalar(0.9 + 0.12 * Math.sin(t * 5)); }
  if(valleyO){ const d = valleyO.userData; for(const pf of d.puffs){ const a = (t * 0.12 + pf.userData.ph) % 1; pf.position.set(pf.userData.x + Math.sin(t * 0.5 + pf.userData.ph * 6) * 0.6, pf.userData.y + a * 7, pf.userData.z); pf.scale.setScalar(1 + a * 2.5); pf.material.opacity = 0.35 * Math.sin(a * Math.PI); }
    for(const l of d.lanterns) l.rotation.z = Math.sin(t * 1.3 + l.userData.k) * 0.12; } }
function snowRock(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0x7a8084, roughness: 0.95, flatShading: true })); b.scale.set(1.1, 0.75, 0.95); b.position.y = 0.32; p.add(b);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })); cap.scale.set(1.1, 0.4, 0.95); cap.position.y = 0.55; p.add(cap);
  if(rand() < 0.5){ const s2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), b.material); s2.position.set(0.5, 0.15, 0.2); p.add(s2); } }
function onsenValley(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.8, minZ - 10); g.add(o); valleyO = o;
  const rockM = new THREE.MeshStandardMaterial({ color: 0x6a7480, roughness: 1, flatShading: true }); const snowM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true });
  for(const [mx, h, r, mz] of [[-12, 11, 6, -4], [-4, 14, 7, -7], [5, 12, 6.5, -5], [13, 10, 5.5, -3]]){ const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockM); m.position.set(mx, h / 2, mz); o.add(m); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), snowM); c.position.set(mx, h * 0.79 + 0.02, mz); o.add(c); }
  const house = new THREE.Group(); house.position.set(-1.5, 0, 1); o.add(house); const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.85 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5, 2.4, 2.6), wood); wall.position.y = 1.2; house.add(wall); const paper = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xffe8b8, toneMapped: false })); paper.position.set(0, 1.3, 1.31); house.add(paper);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4), new THREE.MeshStandardMaterial({ color: 0x2a3a3a, roughness: 0.7, flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.3, 1, 0.75); roof.position.y = 3.3; house.add(roof);
  const rsnow = new THREE.Mesh(new THREE.ConeGeometry(4.25, 0.6, 4), snowM); rsnow.rotation.y = Math.PI / 4; rsnow.scale.set(1.3, 1, 0.75); rsnow.position.y = 3.95; house.add(rsnow);
  const lanterns = []; for(let i = 0; i < 4; i++){ const l = new THREE.Group(); l.position.set(-1.8 + i * 1.2, 2.3, 1.45); house.add(l); const lb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5a3a, toneMapped: false })); lb.scale.y = 1.3; lb.position.y = -0.3; l.add(lb); l.userData.k = i; lanterns.push(l); }
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 18), springWater); pool.position.set(6, 0.1, 3); o.add(pool);
  for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), springStone); st.position.set(6 + Math.cos(a) * 2.7, 0.2, 3 + Math.sin(a) * 2.7); st.scale.y = 0.6; o.add(st); }
  const puffs = []; for(let i = 0; i < 10; i++){ const pf = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), steamM.clone()); pf.userData = { ph: i / 10, x: 6 + (i % 3 - 1) * 1.2, y: 0.4, z: 3 + (i % 2 ? 0.6 : -0.6) }; o.add(pf); puffs.push(pf); }
  o.userData = { puffs, lanterns }; }
// 태엽 장난감 병정의 다락: 도미노(흰 판+검은 점, 넘어질 때 줄 따라 차례로 쓰러짐), 숲 칸 = 알록달록 나무 블록, 바위 칸 = 장난감 북. 판 뒤 비스듬한 다락 지붕·둥근 창 빛줄기·흔들 목마·행진하는 병정
const domG = new THREE.Group(); let domObjs = []; let domRun = []; const domRunOn = new THREE.MeshBasicMaterial({ color: 0xd8384a, transparent: true, opacity: 0.85, toneMapped: false }); const domRunOff = new THREE.MeshBasicMaterial({ color: 0x5a3a2a, transparent: true, opacity: 0.45 }); let atticO = null;
const domWhite = new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.35 }); const domPip = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 }); const domLine = new THREE.MeshStandardMaterial({ color: 0x3a2a1a });
function dominoObj(){ const o = new THREE.Group(); const piv = new THREE.Group(); o.add(piv); piv.scale.setScalar(1.4); const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 0.5), domWhite); b.position.y = 0.5; piv.add(b);
  const ln = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.03, 0.42), domLine); ln.position.y = 0.5; piv.add(ln);
  for(const [y, z] of [[0.25, -0.12], [0.25, 0.12], [0.75, 0], [0.62, -0.12], [0.88, 0.12]]) for(const sd of [-1, 1]){ const p = new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), domPip); p.position.set(sd * 0.132, y, z); p.rotation.y = sd * Math.PI / 2; piv.add(p); }
  const mark = new THREE.Mesh(new THREE.RingGeometry(S * 0.62, S * 0.72, 6), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); mark.rotation.x = -Math.PI / 2; mark.rotation.z = Math.PI / 6; mark.position.y = 0.03; o.add(mark);
  o.userData = { piv, mark, ang: 0, want: 0, delay: 0 }; return o; }
export function setDominos(tiles, ev, reset){ if(!domG.parent) E.scene.add(domG); if(reset){ for(const f of domObjs) domG.remove(f.o); domObjs = []; }
  const want = new Map((tiles || []).map(h => [key(h.q, h.r), h])); domObjs = domObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; domG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = domObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = dominoObj(); o.position.copy(flyPos(h.q, h.r)); domG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; domObjs.push(f); }
    const u = f.o.userData; if(h.up){ if(u.want !== 0){ u.want = 0; u.delay = 0; } } }
  for(const r of domRun) domG.remove(r); domRun = [];
  for(const [, h] of want){ const nb = want.get(key(h.q + 1, h.r)); if(!nb) continue; const a = flyPos(h.q, h.r), b = flyPos(nb.q, nb.r); const up = h.up && nb.up;
    const len = a.distanceTo(b); const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.16), up ? domRunOn : domRunOff); m.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.04, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); domG.add(m); domRun.push(m); }
  for(const fl of (ev && ev.falls) || []){ const n = fl.line.length; fl.line.forEach((h, i) => { const f = domObjs.find(f => f.q === h.q && f.r === h.r); if(!f) return; const idx = fl.from ? n - 1 - i : i; const u = f.o.userData; u.want = fl.from ? 1.35 : -1.35; u.delay = idx * 0.12; u.t0 = performance.now() / 1000; }); }
  for(const f of domObjs){ const h = want.get(key(f.q, f.r)); if(h && !h.up && f.o.userData.want === 0 && !(ev && ev.falls && ev.falls.length)) f.o.userData.want = -1.35; } }
function updateDominos(t){ const now = performance.now() / 1000; for(const f of domObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    if(u.t0 && now - u.t0 < u.delay) continue; u.ang += (u.want - u.ang) * (u.want ? 0.25 : 0.08); u.piv.rotation.z = u.ang; u.mark.material.opacity = u.want ? 0.15 : 0.4 + 0.15 * Math.sin(t * 3 + f.q); }
  if(atticO){ const d = atticO.userData; d.horse.rotation.z = Math.sin(t * 1.4) * 0.12; d.parade.forEach((s, i) => { s.position.x = ((t * 0.6 + i * 1.6) % 14) - 7; s.rotation.z = Math.sin(t * 6 + i) * 0.06; }); for(const r of d.rays) r.material.opacity = 0.16 + 0.05 * Math.sin(t * 0.7 + r.userData.k); } }
function toyBlocks(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const cols = [0xff5a4a, 0x4a8aff, 0xffd040, 0x5ac87a, 0xffffff];
  const stack = [[0, 0, 0], [0.42, 0, 0.05], [0.2, 0.4, 0.02], [-0.3, 0, 0.35], [0.1, 0.8, 0]]; const n = 3 + Math.floor(rand() * 3);
  stack.slice(0, n).forEach(([bx, by, bz], i) => { const c = cols[(i + Math.floor(rand() * 5)) % 5]; const b = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); b.position.set(bx, by + 0.19, bz); b.rotation.y = rand() * 0.6; p.add(b);
    const lt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.01), new THREE.MeshStandardMaterial({ color: c === 0xffffff ? 0xff5a4a : 0xffffff })); lt.position.set(0, 0, 0.195); b.add(lt); }); }
function toyDrum(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const c = [0xd8384a, 0x3a6ad8][Math.floor(rand() * 2)];
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.55, 18), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); body.position.y = 0.28; p.add(body);
  for(const yy of [0.03, 0.53]){ const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 20), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.6, roughness: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.y = yy; p.add(rim); }
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.44, 18), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.8 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.56; p.add(top);
  for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const zz = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4), new THREE.MeshStandardMaterial({ color: 0xfff4e0 })); zz.position.set(Math.cos(a) * 0.455, 0.28, Math.sin(a) * 0.455); zz.rotation.set(0, -a, i % 2 ? 0.5 : -0.5); p.add(zz); }
  for(const sd of [-1, 1]){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xc8a060 })); st.position.set(sd * 0.12, 0.7, 0); st.rotation.z = sd * 0.6; p.add(st); } }
function atticBack(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.8, minZ - 9); g.add(o); atticO = o;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.85, flatShading: true }); const dark = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 })); wall.position.set(0, 4.5, -1.5); o.add(wall);
  for(let i = -6; i <= 6; i++){ const pl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 9, 0.05), dark); pl.position.set(i * 2, 4.5, -1.45); o.add(pl); }
  for(const sd of [-1, 1]){ const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 0.6), wood); beam.position.set(sd * 6, 7.5, 0); beam.rotation.z = -sd * 0.45; o.add(beam); }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 0.5), wood); ridge.position.set(0, 10.6, -0.5); o.add(ridge);
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false })); win.position.set(0, 5.6, -1.4); o.add(win);
  const fr = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.12, 8, 24), wood); fr.position.set(0, 5.6, -1.35); o.add(fr); for(const r of [0, Math.PI / 2]){ const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.06), wood); bar.rotation.z = r; bar.position.set(0, 5.6, -1.33); o.add(bar); }
  const rays = []; for(let i = 0; i < 4; i++){ const r = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + i * 0.3, 14), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending })); r.position.set(-0.6 + i * 0.4, 0, 4); r.rotation.set(-0.95, 0, 0.12 - i * 0.08); r.userData.k = i; o.add(r); rays.push(r); }
  const horse = new THREE.Group(); horse.position.set(-8, 0, 0.5); o.add(horse); const hm = new THREE.MeshStandardMaterial({ color: 0xf0e0c8, roughness: 0.6 });
  const rock = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 6, 24, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0xd8384a })); rock.rotation.z = Math.PI * 1.2; rock.position.y = 1.7; horse.add(rock);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.5), hm); hb.position.y = 1.0; horse.add(hb); const hh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.4), hm); hh.position.set(0.8, 1.5, 0); hh.rotation.z = -0.3; horse.add(hh);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.45), new THREE.MeshStandardMaterial({ color: 0x8a4a2a })); mane.position.set(0.62, 1.6, 0); mane.rotation.z = -0.3; horse.add(mane);
  for(const lx of [-0.6, 0.6]){ const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), hm); lg.position.set(lx, 0.55, 0); lg.rotation.z = lx * 0.4; horse.add(lg); }
  const parade = []; for(let i = 0; i < 6; i++){ const s = new THREE.Group(); s.position.set(-7 + i * 1.6, 0.2, 2.2); o.add(s); const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x3a5ad8 : 0xd8384a })); coat.position.y = 0.6; s.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf0c8a0 })); head.position.y = 1.08; s.add(head); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a2a })); hat.position.y = 1.36; s.add(hat);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); leg.position.y = 0.15; s.add(leg); parade.push(s); }
  o.userData = { horse, parade, rays }; }
// 꿀벌 왕국의 벌집 성: 벌집(층층 둥근 짚 바구니+입구, 둘레를 도는 벌), 꿀꽃(큰 꽃잎+노란 꽃술), 꽃가루를 묻힌 아군 머리 위 노란 꽃가루 뭉치. 숲 칸 = 해바라기, 바위 칸 = 벌집 조각. 판 뒤 육각 밀랍 성
const beeG = new THREE.Group(); let hiveObjs = [], nectarObjs = []; let castleO = null; const pollenSet = new Set();
const strawM = new THREE.MeshStandardMaterial({ color: 0xe8b850, roughness: 0.8, flatShading: true }); const beeBody = new THREE.MeshStandardMaterial({ color: 0xffc820, roughness: 0.4 }); const beeStripe = new THREE.MeshStandardMaterial({ color: 0x2a2014, roughness: 0.6 }); const beeWing = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
function beeMesh(){ const b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), beeBody)); b.children[0].scale.set(1.4, 1, 1); const st = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 5, 10), beeStripe); st.rotation.y = Math.PI / 2; b.add(st);
  for(const sd of [-1, 1]){ const w = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), beeWing); w.position.set(0, 0.07, sd * 0.06); w.rotation.x = -Math.PI / 2 + sd * 0.5; b.add(w); } return b; }
function hiveObj(){ const o = new THREE.Group(); for(let i = 0; i < 5; i++){ const r = 0.5 - i * 0.08 - (i > 2 ? (i - 2) * 0.05 : 0); const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11, 8, 18), strawM); tor.rotation.x = Math.PI / 2; tor.position.y = 0.12 + i * 0.19; o.add(tor); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), strawM); core.scale.set(0.95, 1.15, 0.95); core.position.y = 0.5; o.add(core);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), new THREE.MeshBasicMaterial({ color: 0x2a1a08 })); door.position.set(0, 0.28, 0.5); o.add(door);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffa810, emissive: 0x6a3a00, emissiveIntensity: 0.5, roughness: 0.1 })); drip.scale.y = 1.5; drip.position.set(0.25, 0.5, 0.42); o.add(drip);
  const bees = []; for(let i = 0; i < 4; i++){ const b = beeMesh(); o.add(b); bees.push(b); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.32, S * 1.5, 6, 1), new THREE.MeshBasicMaterial({ color: 0x8a4a00, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  ring.scale.setScalar(1 / 1.5); o.scale.setScalar(1.5); o.userData = { bees, ring, flash: 0 }; return o; }
function nectarObj(){ const o = new THREE.Group(); const pet = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }); const pet2 = new THREE.MeshStandardMaterial({ color: 0xff9ac8, roughness: 0.6, side: THREE.DoubleSide });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x5a9a3a })); stem.position.y = 0.25; o.add(stem);
  const head = new THREE.Group(); head.position.y = 0.52; head.rotation.x = -0.35; o.add(head);
  for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; const p = new THREE.Mesh(new THREE.CircleGeometry(0.13, 8), i % 2 ? pet2 : pet); p.scale.set(0.55, 1, 1); p.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); p.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2); head.add(p); }
  const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffc820, emissive: 0x8a5a00, emissiveIntensity: 0.4, roughness: 0.7 })); ctr.scale.y = 0.5; head.add(ctr);
  for(const sd of [-1, 1]){ const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshStandardMaterial({ color: 0x6ab04a, flatShading: true })); lf.scale.set(1.6, 0.3, 0.7); lf.position.set(sd * 0.14, 0.15, 0); o.add(lf); }
  const glow = new THREE.Mesh(new THREE.CircleGeometry(S * 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.rotation.z = Math.PI / 6; glow.position.y = 0.03; glow.scale.setScalar(1.3 / 2.1); o.add(glow);
  o.scale.setScalar(2.1); o.userData = { head }; return o; }
export function setBees(hives, nectars, ev, reset){ if(!beeG.parent) E.scene.add(beeG); if(reset){ for(const f of hiveObjs) beeG.remove(f.o); for(const f of nectarObjs) beeG.remove(f.o); hiveObjs = []; nectarObjs = []; for(const d of pollenSet){ beeG.remove(d); d.userData.obj.userData.pollen = null; } pollenSet.clear(); }
  const sync = (arr, list, make) => { const want = new Map((list || []).map(h => [key(h.q, h.r), h])); arr = arr.filter(f => { if(want.has(key(f.q, f.r))) return true; beeG.remove(f.o); return false; });
    for(const [k, h] of want){ if(!arr.find(f => key(f.q, f.r) === k)){ const o = make(); o.position.copy(flyPos(h.q, h.r)); beeG.add(o); arr.push({ o, q: h.q, r: h.r, pop: reset ? undefined : 0 }); } } return arr; };
  hiveObjs = sync(hiveObjs, hives, hiveObj); nectarObjs = sync(nectarObjs, nectars, nectarObj);
  if(ev) for(const sw of ev.swarms || []){ const f = hiveObjs.find(f => f.q === sw.hq && f.r === sw.hr); if(f) f.o.userData.flash = 1; } }
export function setUnitPollen(obj, on){ let d = obj.userData.pollen; if(!on){ if(d){ beeG.remove(d); obj.userData.pollen = null; pollenSet.delete(d); } return; } if(d) return;
  if(!beeG.parent) E.scene.add(beeG); d = new THREE.Group(); d.userData.obj = obj; const pm = new THREE.MeshBasicMaterial({ color: 0xffd020, toneMapped: false });
  for(let i = 0; i < 5; i++){ const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), pm); b.position.set(Math.cos(i * 1.26) * 0.24, (i % 2) * 0.1, Math.sin(i * 1.26) * 0.18); d.add(b); }
  const bee = beeMesh(); bee.scale.setScalar(1.6); d.add(bee); d.userData.bee = bee; beeG.add(d); obj.userData.pollen = d; pollenSet.add(d); }
function updateBees(t){ for(const arr of [hiveObjs, nectarObjs]) for(const f of arr){ if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar((arr === hiveObjs ? 1.5 : 2.1) * (0.2 + 0.8 * f.pop)); if(f.pop >= 1) f.pop = undefined; } }
  for(const f of hiveObjs){ const u = f.o.userData; u.flash = Math.max(0, u.flash - 0.015); u.bees.forEach((b, i) => { const a = t * (1.6 + u.flash * 4) + i * 1.57 + f.q; const r = 0.75 + u.flash * 0.6 + Math.sin(t * 3 + i) * 0.08; b.position.set(Math.cos(a) * r, 0.9 + Math.sin(t * 4 + i * 2) * 0.15, Math.sin(a) * r); b.rotation.y = -a; for(const w of b.children.slice(2)) w.rotation.z = Math.sin(t * 60 + i) * 0.6; });
    u.ring.material.opacity = 0.45 + u.flash * 0.45 + 0.1 * Math.sin(t * 3); }
  for(const f of nectarObjs) f.o.userData.head.rotation.z = Math.sin(t * 1.3 + f.q) * 0.12;
  for(const d of pollenSet){ const ob = d.userData.obj; if(!ob.parent || !ob.visible){ d.visible = false; continue; } d.visible = true; ob.getWorldPosition(d.position); d.position.y += 1.7 + Math.sin(t * 3) * 0.06; d.position.x += 0.62; d.rotation.y = t * 1.5; const b = d.userData.bee; b.position.set(Math.cos(t * 3) * 0.5, 0.1, Math.sin(t * 3) * 0.5); b.rotation.y = -t * 3; }
  if(castleO) for(const b of castleO.userData.bees){ const k = b.userData; b.position.set(k.x + Math.cos(t * k.s + k.p) * k.r, k.y + Math.sin(t * 2 + k.p) * 0.4, k.z + Math.sin(t * k.s + k.p) * k.r * 0.5); b.rotation.y = -(t * k.s + k.p); } }
function sunflower(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const n = 1 + Math.floor(rand() * 2);
  for(let i = 0; i < n; i++){ const h = 1.0 + rand() * 0.6, ox = (i - (n - 1) / 2) * 0.45; const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 6), new THREE.MeshStandardMaterial({ color: 0x5a8a2a, roughness: 0.8 })); stem.position.set(ox, h / 2, 0); p.add(stem);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), new THREE.MeshStandardMaterial({ color: 0x6aa83a, flatShading: true })); lf.scale.set(2, 0.3, 0.8); lf.position.set(ox + 0.16, h * 0.45, 0); lf.rotation.z = 0.4; p.add(lf);
    const head = new THREE.Group(); head.position.set(ox, h + 0.05, 0.05); head.rotation.x = -0.5 - rand() * 0.3; p.add(head);
    const pm = new THREE.MeshStandardMaterial({ color: 0xffc820, roughness: 0.6, side: THREE.DoubleSide, flatShading: true }); for(let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), pm); pt.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24); pt.rotation.set(0, -a, -Math.PI / 2); pt.rotation.order = 'YXZ'; head.add(pt); }
    const ctr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.9 })); head.add(ctr); } }
function combChunk(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const wax = new THREE.MeshStandardMaterial({ color: 0xf0b838, roughness: 0.45, flatShading: true }); const honey = new THREE.MeshStandardMaterial({ color: 0xffa010, emissive: 0x5a2a00, emissiveIntensity: 0.45, roughness: 0.1 });
  const cells = [[0, 0, 0], [0.32, 0, 0], [0.16, 0, 0.28], [-0.16, 0, 0.28], [0.16, 0.3, 0.1], [-0.32, 0, 0], [0, 0.3, -0.18]];
  cells.forEach(([cx, cy, cz], i) => { const h = 0.3 + (i % 3) * 0.08; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, h, 6), wax); c.position.set(cx, cy + h / 2, cz); p.add(c); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 6), i % 2 ? honey : new THREE.MeshStandardMaterial({ color: 0x8a5a1a })); top.position.set(cx, cy + h + 0.005, cz); p.add(top); }); }
function honeyCastle(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.8, minZ - 10); g.add(o); castleO = o;
  const wax = new THREE.MeshStandardMaterial({ color: 0xf0b030, roughness: 0.5, flatShading: true }); const dark = new THREE.MeshStandardMaterial({ color: 0xc88a20, roughness: 0.6, flatShading: true }); const honey = new THREE.MeshStandardMaterial({ color: 0xffa010, emissive: 0x6a3000, emissiveIntensity: 0.5, roughness: 0.1 });
  for(let row = 0; row < 6; row++) for(let col = -9; col <= 9; col++){ const x = col * 0.95 + (row % 2) * 0.475, y = 0.5 + row * 0.83; if(Math.abs(x) > 9 - row * 0.6) continue; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 6), (row + col) % 4 ? wax : dark); c.rotation.x = Math.PI / 2; c.rotation.y = Math.PI / 6; c.position.set(x, y, 0); o.add(c);
    if((row * 7 + col) % 3 === 0){ const hc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 6), honey); hc.rotation.x = Math.PI / 2; hc.rotation.y = Math.PI / 6; hc.position.set(x, y, 0.61); o.add(hc); } }
  for(const tx of [-7, 0, 7]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 6.5, 6), wax); tw.position.set(tx, 3.25, -0.6); o.add(tw); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.8, 6), dark); rf.position.set(tx, 7.4, -0.6); o.add(rf); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2014, side: THREE.DoubleSide })); fl.position.set(tx + 0.45, 8.6, -0.6); o.add(fl); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5), dark); pole.position.set(tx, 8.5, -0.6); o.add(pole); }
  const bees = []; for(let i = 0; i < 10; i++){ const b = beeMesh(); b.scale.setScalar(2.2); b.userData = { x: -8 + i * 1.8, y: 3 + (i % 4) * 1.1, z: 1.5, r: 1.2 + (i % 3) * 0.5, s: 0.8 + (i % 3) * 0.4, p: i * 1.3 }; o.add(b); bees.push(b); }
  o.userData = { bees }; }
// 별사탕 과자 공장: 별사탕 기계(분홍 받침+유리 구슬 안 별사탕+손잡이), 곁 1칸 고리. 유닛 머리 위엔 모은 별사탕이 돌아요. 숲 칸 = 막대 사탕, 바위 칸 = 젤리 탑. 판 뒤 분홍 공장(굴뚝 솜사탕 연기)
const candyG = new THREE.Group(); let candyObjs = []; let factoryO = null; let rushOn = false; const sugarSet = new Set();
const CANDY_COL = [0xff2a7a, 0xffc800, 0x1aa8ff, 0x4ad070, 0xa060ff, 0xffffff];
const starGeo = new THREE.OctahedronGeometry(0.07, 0);
function candyObj(){ const o = new THREE.Group(); const sc = new THREE.Group(); sc.scale.setScalar(1.5); o.add(sc); const pink = new THREE.MeshStandardMaterial({ color: 0xff8ab8, roughness: 0.4 }); const cream = new THREE.MeshStandardMaterial({ color: 0xfff4f8, roughness: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.4, 12), pink); base.position.y = 0.2; sc.add(base);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 16), cream); lip.rotation.x = Math.PI / 2; lip.position.y = 0.42; sc.add(lip);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.16), cream); chute.position.set(0, 0.12, 0.4); sc.add(chute);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false })); glass.position.y = 0.8; sc.add(glass);
  const stars = new THREE.Group(); stars.position.y = 0.8; sc.add(stars);
  for(let i = 0; i < 16; i++){ const m = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: CANDY_COL[i % 6], emissive: CANDY_COL[i % 6], emissiveIntensity: 0.3, roughness: 0.3 })); const a = i * 2.4, r = 0.12 + (i % 3) * 0.08; m.position.set(Math.cos(a) * r, -0.22 + (i % 5) * 0.06, Math.sin(a) * r); stars.add(m); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff3a5a, roughness: 0.3 })); cap.position.y = 1.24; sc.add(cap);
  const crank = new THREE.Group(); crank.position.set(0.42, 0.25, 0); sc.add(crank); crank.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), cream)); crank.children[0].rotation.z = Math.PI / 2; const kn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), pink); kn.position.set(0.1, 0.12, 0); crank.add(kn);
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.38, S * 1.5, 6, 1), new THREE.MeshBasicMaterial({ color: 0xff8ac8, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  o.userData = { stars, crank, ring, glass, flash: 0 }; return o; }
export function setCandies(list, ev, reset){ if(!candyG.parent) E.scene.add(candyG); if(reset){ for(const f of candyObjs) candyG.remove(f.o); candyObjs = []; for(const d of sugarSet){ candyG.remove(d); d.userData.obj.userData.sugar = null; } sugarSet.clear(); }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); candyObjs = candyObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; candyG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = candyObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = candyObj(); o.position.copy(flyPos(h.q, h.r)); candyG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; candyObjs.push(f); }
    if(ev && (ev.gets || []).some(x => x.fq === h.q && x.fr === h.r)) f.o.userData.flash = 1; } }
export function setRushWarn(on){ rushOn = !!on; }
export function setUnitSugar(obj, n){ let d = obj.userData.sugar; if(!n){ if(d){ candyG.remove(d); obj.userData.sugar = null; sugarSet.delete(d); } return; }
  if(!d){ d = new THREE.Group(); d.userData.obj = obj; if(!candyG.parent) E.scene.add(candyG); candyG.add(d); obj.userData.sugar = d; sugarSet.add(d); }
  while(d.children.length > n) d.remove(d.children[d.children.length - 1]);
  while(d.children.length < n){ const i = d.children.length; const c = CANDY_COL[[0, 1, 2][i]]; const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); d.add(m); }
  d.children.forEach((m, i) => { const a = i / d.children.length * Math.PI * 2; m.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8); }); }
function updateCandies(t){ for(const f of candyObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.02); u.stars.rotation.y = t * (rushOn ? 3 : 0.6) + f.q; u.crank.rotation.x = t * (rushOn ? 6 : 1.2) + u.flash * 4;
    f.o.rotation.z = rushOn ? Math.sin(t * 22 + f.r) * 0.04 : 0; u.ring.material.opacity = rushOn ? 0.45 + 0.3 * Math.sin(t * 8) : 0.3 + u.flash * 0.4; u.glass.material.opacity = 0.32 + u.flash * 0.3; }
  for(const d of sugarSet){ const ob = d.userData.obj; if(!ob.parent || !ob.visible){ d.visible = false; continue; } d.visible = true; ob.getWorldPosition(d.position); d.rotation.y = t * 2.2; d.position.y += 1.5 + Math.sin(t * 3) * 0.08 + (rushOn ? Math.abs(Math.sin(t * 9)) * 0.12 : 0); d.scale.setScalar(rushOn ? 1.15 : 1); }
  if(factoryO){ for(const p of factoryO.userData.puffs){ const k = (t * 0.12 + p.userData.k) % 1; p.position.set(p.userData.x + Math.sin(t * 0.5 + p.userData.k * 6) * 0.6, p.userData.y + k * 7, p.userData.z); p.scale.setScalar(0.6 + k * 1.6); p.material.opacity = 0.85 * Math.sin(k * Math.PI); }
    factoryO.userData.wheel.rotation.z = t * 0.6; } }
function lollipop(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); const n = 1 + Math.floor(rand() * 2);
  for(let i = 0; i < n; i++){ const h = 0.9 + rand() * 0.6, ox = (i - (n - 1) / 2) * 0.4; const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 6), new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.5 })); stick.position.set(ox, h / 2, 0); p.add(stick);
    const c1 = CANDY_COL[Math.floor(rand() * 5)], c2 = 0xffffff; const disc = new THREE.Group(); disc.position.set(ox, h + 0.22, 0); disc.rotation.y = rand() * 1.2 - 0.6; p.add(disc);
    for(let k = 0; k < 4; k++){ const tor = new THREE.Mesh(new THREE.TorusGeometry(0.06 + k * 0.06, 0.035, 6, 18), new THREE.MeshStandardMaterial({ color: k % 2 ? c2 : c1, roughness: 0.3 })); disc.add(tor); }
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: c1, roughness: 0.3 })); disc.add(ctr); } }
function gumdrops(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const mac = (c, yy, r) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }); for(const dy of [0, 0.16]){ const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8), m); s.scale.y = 0.42; s.position.y = yy + dy; p.add(s); } const f = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.8 })); f.position.y = yy + 0.08; p.add(f); };
  mac(0xff9ac8, 0.12, 0.42); mac(0x9ae0c8, 0.42, 0.33); mac(0xfff0a0, 0.68, 0.24);
  for(let i = 0; i < 3; i++){ const c = CANDY_COL[i + 1]; const gd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0.15 })); gd.scale.y = 1.3; const a = i * 2.1 + rand(); gd.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); p.add(gd); } }
function candyFactory(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -0.8, minZ - 10); g.add(o); factoryO = o;
  const wall = new THREE.MeshStandardMaterial({ color: 0xffc8dc, roughness: 0.7 }); const cream = new THREE.MeshStandardMaterial({ color: 0xfff4f0, roughness: 0.6 }); const mint = new THREE.MeshStandardMaterial({ color: 0x9ae0c8, roughness: 0.6 });
  const main = new THREE.Mesh(new THREE.BoxGeometry(12, 4.5, 3.5), wall); main.position.y = 2.25; o.add(main);
  for(let i = 0; i < 8; i++){ const r = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3.6, 10, 1, false, 0, Math.PI), i % 2 ? cream : new THREE.MeshStandardMaterial({ color: 0xff6aa8, roughness: 0.5 })); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2; r.position.set(-5.25 + i * 1.5, 4.5, 0); o.add(r); }
  for(let i = 0; i < 5; i++){ const w = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false })); w.position.set(-4 + i * 2, 2.6, 1.76); o.add(w); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 0.1), mint); door.position.set(0, 1, 1.78); o.add(door);
  const puffs = []; for(const cx of [-4, 0.5, 4.5]){ const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.4, 10), cx === 0.5 ? mint : cream); ch.position.set(cx, 5.8, -0.4); o.add(ch);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.08, 6, 14), new THREE.MeshStandardMaterial({ color: 0xff6aa8 })); band.rotation.x = Math.PI / 2; band.position.set(cx, 6.6, -0.4); o.add(band);
    for(let k = 0; k < 5; k++){ const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: [0xffb8e0, 0xffffff, 0xc8e8ff][k % 3], roughness: 1, transparent: true, opacity: 0.8, depthWrite: false })); pf.userData = { x: cx, y: 7.1, z: -0.4, k: k / 5 }; o.add(pf); puffs.push(pf); } }
  const wheel = new THREE.Group(); wheel.position.set(6.6, 3.2, 0.6); o.add(wheel);
  for(let k = 0; k < 6; k++){ const sg = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 12, 1, false, k * Math.PI / 3, Math.PI / 3), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xffffff : 0xff4a7a, roughness: 0.3 })); sg.rotation.x = Math.PI / 2; wheel.add(sg); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 8), cream); pole.position.set(6.6, 1.6, 0.4); o.add(pole);
  for(const [lx, c] of [[-7.4, 0x6ac8ff], [8.6, 0xffd040]]){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), cream); st.position.set(lx, 2, 1); o.add(st); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })); ball.position.set(lx, 4.4, 1); o.add(ball); }
  o.userData = { puffs, wheel }; }
// 잠든 용의 보물 창고: 숲 칸 = 빛나는 보석 무더기 + 종유석(석순)
const GEM_COL = [0xff4a6a, 0x4aa8ff, 0x5ae08a, 0xb86aff, 0xffd040];
function gemCluster(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p); p.scale.setScalar(1.3);
  const stoneM = new THREE.MeshStandardMaterial({ color: 0x6a5446, roughness: 0.95, flatShading: true });
  for(let i = 0; i < 3; i++){ const a = i / 3 * 6.28 + rand() * 0.8, r = 0.32 + rand() * 0.12, h = 0.7 + rand() * 0.7; const st = new THREE.Mesh(new THREE.ConeGeometry(0.13 + rand() * 0.06, h, 6), stoneM); st.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); st.rotation.set((rand() - 0.5) * 0.2, 0, (rand() - 0.5) * 0.2); p.add(st); }
  const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), stoneM); base.scale.set(1.3, 0.5, 1.1); base.position.y = 0.1; p.add(base);
  const c0 = GEM_COL[Math.floor(rand() * GEM_COL.length)];
  for(let i = 0; i < 6; i++){ const c = i < 4 ? c0 : GEM_COL[Math.floor(rand() * GEM_COL.length)]; const h = 0.35 + rand() * 0.45;
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 });
    const gm = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m); gm.scale.set(1, h / 0.3, 1); const a = rand() * 6.28, r = rand() * 0.22;
    gm.position.set(Math.cos(a) * r, 0.15 + h / 2, Math.sin(a) * r); gm.rotation.set((rand() - 0.5) * 0.8, rand() * 3, (rand() - 0.5) * 0.8); p.add(gm); }
  for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), hoardM); const a = rand() * 6.28; c.position.set(Math.cos(a) * 0.45, 0.01, Math.sin(a) * 0.45); c.rotation.x = (rand() - 0.5) * 0.6; p.add(c); } }
// 꽃잎 열기구 하늘길: 숲 칸 = 분홍 꽃나무(갈색 줄기 + 꽃 뭉치 + 흰 꽃송이)
function blossomTree(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6.28; g.add(p);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a3a, roughness: 0.9 })); tr.position.y = 0.45; p.add(tr);
  const cols = [0xffa8c8, 0xff8ab8, 0xffc8dc]; for(let i = 0; i < 5; i++){ const a = i / 5 * 6.28 + rand(), r = 0.18 + rand() * 0.18; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + rand() * 0.12, 1), new THREE.MeshStandardMaterial({ color: cols[i % 3], roughness: 0.7, flatShading: true })); b.position.set(Math.cos(a) * r, 0.95 + rand() * 0.3, Math.sin(a) * r); p.add(b); }
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: 0xffb8d0, roughness: 0.7, flatShading: true })); top.position.y = 1.3; p.add(top);
  for(let i = 0; i < 6; i++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0f0, emissiveIntensity: 0.4 })); const a = rand() * 6.28; f.position.set(Math.cos(a) * 0.42, 0.9 + rand() * 0.5, Math.sin(a) * 0.42); p.add(f); } }
// 꽃잎 열기구 하늘길: 줄무늬 열기구(바구니·모래주머니), 땅에 그림자와 다음 칸 화살표. 판 뒤 멀리 떠가는 열기구 함대
const balG = new THREE.Group(); let balObjs = []; let fleetO = null;
const BAL_COL = [[0xff8ab8, 0xfff4f8], [0xffd040, 0xff7a4a], [0x8ad8ff, 0xffffff], [0xb88aff, 0xffd8f0]];
function balObj(i){ const o = new THREE.Group(); const [c1, c2] = BAL_COL[i % BAL_COL.length]; const air = new THREE.Group(); air.position.y = 3.1; o.add(air);
  for(let k = 0; k < 10; k++) air.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 12, k * Math.PI / 5, Math.PI / 5), new THREE.MeshStandardMaterial({ color: k % 2 ? c1 : c2, roughness: 0.5 })));
  air.children.forEach(m => m.scale.set(1, 1.2, 1)); const bot = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.5, 10, 1, true), new THREE.MeshStandardMaterial({ color: c1, roughness: 0.5, side: THREE.DoubleSide })); bot.position.y = -0.95; bot.rotation.x = Math.PI; air.add(bot);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0xb88a5a, roughness: 0.9 })); bk.position.y = -1.55; air.add(bk);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: 1 })); bag.position.set(0.22, -1.72, 0); air.add(bag);
  const rm = new THREE.LineBasicMaterial({ color: 0x8a6a4a }); for(const a of [0, 1, 2, 3]){ const x = Math.cos(a * Math.PI / 2 + 0.78), z = Math.sin(a * Math.PI / 2 + 0.78); air.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x * 0.42, -1.05, z * 0.42), new THREE.Vector3(x * 0.2, -1.43, z * 0.2)]), rm)); }
  const sh = new THREE.Mesh(new THREE.CircleGeometry(S * 0.6, 20), new THREE.MeshBasicMaterial({ color: 0x3a1a2a, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.05; o.add(sh);
  const nxM = new THREE.MeshBasicMaterial({ color: 0xff6a9a, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const nx = new THREE.Mesh(new THREE.RingGeometry(S * 0.5, S * 0.68, 6), nxM); nx.rotation.x = -Math.PI / 2; nx.rotation.z = Math.PI / 6; o.add(nx);
  o.userData = { air, sh, nx, nxM, bag, cur: null, tgt: null, nxt: null }; return o; }
export function setBalloons(list, ev, reset){ if(!balG.parent) E.scene.add(balG); if(reset){ for(const f of balObjs) balG.remove(f.o); balObjs = []; }
  const want = new Map((list || []).map(b => [b.id, b])); balObjs = balObjs.filter(f => { if(want.has(f.id)) return true; balG.remove(f.o); return false; });
  for(const [id, b] of want){ let f = balObjs.find(f => f.id === id); const p = flyPos(b.q, b.r); if(!f){ const o = balObj(id); o.position.copy(p); balG.add(o); f = { o, id, pop: reset ? undefined : 0 }; balObjs.push(f); }
    f.o.userData.tgt = p; f.o.userData.nxt = flyPos(b.next.q, b.next.r); } }
function updateBalloons(t){ for(const f of balObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 30); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    if(u.tgt) f.o.position.lerp(u.tgt, 0.06); u.air.position.y = 3.1 + Math.sin(t * 1.2 + f.id) * 0.12; u.air.rotation.y = Math.sin(t * 0.5 + f.id) * 0.2;
    if(u.nxt){ u.nx.position.set(u.nxt.x - f.o.position.x, u.nxt.y - f.o.position.y + 0.06, u.nxt.z - f.o.position.z); } u.nxM.opacity = 0.4 + 0.25 * Math.sin(t * 3); }
  if(fleetO){ for(const b of fleetO.userData.list){ b.position.x += b.userData.v; if(b.position.x > fleetO.userData.maxX + 30) b.position.x = fleetO.userData.minX - 30; b.position.y = b.userData.y + Math.sin(t * 0.6 + b.userData.v * 100) * 0.4; } } }
function balloonFleet(g, minX, maxX, minZ, rand){ const o = new THREE.Group(); g.add(o); fleetO = o; const list = [];
  for(let i = 0; i < 9; i++){ const b = balObj(i); b.remove(b.userData.sh); b.remove(b.userData.nx); const sc = 1.2 + rand() * 1.4; b.scale.setScalar(sc); const y = 2 + rand() * 9; b.position.set(minX - 25 + rand() * (maxX - minX + 50), y, minZ - 8 - rand() * 18); b.userData.v = 0.004 + rand() * 0.008; b.userData.y = y; o.add(b); list.push(b); }
  const cm = new THREE.MeshStandardMaterial({ color: 0xfff4f8, roughness: 1, transparent: true, opacity: 0.85 });
  for(let i = 0; i < 8; i++){ const c = new THREE.Group(); for(let k = 0; k < 4; k++){ const s2 = new THREE.Mesh(new THREE.SphereGeometry(1 + rand(), 8, 6), cm); s2.position.set(k * 1.2, rand() * 0.4, 0); s2.scale.y = 0.55; c.add(s2); } c.position.set(minX - 20 + rand() * (maxX - minX + 40), -1 + rand() * 3, minZ - 10 - rand() * 14); o.add(c); }
  o.userData = { list, minX, maxX }; }
// 노을 진 거인 놀이터: 시소(빨간 받침+긴 나무판+손잡이, 쿵 하면 아군 쪽으로 기울어요), 판 뒤 거인 미끄럼틀·그네·정글짐
const sawG = new THREE.Group(); let sawObjs = []; let playO = null;
const sawWoodM = new THREE.MeshStandardMaterial({ color: 0xd8a060, roughness: 0.7 }); const sawRedM = new THREE.MeshStandardMaterial({ color: 0xd84a3a, roughness: 0.5 }); const sawYelM = new THREE.MeshStandardMaterial({ color: 0xffd040, roughness: 0.4, metalness: 0.2 }); const sawBlueM = new THREE.MeshStandardMaterial({ color: 0x4a8ad8, roughness: 0.5 });
function sawObj(pa, pb){ const o = new THREE.Group(); const mid = pa.clone().add(pb).multiplyScalar(0.5); o.position.copy(mid); const len = pa.distanceTo(pb); const yaw = Math.atan2(pb.x - pa.x, pb.z - pa.z); o.rotation.y = yaw;
  const ful = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.45, 0.6, 3), sawRedM); ful.position.y = 0.3; ful.rotation.y = Math.PI / 2; o.add(ful);
  const plank = new THREE.Group(); plank.position.y = 0.62; o.add(plank);
  plank.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, len + 0.7), sawWoodM)); for(const sd of [-1, 1]){ const st = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.13, 0.08), sawYelM); st.position.z = sd * len * 0.22; plank.add(st); }
  for(const sd of [-1, 1]){ const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.55), sd < 0 ? sawBlueM : sawRedM); seat.position.set(0, 0.1, sd * (len / 2)); plank.add(seat);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI), sawYelM); h.position.set(0, 0.16, sd * (len / 2 - 0.42)); plank.add(h); }
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  for(const p of [pa, pb]){ const r = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.95, 6), ringM); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; const lp = p.clone().sub(mid); lp.applyAxisAngle(new THREE.Vector3(0, 1, 0), -yaw); r.position.set(lp.x, lp.y + 0.04 - 0.0, lp.z); o.add(r); }
  o.userData = { plank, tilt: 0, want: 0, ringM, len }; return o; }
export function setSaws(list, ev, reset){ if(!sawG.parent) E.scene.add(sawG); if(reset){ for(const f of sawObjs) sawG.remove(f.o); sawObjs = []; }
  for(const s2 of list || []){ const k = key(s2.a.q, s2.a.r); let f = sawObjs.find(f => f.k === k); if(!f){ const o = sawObj(flyPos(s2.a.q, s2.a.r), flyPos(s2.b.q, s2.b.r)); sawG.add(o); f = { o, k, a: s2.a, b: s2.b }; sawObjs.push(f); } }
  if(ev) for(const fl of ev.flings || []){ for(const f of sawObjs){ if(fl.c.q === f.b.q && fl.c.r === f.b.r){ f.o.userData.want = -1; f.o.userData.kick = 1; } else if(fl.c.q === f.a.q && fl.c.r === f.a.r){ f.o.userData.want = 1; f.o.userData.kick = 1; } } } }
function updateSaws(t){ for(const f of sawObjs){ const u = f.o.userData; u.kick = Math.max(0, (u.kick || 0) - 0.01); if(!u.kick) u.want *= 0.98; u.tilt += (u.want * 0.32 - u.tilt) * 0.25; u.plank.rotation.x = u.tilt + Math.sin(t * 1.2 + f.a.q) * 0.03; u.ringM.opacity = 0.35 + 0.2 * Math.sin(t * 2.4); }
  if(playO){ const d = playO.userData; d.swing.rotation.x = Math.sin(t * 0.9) * 0.5; d.sun.material.opacity = 0.85 + 0.1 * Math.sin(t * 0.5); } }
function giantPlayground(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -1.6, minZ - 8); g.add(o); playO = o;
  const M2 = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 });
  const sl = new THREE.Group(); sl.position.set(-8, 0, 0); o.add(sl);
  for(const x of [-0.8, 0.8]) for(const z of [-0.8, 0.8]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 8), M2(0x4a8ad8)); leg.position.set(x, 3.5, z - 2.5); sl.add(leg); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 2.2), M2(0xffd040)); top.position.set(0, 7, -2.5); sl.add(top);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 9), M2(0xff6a4a)); ch.position.set(0, 3.6, 2.2); ch.rotation.x = 0.72; sl.add(ch);
  for(const x of [-0.85, 0.85]){ const w = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 9), M2(0xffd040)); w.position.set(x, 3.85, 2.2); w.rotation.x = 0.72; sl.add(w); }
  const sw = new THREE.Group(); sw.position.set(4, 0, 0); o.add(sw);
  for(const x of [-3, 3]) for(const sd of [-1, 1]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 9, 8), M2(0xd84a3a)); leg.position.set(x, 4.2, sd * 1.4); leg.rotation.x = sd * 0.3; sw.add(leg); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 6.6, 8), M2(0xd84a3a)); bar.rotation.z = Math.PI / 2; bar.position.y = 8.6; sw.add(bar);
  const swing = new THREE.Group(); swing.position.y = 8.6; sw.add(swing); for(const x of [-0.7, 0.7]){ const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 4), M2(0xe8e0d0)); rope.position.set(x, -3, 0); swing.add(rope); } const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.7), M2(0x4ab86a)); seat.position.y = -6; swing.add(seat);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.9, fog: false, toneMapped: false })); sun.position.set(-1, 6, -12); o.add(sun);
  o.userData = { swing, sun }; }
// 비 내리는 우산 숲: 큰 우산(줄무늬 갓·손잡이, 곁 1칸 마른 땅 고리), 소나기 예고는 젖을 칸이 푸르게 물들고 먹구름이 몰려와요. 판 뒤 거대 우산 버섯 숲과 늘 내리는 가는 비
const umbG = new THREE.Group(); let umbObjs = []; let groveO = null; const rainWarnG = new THREE.Group(); let rainWarnOn = false;
const UMB_COL = [[0xff6a6a, 0xfff4e8], [0x4a8ad8, 0xffd040], [0xffd040, 0x4aa86a], [0xb87ad8, 0xfff4e8]];
function umbObj(i){ const o = new THREE.Group(); const [c1, c2] = UMB_COL[i % UMB_COL.length]; const body = new THREE.Group(); o.add(body);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.6 })); pole.position.y = 1.0; body.add(pole);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 5, 10, Math.PI), pole.material); hook.position.set(0.14, 0.05, 0); hook.rotation.z = Math.PI; body.add(hook);
  for(let k = 0; k < 8; k++){ const m = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.42, 8, 1, true, k * Math.PI / 4, Math.PI / 4), new THREE.MeshStandardMaterial({ color: k % 2 ? c1 : c2, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); m.position.y = 2.25; body.add(m); }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.5 })); tip.position.y = 2.5; body.add(tip);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xc8e8ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.5, S * 1.62, 6), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; o.add(ring);
  const dryM = new THREE.MeshBasicMaterial({ color: 0xf0e0b0, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }); const dryD = new THREE.Mesh(new THREE.CircleGeometry(S * 1.5, 6), dryM); dryD.rotation.x = -Math.PI / 2; dryD.rotation.z = Math.PI / 6; dryD.position.y = 0.045; o.add(dryD);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16), new THREE.MeshBasicMaterial({ color: 0x0a1a14, transparent: true, opacity: 0.28, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.06; o.add(shade);
  o.userData = { body, ring, ringM, spin: 0 }; return o; }
export function setUmbs(list, ev, reset){ if(!umbG.parent) E.scene.add(umbG); if(reset){ for(const f of umbObjs) umbG.remove(f.o); umbObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); umbObjs = umbObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; umbG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = umbObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = umbObj(umbObjs.length + h.q); o.position.copy(flyPos(h.q, h.r)); umbG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; umbObjs.push(f); }
    if(ev && ev.t === 'rain') f.o.userData.spin = 1; } }
export function setRainWarn(hexes){ if(!rainWarnG.parent) E.scene.add(rainWarnG); rainWarnG.clear(); rainWarnOn = !!(hexes && hexes.length); if(!rainWarnOn) return;
  const geo = new THREE.CircleGeometry(S * 0.92, 6); geo.rotateX(-Math.PI / 2); geo.rotateY(Math.PI / 6); const m = new THREE.MeshBasicMaterial({ color: 0x4a8ad8, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false });
  for(const h of hexes){ const p = flyPos(h.q, h.r); const c = new THREE.Mesh(geo, m); c.position.set(p.x, p.y + 0.04, p.z); rainWarnG.add(c); } }
function updateUmbs(t){ for(const f of umbObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.spin = Math.max(0, u.spin - 0.012); u.body.rotation.y += 0.004 + u.spin * 0.15; u.body.rotation.z = Math.sin(t * 1.3 + f.q) * 0.04; u.ringM.opacity = 0.35 + 0.2 * Math.sin(t * 2) + (rainWarnOn ? 0.3 : 0); }
  if(rainWarnG.children.length) rainWarnG.children[0].material.opacity = 0.2 + 0.12 * Math.sin(t * 5);
  if(groveO){ const d = groveO.userData; const pos = d.drops.geometry.attributes.position; const sp = rainWarnOn ? 0.5 : 0.28; for(let i = 0; i < pos.count; i += 2){ let y = pos.getY(i) - sp; if(y < -1){ y += 14; } pos.setY(i, y); pos.setY(i + 1, y + 0.35); } pos.needsUpdate = true; d.drops.material.opacity = rainWarnOn ? 0.55 : 0.3;
    for(const c of d.clouds){ c.position.x += 0.004; if(c.position.x > d.maxX + 10) c.position.x = d.minX - 10; c.scale.y = rainWarnOn ? 1.15 : 1; } } }
function umbrellaGrove(g, minX, maxX, minZ, maxZ, rand){ const o = new THREE.Group(); g.add(o); groveO = o; const clouds = [];
  for(let i = 0; i < 7; i++){ const x = minX - 4 + i * (maxX - minX + 8) / 6 + (rand() - 0.5) * 2, z = minZ - 4 - rand() * 4, h = 4 + rand() * 4; const [c1, c2] = UMB_COL[i % UMB_COL.length];
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, h, 8), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8 })); st.position.set(x, h / 2 - 1, z); o.add(st);
    for(let k = 0; k < 10; k++){ const m = new THREE.Mesh(new THREE.ConeGeometry(2.6 + rand(), 1.4, 10, 1, true, k * Math.PI / 5, Math.PI / 5), new THREE.MeshStandardMaterial({ color: k % 2 ? c1 : c2, roughness: 0.6, side: THREE.DoubleSide })); m.position.set(x, h - 0.6, z); o.add(m); } }
  const cm = new THREE.MeshStandardMaterial({ color: 0x6a7a88, roughness: 1, transparent: true, opacity: 0.92 });
  for(let i = 0; i < 9; i++){ const c = new THREE.Group(); for(let k = 0; k < 4; k++){ const b = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rand() * 0.8, 8, 6), cm); b.position.set(k * 1.3, rand() * 0.5, rand() - 0.5); b.scale.y = 0.6; c.add(b); } c.position.set(minX - 8 + rand() * (maxX - minX + 16), 8 + rand() * 3, minZ - 7 - rand() * 8); o.add(c); clouds.push(c); }
  const pts = []; for(let i = 0; i < 500; i++){ const x = minX - 4 + rand() * (maxX - minX + 8), y = rand() * 14 - 1, z = minZ - 4 + rand() * (maxZ - minZ + 8); pts.push(x, y, z, x - 0.04, y + 0.35, z); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const drops = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: 0xc8e0f0, transparent: true, opacity: 0.3, depthWrite: false })); o.add(drops);
  o.userData = { drops, clouds, minX, maxX }; }
// 별빛 서커스 천막: 트램펄린(빨강·흰 줄무늬 테, 출렁이는 파란 천, 다리 6개), 튕겨 오를 때 천이 크게 출렁. 판 뒤 줄무늬 큰 천막과 깃발·별 전구 줄
const trampG = new THREE.Group(); let trampObjs = []; let bigTopO = null;
const trRimR = new THREE.MeshStandardMaterial({ color: 0xd83a4a, roughness: 0.5 }); const trRimW = new THREE.MeshStandardMaterial({ color: 0xfff4f0, roughness: 0.5 }); const trMatM = new THREE.MeshStandardMaterial({ color: 0x3a5ad8, roughness: 0.6, emissive: 0x1a2a6a, emissiveIntensity: 0.3, side: THREE.DoubleSide }); const trLegM = new THREE.MeshStandardMaterial({ color: 0x8a8a9a, metalness: 0.6, roughness: 0.3 });
function trampObj(){ const o = new THREE.Group(); const body = new THREE.Group(); o.add(body);
  for(let i = 0; i < 12; i++){ const seg = new THREE.Mesh(new THREE.TorusGeometry(S * 0.72, 0.09, 6, 4, Math.PI / 6 + 0.02), i % 2 ? trRimR : trRimW); seg.rotation.x = Math.PI / 2; seg.rotation.z = i * Math.PI / 6; seg.position.y = 0.17; body.add(seg); }
  const mat = new THREE.Mesh(new THREE.CircleGeometry(S * 0.7, 20), trMatM); mat.rotation.x = -Math.PI / 2; mat.position.y = 0.15; body.add(mat);
  for(let i = 0; i < 6; i++){ const a = i * Math.PI / 3; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.17, 5), trLegM); leg.position.set(Math.cos(a) * S * 0.66, 0.085, Math.sin(a) * S * 0.66); body.add(leg); }
  const starM = new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.8, toneMapped: false }); const st = new THREE.Mesh(new THREE.CircleGeometry(0.22, 5), starM); st.rotation.x = -Math.PI / 2; st.position.y = 0.16; body.add(st);
  o.userData = { body, mat, st, flash: 0 }; return o; }
export function setTramps(list, ev, reset){ if(!trampG.parent) E.scene.add(trampG); if(reset){ for(const f of trampObjs) trampG.remove(f.o); trampObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); trampObjs = trampObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; trampG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = trampObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = trampObj(); o.position.copy(flyPos(h.q, h.r)); trampG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; trampObjs.push(f); }
    if(ev && (ev.leaps || []).some(x => x.from.q === h.q && x.from.r === h.r)) f.o.userData.flash = 1; } }
function updateTramps(t){ for(const f of trampObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.02); u.mat.position.y = 0.15 - Math.sin(t * 3 + f.q) * 0.02 - Math.sin(u.flash * Math.PI * 3) * 0.12 * u.flash; u.st.rotation.z = t * 0.8; u.st.position.y = u.mat.position.y + 0.01; }
  if(bigTopO){ for(const [i, b] of bigTopO.userData.bulbs.entries()) b.material.color.setHex((Math.floor(t * 3) + i) % 3 ? 0xffd040 : 0xff8ab8); for(const f of bigTopO.userData.flags) f.rotation.y = Math.sin(t * 2 + f.position.x) * 0.4; } }
function bigTop(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2 + 1, -1.8, minZ - 7); g.add(o); bigTopO = o;
  const R = 6.5; for(let i = 0; i < 16; i++){ const w = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 4.5, 16, 1, true, i * Math.PI / 8, Math.PI / 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd83a4a : 0xfff4f0, roughness: 0.7, side: THREE.DoubleSide })); w.position.y = 2.25; o.add(w);
    const r = new THREE.Mesh(new THREE.ConeGeometry(R + 0.4, 4.2, 16, 1, true, i * Math.PI / 8, Math.PI / 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xfff4f0 : 0xd83a4a, roughness: 0.7, side: THREE.DoubleSide })); r.position.y = 6.6; o.add(r); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.5, roughness: 0.3 })); pole.position.y = 9.4; o.add(pole);
  const flags = []; const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshStandardMaterial({ color: 0xffd040, side: THREE.DoubleSide, emissive: 0x6a5010, emissiveIntensity: 0.3 })); fl.position.set(0.5, 10.1, 0); o.add(fl); flags.push(fl);
  const dsh = new THREE.Shape(); dsh.moveTo(-1.4, 0); dsh.lineTo(-1.4, 3.2); dsh.absarc(0, 3.2, 1.4, Math.PI, 0, true); dsh.lineTo(1.4, 0); dsh.lineTo(-1.4, 0);
  const door = new THREE.Mesh(new THREE.ShapeGeometry(dsh, 10), new THREE.MeshBasicMaterial({ color: 0x4a1a2a, toneMapped: false })); door.position.set(0, 0, R + 0.03); o.add(door);
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(dsh, 10), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false })); glow.scale.set(0.7, 0.8, 1); glow.position.set(0, 0, R + 0.05); o.add(glow);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.6, roughness: 0.3 })); frame.position.set(0, 3.2, R + 0.06); o.add(frame);
  for(const sx of [-1, 1]){ const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0, 4.6); fs.lineTo(sx * 1.2, 0.2); fs.lineTo(0, 0); const flap = new THREE.Mesh(new THREE.ShapeGeometry(fs), new THREE.MeshStandardMaterial({ color: sx < 0 ? 0xd83a4a : 0xfff4f0, roughness: 0.7, side: THREE.DoubleSide })); flap.position.set(sx * 1.45, 0, R + 0.08); o.add(flap);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.5 })); post.position.set(sx * 1.5, 2.2, R + 0.1); o.add(post); }
  const bulbs = []; for(let i = 0; i < 24; i++){ const a = -Math.PI * 0.9 + i / 23 * Math.PI * 0.8 + Math.PI / 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd040, toneMapped: false })); b.position.set(Math.cos(a) * (R + 0.2), 4.4 - Math.abs(i - 11.5) * 0.04, Math.sin(a) * (R + 0.2)); o.add(b); bulbs.push(b); }
  for(const x of [-10, 11]){ const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6, 6), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.5 })); pf.position.set(x, 3, 3); o.add(pf); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ color: x < 0 ? 0x8ad8ff : 0xff8ab8, side: THREE.DoubleSide })); f.position.set(x + 0.45, 5.7, 3); o.add(f); flags.push(f); }
  o.userData = { bulbs, flags }; }
// 별빛 서커스: 숲 칸 = 소품 상자 더미 + 풍선 다발
function circusProps(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * Math.PI * 2; g.add(p);
  const cols = [0xd83a4a, 0x3a5ad8, 0xffd040, 0xff8ab8, 0x8ad8ff]; const trim = new THREE.MeshStandardMaterial({ color: 0xfff4f0, roughness: 0.6 });
  const boxes = [[-0.25, 0, 0.1, 0.5], [0.3, 0, -0.15, 0.42], [-0.05, 0.5, 0, 0.36]];
  for(const [bx, by, bz, sz] of boxes){ const b = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), new THREE.MeshStandardMaterial({ color: cols[Math.floor(rand() * cols.length)], roughness: 0.5 })); b.position.set(bx, by + sz / 2, bz); b.rotation.y = rand(); p.add(b);
    const st = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.02, sz * 0.14, sz * 1.02), trim); st.position.copy(b.position); st.rotation.y = b.rotation.y; p.add(st); }
  const n = 3 + Math.floor(rand() * 3); const strM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
  for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + rand(), r = 0.15 + rand() * 0.2, h = 1.5 + rand() * 0.5; const top = new THREE.Vector3(0.35 + Math.cos(a) * r, h, Math.sin(a) * r);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.25, emissive: cols[i % cols.length], emissiveIntensity: 0.15 })); bl.scale.y = 1.2; bl.position.copy(top); p.add(bl);
    p.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.35, 0.45, 0), top.clone().setY(h - 0.2)]), strM)); } }
// 별빛 서커스: 바위 칸 = 줄무늬 곡예 받침대(북 두 단 + 별 공)
function circusDrum(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * Math.PI * 2; g.add(p);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.6, roughness: 0.3 });
  const tiers = [[0.62, 0.55, 0xd83a4a, 0xfff4f0], [0.46, 0.45, 0x3a5ad8, 0xffd040]]; let h = 0;
  for(const [r, ht, c1, c2] of tiers){ for(let i = 0; i < 12; i++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ht, 12, 1, true, i * Math.PI / 6, Math.PI / 6), new THREE.MeshStandardMaterial({ color: i % 2 ? c1 : c2, roughness: 0.6, side: THREE.DoubleSide })); m.position.y = h + ht / 2; p.add(m); }
    const lid = new THREE.Mesh(new THREE.CircleGeometry(r, 12), new THREE.MeshStandardMaterial({ color: 0xfff4f0, roughness: 0.6 })); lid.rotation.x = -Math.PI / 2; lid.position.y = h + ht; p.add(lid);
    for(const yy of [h + 0.03, h + ht - 0.03]){ const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 5, 16), gold); t.rotation.x = Math.PI / 2; t.position.y = yy; p.add(t); } h += ht; }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshStandardMaterial({ color: [0xff8ab8, 0x8ad8ff, 0xffd040][Math.floor(rand() * 3)], roughness: 0.35 })); ball.position.y = h + 0.28; p.add(ball);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 5, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); band.position.y = h + 0.28; band.rotation.x = 0.4; p.add(band); }
// 빛바랜 오르골 마을: 칸 구석 받침 위 오르골 상자(뚜껑 열림, 발레 인형), 태엽 칸 3개(금빛 점), 칸 테두리는 감긴 만큼 회색→금빛. 판 뒤 파스텔 집들과 도는 회전목마
const orgelG = new THREE.Group(); let orgelObjs = []; let carouselO = null;
const orgBoxM = new THREE.MeshStandardMaterial({ color: 0xd88aa8, roughness: 0.45, flatShading: true }); const orgGoldM = new THREE.MeshStandardMaterial({ color: 0xe8c860, metalness: 0.6, roughness: 0.3 }); const orgPostM = new THREE.MeshStandardMaterial({ color: 0xf4ece4, roughness: 0.6, flatShading: true });
const WIND_COL = [0xb89ad8, 0xe8c8a0, 0xf0b850, 0xffd040];
function orgelObj(){ const o = new THREE.Group();
  const ringM = new THREE.MeshBasicMaterial({ color: 0xb89ad8, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.5, S * 1.72, 6), ringM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const zoneM = new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const zone = new THREE.Mesh(new THREE.RingGeometry(S * 4.6, S * 4.85, 6), zoneM); zone.rotation.x = -Math.PI / 2; zone.rotation.z = Math.PI / 6; zone.position.y = 0.05; o.add(zone);
  const box = new THREE.Group(); box.position.set(S * 0.46, 0, -S * 0.42); box.scale.setScalar(2.1); o.add(box);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), orgPostM); post.position.y = 0.21; box.add(post);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.36), orgBoxM); body.position.y = 0.57; body.castShadow = true; box.add(body);
  for(const y of [0.42, 0.72]){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.035, 0.4), orgGoldM); b.position.y = y; box.add(b); }
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.36), orgBoxM); lid.position.set(0, 0.88, -0.17); lid.rotation.x = -1.0; box.add(lid);
  const doll = new THREE.Group(); doll.add(Object.assign(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })), {})); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshStandardMaterial({ color: 0xf0d0b8 })); hd.position.y = 0.11; doll.add(hd); doll.position.set(0, 0.8, 0.02); box.add(doll);
  const key = new THREE.Group(); const ks = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), orgGoldM); ks.rotation.z = Math.PI / 2; key.add(ks); for(const sd of [-1, 1]){ const r = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 5, 10), orgGoldM); r.position.set(0.09, sd * 0.065, 0); key.add(r); } key.position.set(0.3, 0.57, 0); box.add(key);
  const pips = []; for(let i = 0; i < 3; i++){ const m = new THREE.MeshBasicMaterial({ color: 0x6a6a78, toneMapped: false }); const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), m); p.position.set(-0.16 + i * 0.16, 1.12, 0); box.add(p); pips.push(p); }
  const notes = []; for(let i = 0; i < 6; i++){ const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex(), color: 0xffe8a0, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); d.userData = { a: i * 1.05, h: i / 6 }; d.scale.setScalar(0.32); o.add(d); notes.push(d); }
  o.userData = { ringM, zoneM, doll, key, pips, notes, wind: 0, flash: 0 }; return o; }
let _noteTex = null; function noteTex(){ if(_noteTex) return _noteTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = '#6a3a5a'; x.strokeText('♪', 32, 34); x.fillStyle = '#ffffff'; x.fillText('♪', 32, 34); _noteTex = new THREE.CanvasTexture(c); _noteTex.colorSpace = THREE.SRGBColorSpace; return _noteTex; }
export function setOrgels(list, ev, reset){ if(!orgelG.parent) E.scene.add(orgelG); if(reset){ for(const f of orgelObjs) orgelG.remove(f.o); orgelObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); orgelObjs = orgelObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; orgelG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = orgelObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = orgelObj(); o.position.copy(flyPos(h.q, h.r)); orgelG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; orgelObjs.push(f); }
    f.o.userData.wind = h.wind || 0; if(ev && (ev.plays || []).some(x => x.q === h.q && x.r === h.r)) f.o.userData.flash = 1; } }
function updateOrgels(t){ for(const f of orgelObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.012); const w = u.wind;
    u.pips.forEach((p, i) => { p.material.color.setHex(i < w ? 0xffd040 : 0x6a6a78); p.scale.setScalar(i < w ? 1 + Math.sin(t * 4 + i) * 0.12 : 0.85); });
    u.ringM.color.setHex(WIND_COL[w] || 0xb89ad8); u.ringM.opacity = 0.6 + w * 0.1 + (w >= 2 ? Math.sin(t * 5) * 0.12 : 0);
    u.zoneM.opacity = (w >= 2 ? 0.18 + Math.sin(t * 3) * 0.08 : 0) + u.flash * 0.6;
    u.doll.rotation.y += 0.01 + w * 0.02 + u.flash * 0.2; u.key.rotation.x += 0.01 + w * 0.03 + u.flash * 0.3;
    for(const d of u.notes){ const v = d.userData; const h = (v.h + t * 0.4) % 1; d.position.set(S * 0.46 + Math.cos(v.a + t * 0.7) * 0.5, 1.9 + h * 1.8, -S * 0.42 + Math.sin(v.a + t * 0.7) * 0.5); d.material.opacity = (w >= 1 ? 0.25 * w : 0) * (1 - h) + u.flash * (1 - h); } }
  if(carouselO){ carouselO.userData.spin.rotation.y = t * 0.35; for(const [i, h] of carouselO.userData.horses.entries()) h.position.y = 1.2 + Math.sin(t * 1.6 + i * 1.3) * 0.35; } }
function orgelTown(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2, -1.6, minZ - 6); g.add(o);
  const wallCs = [0xf4d8e0, 0xe8e0f8, 0xfff0d0, 0xd8f0e8, 0xf8e0d0]; const roofCs = [0x8a5a8a, 0x5a6aa8, 0xc87a5a, 0x5a8a7a, 0xa85a6a];
  for(let i = 0; i < 7; i++){ const x = -13 + i * 4.3 + (i % 2) * 0.6; if(Math.abs(x) < 3.2) continue; const h = 2.6 + (i % 3) * 0.8; const hs = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.4), new THREE.MeshStandardMaterial({ color: wallCs[i % 5], roughness: 0.8, flatShading: true })); wall.position.y = h / 2; hs.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.8, 4), new THREE.MeshStandardMaterial({ color: roofCs[i % 5], roughness: 0.7, flatShading: true })); roof.position.y = h + 0.9; roof.rotation.y = Math.PI / 4; hs.add(roof);
    for(const wx of [-0.6, 0.6]){ const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false })); win.position.set(wx, h * 0.6, 1.21); hs.add(win); }
    hs.position.set(x, 0, (i % 2) * -1.2); o.add(hs); }
  const car = new THREE.Group(); car.position.set(0, 0, 0.5); o.add(car); const spin = new THREE.Group(); car.add(spin);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0xf4ece4, roughness: 0.6 })); base.position.y = 0.25; car.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.2, 10), orgGoldM); pole.position.y = 2.3; car.add(pole);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 16), new THREE.MeshStandardMaterial({ color: 0xd88aa8, roughness: 0.6, flatShading: true })); roof.position.y = 5.1; spin.add(roof);
  for(let i = 0; i < 8; i++){ const st = new THREE.Mesh(new THREE.ConeGeometry(3.42, 1.8, 16, 1, true, i * Math.PI / 4, Math.PI / 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide })); st.position.y = 5.11; spin.add(st); }
  const flag = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 6), orgGoldM); flag.position.y = 6.3; spin.add(flag);
  const horses = []; const hCs = [0xffffff, 0xf8d8e8, 0xd8e8ff, 0xfff0c0];
  for(let i = 0; i < 4; i++){ const a = i * Math.PI / 2; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 6), orgGoldM); rod.position.set(Math.cos(a) * 2.3, 2.3, Math.sin(a) * 2.3); spin.add(rod);
    const hs = new THREE.Group(); const bd = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 3, 8), new THREE.MeshStandardMaterial({ color: hCs[i], roughness: 0.5 })); bd.rotation.z = Math.PI / 2; hs.add(bd); const hd = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.35, 3, 6), bd.material); hd.position.set(0.5, 0.35, 0); hd.rotation.z = -0.5; hs.add(hd);
    hs.position.set(Math.cos(a) * 2.3, 1.2, Math.sin(a) * 2.3); hs.rotation.y = -a + Math.PI / 2; spin.add(hs); horses.push(hs); }
  carouselO = car; car.userData = { spin, horses }; }
// 잠든 거인의 정원: 숨 돌기(칸 구석의 이끼 바위 + 칸 테두리 빛). 솟으면 바위가 올라오고 초록빛, 가라앉으면 납작해지고 노란 점선(다음에 솟음). 판 뒤 잠든 거인 머리
const knollG = new THREE.Group(); let knollObjs = []; let giantO = null;
const knollRockM = new THREE.MeshStandardMaterial({ color: 0x9a9a86, roughness: 0.95, flatShading: true }); const knollMossM = new THREE.MeshStandardMaterial({ color: 0x5aa03a, roughness: 0.95, flatShading: true });
function knollObj(){ const o = new THREE.Group();
  const ringM = new THREE.MeshBasicMaterial({ color: 0xc8ff7a, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(S * 1.5, S * 1.72, 6), ringM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.04; o.add(ring);
  const fillM = new THREE.MeshBasicMaterial({ color: 0xc8ff7a, transparent: true, opacity: 0.15, depthWrite: false, toneMapped: false });
  const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 1.5, 6), fillM); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = 0.03; o.add(fill);
  const hump = new THREE.Group(); hump.position.set(S * 0.48, 0, -S * 0.42); hump.scale.setScalar(1.85); const humpW = new THREE.Group(); humpW.add(hump); o.add(humpW);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), knollRockM); rock.scale.set(1.1, 0.9, 1); rock.position.y = 0.3; rock.castShadow = true; hump.add(rock);
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.3), knollMossM); moss.scale.set(1.12, 0.6, 1.05); moss.position.y = 0.5; hump.add(moss);
  for(const [x, z, r] of [[0.42, 0.18, 0.14], [-0.3, 0.3, 0.11], [0.1, -0.42, 0.12]]){ const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), knollRockM); p.position.set(x, r * 0.6, z); hump.add(p); }
  const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 5), new THREE.MeshStandardMaterial({ color: 0x8ad86a, roughness: 0.7 })); sprout.position.set(0.05, 0.86, 0); hump.add(sprout);
  const puffs = []; for(let i = 0; i < 8; i++){ const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xfff4c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); d.userData = { a: i * 0.78, h: i / 8 }; d.scale.setScalar(0.22); o.add(d); puffs.push(d); }
  o.userData = { ring, ringM, fillM, hump: humpW, puffs, lv: 1, want: 1, flash: 0 }; return o; }
export function setKnolls(list, ev, reset){ if(!knollG.parent) E.scene.add(knollG); if(reset){ for(const f of knollObjs) knollG.remove(f.o); knollObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); knollObjs = knollObjs.filter(f => { if(want.has(key(f.q, f.r))) return true; knollG.remove(f.o); return false; });
  for(const [k, h] of want){ let f = knollObjs.find(f => key(f.q, f.r) === k); if(!f){ const o = knollObj(); o.position.copy(flyPos(h.q, h.r)); knollG.add(o); f = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; o.userData.lv = h.up ? 1 : 0; knollObjs.push(f); }
    f.o.userData.want = h.up ? 1 : 0; if(ev && ((ev.tosses || []).some(x => x.q === h.q && x.r === h.r) || (ev.rises || []).some(x => x.q === h.q && x.r === h.r))) f.o.userData.flash = 1; } }
function updateKnolls(t){ for(const f of knollObjs){ const u = f.o.userData; if(f.pop !== undefined){ f.pop = Math.min(1, f.pop + 1 / 25); f.o.scale.setScalar(0.2 + 0.8 * f.pop); if(f.pop >= 1) f.pop = undefined; }
    u.lv += (u.want - u.lv) * 0.08; u.flash = Math.max(0, u.flash - 0.02); const lv = u.lv;
    u.hump.scale.set(1, 0.3 + 0.7 * lv + u.flash * 0.25, 1); u.hump.position.y = -0.12 * (1 - lv) + Math.sin(t * 0.9 + f.q) * 0.02 * lv;
    u.ringM.color.setHex(u.want ? 0xc8ff7a : 0xffe08a); u.ringM.opacity = u.want ? 0.55 + Math.sin(t * 2.2) * 0.15 : 0.25 + Math.sin(t * 4) * 0.12; u.fillM.color.setHex(u.want ? 0xc8ff7a : 0xffe08a); u.fillM.opacity = u.want ? 0.16 + u.flash * 0.3 : 0.06;
    for(const d of u.puffs){ const v = d.userData; const h = (v.h + t * 0.35) % 1; d.position.set(S * 0.48 + Math.cos(v.a + t * 0.5) * 0.35, 0.6 + h * 1.6, -S * 0.36 + Math.sin(v.a + t * 0.5) * 0.35); d.material.opacity = (lv * 0.5 + u.flash) * (1 - h); } }
  if(giantO){ const b = 1 + Math.sin(t * 0.55) * 0.025; giantO.userData.head.scale.set(b, b, b); giantO.userData.chest.scale.y = 1 + Math.sin(t * 0.55) * 0.05; for(const z of giantO.userData.zs){ const k = (t * 0.25 + z.userData.ph) % 1; z.position.set(z.userData.x + k * 1.6, z.userData.y + k * 3.2, z.userData.z); z.material.opacity = Math.sin(k * Math.PI) * 0.9; z.scale.setScalar(0.6 + k * 1.1); } } }
let _gzTex = null; function zTex(){ if(_gzTex) return _gzTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = '#3a5a2a'; x.strokeText('Z', 32, 34); x.fillStyle = '#ffffff'; x.fillText('Z', 32, 34); _gzTex = new THREE.CanvasTexture(c); _gzTex.colorSpace = THREE.SRGBColorSpace; return _gzTex; }
function giantSleeper(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2 - 2, -1.2, minZ - 7); o.rotation.y = 0.25; g.add(o); giantO = o;
  const skin = new THREE.MeshStandardMaterial({ color: 0xa8a090, roughness: 0.95, flatShading: true }); const moss = new THREE.MeshStandardMaterial({ color: 0x5a9a3a, roughness: 0.95, flatShading: true }); const dark = new THREE.MeshStandardMaterial({ color: 0x3a3a30, roughness: 0.9 });
  const head = new THREE.Group(); head.position.set(-4, 2.6, 0); o.add(head);
  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), skin); skull.scale.set(1, 0.9, 0.95); skull.castShadow = true; head.add(skull);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(3.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), moss); cap.position.y = 0.4; cap.rotation.z = 0.35; head.add(cap);
  const nose = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), skin); nose.position.set(0.6, -0.3, 3.1); nose.scale.set(0.8, 1, 0.9); head.add(nose);
  for(const sd of [-1, 1]){ const lid = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 5, 12, Math.PI), dark); lid.position.set(0.6 + sd * 1.25, 0.55, 3.0); lid.rotation.set(0, sd * 0.25, Math.PI); head.add(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.5), moss); brow.position.set(0.6 + sd * 1.25, 1.25, 2.85); brow.rotation.z = sd * -0.15; head.add(brow); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 5, 12, Math.PI), dark); mouth.position.set(0.6, -1.3, 2.95); head.add(mouth);
  const beard = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), moss); beard.position.set(0.4, -2.4, 1.8); beard.scale.set(1.3, 0.9, 0.8); head.add(beard);
  const chest = new THREE.Group(); chest.position.set(4, 0, -0.5); o.add(chest);
  const body = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin); body.scale.set(1.6, 0.7, 0.9); chest.add(body);
  const back = new THREE.Mesh(new THREE.SphereGeometry(5.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 3), moss); back.scale.set(1.62, 0.75, 0.92); back.position.y = 0.6; chest.add(back);
  const trees = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: 0.8, flatShading: true }); const trunk = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.9 });
  for(const [x, z, s] of [[-3, 0.5, 1], [-0.5, -1, 1.3], [2.5, 0.6, 0.9], [5, -0.8, 1.1], [-5.6, -0.4, 0.8], [1, 1.8, 0.7]]){ const tg = new THREE.Group(); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 5), trunk); tk.position.y = 0.45; tg.add(tk); const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 6), trees); c1.position.y = 1.4; tg.add(c1); tg.position.set(x, 3.6 - Math.abs(x) * 0.18, z); tg.scale.setScalar(s); chest.add(tg); }
  const zs = []; for(let i = 0; i < 3; i++){ const z = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); z.userData = { ph: i / 3, x: -2.2, y: 5.4, z: 1.5 }; o.add(z); zs.push(z); }
  o.userData = { head, chest, zs }; }
// 별빛 사막 기차: 화물칸(나무 짐칸+별빛 테두리+흐르는 화살 무늬), 판 뒤 밤기차
const beltG = new THREE.Group(); let beltObjs = []; let dTrain = null;
const beltWoodM = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85, flatShading: true }); const beltRimM = new THREE.MeshStandardMaterial({ color: 0x3a3a4a, metalness: 0.6, roughness: 0.4 });
const beltGlowM = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const beltArrowM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function beltCart(ang){ const o = new THREE.Group(); const r = new THREE.Group(); r.rotation.y = ang; o.add(r);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(S * 1.35, 0.12, S * 0.95), beltWoodM); bed.position.y = 0.1; bed.receiveShadow = true; r.add(bed);
  for(const z of [-1, 1]){ const rail = new THREE.Mesh(new THREE.BoxGeometry(S * 1.5, 0.06, 0.06), beltRimM); rail.position.set(0, 0.05, z * S * 0.38); r.add(rail); }
  for(const x of [-1, 1]) for(const z of [-1, 1]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), beltRimM); w.rotation.x = Math.PI / 2; w.position.set(x * S * 0.45, 0.08, z * S * 0.5); r.add(w); }
  const glow = new THREE.Mesh(new THREE.RingGeometry(S * 0.78, S * 0.88, 6), beltGlowM); glow.rotation.x = -Math.PI / 2; glow.rotation.z = Math.PI / 6; glow.position.y = 0.03; o.add(glow);
  const arrows = []; for(let i = 0; i < 3; i++){ const sh = new THREE.Shape(); sh.moveTo(-0.1, -0.16); sh.lineTo(0.08, 0); sh.lineTo(-0.1, 0.16); sh.lineTo(-0.02, 0); sh.lineTo(-0.1, -0.16); const a = new THREE.Mesh(new THREE.ShapeGeometry(sh), beltArrowM); a.rotation.x = -Math.PI / 2; a.position.y = 0.17; r.add(a); arrows.push(a); }
  const crM = new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.8, flatShading: true }); const cr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), crM); cr.position.set(-S * 0.45, 0.28, S * 0.22); cr.rotation.y = 0.3; cr.castShadow = true; r.add(cr); const cr2 = cr.clone(); cr2.scale.setScalar(0.75); cr2.position.set(-S * 0.42, 0.25, -S * 0.25); cr2.rotation.y = -0.4; r.add(cr2);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.9, flatShading: true })); sk.scale.y = 0.75; sk.position.set(S * 0.5, 0.24, -S * 0.25); r.add(sk);
  o.userData = { arrows, flash: 0 }; return o; }
export function setBelts(list, ev, reset){ if(!beltG.parent) E.scene.add(beltG); if(reset){ for(const b of beltObjs) beltG.remove(b.o); beltObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); beltObjs = beltObjs.filter(b => { const h = want.get(key(b.q, b.r)); if(h && h.d === b.d) return true; beltG.remove(b.o); return false; });
  for(const [k, h] of want){ if(beltObjs.some(b => key(b.q, b.r) === k)) continue; const a = hexPos(h.q, h.r), n = hexPos(h.q + DIRS[h.d][0], h.r + DIRS[h.d][1]); const ang = -Math.atan2(n.z - a.z, n.x - a.x); const o = beltCart(ang); o.position.copy(flyPos(h.q, h.r)); beltG.add(o); beltObjs.push({ o, q: h.q, r: h.r, d: h.d, pop: reset ? undefined : 0 }); }
  if(ev && (ev.moves || []).length) for(const b of beltObjs) b.o.userData.flash = 1; }
function updateBelts(t){ for(const b of beltObjs){ const u = b.o.userData; if(b.pop !== undefined){ b.pop = Math.min(1, b.pop + 1 / 25); b.o.scale.setScalar(0.2 + 0.8 * b.pop); if(b.pop >= 1) b.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.03); const sp = 0.6 + u.flash * 3; for(const [i, a] of u.arrows.entries()){ const k = ((t * sp + i / 3) % 1); a.position.x = (k - 0.5) * S * 1.1; a.material = beltArrowM; } }
  beltArrowM.opacity = 0.55 + Math.sin(t * 4) * 0.2; beltGlowM.opacity = 0.4 + Math.sin(t * 2) * 0.12;
  if(dTrain){ const u = dTrain.userData; for(const p of u.puffs){ p.position.y += 0.02; p.position.x -= 0.01; p.material.opacity = Math.max(0, p.material.opacity - 0.004); if(p.material.opacity <= 0){ p.position.set(u.sx, u.sy, u.sz); p.material.opacity = 0.5; } } u.lamp.material.opacity = 0.7 + Math.sin(t * 3) * 0.2; } }
function desertTrain(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2 - (maxX - minX) * 0.15, -0.4, minZ - 4); g.add(o); dTrain = o;
  const tr = trainMesh(); tr.scale.setScalar(2.4); o.add(tr);
  for(let i = -6; i <= 6; i++){ const sl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 2), beltWoodM); sl.position.set(i * 0.9, 0.02, 0); o.add(sl); } for(const z of [-0.6, 0.6]){ const rl = new THREE.Mesh(new THREE.BoxGeometry(12, 0.08, 0.1), beltRimM); rl.position.set(0, 0.09, z); o.add(rl); }
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xfff0b0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); lamp.position.set(2.3, 1.8, 0); lamp.scale.setScalar(3); o.add(lamp);
  const puffs = []; const sx = 1.4, sy = 3, sz = 0; for(let i = 0; i < 10; i++){ const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xd8d0f0, transparent: true, opacity: 0.5 * Math.random(), depthWrite: false })); p.position.set(sx - i * 0.1, sy + i * 0.3, sz); p.scale.setScalar(1.4); o.add(p); puffs.push(p); }
  o.userData = { puffs, lamp, sx, sy, sz }; }
function starCactus(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6; g.add(p); const m = new THREE.MeshStandardMaterial({ color: 0x4a7a5a, roughness: 0.8, flatShading: true });
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.9, 7), m); tr.position.y = 0.45; tr.castShadow = true; p.add(tr);
  for(const s2 of [-1, 1]){ const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.4, 6), m); arm.position.set(s2 * 0.2, 0.55 + s2 * 0.08, 0); p.add(arm); const el = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 6), m); el.rotation.z = Math.PI / 2; el.position.set(s2 * 0.13, 0.36 + s2 * 0.08, 0); p.add(el); }
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe08a })); fl.position.y = 0.92; p.add(fl);
  for(let i = 0; i < 3; i++){ const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + rand() * 0.08, 0), new THREE.MeshStandardMaterial({ color: 0x9a7a5a, flatShading: true })); const a = rand() * 6.28; r2.position.set(Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35); p.add(r2); } }
// 산호 등대 해구: 산호 등불(가지 산호+빛 구슬), 곁 1칸 빛 고리, 3칸 끌어당김 범위 점선, 판 뒤 가라앉은 등대
const coralG = new THREE.Group(); let coralObjs = []; let trenchTower = null;
const coralDeepMs = [0xe0485a, 0xff7a4a, 0xd85aa8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.18, flatShading: true })); const coralRockM = new THREE.MeshStandardMaterial({ color: 0x5a6a72, roughness: 0.9, flatShading: true });
const coralOrbM = new THREE.MeshBasicMaterial({ color: 0xfff0d8, toneMapped: false });
const coralNearM = new THREE.MeshBasicMaterial({ color: 0xff9a8a, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const coralRangeM = new THREE.MeshBasicMaterial({ color: 0x8af0ff, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function coralBeacon(){ const o = new THREE.Group(); const rand = Math.random;
  const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), coralRockM); base.scale.set(1.2, 0.45, 1.1); base.position.y = 0.1; base.castShadow = true; o.add(base);
  for(let i = 0; i < 4; i++){ const b = coralBranch(coralDeepMs[i % 3], i === 0 ? 1.3 : 0.8 + i * 0.12, i === 0 ? 0.18 : 0.13, rand); const a = i / 4 * 6.28 + 0.4; const r0 = i === 0 ? 0 : 0.24; b.position.set(Math.cos(a) * r0, 0.12, Math.sin(a) * r0); b.traverse(m => { if(m.isMesh) m.castShadow = true; }); o.add(b); }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 2.4, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb8a0, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); col.position.y = 1.2; o.add(col);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), coralOrbM); orb.position.y = 1.62; o.add(orb);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffb8a0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.position.y = 1.62; halo.scale.setScalar(1.0); o.add(halo);
  const near = new THREE.Mesh(new THREE.RingGeometry(S * 1.55, S * 1.75, 6), coralNearM); near.rotation.x = -Math.PI / 2; near.rotation.z = Math.PI / 6; near.position.y = 0.03; o.add(near);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.8, 6), coralNearM); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = 0.025; o.add(fill);
  const range = new THREE.Group(); for(let i = 0; i < 36; i++){ if(i % 2) continue; const a0 = i / 36 * Math.PI * 2; const seg = new THREE.Mesh(new THREE.RingGeometry(S * 5.1, S * 5.25, 4, 1, a0, Math.PI / 36), coralRangeM); seg.rotation.x = -Math.PI / 2; range.add(seg); } range.position.y = 0.04; o.add(range);
  o.userData = { orb, halo, range, flash: 0, ph: Math.random() * 6 }; return o; }
export function setCorals(list, ev, reset){ if(!coralG.parent) E.scene.add(coralG); if(reset){ for(const c of coralObjs) coralG.remove(c.o); coralObjs = []; }
  const want = new Map((list || []).map(h => [key(h.q, h.r), h])); coralObjs = coralObjs.filter(c => { if(want.has(key(c.q, c.r))) return true; coralG.remove(c.o); return false; });
  for(const [k, h] of want){ let c = coralObjs.find(c => key(c.q, c.r) === k); if(!c){ const o = coralBeacon(); o.position.copy(flyPos(h.q, h.r)); coralG.add(o); c = { o, q: h.q, r: h.r, pop: reset ? undefined : 0 }; coralObjs.push(c); }
    if(ev && ((ev.hits || []).some(x => x.c && x.c.q === h.q && x.c.r === h.r) || (ev.pulls || []).some(x => x.c && x.c.q === h.q && x.c.r === h.r))) c.o.userData.flash = 1; } }
function updateCorals(t){ for(const c of coralObjs){ const u = c.o.userData; if(c.pop !== undefined){ c.pop = Math.min(1, c.pop + 1 / 25); c.o.scale.setScalar(0.2 + 0.8 * c.pop); if(c.pop >= 1) c.pop = undefined; }
    u.flash = Math.max(0, u.flash - 0.02); const k = 0.5 + 0.5 * Math.sin(t * 2.2 + u.ph); u.orb.scale.setScalar(0.9 + k * 0.2 + u.flash * 0.6); u.halo.material.opacity = 0.25 + k * 0.15 + u.flash * 0.5; u.halo.scale.setScalar(0.9 + k * 0.2 + u.flash * 1.4); u.range.rotation.y = t * 0.15; }
  coralNearM.opacity = 0.22 + Math.sin(t * 2) * 0.08;
  if(trenchTower){ const u = trenchTower.userData; u.beam.rotation.y = t * 0.5; for(const b of u.bubbles){ b.position.y += 0.02; if(b.position.y > 14) b.position.y = 2; } } }
function trenchLight(g, minX, maxX, minZ){ const o = new THREE.Group(); o.position.set((minX + maxX) / 2 + (maxX - minX) * 0.1, -3, minZ - 5.5); o.rotation.z = 0.08; g.add(o); trenchTower = o;
  const wall = new THREE.MeshStandardMaterial({ color: 0xe8e0d4, roughness: 0.8, flatShading: true }); const red = new THREE.MeshStandardMaterial({ color: 0xc85a5a, roughness: 0.8, flatShading: true });
  for(let i = 0; i < 4; i++){ const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.5 - i * 0.18, 1.6 - i * 0.18, 2.4, 12), i % 2 ? red : wall); seg.position.y = 1.2 + i * 2.4; o.add(seg); }
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.4, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.6, toneMapped: false, side: THREE.DoubleSide })); cab.position.y = 10.3; o.add(cab);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.4, 12), red); roof.position.y = 11.7; o.add(roof);
  const beam = new THREE.Group(); beam.position.y = 10.3; o.add(beam); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })); cone.rotation.z = Math.PI / 2; cone.position.x = 4.5; beam.add(cone);
  for(const [cx, cz, sc] of [[-2, 1, 1.4], [2.2, 0.4, 1.1], [0.4, 1.8, 1.2]]){ const b = coralBranch(coralMs[Math.floor(Math.abs(cx)) % 4], 2.2 * sc, 0.25, Math.random); b.position.set(cx, 0, cz); o.add(b); }
  const bubbles = []; for(let i = 0; i < 14; i++){ const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xd8f8ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); b.position.set((Math.random() - 0.5) * 3, 2 + Math.random() * 12, 1.6 + Math.random()); b.scale.setScalar(0.3); o.add(b); bubbles.push(b); }
  o.userData = { beam, bubbles }; }
function marshWillows(g, rand, minX, maxX, minZ, maxZ){ const bark = CM(0x3a3024); const leaf = new THREE.MeshStandardMaterial({ color: 0x3a5a34, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  for(const [fx, fz, sc] of [[-0.3, -5.5, 1.1], [0.15, -7, 1.3], [0.45, -5, 0.9]]){ const w = new THREE.Group(); w.position.set((minX + maxX) / 2 + (maxX - minX) * fx, -0.4, minZ + fz); w.scale.setScalar(sc); g.add(w);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 3.4, 8), bark); tr.position.y = 1.7; tr.rotation.z = (rand() - 0.5) * 0.2; w.add(tr); const cr = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 7), leaf); cr.scale.set(1.2, 0.7, 1.1); cr.position.y = 3.8; w.add(cr);
    for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; const len = 1.6 + rand() * 1.4; const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, len, 0.04), leaf); st.position.set(Math.cos(a) * 1.9, 3.6 - len / 2, Math.sin(a) * 1.6); st.rotation.y = -a; w.add(st); }
    for(let i = 0; i < 10; i++){ const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xd8ff6a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); d.scale.setScalar(0.35); const a = rand() * Math.PI * 2; d.position.set(Math.cos(a) * (1 + rand() * 1.4), 1 + rand() * 3.4, Math.sin(a) * (1 + rand() * 1.2)); d.userData = { sp: 1 + rand() * 2, ph: rand() * 6 }; w.add(d); wilDots.push(d); } } }
// 33막 거울 호수의 성: 칸 위 은빛 호수 거울(퍼지는 물결 고리), 물그림자 예고(아군 금빛·적 푸른빛 + 비친 자리에 거꾸로 선 그림자 칼), 판 뒤 호수 위 성과 물에 거꾸로 비친 성
const poolG = new THREE.Group(); const poolMap = new Map(); const lakeWarnG = new THREE.Group(); let lcFlags = [];
const poolM = new THREE.MeshStandardMaterial({ color: 0xb8e2f8, emissive: 0x5ab0e8, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.55, transparent: true, opacity: 0.92 });
const poolMarkM = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const poolRimM = new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const lWarnA = new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }); const lWarnE = new THREE.MeshBasicMaterial({ color: 0x5ab0ff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
const lGhostA = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }); const lGhostE = new THREE.MeshBasicMaterial({ color: 0x8ad0ff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
export function setPools(list, born){ if(!poolG.parent) E.scene.add(poolG); const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of poolMap) if(!want.has(k)){ poolG.remove(o); poolMap.delete(k); }
  for(const [k, h] of want){ if(poolMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; const o = new THREE.Group(); o.position.set(x, y, z);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(S * 0.76, 6), poolM); disk.rotation.x = -Math.PI / 2; disk.rotation.z = Math.PI / 6; disk.position.y = 0.075; o.add(disk);
    const rim = new THREE.Mesh(new THREE.RingGeometry(S * 0.74, S * 0.86, 6), poolRimM); rim.rotation.x = -Math.PI / 2; rim.rotation.z = Math.PI / 6; rim.position.y = 0.085; o.add(rim);
    const rips = []; for(let i = 0; i < 2; i++){ const rp = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })); rp.rotation.x = -Math.PI / 2; rp.position.y = 0.09; o.add(rp); rips.push(rp); }
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), poolRimM); arrow.position.set(0, 0.35, 0); o.add(arrow); const arrow2 = arrow.clone(); arrow2.rotation.x = Math.PI; arrow2.position.y = 0.62; o.add(arrow2);
    const gl = []; if(!iceGlintM.map){ iceGlintM.map = glintTex(); iceGlintM.needsUpdate = true; } for(let i = 0; i < 2; i++){ const sp = new THREE.Sprite(iceGlintM.clone()); sp.position.set((i ? -0.3 : 0.32) * S, 0.2, (i ? 0.25 : -0.2) * S); sp.scale.setScalar(0.3); o.add(sp); gl.push(sp); }
    if(h.mq !== undefined && (h.mq !== h.q || h.mr !== h.r) && E.tileY.has(key(h.mq, h.mr))){ const mp = hexPos(h.mq, h.mr); const my = E.tileY.get(key(h.mq, h.mr)); const mk = new THREE.Group(); mk.position.set(mp.x - x, my - y, mp.z - z); const mr = new THREE.Mesh(new THREE.RingGeometry(S * 0.5, S * 0.58, 6), poolMarkM); mr.rotation.x = -Math.PI / 2; mr.rotation.z = Math.PI / 6; mr.position.y = 0.1; mk.add(mr); const ar = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), poolMarkM); ar.rotation.x = Math.PI; ar.position.y = 0.3; mk.add(ar); o.add(mk); }
    o.userData = { rips, gl, arrow, arrow2, ph: h.q * 0.7 + h.r * 0.4, pop: born && born.some(b => b.q === h.q && b.r === h.r) ? 0 : undefined }; poolG.add(o); poolMap.set(k, o); } }
export function setLakeWarn(plans){ if(!lakeWarnG.parent) E.scene.add(lakeWarnG); while(lakeWarnG.children.length){ const c = lakeWarnG.children.pop(); c.traverse(m => { if(m.geometry) m.geometry.dispose(); }); }
  for(const p of plans || []){ const al = p.side === 'ally'; for(const h of p.hexes){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.84, 6), al ? lWarnA : lWarnE); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.13 + (al ? 0 : 0.01), z); m.renderOrder = 3; lakeWarnG.add(m); }
    const { x, z } = hexPos(p.to.q, p.to.r); const y = E.tileY.get(key(p.to.q, p.to.r)) || TOP; const gh = new THREE.Group(); gh.position.set(x, y + 2.3, z); gh.userData.ghost = y + 2.3;
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.04), al ? lGhostA : lGhostE); gh.add(bl); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 4), al ? lGhostA : lGhostE); tip.rotation.x = Math.PI; tip.position.y = -0.9; gh.add(tip); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), al ? lGhostA : lGhostE); gd.position.y = 0.72; gh.add(gd); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), al ? lGhostA : lGhostE); hd.position.y = 0.92; gh.add(hd); lakeWarnG.add(gh);
    { const f = hexPos(p.from.q, p.from.r); const fy = (E.tileY.get(key(p.from.q, p.from.r)) || TOP) + 0.3; const ty = y + 0.3; const dx = x - f.x, dz = z - f.z, L = Math.hypot(dx, dz); const n = Math.max(2, Math.floor(L / 0.45)); for(let i = 0; i < n; i += 2){ const k0 = i / n, k1 = Math.min(1, (i + 1) / n); const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, Math.max(0.05, L * (k1 - k0)), 5), al ? lGhostA : lGhostE); seg.position.set(f.x + dx * (k0 + k1) / 2, fy + (ty - fy) * (k0 + k1) / 2 + Math.sin((k0 + k1) / 2 * Math.PI) * 0.5, f.z + dz * (k0 + k1) / 2); seg.rotation.set(0, -Math.atan2(dz, dx), Math.PI / 2); lakeWarnG.add(seg); } } } }
function updatePools(t){ for(const o of poolMap.values()){ const u = o.userData; u.rips.forEach((rp, i) => { const k = ((t * 0.5 + u.ph + i * 0.5) % 1); rp.scale.setScalar(0.1 + k * S * 0.7); rp.material.opacity = (1 - k) * 0.7; }); u.gl.forEach((sp, i) => { const k = Math.max(0, Math.sin(t * 2.2 + u.ph * 3 + i * 2.1)); sp.material.opacity = k; sp.scale.setScalar(0.12 + k * 0.3); }); u.arrow.position.y = 0.35 + Math.sin(t * 2 + u.ph) * 0.04; u.arrow2.position.y = 0.62 - Math.sin(t * 2 + u.ph) * 0.04; if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); o.scale.setScalar(0.3 + 0.7 * u.pop); if(u.pop >= 1) u.pop = undefined; } }
  if(lakeWarnG.children.length){ const k = 0.34 + Math.sin(t * 6) * 0.12; lWarnA.opacity = k; lWarnE.opacity = k; for(const c of lakeWarnG.children) if(c.userData.ghost){ c.position.y = c.userData.ghost + Math.sin(t * 3) * 0.15; c.rotation.y = t * 1.5; } }
  for(const f of lcFlags) f.rotation.y = Math.sin(t * 3 + f.userData.ph) * 0.35; }
function lakeCastle(g, rand, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2; const stone = CM(0xd8dce8); const roof = CM(0x4a6ab8); const flagM = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, side: THREE.DoubleSide, roughness: 0.6 });
  const build = (mats) => { const c = new THREE.Group(); const keep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 2.4), mats.s); keep.position.y = 1.8; c.add(keep); const kr = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.8, 4), mats.r); kr.position.y = 4.5; kr.rotation.y = Math.PI / 4; c.add(kr);
    for(const [tx, th] of [[-2.6, 4.4], [2.6, 4.4], [-1.2, 5.6], [1.2, 5.2]]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, th, 10), mats.s); tw.position.set(tx, th / 2, tx > 0 ? 0.3 : -0.2); c.add(tw); const tr = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.5, 10), mats.r); tr.position.set(tx, th + 0.75, tw.position.z); c.add(tr);
      if(mats.flag){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), mats.s); pole.position.set(tx, th + 1.85, tw.position.z); c.add(pole); const fl = new THREE.Group(); fl.position.set(tx, th + 2.1, tw.position.z); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.32), mats.flag); pl.position.x = 0.3; fl.add(pl); fl.userData.ph = tx; c.add(fl); lcFlags.push(fl); } }
    for(const sx of [-1, 1]){ const wl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 1.0), mats.s); wl.position.set(sx * 1.9, 0.9, 0.5); c.add(wl); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), mats.w); win.position.set(0, 2.4, 1.21); c.add(win); return c; };
  const winM = new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false, side: THREE.DoubleSide });
  const castle = build({ s: stone, r: roof, flag: flagM, w: winM }); castle.position.set(cx - (maxX - minX) * 0.3, -0.4, minZ - 6.5); castle.scale.setScalar(0.8); g.add(castle);
  const ref = (c, o) => { const m = c.clone(); m.transparent = true; m.opacity = o; m.side = THREE.DoubleSide; m.depthWrite = false; return m; };
  const mirror = build({ s: ref(stone, 0.35), r: ref(roof, 0.35), w: ref(winM, 0.4) }); mirror.scale.set(0.8, -0.8, 0.8); mirror.position.set(castle.position.x, -0.5, castle.position.z); g.add(mirror);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x5a8ab8, roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.72, depthWrite: false })); lake.rotation.x = -Math.PI / 2; lake.position.set(cx, -0.45, (minZ + maxZ) / 2); lake.renderOrder = 1; g.add(lake);
  const moonM = new THREE.MeshBasicMaterial({ color: 0xfff8e0, toneMapped: false, fog: false }); const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), moonM); moon.position.set(cx + (maxX - minX) * 0.2, 12, minZ - 22); g.add(moon); const mr = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.3, toneMapped: false, fog: false, depthWrite: false })); mr.rotation.x = -Math.PI / 2; mr.scale.set(1, 2.2, 1); mr.position.set(moon.position.x, -0.43, minZ - 12); g.add(mr); }
// 31막 유성우 천문대: 칸 위 놋쇠 망원경, 유성 예고(아군 겨눔 금빛·적 겨눔 붉은빛 + 하늘에 멈춘 별똥), 판 뒤 돔 천문대와 별똥별
const scopeG = new THREE.Group(); const scopeMap = new Map(); const meteorWarnG = new THREE.Group(); let shootStars = []; let domeScope = null;
const obsBrassM = new THREE.MeshStandardMaterial({ color: 0xc8963a, metalness: 0.65, roughness: 0.3 }); const obsTripodM = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.8 }); const obsLensM = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x6ab8ff, emissiveIntensity: 0.9, roughness: 0.1 });
const mWarnA = new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }); const mWarnE = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
const mStarA = new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false }); const mStarE = new THREE.MeshBasicMaterial({ color: 0xff8a6a, toneMapped: false });
function scopeObj(){ const o = new THREE.Group(); for(let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), obsTripodM); l.position.set(Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); o.add(l); }
  const tube = new THREE.Group(); tube.position.y = 0.88; const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 10), obsBrassM); tube.add(tb); const ln = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), obsLensM); ln.position.y = 0.426; ln.rotation.x = -Math.PI / 2; tube.add(ln); const ey = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 8), obsBrassM); ey.position.y = -0.48; tube.add(ey); tube.rotation.z = 0.7; o.add(tube); o.userData.tube = tube; o.scale.setScalar(1.8); return o; }
export function setScopes(list, born){ if(!scopeG.parent) E.scene.add(scopeG); const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of scopeMap) if(!want.has(k)){ scopeG.remove(o); scopeMap.delete(k); }
  for(const [k, h] of want){ if(scopeMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; const o = new THREE.Group(); o.position.set(x + S * 0.42, y, z - S * 0.3);
    const so = scopeObj(); o.add(so); const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.76, S * 0.86, 6), mWarnA); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(-S * 0.42, 0.06, S * 0.3); o.add(ring);
    o.userData = { tube: so.userData.tube, ph: h.q * 0.9 + h.r, pop: born && born.some(b => b.q === h.q && b.r === h.r) ? 0 : undefined }; scopeG.add(o); scopeMap.set(k, o); } }
export function setMeteorWarn(plans){ if(!meteorWarnG.parent) E.scene.add(meteorWarnG); while(meteorWarnG.children.length){ const c = meteorWarnG.children.pop(); if(c.geometry) c.geometry.dispose(); }
  for(const p of plans || []){ const al = p.side === 'ally'; for(const h of p.hexes){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.84, 6), al ? mWarnA : mWarnE); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.13 + (al ? 0 : 0.01), z); m.renderOrder = 3; meteorWarnG.add(m); }
    const { x, z } = hexPos(p.to.q, p.to.r); const y = E.tileY.get(key(p.to.q, p.to.r)) || TOP; const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), al ? mStarA : mStarE); st.position.set(x, y + 3.6, z); st.userData.star = true; meteorWarnG.add(st);
    { const f = hexPos(p.from.q, p.from.r); const fy = (E.tileY.get(key(p.from.q, p.from.r)) || TOP) + 0.35; const ty = y + 0.35; const dx = x - f.x, dz = z - f.z, L = Math.hypot(dx, dz); const n = Math.max(2, Math.floor(L / 0.45)); for(let i = 0; i < n; i += 2){ const k0 = i / n, k1 = Math.min(1, (i + 1) / n); const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, L * (k1 - k0), 5), al ? mStarA : mStarE); seg.position.set(f.x + dx * (k0 + k1) / 2, fy + (ty - fy) * (k0 + k1) / 2 + Math.sin((k0 + k1) / 2 * Math.PI) * 0.8, f.z + dz * (k0 + k1) / 2); seg.rotation.set(0, -Math.atan2(dz, dx), Math.PI / 2); meteorWarnG.add(seg); } }
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.2, 2.2, 6), al ? mWarnA : mWarnE); tr.position.set(x - 0.7, y + 4.6, z - 0.4); tr.rotation.set(0.3, 0, 0.6); meteorWarnG.add(tr); } }
function updateScopes(t){ for(const o of scopeMap.values()){ const u = o.userData; u.tube.rotation.y = Math.sin(t * 0.4 + u.ph) * 0.6; if(u.pop !== undefined){ u.pop = Math.min(1, u.pop + 1 / 30); o.scale.setScalar(0.3 + 0.7 * u.pop); if(u.pop >= 1) u.pop = undefined; } }
  if(meteorWarnG.children.length){ const k = 0.38 + Math.sin(t * 7) * 0.14; mWarnA.opacity = k; mWarnE.opacity = k; for(const c of meteorWarnG.children) if(c.userData.star){ c.rotation.y = t * 3; c.scale.setScalar(1 + Math.sin(t * 8) * 0.15); } }
  for(const s2 of shootStars){ s2.k += 1 / 60 * s2.v; if(s2.k > 1){ s2.k = -Math.random() * 2; } const k = Math.max(0, s2.k); s2.m.position.set(s2.x0 + k * 14, s2.y0 - k * 6, s2.z0); s2.m.material.opacity = s2.k < 0 ? 0 : Math.sin(k * Math.PI) * 0.9; }
  if(domeScope) domeScope.rotation.y = Math.sin(t * 0.15) * 0.5; }
function observatoryDome(g, rand, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2; const stone = CM(0xb8b4c8); const dm = CM(0x8a8aa8); const gd = obsBrassM;
  const base = new THREE.Group(); base.position.set(cx + (maxX - minX) * 0.22, -0.4, minZ - 6); g.add(base); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 3, 16), stone); cyl.position.y = 1.5; cyl.castShadow = true; base.add(cyl);
  const dome = new THREE.Group(); dome.position.y = 3; base.add(dome); const hs = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 10, 0.35, Math.PI * 2 - 0.7, 0, Math.PI / 2), dm); dome.add(hs); dome.rotation.y = -Math.PI / 2 + 0.3;
  const big = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 4.4, 12), gd); big.position.set(0, 1.6, 1.2); big.rotation.x = 0.7; dome.add(big); domeScope = dome;
  for(const sx of [-1, 1]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 4, 8), stone); tw.position.set(cx - (maxX - minX) * 0.3 + sx * 1.6, 1.6, minZ - 5); g.add(tw); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.2, 8), dm); cap.position.set(tw.position.x, 4.2, tw.position.z); g.add(cap); }
  for(let i = 0; i < 6; i++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.08, 2.4, 5), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false })); m.rotation.z = Math.PI / 2 + 0.4; g.add(m); shootStars.push({ m, x0: minX - 10 + rand() * (maxX - minX), y0: 12 + rand() * 6, z0: minZ - 10 - rand() * 8, k: -rand() * 2, v: 0.6 + rand() * 0.5 }); }
  const stars = new THREE.BufferGeometry(); const sp = []; for(let i = 0; i < 200; i++) sp.push(cx + (rand() - 0.5) * 90, 8 + rand() * 24, minZ - 16 - rand() * 20); stars.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xfff4d0, size: 0.2, fog: false }))); }
// 30막 오로라 빙하 정상: 얇은 얼음 판(금 간 정도), 깨진 크레바스, 오로라 예고 칸, 판 뒤 빙하 봉우리와 하늘의 오로라 띠
const iceG = new THREE.Group(); const iceMap = new Map(); const auroraWarnG = new THREE.Group(); let auroraBands = [];
const iceSlabM = new THREE.MeshStandardMaterial({ color: 0xf0fbff, emissive: 0x8ad8ff, emissiveIntensity: 0.5, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.9, flatShading: true });
function glintTex(){ const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(200,240,255,0.6)'); g.addColorStop(1, 'rgba(200,240,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(15, 0, 2, 32); x.fillRect(0, 15, 32, 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const iceGlintM = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false });
const iceRimM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
const crackM = new THREE.MeshBasicMaterial({ color: 0x2a5a8a, transparent: true, opacity: 0.85, depthWrite: false }); const holeM = new THREE.MeshBasicMaterial({ color: 0x0a1a34 }); const holeRimM = new THREE.MeshStandardMaterial({ color: 0xeef8ff, roughness: 0.3, flatShading: true });
const auroraFillM = new THREE.MeshBasicMaterial({ color: 0x5affb0, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }); const auroraEdgeM = new THREE.MeshBasicMaterial({ color: 0xb08cff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
function crackLines(n){ const pts = []; const r = S * 0.7; for(let i = 0; i < n; i++){ let a = i / n * 6.28 + 0.4, x = 0, z = 0; for(let k = 0; k < 3; k++){ const nx = x + Math.cos(a) * r / 3, nz = z + Math.sin(a) * r / 3; pts.push(x, 0, z, nx, 0, nz); x = nx; z = nz; a += (k % 2 ? 0.5 : -0.5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g; }
export function setIce(list){ if(!iceG.parent) E.scene.add(iceG); if(!iceGlintM.map){ iceGlintM.map = glintTex(); iceGlintM.needsUpdate = true; } const want = new Map((list || []).map(h => [key(h.q, h.r), h]));
  for(const [k, o] of iceMap) if(!want.has(k)){ iceG.remove(o); iceMap.delete(k); }
  for(const [k, h] of want){ let o = iceMap.get(k); if(!o){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(k) || TOP; o = new THREE.Group(); o.position.set(x, y + 0.02, z);
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.86, S * 0.9, 0.08, 6), iceSlabM); slab.rotation.y = Math.PI / 6; slab.position.y = 0.04; o.add(slab); const rim = new THREE.Mesh(new THREE.RingGeometry(S * 0.78, S * 0.88, 6), iceRimM); rim.rotation.x = -Math.PI / 2; rim.rotation.z = Math.PI / 6; rim.position.y = 0.09; o.add(rim);
      const gl = []; for(let i = 0; i < 3; i++){ const sp = new THREE.Sprite(iceGlintM); sp.scale.setScalar(0.32); const a = i * 2.1 + h.q; sp.position.set(Math.cos(a) * S * 0.45, 0.14, Math.sin(a) * S * 0.45); o.add(sp); gl.push(sp); }
      const c1 = new THREE.LineSegments(crackLines(3), crackM); c1.position.y = 0.09; const c2 = new THREE.LineSegments(crackLines(6), crackM); c2.position.y = 0.09; c2.rotation.y = 0.5; o.add(c1); o.add(c2);
      const hole = new THREE.Group(); const hm = new THREE.Mesh(new THREE.CircleGeometry(S * 0.72, 6), holeM); hm.rotation.x = -Math.PI / 2; hm.rotation.z = Math.PI / 6; hm.position.y = 0.03; hole.add(hm);
      for(let i = 0; i < 6; i++){ const a = i / 6 * 6.28 + 0.5; const sh = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), holeRimM); sh.position.set(Math.cos(a) * S * 0.74, 0.08, Math.sin(a) * S * 0.74); sh.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6); hole.add(sh); } o.add(hole);
      o.userData = { slab, rim, c1, c2, hole, gl, ph: (h.q * 1.3 + h.r * 0.7), shake: 0 }; iceG.add(o); iceMap.set(k, o); }
    const u = o.userData; const prev = u.n; u.n = h.n; u.slab.visible = h.n > 0; u.rim.visible = h.n > 0; u.gl.forEach(g2 => { g2.visible = h.n > 0; }); u.c1.visible = h.n === 1; u.c2.visible = h.n === 1; u.hole.visible = h.n < 0; if(prev === 2 && h.n === 1) u.shake = 1; } }
export function setAuroraWarn(hexes){ if(!auroraWarnG.parent) E.scene.add(auroraWarnG); while(auroraWarnG.children.length){ const c = auroraWarnG.children.pop(); c.geometry.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = E.tileY.get(key(h.q, h.r)) || TOP; const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.84, 6), auroraFillM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(x, y + 0.14, z); m.renderOrder = 3; auroraWarnG.add(m);
    const rg = new THREE.Mesh(new THREE.RingGeometry(S * 0.8, S * 0.94, 6), auroraEdgeM); rg.rotation.x = -Math.PI / 2; rg.rotation.z = Math.PI / 6; rg.position.set(x, y + 0.16, z); rg.renderOrder = 4; auroraWarnG.add(rg); } }
function updateIce(t){ iceRimM.opacity = 0.6 + Math.sin(t * 2) * 0.25; for(const o of iceMap.values()){ const u = o.userData; u.gl.forEach((g2, i) => { const k = Math.max(0, Math.sin(t * 1.8 + u.ph + i * 2.1)); g2.scale.setScalar(0.08 + k * k * 0.34); }); if(u.shake > 0){ u.shake = Math.max(0, u.shake - 1 / 25); o.position.x += Math.sin(t * 60) * 0.01 * u.shake; } }
  if(auroraWarnG.children.length){ const k = (Math.sin(t * 3) + 1) / 2; auroraFillM.color.setHSL(0.42 + k * 0.33, 0.9, 0.62); auroraFillM.opacity = 0.35 + Math.sin(t * 7) * 0.12; auroraEdgeM.opacity = 0.65 + Math.sin(t * 7) * 0.3; }
  for(const R of auroraBands){ const pa = R.m.geometry.attributes.position; for(let i = 0; i < pa.count; i++){ const x = R.base[i * 3]; pa.array[i * 3 + 2] = R.base[i * 3 + 2] + Math.sin(x * 0.18 + t * 0.6 + R.ph) * 2.2; pa.array[i * 3 + 1] = R.base[i * 3 + 1] + Math.sin(x * 0.11 + t * 0.4 + R.ph) * 0.8; } pa.needsUpdate = true; R.m.material.opacity = 0.5 + Math.sin(t * 0.5 + R.ph) * 0.15; } }
function auroraTex(){ const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.85, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function auroraSky(g, rand, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2; auroraBands = []; const tex = auroraTex();
  for(const [i, col] of [0x5affb0, 0x7ad8ff, 0xb08cff].entries()){ const geo = new THREE.PlaneGeometry(70, 9, 48, 1); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, map: tex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); m.position.set(cx, 7 + i * 2.4, minZ - 9 - i * 3); m.rotation.x = 0.15; g.add(m); auroraBands.push({ m, base: geo.attributes.position.array.slice(), ph: i * 2.1 }); }
  const ice = CM(0xe8f2fa); const blue = CM(0xa8cce4);
  for(let k = 0; k < 7; k++){ const h = 4 + rand() * 4; const c = new THREE.Mesh(new THREE.ConeGeometry(2.2 + rand() * 1.4, h, 6), k % 2 ? blue : ice); c.position.set(minX - 4 + (maxX - minX + 8) * (k + 0.5) / 7, -0.4 + h / 2, minZ - 5 - rand() * 3); c.rotation.y = rand() * 3; c.castShadow = true; g.add(c); }
  const stars = new THREE.BufferGeometry(); const sp = []; for(let i = 0; i < 160; i++) sp.push(cx + (rand() - 0.5) * 90, 10 + rand() * 22, minZ - 20 - rand() * 18); stars.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, fog: false }))); }
function glassDunes(g, rand, minX, maxX, minZ, maxZ){ const sand = CM(0xd8b880);
  for(let k = 0; k < 6; k++){ const d = new THREE.Mesh(new THREE.SphereGeometry(2.4 + rand() * 1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), sand); d.scale.set(1.6, 0.35 + rand() * 0.2, 1); d.position.set(minX - 2 + (maxX - minX + 4) * (k + 0.5) / 6, -0.4, minZ - 4 - rand() * 3); g.add(d); }
  for(let k = 0; k < 14; k++){ const a = k / 14 * Math.PI * 2 + rand() * 0.3; const x = (minX + maxX) / 2 + Math.cos(a) * ((maxX - minX) / 2 + 2.3 + rand() * 1.8); const z = (minZ + maxZ) / 2 + Math.sin(a) * ((maxZ - minZ) / 2 + 2.1 + rand() * 1.5);
    const n = 2 + Math.floor(rand() * 3); for(let i = 0; i < n; i++){ const h = 0.6 + rand() * 1.8; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.18 + rand() * 0.12, h, 5), glassM); c.position.set(x + (rand() - 0.5) * 0.9, -0.35 + h / 2, z + (rand() - 0.5) * 0.9); c.rotation.set((rand() - 0.5) * 0.5, rand() * 3, (rand() - 0.5) * 0.5); g.add(c); } }
  const sp = new THREE.Group(); sp.position.set(maxX - (maxX - minX) * 0.2, -0.35, minZ - 4.5); g.add(sp); for(let i = 0; i < 5; i++){ const h = 3 + i * 0.9; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.45 - i * 0.05, h, 6), glassM); c.position.set((i - 2) * 0.55, h / 2, (i % 2) * 0.4); sp.add(c); } }
export function setTollMarks(marks){ if(!tollG.parent) E.scene.add(tollG); while(tollG.children.length){ const c = tollG.children.pop(); c.traverse(o => { if(o.material) o.material.dispose(); }); } tollObjs = [];
  for(const m of marks || []){ const { x, z } = hexPos(m.q, m.r); const y = E.tileY.get(key(m.q, m.r)) || TOP; const col = m.side === 'ally' ? 0xffd870 : 0xff7a6a; const o = new THREE.Group(); o.position.set(x, y + 0.04, z); tollG.add(o);
    const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.55, S * 0.72, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; o.add(ring);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(S * 0.72, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })); fill.rotation.x = -Math.PI / 2; fill.rotation.z = Math.PI / 6; fill.position.y = -0.005; o.add(fill);
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.5, S * 0.62, 2.2, 6, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); col2.position.y = 1.1; o.add(col2);
    const tilt = new THREE.Group(); tilt.position.set(0.8, 1.5, 0.35); tilt.rotation.set(-0.65, E.camYaw, 0, "YXZ"); o.add(tilt); const hg = new THREE.Group(); tilt.add(hg); const cm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false }); const fm = new THREE.MeshBasicMaterial({ color: 0x6a4a20, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 6), cm); c1.position.y = 0.18; c1.rotation.x = Math.PI; hg.add(c1); const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 6), cm); c2.position.y = -0.18; hg.add(c2);
    for(const y of [0.38, -0.38]){ const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 6), fm); cap.position.y = y; cap.renderOrder = 6; hg.add(cap); } c1.renderOrder = c2.renderOrder = 7;
    tollObjs.push({ ring, hg, tilt, ph: (m.q * 0.7 + m.r * 0.3) }); } }
function updateToll(t){ for(const o of tollObjs){ o.ring.material.opacity = 0.4 + Math.sin(t * 4 + o.ph) * 0.2; o.hg.rotation.z = Math.sin(t * 3 + o.ph) * 0.25; o.tilt.rotation.y = E.camYaw; o.hg.position.y = Math.sin(t * 2 + o.ph) * 0.1; }
  if(E.keepBell){ E.keepBell.rotation.z = tollObjs.length ? Math.sin(t * 5) * 0.25 : 0; } if(E.keepClock){ E.keepClock.mh.rotation.z = tollObjs.length ? 2.4 - Math.sin(t * 0.8) * 0.15 : 2.4; } }
function updateSpouts(t){ for(const h of holeObjs){ const sp = spoutWarnOn ? 2.5 : 0.6; h.mist.forEach(m => { const k = (t * sp * 0.4 + m.userData.ph) % 1; m.position.set(Math.sin(k * 9) * 0.1, 0.1 + k * (spoutWarnOn ? 1.6 : 0.7), Math.cos(k * 7) * 0.1); m.scale.setScalar(0.3 + k * 0.5); m.material.opacity = (1 - k) * (spoutWarnOn ? 0.8 : 0.4); }); h.ring.material.opacity = spoutWarnOn ? 0.35 + Math.max(0, Math.sin(t * 8)) * 0.5 : 0; }
  if(E.whaleTail) E.whaleTail.rotation.z = Math.sin(t * 0.7) * 0.12; if(E.whaleFins) for(const f of E.whaleFins) f.fin.rotation.z = Math.sin(t * 0.9) * 0.15 * f.sd; }
// 얼음 기차역: 선로(침목+쇠 레일), 판 뒤 역사, 경적 예고 신호등, 지나가는 얼음 기차
const _railM = {}; const RM = (c, o = {}) => _railM[c] || (_railM[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, flatShading: true }, o)));
function railTrack(g, battle){ const sleeper = new THREE.BoxGeometry(0.16, 0.06, S * 1.05), rail = new THREE.BoxGeometry(HW * 1.02, 0.07, 0.06);
  for(const t of battle.tiles.values()){ if(!t.rail) continue; const { x, z } = hexPos(t.q, t.r); const y = E.tileY.get(key(t.q, t.r)) || TOP;
    for(let i = -1; i <= 1; i++){ const sl = new THREE.Mesh(sleeper, RM(0x5a4030)); sl.position.set(x + i * HW * 0.33, y + 0.03, z); sl.receiveShadow = true; g.add(sl); }
    for(const sd of [-1, 1]){ const r = new THREE.Mesh(rail, RM(0x8a98a8, { metalness: 0.7, roughness: 0.3 })); r.position.set(x, y + 0.09, z + sd * S * 0.3); r.castShadow = true; g.add(r); } } }
function stationRow(g, rand, minX, maxX, minZ, maxZ){ const cx = (minX + maxX) / 2, z0 = minZ - 2.4; // 판 뒤쪽 역사 건물과 플랫폼 지붕
  const wall = RM(0x8a5a4a), roof = RM(0x2a3a5a), snow = RM(0xf4f8ff, { roughness: 1 }), wood = RM(0x5a4030), glow = new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false });
  const house = new THREE.Group(); house.position.set(cx, -0.35, z0 - 0.6); g.add(house);
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 1.6), wall); body.position.y = 0.9; body.castShadow = true; house.add(body);
  const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.3, 4.6, 4, 1), roof); rf.rotation.set(0, 0, Math.PI / 2); rf.rotation.x = Math.PI / 4; rf.scale.set(1, 1, 0.7); rf.position.y = 2.15; house.add(rf);
  const sn = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 1.0), snow); sn.position.set(0, 2.45, 0); house.add(sn);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18), RM(0xf4ecd8)); clock.rotation.x = Math.PI / 2; clock.position.set(0, 1.45, 0.82); house.add(clock);
  for(let i = -1; i <= 1; i += 2){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), glow); w.position.set(i * 1.3, 0.85, 0.81); house.add(w); }
  for(let i = -3; i <= 3; i++){ const x = cx + i * (maxX - minX + 2) / 6; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), RM(0x2a2a34, { metalness: 0.5 })); p.position.set(x, 0.85, minZ - 1.4); g.add(p); const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow); l.position.set(x, 2.1, minZ - 1.4); g.add(l); } }
function snowPine(g, x, y, z, rand){ const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(0.7 + rand() * 0.5); t.rotation.y = rand() * 6; g.add(t);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 6), RM(0x4a3426)); tr.position.y = 0.2; t.add(tr);
  for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.12, 0.62, 7), RM(0x2e5a52)); c.position.y = 0.55 + i * 0.36; c.castShadow = true; t.add(c); const sc = new THREE.Mesh(new THREE.ConeGeometry(0.36 - i * 0.09, 0.26, 7), RM(0xf4f8ff, { roughness: 1 })); sc.position.y = 0.78 + i * 0.36; t.add(sc); } }
const trainWarnG = new THREE.Group(); let trainSig = [];
export function setTrainWarn(hexes){ if(!trainWarnG.parent) E.scene.add(trainWarnG); trainWarnG.clear(); trainSig = []; if(!hexes || !hexes.length) return;
  const ps = hexes.map(h => { const { x, z } = hexPos(h.q, h.r); return new THREE.Vector3(x, E.tileY.get(key(h.q, h.r)) || TOP, z); }).sort((a, b) => a.x - b.x);
  for(const p of ps){ const m = new THREE.Mesh(new THREE.CircleGeometry(S * 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 6; m.position.set(p.x, p.y + 0.13, p.z); trainWarnG.add(m); trainSig.push({ m, x: p.x }); }
  for(const p of [ps[0], ps[ps.length - 1]]){ const post = new THREE.Group(); post.position.set(p.x + (p === ps[0] ? -HW * 0.7 : HW * 0.7), p.y, p.z - S * 0.55); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 6), RM(0x2a2a34)); pl.position.y = 0.65; post.add(pl);
    for(const sd of [-1, 1]){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false })); l.position.set(sd * 0.13, 1.25, 0.05); post.add(l); trainSig.push({ l, sd }); }
    const xb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.03), RM(0xf4f4f4)); xb.position.y = 1.0; xb.rotation.z = 0.6; post.add(xb); const xb2 = xb.clone(); xb2.rotation.z = -0.6; post.add(xb2); trainWarnG.add(post); } }
function updateTrainWarn(t){ for(const o of trainSig){ if(o.m) o.m.material.opacity = 0.2 + Math.max(0, Math.sin(t * 8 - o.x * 0.8)) * 0.4; if(o.l) o.l.visible = Math.sin(t * 9) * o.sd > 0; } }
export function trainMesh(){ const g = new THREE.Group(); const body = RM(0x2a4a7a, { metalness: 0.3 }), ice = RM(0xcfe8ff, { roughness: 0.15, metalness: 0.2 }), dark = RM(0x1a1a22, { metalness: 0.5 }), gold = RM(0xe8b840, { metalness: 0.6 });
  const loco = new THREE.Group(); g.add(loco); const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.3, 14), body); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.25, 0.62, 0); loco.add(boiler);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.74), body); cab.position.set(-0.6, 0.75, 0); loco.add(cab); const cr = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.84), ice); cr.position.set(-0.6, 1.2, 0); loco.add(cr);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.4, 8), dark); st.position.set(0.6, 1.05, 0); loco.add(st); const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.4, 4), ice); nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4; nose.position.set(1.05, 0.4, 0); loco.add(nose);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff4c0, toneMapped: false })); lamp.position.set(0.92, 0.75, 0); loco.add(lamp); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), gold); band.rotation.z = Math.PI / 2; band.position.set(0.5, 0.62, 0); loco.add(band);
  for(let c = 1; c <= 2; c++){ const car = new THREE.Group(); car.position.x = -c * 1.45; g.add(car); const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.7, 0.72), c % 2 ? RM(0x8a3a3a) : body); b.position.y = 0.6; car.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 0.8), ice); r.position.y = 1.0; car.add(r);
    for(const sd of [-1, 1]) for(let w = -1; w <= 1; w++){ const win = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false })); win.position.set(w * 0.36, 0.68, sd * 0.365); win.rotation.y = sd > 0 ? 0 : Math.PI; car.add(win); } }
  for(const part of g.children) for(const x of [-0.4, 0.4]) for(const sd of [-1, 1]){ const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 10), dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.2, sd * 0.36); part.add(wh); }
  g.traverse(o => { if(o.isMesh) o.castShadow = true; }); return g; }
function updateCranes(t){ for(const o of craneObjs){ if(o.line){ o.line.material.opacity = craneWarnOn ? 0.55 + Math.max(0, Math.sin(t * 8)) * 0.45 : 0.35; continue; } const u = o.c.userData; const fl = Math.sin(t * (craneWarnOn ? 14 : 3) + o.ph) * (craneWarnOn ? 0.6 : 0.25);
    u.wl.rotation.z = fl; u.wr.rotation.z = -fl; o.c.position.y = o.p.y + 0.9 + Math.sin(t * 1.6 + o.ph) * 0.08 + (craneWarnOn ? 0.15 : 0); o.c.rotation.y = Math.sin(t * 0.5 + o.ph) * 0.5; u.m.emissiveIntensity = craneWarnOn ? 0.3 + Math.max(0, Math.sin(t * 8 + o.ph)) * 0.4 : 0.15; o.ring.material.opacity = craneWarnOn ? 0.5 + Math.max(0, Math.sin(t * 8 + o.ph)) * 0.4 : 0.3; }
  if(E.lanterns) for(const l of E.lanterns) l.o.rotation.z = Math.sin(t * 1.4 + l.ph) * 0.12; }
function forgeRing(g, rand, minX, maxX, minZ, maxZ){ // 판 뒤쪽에 벽돌 화덕과 굴뚝, 입구에서 일렁이는 불빛
  const brick = new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: 0.9, flatShading: true }); const iron = new THREE.MeshStandardMaterial({ color: 0x3a3a44, metalness: 0.7, roughness: 0.4, flatShading: true }); const fire = new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false });
  E.furnaces = []; const cx = (minX + maxX) / 2, w = maxX - minX;
  for(let i = 0; i < 5; i++){ const f = new THREE.Group(); const x = cx + (i - 2) * w * 0.24 + (rand() - 0.5) * 0.8, z = minZ - 2.2 - rand() * 1.4; f.position.set(x, -0.35, z); f.rotation.y = (rand() - 0.5) * 0.4;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 1.8, 8), brick); body.position.y = 0.9; body.castShadow = true; f.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), brick); dome.position.y = 1.8; f.add(dome);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.6 + rand() * 1.4, 6), brick); chim.position.set(0.3, 3.2, -0.2); f.add(chim);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 6), iron); cap.position.set(0.3, 3.2 + chim.geometry.parameters.height / 2, -0.2); f.add(cap);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.45, 10, 0, Math.PI), fire); mouth.position.set(0, 0.55, 1.13); f.add(mouth);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xff8a30, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.set(0, 0.8, 1.4); glow.scale.setScalar(2.6); f.add(glow);
    g.add(f); E.furnaces.push({ glow, ph: rand() * 6.28 }); } }
function hangGrove(g, rand, minX, maxX, minZ, maxZ){ // 판 둘레 하늘에 거꾸로 매달린 큰 나무들
  for(let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2 + rand() * 0.2; const rx = (maxX - minX) / 2 + 1.5 + rand() * 3, rz = (maxZ - minZ) / 2 + 1.5 + rand() * 2.5; const x = (minX + maxX) / 2 + Math.cos(a) * rx, z = (minZ + maxZ) / 2 + Math.sin(a) * rz; if(z > (minZ + maxZ) / 2 - 2) continue;
    const t = hangTree(1.1 + rand() * 0.6, rand); t.position.set(x, 4.4 + rand() * 1.8, z); t.rotation.y = rand() * 6; g.add(t); } }
const fruitG = new THREE.Group(); const fruitMap = new Map(); let fruitWarnOn = false;
function fruitVine(rand){ const g = new THREE.Group(); const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 5, 5), barkM); vine.position.y = 5.8; g.add(vine);
  const tuft = new THREE.Group(); tuft.position.y = 3.2; g.add(tuft); for(let i = 0; i < 7; i++){ const a = i * 0.9 + rand(); const rr = i ? 0.28 : 0; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + rand() * 0.12, 0), leafMs[i % 3]); m.position.set(Math.cos(a) * rr, 0.1 - rand() * 0.2 + (i ? 0 : 0.15), Math.sin(a) * rr); m.castShadow = true; tuft.add(m); } for(let i = 0; i < 3; i++){ const a = i * 2.1; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.6, 4), barkM); br.position.set(Math.cos(a) * 0.18, 0.4, Math.sin(a) * 0.18); br.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); tuft.add(br); }
  const fr = new THREE.Group(); fr.position.y = 2.75; const ball = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), fruitM); ball.castShadow = true; fr.add(ball); const lf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), leafMs[1]); lf.position.set(0.06, 0.22, 0); lf.rotation.z = -0.6; fr.add(lf); g.add(fr);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffb060, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.1); fr.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  g.userData = { fr, glow, ring, tuft, ph: rand() * 6, grow: 1, ripe: true }; return g; }
export function setFruits(list, e = {}){ if(!fruitG.parent) E.scene.add(fruitG); if(e.init){ fruitG.clear(); fruitMap.clear(); fruitWarnOn = false; } const rand = rng(91);
  const want = new Set((list || []).map(h => key(h.q, h.r))); for(const [k, o] of fruitMap) if(!want.has(k)){ fruitG.remove(o); fruitMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); let o = fruitMap.get(k); if(!o){ o = fruitVine(rand); const { x, z } = hexPos(h.q, h.r); o.position.set(x, hexY(h.q, h.r), z); fruitG.add(o); fruitMap.set(k, o); if(!e.init) o.userData.grow = 0; }
    const u = o.userData; if(u.ripe !== h.ripe){ u.ripe = h.ripe; if(h.ripe) u.grow = 0; } } if(e.warn !== undefined) fruitWarnOn = e.warn; }
export function setFruitWarn(on){ fruitWarnOn = on; }
export function fruitPos(q, r){ const o = fruitMap.get(key(q, r)); return o ? o.position.clone().setY(o.position.y + 2.75) : null; }
function updateFruits(t){ for(const o of fruitMap.values()){ const u = o.userData; if(u.ripe && u.grow < 1) u.grow = Math.min(1, u.grow + 0.02); const sh = fruitWarnOn && u.ripe ? Math.sin(t * 22 + u.ph) * 0.06 : 0;
    u.fr.visible = u.ripe; u.fr.scale.setScalar(0.2 + u.grow * 0.8); u.fr.position.set(sh, 2.75 + Math.sin(t * 1.3 + u.ph) * 0.05, 0); u.tuft.rotation.z = sh * 0.6 + Math.sin(t * 0.7 + u.ph) * 0.04;
    u.glow.material.opacity = fruitWarnOn && u.ripe ? 0.5 + Math.max(0, Math.sin(t * 8 + u.ph)) * 0.45 : 0.35 + Math.sin(t * 1.5 + u.ph) * 0.12;
    u.ring.visible = u.ripe; u.ring.material.opacity = fruitWarnOn ? 0.45 + Math.max(0, Math.sin(t * 8 + u.ph)) * 0.45 : 0.25 + Math.sin(t * 1.5 + u.ph) * 0.1; u.ring.material.color.setHex(fruitWarnOn ? 0xff8a3a : 0xffb060); } }
// 깨어난 하늘: 하늘 닻(구름 위 기둥+빛 고리+작은 연)과 닻 사이 하늘 실
const anchorG = new THREE.Group(); let anchorObjs = [], threadObjs = [];
const anchorPostM = new THREE.MeshStandardMaterial({ color: 0xf4ecf0, roughness: 0.4, metalness: 0.3, flatShading: true }); const anchorGoldM = new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: 0.7, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.5 });
const cloudBushM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, emissive: 0xffe0ec, emissiveIntensity: 0.25, flatShading: true });
function cloudBush(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); for(let i = 0; i < 5; i++){ const a = rand() * 6.28, r = rand() * 0.4; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + rand() * 0.22, 1), cloudBushM); m.position.set(Math.cos(a) * r, 0.2 + rand() * 0.35, Math.sin(a) * r); m.castShadow = true; p.add(m); } }
const ribbonCols = [0xff7aa8, 0x7ad8ff, 0xffd860, 0xb89aff];
function anchorObj(){ const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 8), anchorPostM); post.position.y = 1.1; post.castShadow = true; g.add(post);
  for(const yy of [0.35, 1.3, 2.05]){ const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 5, 14), anchorGoldM); band.rotation.x = Math.PI / 2; band.position.y = yy; g.add(band); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 18, Math.PI), anchorGoldM); hook.rotation.z = Math.PI; hook.position.y = 0.4; g.add(hook); for(const sd of [-1, 1]){ const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), anchorGoldM); fl.position.set(sd * 0.32, 0.45, 0); fl.rotation.z = sd * 0.6; g.add(fl); }
  const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), anchorGoldM); top.position.y = 2.35; g.add(top);
  const kite = new THREE.Group(); const km = ribbonCols.map(c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6, emissive: c, emissiveIntensity: 0.25 })); const tri = (x1, y1, x2, y2, m) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(x1, y1); sh.lineTo(x2, y2); sh.lineTo(0, 0); return new THREE.Mesh(new THREE.ShapeGeometry(sh), m); };
  kite.add(tri(0, 0.32, -0.22, 0, km[0])); kite.add(tri(0, 0.32, 0.22, 0, km[1])); kite.add(tri(-0.22, 0, 0, -0.42, km[1])); kite.add(tri(0.22, 0, 0, -0.42, km[0])); kite.position.set(0.55, 3.0, 0); g.add(kite);
  const ribbons = []; for(let i = 0; i < 4; i++){ const r = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.7), km[i]); r.geometry.translate(0, -0.35, 0); r.position.set(0, 2.15, 0); r.rotation.y = i * Math.PI / 2; g.add(r); ribbons.push(r); }
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const ring = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.84, 24), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const orbM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), orbM); orb.position.y = 2.6; g.add(orb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 2.6; glow.scale.setScalar(1.5); g.add(glow);
  const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(0.55, 2.8, 0)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); g.add(str);
  g.userData = { ring, orb, glow, top, kite, ribbons, str, ph: Math.random() * 6 }; return g; }
const sideCol = s => s === 'ally' ? 0xffd860 : s === 'enemy' ? 0xb07aff : 0xffffff;
export function setAnchors(e){ if(!anchorG.parent) E.scene.add(anchorG); anchorG.clear(); anchorObjs = []; threadObjs = []; if(!e) return;
  const top = h => { const { x, z } = hexPos(h.q, h.r); return new THREE.Vector3(x, hexY(h.q, h.r) + 2.6, z); };
  for(const a of e.list){ const o = anchorObj(); const { x, z } = hexPos(a.q, a.r); o.position.set(x, hexY(a.q, a.r), z); const c = sideCol(a.occ); o.userData.ring.material.color.setHex(c); o.userData.orb.material.color.setHex(c); o.userData.glow.material.color.setHex(c); o.userData.occ = a.occ; anchorG.add(o); anchorObjs.push(o);
    if(e.born && e.born.q === a.q && e.born.r === a.r) o.userData.born = performance.now(); }
  const liveK = new Set((e.live || []).map(L => key(L.a.q, L.a.r) + '|' + key(L.b.q, L.b.r)));
  for(const P of e.pairs || []){ const k = key(P.a.q, P.a.r) + '|' + key(P.b.q, P.b.r); const L = (e.live || []).find(l => key(l.a.q, l.a.r) + '|' + key(l.b.q, l.b.r) === k); const A = top(P.a), Bp = top(P.b);
    if(L){ const mid = A.clone().lerp(Bp, 0.5); mid.y -= 0.35; const curve = new THREE.QuadraticBezierCurve3(A, mid, Bp); const tm = new THREE.MeshBasicMaterial({ color: sideCol(L.side), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.045, 5), tm); anchorG.add(tube);
      const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.13, 6), new THREE.MeshBasicMaterial({ color: sideCol(L.side), transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); anchorG.add(halo);
      const beads = []; for(let i = 0; i < 4; i++){ const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); b.scale.setScalar(0.35); anchorG.add(b); beads.push(b); }
      threadObjs.push({ tube, halo, beads, curve, live: true }); }
    else { const pts = []; for(let i = 0; i <= 16; i++){ const p = A.clone().lerp(Bp, i / 16); p.y -= Math.sin(i / 16 * Math.PI) * 0.5; pts.push(p); } const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.18, gapSize: 0.14, transparent: true, opacity: 0.45 })); ln.computeLineDistances(); anchorG.add(ln); threadObjs.push({ ln, live: false }); } } }
function updateAnchors(t){ for(const o of anchorObjs){ const u = o.userData; u.top.rotation.y = t * 1.5 + u.ph; u.orb.position.y = 2.6 + Math.sin(t * 2 + u.ph) * 0.06; u.kite.position.y = 3.0 + Math.sin(t * 1.4 + u.ph) * 0.1; u.kite.rotation.z = Math.sin(t * 1.1 + u.ph) * 0.3; const sp = u.str.geometry.attributes.position; sp.setXYZ(1, u.kite.position.x, u.kite.position.y - 0.2, 0); sp.needsUpdate = true; u.ribbons.forEach((r, i) => { r.rotation.x = Math.sin(t * 3 + i + u.ph) * 0.35; r.rotation.z = Math.cos(t * 2.4 + i * 1.3 + u.ph) * 0.3; }); u.ring.scale.setScalar(1 + Math.sin(t * 2.2 + u.ph) * 0.06); u.ring.material.opacity = u.occ ? 0.85 : 0.45;
    if(u.born){ const k = Math.min(1, (performance.now() - u.born) / 500); o.scale.set(1, k, 1); if(k >= 1) u.born = 0; } }
  for(const th of threadObjs){ if(!th.live) continue; th.halo.material.opacity = 0.18 + Math.sin(t * 5) * 0.08; th.beads.forEach((b, i) => { const k = (t * 0.5 + i / th.beads.length) % 1; b.position.copy(th.curve.getPoint(k)); }); } }
function _star5Shape(){ const sh = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2 + Math.PI / 2; const r = i % 2 ? 0.17 : 0.4; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh; }
// 잠든 별의 바다: 빛나는 산호 덤불·조개 더미
const coralMs = [0xff7a9a, 0x7ae0ff, 0xc89aff, 0xffb070].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, emissive: c, emissiveIntensity: 0.35, flatShading: true }));
const shellM = new THREE.MeshStandardMaterial({ color: 0xf4e8dc, roughness: 0.4, emissive: 0x3a3048, flatShading: true });
const _shellGeo = (() => { const g = new THREE.SphereGeometry(0.1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.45, 1.2); return g; })();
function coralBranch(m, h, r, rand){ const b = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r, h, 5), m); st.position.y = h / 2; b.add(st);
  for(let i = 0; i < 3; i++){ const a = i / 3 * 6.28 + rand(); const hh = h * (0.45 + rand() * 0.3); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.55, hh, 5), m); c.position.set(Math.cos(a) * hh * 0.3, h * (0.45 + i * 0.15) + hh * 0.35, Math.sin(a) * hh * 0.3); c.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); b.add(c);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 5, 4), m); tip.position.set(Math.cos(a) * hh * 0.62, h * (0.45 + i * 0.15) + hh * 0.75, Math.sin(a) * hh * 0.62); b.add(tip); } return b; }
function coralPile(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = rand() * 6; g.add(p);
  for(let i = 0; i < 3; i++){ const a = i / 3 * 6.28 + rand() * 0.8, r = 0.18 + rand() * 0.28; const b = coralBranch(coralMs[(i + Math.floor(rand() * 4)) % 4], 0.55 + rand() * 0.6, 0.07 + rand() * 0.03, rand); b.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); b.rotation.y = rand() * 6; b.traverse(c => { if(c.isMesh) c.castShadow = true; }); p.add(b); }
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.32, 9, 0, Math.PI), coralMs[2]); fan.material = fan.material.clone(); fan.material.side = THREE.DoubleSide; fan.position.set(-0.3, 0.02, 0.25); fan.rotation.y = rand() * 3; p.add(fan);
  for(let i = 0; i < 4; i++){ const sh = new THREE.Mesh(_shellGeo, shellM); const a = rand() * 6.28, r = 0.35 + rand() * 0.25; sh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); sh.rotation.y = rand() * 6; sh.scale.setScalar(0.8 + rand() * 0.8); p.add(sh); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0x9fe8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.y = 0.6; gl.scale.setScalar(1.6); p.add(gl); }
function gearPile(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  for(let i = 0; i < 3; i++){ const c = cogMesh(0.22 + rand() * 0.18, 8, 0.08, i % 2 ? ironM : brassM); const a = rand() * 6.28, r = 0.25 + rand() * 0.3; c.position.set(Math.cos(a) * r, 0.05 + i * 0.09, Math.sin(a) * r); c.rotation.set((rand() - 0.5) * 0.4, rand() * 6, (rand() - 0.5) * 0.4); p.add(c); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 6), ironM); pole.position.set(-0.35, 0.7, 0.3); p.add(pole); const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0xd8c8ff, toneMapped: false })); lamp.position.set(-0.35, 1.5, 0.3); p.add(lamp);
  const big = cogMesh(0.38, 10, 0.1, brassM); big.rotation.x = Math.PI / 2 - 0.3; big.position.set(0.25, 0.42, -0.25); p.add(big); spinCogs.push({ o: big, s: 0.5 + rand() * 0.6 }); }
function clockPillar(g, x, y, z, rand){ const p = new THREE.Group(); p.position.set(x, y + TOP, z); p.rotation.y = rand() * 6; g.add(p);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 2.4, 8), stoneM2); col.position.y = 1.2; col.castShadow = true; col.receiveShadow = true; p.add(col);
  for(const yy of [0.5, 1.9]){ const b = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 5, 16), brassM); b.rotation.x = Math.PI / 2; b.position.y = yy; p.add(b); }
  const c1 = cogMesh(0.32, 9, 0.08, brassM); c1.rotation.x = Math.PI / 2; c1.position.set(0, 1.3, 0.5); p.add(c1); spinCogs.push({ o: c1, s: 0.8 + rand() }); const c2 = cogMesh(0.2, 7, 0.08, ironM); c2.rotation.x = Math.PI / 2; c2.position.set(0.36, 1.62, 0.44); p.add(c2); spinCogs.push({ o: c2, s: -1.6 });
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.5, 8), stoneM2); top.position.y = 2.65; p.add(top); }
const stoneM2 = new THREE.MeshStandardMaterial({ color: 0x5a5874, roughness: 0.8, flatShading: true }); let spinCogs = [];
let gearState = []; let gearWarnOn = false;
function initGears(battle){ if(!gearG.parent) E.scene.add(gearG); gearG.clear(); gearState = battle.gears ? battle.gearState() : []; gearWarnOn = false; drawGearArrows(); }
const arcM = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); const glowRingM = new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); let arcs = [];
function drawGearArrows(){ gearG.clear(); arcs = []; for(const gs of gearState){ const h = hubs.get(key(gs.q, gs.r)); if(h) h.dir = gs.dir; const n = gs.ring.length;
    { const c = hexPos(gs.q, gs.r), y = hexY(gs.q, gs.r) + 0.12; const R = HW * 1.0; const arc = new THREE.Group(); arc.position.set(c.x, y, c.z);
      for(let i = 0; i < 3; i++){ const seg = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 4, 20, Math.PI * 0.45), arcM); seg.rotation.x = -Math.PI / 2; seg.rotation.z = i * Math.PI * 2 / 3; arc.add(seg); const a = i * Math.PI * 2 / 3 + (gs.dir > 0 ? Math.PI * 0.45 : 0); const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), arcM); head.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R); head.rotation.set(0, a, 0); head.rotateZ(gs.dir > 0 ? Math.PI / 2 : -Math.PI / 2); arc.add(head); }
      const glow = new THREE.Mesh(new THREE.RingGeometry(R * 0.55, R * 1.45, 36), glowRingM); glow.rotation.x = -Math.PI / 2; glow.position.y = -0.06; arc.add(glow); arc.userData.dir = gs.dir; gearG.add(arc); arcs.push(arc); }
    for(let j = 0; j < n; j++){ const a = gs.ring[j], b = gs.ring[(j + gs.dir + n) % n]; const pa = hexPos(a.q, a.r), pb = hexPos(b.q, b.r); const ya = hexY(a.q, a.r) + 0.04;
      const ch = new THREE.Mesh(_chevGeo, arrowM); ch.position.set(pa.x + (pb.x - pa.x) * 0.5, ya, pa.z + (pb.z - pa.z) * 0.5); ch.rotation.y = -Math.atan2(pb.z - pa.z, pb.x - pa.x); ch.scale.setScalar(1.3); gearG.add(ch);
      const ring = new THREE.Mesh(new THREE.RingGeometry(S * 0.78, S * 0.86, 6), arrowM); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.set(pa.x, ya - 0.005, pa.z); gearG.add(ring); } } }
export function setGears(state, mode){ if(state) gearState = state; gearWarnOn = mode === 'warn'; drawGearArrows(); if(mode === 'turn') for(const h of hubs.values()) h.fast = 0.7; }
function updateGears(t){ const dt = 1 / 60; for(const h of hubs.values()){ const sp = 0.25 + (h.fast > 0 ? 6 : 0); if(h.fast > 0) h.fast -= dt; h.cog.rotation.y -= h.dir * sp * dt; h.gem.rotation.y = t; h.gem.position.y = 1.6 + Math.sin(t * 2) * 0.06; }
  for(const c of spinCogs) c.o.rotation.y = t * c.s; arrowM.opacity = gearWarnOn ? 0.55 + Math.sin(t * 8) * 0.35 : 0.32; arcM.opacity = gearWarnOn ? 0.75 + Math.sin(t * 6) * 0.2 : 0; glowRingM.opacity = gearWarnOn ? 0.06 + Math.sin(t * 6) * 0.03 : 0; for(const a of arcs) a.rotation.y = gearWarnOn ? -a.userData.dir * t * 0.8 : 0; arrowM.color.setHex(gearWarnOn ? 0xffb860 : 0xffd88a); }
function thronePillar(g, x, y, z){ const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  const add = (geo, m, py, sc) => { const o = new THREE.Mesh(geo, m); o.position.y = py; if(sc) o.scale.set(...sc); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  add(new THREE.CylinderGeometry(0.85, 0.95, 0.35, 6), stoneM, 0.17); add(new THREE.CylinderGeometry(0.5, 0.58, 2.2, 6), stoneM, 1.45); add(new THREE.CylinderGeometry(0.75, 0.55, 0.3, 6), stoneM, 2.7);
  add(new THREE.TorusGeometry(0.56, 0.06, 5, 12), goldM, 1.0).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(0.56, 0.06, 5, 12), goldM, 2.2).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.6, 0.35, 0.35, 8), goldM, 3.0); const f = add(new THREE.ConeGeometry(0.4, 0.9, 7), flameM, 3.55); f.castShadow = false; flames.push(f);
  const pl = new THREE.PointLight(0xff8a3a, 6, 8, 1.5); pl.position.y = 3.6; p.add(pl); f.userData.pl = pl; f.userData.ph = Math.random() * 6;
  const r = shadeRing(); p.add(r); }
const lavaM = new THREE.MeshBasicMaterial({ color: 0xff5a10, toneMapped: false }); const lavaG2 = (() => { const g = new THREE.CircleGeometry(S * 0.9, 6); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 6); return g; })();
const smokes = [];
function lavaHex(g, x, z, rand){ const m = new THREE.Mesh(lavaG2, lavaM); m.position.set(x, -0.27 + TOP * 0.0 + 0.0, z); m.position.y = -0.45 + TOP + 0.02; g.add(m);
  const crust = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), new THREE.MeshStandardMaterial({ color: 0x2a1c1a, roughness: 0.9, flatShading: true })); crust.position.set(x + (rand() - 0.5) * S, m.position.y + 0.04, z + (rand() - 0.5) * S); crust.scale.set(1.4, 0.35, 1); g.add(crust);
  if(rand() < 0.5){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moteTex(), color: 0x6a5a58, transparent: true, opacity: 0.35, depthWrite: false })); sp.userData = { x, z, y0: m.position.y + 0.3, ph: rand() * 6 }; sp.scale.setScalar(1.6); g.add(sp); smokes.push(sp); }
  const pl = rand() < 0.3 ? new THREE.PointLight(0xff6a2a, 3, 5, 1.6) : null; if(pl){ pl.position.set(x, m.position.y + 0.6, z); g.add(pl); } }
const dawnG = new THREE.Group(); const dawnLitM = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }); const dawnShM = new THREE.MeshBasicMaterial({ color: 0x24245a, transparent: true, opacity: 0.26, depthWrite: false });
let _edgeTex = null; function edgeTex(){ if(_edgeTex) return _edgeTex; const c = document.createElement('canvas'); c.width = 16; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,230,170,0.9)'); gr.addColorStop(0.35, 'rgba(255,220,150,0.35)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 128); _edgeTex = new THREE.CanvasTexture(c); return _edgeTex; }
const dawnEdgeM = new THREE.MeshBasicMaterial({ map: null, color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); let dawnCells = []; let dawnT = 0, dawnPrev = 0;
const petalGeo = (() => { const g = new THREE.IcosahedronGeometry(0.07, 0); g.scale(1, 0.6, 1); g.translate(0, 0.14, 0); return g; })(); const stemGeo2 = (() => { const g = new THREE.CylinderGeometry(0.01, 0.012, 0.14, 4); g.translate(0, 0.07, 0); return g; })();
const petalMs = [0xffd27a, 0xffa8c8, 0xffffff, 0xffc890].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.6, flatShading: true })); const stemM2 = new THREE.MeshStandardMaterial({ color: 0x6aa060 });
const dewM = new THREE.SpriteMaterial({ map: null, color: 0xcfe0ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
function initDawn(battle){ if(!dawnG.parent) E.scene.add(dawnG); dawnG.clear(); dawnCells = []; if(!battle.map || !battle.map.dawn) return;
  dawnEdgeM.map = edgeTex(); dewM.map = moteTex(); let rnd = 7;
  const R = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for(const t of battle.tiles.values()){ const { x, z } = hexPos(t.q, t.r); const y = hexY(t.q, t.r); const m = new THREE.Mesh(hexGeo, dawnShM); m.position.set(x, y + 0.04, z); dawnG.add(m);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(S * 1.7, 3.4), dawnEdgeM); e.position.set(x - S * 0.75, y + 1.7, z); e.rotation.y = Math.PI / 2; e.visible = false; dawnG.add(e);
    const fl = new THREE.Group(); fl.position.set(x, y, z); fl.scale.setScalar(0.01); dawnG.add(fl);
    if(t.t === 'grass' || t.t === 'hill' || t.t === 'road'){ for(let i = 0; i < 4; i++){ const a = R() * 6.28, r = S * (0.45 + R() * 0.4); const f = new THREE.Group(); f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.add(new THREE.Mesh(stemGeo2, stemM2)); const p = new THREE.Mesh(petalGeo, petalMs[Math.floor(R() * 4)]); f.add(p); fl.add(f); } }
    const dews = []; for(let i = 0; i < 2; i++){ const sp = new THREE.Sprite(dewM); const a = R() * 6.28, r = S * R() * 0.8; sp.position.set(x + Math.cos(a) * r, y + 0.25 + R() * 0.6, z + Math.sin(a) * r); sp.scale.setScalar(0.18); sp.userData.ph = R() * 6; dawnG.add(sp); dews.push(sp); }
    dawnCells.push({ t, m, e, fl, dews, lit: false, want: false, at: 0, grow: 0 }); }
  dawnPrev = battle.dawnC; setDawn(battle.dawnC, battle.mirW, true); }
export function setDawn(col, w, now){ for(const c of dawnCells){ const want = c.t.ci >= col; if(want === c.want && !now) continue; c.want = want;
    c.at = now ? 0 : dawnT + (want ? Math.max(0, dawnPrev - 1 - c.t.ci) * 0.17 + 0.05 : 0); if(now){ c.lit = want; c.m.material = want ? dawnLitM : dawnShM; c.grow = want ? 1 : 0; } }
  dawnPrev = col;
  if(E.sun){ const k = w ? 1 - col / w : 1; E.sun.intensity = 1.5 + k * 1.2; } }
function updateDawn(t){ dawnT = t; if(!dawnCells.length) return; let edge = 99;
  for(const c of dawnCells){ if(c.want !== c.lit && t >= c.at){ c.lit = c.want; c.m.material = c.lit ? dawnLitM : dawnShM; c.pop = 1; } if(c.lit && c.t.ci < edge) edge = c.t.ci;
    c.grow += ((c.lit ? 1 : 0) - c.grow) * 0.08; const pop = c.pop ? (c.pop *= 0.92) : 0; c.fl.scale.setScalar(Math.max(0.01, c.grow) * (1 + pop * 0.4));
    for(const d of c.dews) d.visible = c.grow < 0.5; }
  dewM.opacity = 0.45 + Math.sin(t * 3.1) * 0.35;
  for(const c of dawnCells) c.e.visible = c.lit && c.t.ci === edge && edge > 0;
  dawnEdgeM.opacity = 0.5 + Math.sin(t * 2.4) * 0.15; dawnLitM.opacity = 0.14 + Math.sin(t * 1.5) * 0.04; }
const flagG = new THREE.Group(); const flagMap = new Map();
export function setFlags(list, born){ if(!flagG.parent) E.scene.add(flagG); const want = new Set((list || []).map(h => key(h.q, h.r)));
  for(const [k, o] of flagMap) if(!want.has(k)){ flagG.remove(o); flagMap.delete(k); }
  for(const h of list || []){ const k = key(h.q, h.r); if(flagMap.has(k)) continue; const { x, z } = hexPos(h.q, h.r); const o = new THREE.Group(); o.position.set(x + S * 0.42, hexY(h.q, h.r), z - S * 0.3);
    o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a22 }))); o.children[0].position.y = 1.3;
    const cm = new THREE.MeshStandardMaterial({ color: 0x9a2a22, roughness: 0.8, side: THREE.DoubleSide }); const segs = []; let par = o;
    for(let i = 0; i < 5; i++){ const sg = new THREE.Group(); sg.position.set(i ? 0.22 : 0.04, i ? 0 : 2.3, 0); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.95), cm); pl.position.set(0.11, -0.45, 0); sg.add(pl); par.add(sg); par = sg; segs.push(sg); }
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), flameM); tip.position.y = 2.7; o.add(tip); o.add(shadeRing()); o.children[o.children.length - 1].position.set(-S * 0.42, 0.08, S * 0.3);
    o.userData = { segs, tip, ph: Math.random() * 6 }; if(born && born.some(b => b.q === h.q && b.r === h.r)){ o.userData.pop = 0; o.scale.setScalar(0.01); } flagG.add(o); flagMap.set(k, o); } }
const emberG = new THREE.Group();
export function setEmbers(hexes){ if(!emberG.parent) E.scene.add(emberG); while(emberG.children.length){ const c = emberG.children.pop(); if(c.material) c.material.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, y + 0.05, z); emberG.add(m);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.95 })); l.position.set(x, y + 0.07, z); emberG.add(l);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), flameM.clone()); b.position.set(x, y + 5, z); b.userData.drop = y + 5; emberG.add(b); } }
function updateAsh(t){ updateDawn(t); lavaM.color.setRGB(1, 0.3 + Math.sin(t * 1.4) * 0.07, 0.04); for(const sp of smokes){ const u = sp.userData; const k = (t * 0.25 + u.ph) % 1; sp.position.set(u.x + Math.sin(t + u.ph) * 0.2, u.y0 + k * 2.2, u.z); sp.material.opacity = 0.35 * (1 - k); sp.scale.setScalar(1 + k * 1.5); } for(const f of flames){ const u = f.userData; f.scale.set(1 + Math.sin(t * 9 + u.ph) * 0.1, 1 + Math.sin(t * 7 + u.ph) * 0.2, 1 + Math.cos(t * 8 + u.ph) * 0.1); u.pl.intensity = 5 + Math.sin(t * 11 + u.ph) * 1.2; }
  shadeM.opacity = 0.08 + (emberG.children.length ? 0.1 + Math.sin(t * 5) * 0.05 : 0);
  for(const o of flagMap.values()){ const u = o.userData; u.segs.forEach((sg, i) => { sg.rotation.y = Math.sin(t * 3.2 - i * 0.8 + u.ph) * 0.3; }); u.tip.rotation.y = t * 2; if(u.pop !== undefined){ u.pop += 0.05; const p = Math.min(1, u.pop); o.scale.setScalar(p + Math.sin(p * Math.PI) * 0.3); if(p >= 1){ delete u.pop; o.scale.setScalar(1); } } }
  for(const c of emberG.children){ if(c.userData.drop !== undefined){ c.position.y = c.userData.drop + Math.sin(t * 4 + c.position.x) * 0.15; c.rotation.y = t * 3; } else c.material.opacity = c.isLine ? 0.6 + Math.sin(t * 7) * 0.35 : 0.38 + Math.sin(t * 7) * 0.15; } }
// 보스 표시: 떠 있는 왕관 + 후광 고리 + 발밑 문양
const bossDecos = [];
export function bossDeco(ch, color = 0xffd27a, head = 1.75){
  const k = (ch.obj.children[0] && ch.obj.children[0].scale.y) || 1; const top = head * k;
  const g = new THREE.Group(); g.position.y = top; g.userData.top = top;
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa020, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.25 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.12, 20, 1, true), gold); band.material.side = THREE.DoubleSide; g.add(band);
  for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), gold); sp.position.set(Math.cos(a) * 0.25, 0.15, Math.sin(a) * 0.25); g.add(sp);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 })); gem.position.set(Math.cos(a) * 0.27, 0.02, Math.sin(a) * 0.27); g.add(gem); }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.16; g.add(halo);
  g.scale.setScalar(k * 1.5); ch.obj.add(g);
  const sig = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 6, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); sig.rotation.x = -Math.PI / 2; sig.position.y = 0.1; sig.renderOrder = 3; sig.scale.setScalar(Math.max(1, k * 0.9)); ch.obj.add(sig);
  bossDecos.push({ g, halo, sig, ch });
}
function updateBossDecos(t){ for(let i = bossDecos.length - 1; i >= 0; i--){ const d = bossDecos[i]; if(!d.ch.obj.parent){ bossDecos.splice(i, 1); continue; } d.g.rotation.y = t * 0.8; d.g.position.y = d.g.userData.top + Math.sin(t * 2) * 0.05; d.halo.material.opacity = 0.6 + Math.sin(t * 3) * 0.25; d.sig.rotation.z = t * 0.4; d.sig.material.opacity = 0.35 + Math.sin(t * 2.4) * 0.15; } }
export function updateTele(t){ updateSky(t, 1 / 60); updateAsh(t); updateBooks(t); updateGears(t); updateDreams(t); updateAnchors(t); updatePaints(t); updateFruits(t); updateAnvils(t); updateFlowers(t); updateTrainWarn(t); updateSpouts(t); updateToll(t); updateVines(t); updateEchoes(t); updateStalls(t); updateMirages(t); updateIce(t); updateScopes(t); updateFlies(t); updateDials(t); updateCorals(t); updateBelts(t); updateFalls(t); updateKnolls(t); updateOrgels(t); updateTramps(t); updateUmbs(t); updateSaws(t); updateBalloons(t); updateGolds(t); updateCandies(t); updateBees(t); updateDominos(t); updateSprings(t); updateSands(t); updateMortars(t); updateSheep(t); updatePots(t); updateTops(t); updateRipples(t); updateSoaps(t); updateGusts(t); updateTeas(t); updateDrags(t); updateSleds(t); updateFishes(t); updateSakuras(t); updateMelons(t); updateBaks(t); updateGams(t); updateMails(t); updatePats(t); updateYeons(t); updateCans(t); updateBmClouds(t); updateSwings(t); updateNests(t); updateDrums(t); updateCircles(t); updateMums(t); updateKimjangs(t); updatePiles(t); updateRoasts(t); updateDesks(t); updateSculpts(t); updateGates(t); updateThaws(t); updateBurrows(t); updateHalves(t); updatePipes(t); updateSprouts(t); updateIpaes(t); updateMills(t); updateReaps(t); updateSunflowers(t); updateEaves(t); updateBenches(t); updateCrickets(t); updateCoils(t); updateGrapes(t); updateMemils(t); updatePools(t); updateDreamLamps(t); updateCranes(t); updateTimes(t); updateBeams(t); updateChains(); updateMirrors(t); updateStars(t); updateBossDecos(t); updateVents(t); updateWalls(t); updateCrystals(t); if(!teleG.children.length) return; const k = (t * 1.2) % 1; for(const c of teleG.children){ if(c.userData.wave){ const u = c.userData; c.position.y = u.y0 + Math.sin(t * 2.4 + u.ph) * 0.12 + (u.foam ? 0 : -0.05); if(!u.foam) c.scale.y = 0.85 + Math.sin(t * 2.4 + u.ph) * 0.2; else c.material.opacity = 0.4 + Math.sin(t * 3 + u.ph) * 0.25; continue; } if(c.userData.shrink){ c.scale.setScalar(1.1 - k * 0.55); c.material.opacity = 0.3 + k * 0.7; } else c.material.opacity = 0.5 + Math.sin(t * 6) * 0.15; } }
const surfMats = {
  oil: new THREE.MeshStandardMaterial({ color: 0x6b4a22, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.72 }),
  water: new THREE.MeshStandardMaterial({ color: 0x58b7e8, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.7 }),
  fire: new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.55 }),
  ice: new THREE.MeshStandardMaterial({ color: 0xd8f3ff, roughness: 0.05, metalness: 0.2, emissive: 0x6fb6ff, emissiveIntensity: 0.25 }),
};
const blobGeo = (() => { const g = new THREE.CircleGeometry(S * 0.84, 28); const p = g.attributes.position; for(let i = 1; i < p.count; i++){ const k = 0.9 + 0.06 * Math.sin(i * 0.9) + 0.04 * Math.cos(i * 2.1); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } g.rotateX(-Math.PI / 2); return g; })();
export function setSurf(q, r, surf, shallow){
  const k = key(q, r); const old = E.overlays.get(k);
  if(old){ E.scene.remove(old); E.overlays.delete(k); freeLight(old.userData.light); }
  if(!surf || (surf === 'water' && shallow)) return;
  const { x, z } = hexPos(q, r); const g = new THREE.Group();
  const m = new THREE.Mesh(blobGeo, surfMats[surf]); m.position.y = 0.02; m.rotation.y = Math.random() * 6; m.receiveShadow = true; g.add(m);
  if(surf === 'fire'){
    g.userData.light = poolLight(0xff8a3c, 6, 5, x, hexY(q, r) + 0.8, z);
    g.userData.flames = [];
    for(let i = 0; i < 5; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set((Math.random() - 0.5) * 1.4, 0.4, (Math.random() - 0.5) * 1.4); s.scale.setScalar(0.9); s.userData.o = Math.random() * 6; g.add(s); g.userData.flames.push(s); }
  }
  g.position.set(x, hexY(q, r) + 0.01, z); E.scene.add(g); E.overlays.set(k, g);
}
let _flame = null;
function flameTex(){ if(_flame) return _flame; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 40, 2, 32, 36, 30); r.addColorStop(0, 'rgba(255,255,220,1)'); r.addColorStop(.35, 'rgba(255,170,60,.85)'); r.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(32, 36, 20, 28, 0, 0, 7); g.fill(); _flame = new THREE.CanvasTexture(c); _flame.colorSpace = THREE.SRGBColorSpace; return _flame; }
export function updateSurf(t){
  for(const g of E.overlays.values()){
    if(!g.userData.flames) continue;
    g.userData.flames.forEach((s, i) => { const k = (t * 1.6 + s.userData.o) % 1; s.position.y = 0.3 + k * 1.3; s.scale.setScalar(1.1 * (1 - k * 0.7)); s.material.opacity = 1 - k; });
    if(g.userData.light) g.userData.light.intensity = 5 + Math.sin(t * 13 + g.id) * 1.5;
  }
}

/* ---------- 카메라 ---------- */
export function updateCamera(dt){
  const c = E.camera; const dist = E.camDist * (E.portrait ? 1.45 : 1);
  const tx = E.camT.x, tz = E.camT.z;
  const off = new THREE.Vector3(Math.sin(E.camYaw) * Math.cos(E.camPitch), Math.sin(E.camPitch), Math.cos(E.camYaw) * Math.cos(E.camPitch)).multiplyScalar(dist);
  const ty = E.camT.y || 0; const want = new THREE.Vector3(tx, ty, tz).add(off);
  E._cp = E._cp || want.clone(); E._cp.lerp(want, Math.min(1, dt * 4));
  c.position.copy(E._cp);
  if(E.shake > 0){ E.shake = Math.max(0, E.shake - dt); c.position.x += (Math.random() - 0.5) * E.shake * 1.2; c.position.y += (Math.random() - 0.5) * E.shake * 1.2; }
  E._lk = E._lk || new THREE.Vector3(tx, ty, tz); E._lk.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 4));
  c.lookAt(E._lk);
}
// 화면 좌표 → 칸
const ray = new THREE.Raycaster();
export function pickHex(px, py, battle){
  const v = new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1);
  ray.setFromCamera(v, E.camera);
  let best = null;
  for(const yy of [HILL + TOP, TOP, -0.08 + TOP]){
    const t = (yy - ray.ray.origin.y) / ray.ray.direction.y; if(t < 0) continue;
    const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
    const h = worldToHex(p.x, p.z); const tile = battle.tile(h.q, h.r);
    if(tile && Math.abs(hexY(h.q, h.r) - yy) < 0.05){ best = h; break; }
    if(!best && tile) best = h;
  }
  return best;
}
export function toScreen(v){ const p = v.clone().project(E.camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, vis: p.z < 1 }; }
export { Batch, recolor, rng };

/* 하늘 정원: 떠 있는 섬(칸 아래 바위 뿌리), 아래로 흘러가는 구름 바다, 사라졌다 나타나는 구름 칸 */
const cloudG = new THREE.Group(); const cloudWarnG = new THREE.Group(); const cloudMap = new Map();
const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0xdfefff, emissiveIntensity: 0.25, transparent: true, opacity: 0.96, flatShading: true });
function skyIslands(g, battle, rand, cx, cz){
  const rockM = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.95, flatShading: true }); const dirtM = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 1, flatShading: true });
  const geo = new THREE.CylinderGeometry(S * 0.86, S * 0.22, 1, 6); geo.translate(0, -0.5, 0);
  const solid = [...battle.tiles.values()].filter(t => t.t !== 'void' && !t.cloud && !(battle.map.library && t.t === 'deep'));
  const im = new THREE.InstancedMesh(geo, rockM, solid.length); const m4 = new THREE.Matrix4(); const qq = new THREE.Quaternion(); const col = new THREE.Color();
  solid.forEach((t, i) => { const { x, z } = hexPos(t.q, t.r); const h = (1.6 + rand() * 2.4 + (t.t === 'hill' ? 0.6 : 0)) * (battle.map.whale ? 0.35 : 1); qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6); m4.compose(new THREE.Vector3(x, -0.04, z), qq, new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(rand() < 0.5 ? 0x8a7a6a : 0x7a6a5c)); });
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const pink = !!battle.map.skyloom;
  if(pink){ // 깨어난 하늘: 칸 옆면을 흰·분홍 구름 바위로 감싸고 뿌리도 구름빛으로
    const sg = new THREE.CylinderGeometry(S * 1.05, S * 1.0, 1, 6); sg.translate(0, 0.5, 0); const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true, emissive: 0xffe0ea, emissiveIntensity: 0.25 });
    const sk = new THREE.InstancedMesh(sg, sm, solid.length); solid.forEach((t, i) => { const { x, z } = hexPos(t.q, t.r); const top = (E.tileY.get(key(t.q, t.r)) || TOP) - 0.015; qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6); m4.compose(new THREE.Vector3(x, -0.6, z), qq, new THREE.Vector3(1, top + 0.6, 1)); sk.setMatrixAt(i, m4); sk.setColorAt(i, col.set(rand() < 0.5 ? 0xfff4f8 : 0xf8dce6)); }); sk.receiveShadow = true; g.add(sk);
    rockM.color.setHex(0xffffff); for(let i = 0; i < solid.length; i++) im.setColorAt(i, col.set(rand() < 0.5 ? 0xf4d8e2 : 0xe8c4d4)); im.instanceColor.needsUpdate = true; dirtM.color.setHex(0xe8c8d8); }
  // 멀리 떠 있는 작은 섬들
  for(let i = 0; i < 9; i++){ const a = rand() * Math.PI * 2, d = 22 + rand() * 22; const isl = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(1.6 + rand() * 1.6, 1.4, 0.4, 7), new THREE.MeshStandardMaterial({ color: pink ? 0xf8d0dc : 0x9ad080, flatShading: true })); isl.add(top); const bot = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.8 + rand() * 2, 7), dirtM); bot.rotation.x = Math.PI; bot.position.y = -1.6; isl.add(bot);
    if(rand() < 0.6){ const tr = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 6), new THREE.MeshStandardMaterial({ color: pink ? 0xff9ac0 : 0x5aa868, flatShading: true })); tr.position.set(0.3, 1, 0); isl.add(tr); }
    isl.position.set(cx + Math.cos(a) * d, -2 - rand() * 6 + (rand() < 0.3 ? 5 : 0), cz + Math.sin(a) * d); isl.userData.bob = rand() * 6; g.add(isl); E.skyBits.push(isl); }
  // 아래 구름 바다
  const puffM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xcfe4ff, emissiveIntensity: 0.35 });
  for(let i = 0; i < 70; i++){ const a = rand() * Math.PI * 2, d = rand() * 40; const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + rand() * 2.5, 1), puffM); p.scale.y = 0.45; p.position.set(cx + Math.cos(a) * d, -9 - rand() * 4, cz + Math.sin(a) * d); p.userData.drift = 0.3 + rand() * 0.5; p.userData.cx = cx; g.add(p); E.skyBits.push(p); }
}
E.skyBits = [];
function cloudTile(){ const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(S * 0.92, S * 0.8, 0.28, 6), cloudM); base.rotation.y = Math.PI / 6; base.position.y = TOP - 0.14; base.receiveShadow = true; g.add(base);
  for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + 0.3; const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (i % 3) * 0.08, 1), cloudM); p.position.set(Math.cos(a) * S * 0.7, TOP - 0.22, Math.sin(a) * S * 0.7); p.scale.y = 0.6; g.add(p); }
  const under = new THREE.Mesh(new THREE.IcosahedronGeometry(S * 0.7, 1), cloudM); under.scale.y = 0.4; under.position.y = -0.2; g.add(under); return g; }
export function setClouds(list, instant){
  if(!cloudG.parent) E.scene.add(cloudG);
  for(const h of list || []){ const k = key(h.q, h.r); let g = cloudMap.get(k); if(!g){ g = cloudTile(); const { x, z } = hexPos(h.q, h.r); g.position.set(x, 0, z); cloudG.add(g); cloudMap.set(k, g); g.userData.v = h.on ? 1 : 0; }
    g.userData.on = h.on; if(instant) g.userData.v = h.on ? 1 : 0; }
  setCloudWarn(null);
}
export function setCloudWarn(off, on){
  if(!cloudWarnG.parent) E.scene.add(cloudWarnG); while(cloudWarnG.children.length){ const c = cloudWarnG.children.pop(); c.material.dispose(); }
  const put = (h, c) => { const { x, z } = hexPos(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(x, TOP + 0.06, z); cloudWarnG.add(m); const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9 })); l.position.set(x, TOP + 0.08, z); cloudWarnG.add(l); };
  for(const h of off || []) put(h, 0xff5a5a); for(const h of on || []) put(h, 0x5ad0ff);
}
export function updateSky(t, dt){
  for(const g of cloudMap.values()){ const u = g.userData; const tgt = u.on ? 1 : 0; u.v += (tgt - u.v) * Math.min(1, dt * 3); const v = u.v; g.visible = v > 0.02; g.scale.setScalar(0.3 + v * 0.7); g.position.y = (1 - v) * -2.2 + Math.sin(t * 1.3 + g.position.x) * 0.03 * v; }
  for(const c of cloudWarnG.children) c.material.opacity = c.isLine ? 0.55 + Math.sin(t * 7) * 0.4 : 0.32 + Math.sin(t * 7) * 0.15;
  for(let i = E.skyBits.length - 1; i >= 0; i--){ const b = E.skyBits[i]; let top = b; while(top.parent) top = top.parent; if(!top.isScene){ E.skyBits.splice(i, 1); continue; } if(b.userData.drift){ b.position.x += b.userData.drift * dt; if(b.position.x > b.userData.cx + 40) b.position.x -= 80; } else b.position.y += Math.sin(t * 0.6 + b.userData.bob) * 0.004; }
}

/* 시간의 사막: 빠른 시간 칸(금빛 ⏩ 소용돌이)·느린 시간 칸(푸른 ⏪ 시계 고리) */
const timeG = new THREE.Group(); let timeWarn = 0;
function clockTex(fast){ const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.strokeStyle = fast ? 'rgba(255,220,120,.95)' : 'rgba(170,190,255,.95)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4; for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * 48, Math.sin(a) * 48); g.stroke(); }
  g.fillStyle = g.strokeStyle; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fast ? '»' : '«', 0, 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let _ctF = null, _ctS = null;
export function setTimes(list, flip){
  if(!timeG.parent) E.scene.add(timeG); while(timeG.children.length){ const c = timeG.children.pop(); c.traverse(o => { if(o.material) o.material.dispose(); }); }
  _ctF = _ctF || clockTex(true); _ctS = _ctS || clockTex(false); timeWarn = 0;
  for(const h of list || []){ const fast = h.v > 0; const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const g = new THREE.Group(); g.position.set(x, y + 0.04, z);
    const base = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: fast ? 0xffc040 : 0x5a70c8, transparent: true, opacity: 0.32, depthWrite: false })); g.add(base);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(S * 1.5, S * 1.5), new THREE.MeshBasicMaterial({ map: fast ? _ctF : _ctS, transparent: true, depthWrite: false, opacity: 0.9 })); dial.rotation.x = -Math.PI / 2; dial.position.y = 0.02; g.add(dial);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, S * 0.55), new THREE.MeshBasicMaterial({ color: fast ? 0xfff0b0 : 0xd8e0ff })); hand.position.y = 0.04; hand.geometry.translate(0, 0, S * 0.27); g.add(hand);
    g.userData = { fast, hand, base, dial, pop: flip ? 0 : 1 }; timeG.add(g); }
}
export function setTimeWarn(on){ timeWarn = on ? 1 : 0; }
export function updateTimes(t){ for(const g of timeG.children){ const u = g.userData; u.hand.rotation.y = -t * (u.fast ? 3.2 : 0.5); u.base.material.opacity = timeWarn ? 0.25 + Math.abs(Math.sin(t * 6)) * 0.35 : 0.28 + Math.sin(t * 2) * 0.06; if(u.pop < 1){ u.pop = Math.min(1, u.pop + 0.04); g.scale.setScalar(0.3 + u.pop * 0.7); g.rotation.y = (1 - u.pop) * Math.PI; } } }

/* 별바다 항구: 등대(빨강·하양 줄무늬 탑, 돌아가는 등불), 빛줄기, 별빛 남은 자리, 부두 판자 */
const plankM = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9, flatShading: true }); const postM = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 });
function dockPlanks(g, x, y, z, rand){ const grp = new THREE.Group(); grp.position.set(x, y + 0.01, z); grp.rotation.y = Math.PI / 6;
  for(let i = -2; i <= 2; i++){ const p = new THREE.Mesh(new THREE.BoxGeometry(S * 1.55, 0.06, S * 0.3), plankM); p.position.set((rand() - 0.5) * 0.06, 0.03, i * S * 0.33); p.rotation.y = (rand() - 0.5) * 0.05; p.receiveShadow = true; p.castShadow = true; grp.add(p); }
  for(const sx of [-1, 1]) for(const sz of [-1, 1]){ const po = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 6), postM); po.position.set(sx * S * 0.7, 0.1, sz * S * 0.6); grp.add(po); }
  g.add(grp); }
let seaStars = null;
export function seaSparkle(g, battle, rand){ const pts = []; for(const t of battle.tiles.values()){ if(t.t !== 'deep') continue; const { x, z } = hexPos(t.q, t.r); for(let i = 0; i < 4; i++){ const a = rand() * 6.28, r = rand() * S * 0.8; pts.push(x + Math.cos(a) * r, -0.25 + TOP + 0.03, z + Math.sin(a) * r); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); seaStars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdfeaff, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false })); g.add(seaStars); }
const beamG = new THREE.Group(); const beamLitG = new THREE.Group(); const beamWarnG = new THREE.Group(); const towers = [];
const dirAng = (q, r, d) => { const a = hexPos(q, r), b = hexPos(q + DIRS[d][0], r + DIRS[d][1]); return Math.atan2(b.z - a.z, b.x - a.x); };
function tower(L){ const g = new THREE.Group(); const { x, z } = hexPos(L.q, L.r); g.position.set(x, hexY(L.q, L.r) + 0.15, z);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.7, flatShading: true }), red = new THREE.MeshStandardMaterial({ color: 0xc83a32, roughness: 0.7, flatShading: true });
  const stone = new THREE.MeshStandardMaterial({ color: 0x6a6a72, roughness: 0.95, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.3, 8), stone); base.position.y = 0.15; base.castShadow = true; g.add(base);
  for(let i = 0; i < 4; i++){ const r0 = 0.46 - i * 0.04, r1 = 0.42 - i * 0.04; const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.5, 12), i % 2 ? red : white); c.position.y = 0.55 + i * 0.5; c.castShadow = true; g.add(c); }
  const gal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), stone); gal.position.y = 2.33; g.add(gal);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 4, 16), new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.6 })); rail.rotation.x = Math.PI / 2; rail.position.y = 2.48; g.add(rail);
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffe080, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 });
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), lampM); lamp.position.y = 2.55; g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.4, 10), red); cap.position.y = 2.93; cap.castShadow = true; g.add(cap);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: 0.7 })); ball.position.y = 3.16; g.add(ball);
  const pl = new THREE.PointLight(0xffe0a0, 5, 7, 1.4); pl.position.y = 2.55; g.add(pl);
  const pivot = new THREE.Group(); pivot.position.y = 2.55; g.add(pivot);
  const len = S * 1.75 * 6; const bm = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, len, 16, 1, true), bm); cone.rotation.z = Math.PI / 2; cone.position.x = len / 2; cone.geometry.translate(0, 0, 0); pivot.add(cone);
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.3, len * 0.8, 10, 1, true), bm.clone()); core.material.opacity = 0.35; core.rotation.z = Math.PI / 2; core.position.x = len * 0.4; pivot.add(core);
  pivot.rotation.z = -0.12;
  const yaw = -dirAng(L.q, L.r, L.d); pivot.rotation.y = yaw;
  g.userData = { pivot, cone, core, lamp, pl, yaw, target: yaw, flare: 0 }; beamG.add(g); towers.push(g); return g; }
export function setBeams(st, rebuild){
  if(!beamG.parent) E.scene.add(beamG); if(!beamLitG.parent) E.scene.add(beamLitG); if(!beamWarnG.parent) E.scene.add(beamWarnG);
  if(rebuild){ while(beamG.children.length) beamG.remove(beamG.children[0]); towers.length = 0; }
  while(beamLitG.children.length){ const c = beamLitG.children.pop(); c.material.dispose(); }
  if(!st) return;
  st.lights.forEach((L, i) => { const tw = towers[i] || tower(L); let tgt = -dirAng(L.q, L.r, L.d); const cur = tw.userData.yaw; while(tgt - cur > Math.PI) tgt -= Math.PI * 2; while(tgt - cur < -Math.PI) tgt += Math.PI * 2; tw.userData.target = tgt; if(!rebuild) tw.userData.flare = 1; });
  for(const h of st.lit || []){ const { x, z } = hexPos(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xffc840, transparent: true, opacity: 0.4, depthWrite: false })); m.position.set(x, hexY(h.q, h.r) + 0.045, z); m.userData.ph = Math.random() * 6; beamLitG.add(m); }
}
export function setBeamWarn(hexes){
  if(!beamWarnG.parent) E.scene.add(beamWarnG); while(beamWarnG.children.length){ const c = beamWarnG.children.pop(); c.material.dispose(); }
  for(const h of hexes || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.45, depthWrite: false })); m.position.set(x, y + 0.05, z); beamWarnG.add(m);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.9 })); l.position.set(x, y + 0.06, z); l.isLine = true; beamWarnG.add(l); }
}
export function setBeamAim(lights){ (lights || []).forEach((L, i) => { const tw = towers[i]; if(!tw || L.next === null || L.next === undefined) return; tw.userData.aim = -dirAng(L.q, L.r, L.next); }); }
export function updateBeams(t){
  for(const tw of towers){ const u = tw.userData; u.yaw += (u.target - u.yaw) * 0.08; let y = u.yaw; if(u.aim !== undefined && beamWarnG.children.length){ let a = u.aim; while(a - y > Math.PI) a -= Math.PI * 2; while(a - y < -Math.PI) a += Math.PI * 2; y += Math.sin(t * 5) * 0.5 * Math.sign(a - y || 1) * 0.3 + (a - y) * (0.25 + Math.sin(t * 3) * 0.1); }
    u.pivot.rotation.y = y; u.flare = Math.max(0, u.flare - 0.02);
    u.cone.material.opacity = 0.09 + Math.sin(t * 2) * 0.025 + u.flare * 0.22; u.core.material.opacity = 0.14 + u.flare * 0.3; u.cone.scale.set(1 + u.flare * 0.5, 1, 1 + u.flare * 0.5);
    u.lamp.material.emissiveIntensity = 1.4 + Math.sin(t * 3) * 0.3 + u.flare * 2; u.pl.intensity = 4 + u.flare * 8; }
  for(const m of beamLitG.children) m.material.opacity = 0.34 + Math.sin(t * 2.2 + m.userData.ph) * 0.1;
  if(seaStars) seaStars.material.opacity = 0.65 + Math.sin(t * 1.7) * 0.25;
  for(const c of beamWarnG.children) c.material.opacity = c.isLine ? 0.55 + Math.sin(t * 7) * 0.4 : 0.32 + Math.sin(t * 7) * 0.15;
}

/* 닻 사슬: 보스에게서 대상 쪽으로 뻗는 쇠사슬(예고 때 자라고, 맞을 때 감겨 들어가요) */
const chainG = new THREE.Group(); let chainMode = 0, chainK = 0;
const linkGeo = new THREE.TorusGeometry(0.11, 0.03, 5, 10);
export function setChains(from, ends, color = 0x4aa8ff){
  if(!chainG.parent) E.scene.add(chainG); clearChains(); if(!ends || !ends.length) return;
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a96a8, metalness: 0.8, roughness: 0.3, emissive: color, emissiveIntensity: 0.5 });
  const fp = hexPos(from.q, from.r); const a = new THREE.Vector3(fp.x, hexY(from.q, from.r) + 1.0, fp.z);
  for(const e of ends){ const ep = hexPos(e.q, e.r); const ey = E.tileY.has(key(e.q, e.r)) ? hexY(e.q, e.r) : TOP; const b = new THREE.Vector3(ep.x, ey + 0.25, ep.z);
    const len = a.distanceTo(b); const n = Math.max(4, Math.floor(len / 0.19)); const dir = b.clone().sub(a).normalize(); const line = new THREE.Group(); line.userData.links = [];
    for(let i = 0; i < n; i++){ const l = new THREE.Mesh(linkGeo, mat); l.position.copy(a).addScaledVector(dir, (i + 0.5) * len / n); l.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); l.rotateX(i % 2 ? Math.PI / 2 : 0); l.userData.f = i / n; l.visible = false; line.add(l); line.userData.links.push(l); }
    const hook = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 5), mat); hook.position.copy(b); hook.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); hook.userData.f = 1; hook.visible = false; line.add(hook); line.userData.links.push(hook);
    chainG.add(line); }
  chainMode = 1; chainK = 0;
}
export function pullChains(){ if(chainG.children.length) chainMode = 2; }
export function clearChains(){ while(chainG.children.length){ const c = chainG.children.pop(); c.traverse(o => { if(o.material && o.material.dispose && o !== c) {} }); } chainMode = 0; }
function updateChains(){ if(!chainMode) return; if(chainMode === 1) chainK = Math.min(1, chainK + 0.03); else { chainK -= 0.06; if(chainK <= 0){ clearChains(); return; } }
  for(const line of chainG.children) for(const l of line.userData.links) l.visible = l.userData.f <= chainK; }

/* 거울 숲: 은빛 거울 칸(흐르는 빛줄기), 거울 이동 예고(도착 자리 보라 유령 칸) */
const mirG = new THREE.Group(); const mirWarnG = new THREE.Group(); let mirTex = null;
function sheenTex(){ const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.58, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const mirM = new THREE.MeshStandardMaterial({ color: 0xdfe6f4, metalness: 0.35, roughness: 0.08, emissive: 0x8a7ac8, emissiveIntensity: 0.3 });
export function setMirrors(list, born){
  if(!mirG.parent) E.scene.add(mirG); if(!mirWarnG.parent) E.scene.add(mirWarnG); mirTex = mirTex || sheenTex();
  while(mirG.children.length) mirG.remove(mirG.children[0]);
  const bornK = new Set((born || []).map(h => key(h.q, h.r)));
  for(const h of list || []){ const { x, z } = hexPos(h.q, h.r); const y = hexY(h.q, h.r); const g = new THREE.Group(); g.position.set(x, y + 0.03, z);
    const plate = new THREE.Mesh(hexGeo, mirM); plate.scale.setScalar(0.92); g.add(plate);
    const sheen = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ map: mirTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); sheen.position.y = 0.01; sheen.scale.setScalar(0.92); g.add(sheen);
    const rim = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xf4f0ff, transparent: true, opacity: 0.9 })); rim.position.y = 0.015; g.add(rim);
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xc8b8ff, emissiveIntensity: 0.9 })); sh.position.set(S * 0.45, 0.35, 0); g.add(sh);
    g.userData = { sh, ph: Math.random() * 6, pop: bornK.has(key(h.q, h.r)) ? 0 : 1 }; mirG.add(g); }
}
export function setMirrorWarn(pairs){
  if(!mirWarnG.parent) E.scene.add(mirWarnG); while(mirWarnG.children.length){ const c = mirWarnG.children.pop(); if(c.material) c.material.dispose(); }
  for(const p of pairs || []){ const { x, z } = hexPos(p.to.q, p.to.r); const y = hexY(p.to.q, p.to.r); const m = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({ color: 0xb87aff, transparent: true, opacity: 0.45, depthWrite: false })); m.position.set(x, y + 0.06, z); mirWarnG.add(m);
    const l = new THREE.Line(hexLine, new THREE.LineBasicMaterial({ color: 0xe8d8ff, transparent: true, opacity: 0.9 })); l.position.set(x, y + 0.07, z); l.isLine = true; mirWarnG.add(l);
    const a = hexPos(p.from.q, p.from.r); const pts = []; for(let i = 0; i <= 16; i++){ const k = i / 16; pts.push(new THREE.Vector3(a.x + (x - a.x) * k, y + 0.2 + Math.sin(k * Math.PI) * 1.2, a.z + (z - a.z) * k)); }
    const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xd8c8ff, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.9 })); arc.computeLineDistances(); arc.isLine = true; mirWarnG.add(arc); }
}
function updateMirrors(t){ if(mirTex){ mirTex.offset.x = (t * 0.25) % 1; mirTex.offset.y = (t * 0.25) % 1; }
  for(const g of mirG.children){ const u = g.userData; u.sh.position.y = 0.35 + Math.sin(t * 2 + u.ph) * 0.08; u.sh.rotation.y = t * 1.5 + u.ph; if(u.pop < 1){ u.pop = Math.min(1, u.pop + 0.04); g.scale.setScalar(0.2 + u.pop * 0.8); } }
  for(const c of mirWarnG.children) c.material.opacity = c.isLine ? 0.5 + Math.sin(t * 6) * 0.4 : 0.3 + Math.sin(t * 6) * 0.15; }
