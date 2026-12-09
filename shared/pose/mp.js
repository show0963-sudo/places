/* 자세 인식기(MediaPipe Pose Landmarker, Apache 2.0) 불러오기: 운동 따라 하기·종목 분석이 같이 써요.
   1) jsdelivr CDN에서 먼저 받고, 2) 막히면(회사·학교망, 광고 차단, CDN 장애) 같은 주소에 둔 사본(mp/)으로 다시 받아요.
   GPU가 안 되면 CPU로 돌려요. 실패하면 어디서 막혔는지 err.step에 남겨요. */
const VER = '1.3.0';
const SRC = [`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`, new URL('./mp', import.meta.url).href];
const MODEL = new URL('./pose_landmarker_lite.task', import.meta.url).href;
let lmP = null;
async function tryFrom(base){
  const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ base + '/vision_bundle.mjs');
  const fs = await FilesetResolver.forVisionTasks(base + '/wasm');
  const opt = d => ({ baseOptions:{ modelAssetPath:MODEL, delegate:d }, runningMode:'VIDEO', numPoses:1, minPoseDetectionConfidence:.5, minPosePresenceConfidence:.5, minTrackingConfidence:.5 });
  try { return await PoseLandmarker.createFromOptions(fs, opt('GPU')); }
  catch(e){ return await PoseLandmarker.createFromOptions(fs, opt('CPU')); }
}
export function landmarker(){
  return lmP || (lmP = (async () => {
    let last;
    for(const b of SRC){ try { return await tryFrom(b); } catch(e){ last = e; console.warn('자세 인식기', b, e); } }
    const err = new Error('pose'); err.step = 'pose'; err.cause = last; throw err;
  })().catch(e => { lmP = null; throw e; }));
}
/* 카메라 켜기: 원하는 크기로 먼저, 안 되면 아무 카메라나. 실패 이유를 사람 말로 */
export async function openCamera(facing){
  const md = navigator.mediaDevices;
  if(!md || !md.getUserMedia){ const e = new Error('nocam'); e.name = 'NotSupported'; throw e; }
  try { return await md.getUserMedia({ video:{ facingMode:facing, width:{ ideal:960 }, height:{ ideal:720 } }, audio:false }); }
  catch(e){
    if(/NotAllowed|Security|Permission/i.test(e.name)) throw e;
    return await md.getUserMedia({ video:true, audio:false }); // 크기·방향 조건 없이 한 번 더
  }
}
export function camErrorText(e){
  const n = (e && e.name) || '';
  if(e && e.step === 'pose') return '자세 인식 프로그램을 받지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.<small>광고 차단이나 회사·학교 인터넷이 막고 있을 수 있어요.</small>';
  if(/NotAllowed|Permission|Security/i.test(n)) return '카메라 허용이 꺼져 있어요. 주소창 왼쪽의 자물쇠(또는 설정)에서 <b>카메라 허용</b>으로 바꾼 뒤 다시 열어 주세요.<small>누크 OS 안에서 열었다면 os.blessbannatt.com 주소의 카메라 허용을 확인해요.</small>';
  if(/NotFound|DevicesNotFound|Overconstrained/i.test(n)) return '연결된 카메라를 찾지 못했어요. 웹캠을 꽂았는지, 노트북 카메라가 꺼져 있지 않은지 확인해 주세요.';
  if(/NotReadable|TrackStart|Abort/i.test(n)) return '다른 프로그램이 카메라를 쓰고 있어요. 화상회의·카메라 앱이나 다른 탭을 닫고 다시 열어 주세요.';
  if(n === 'NotSupported') return '이 브라우저에서는 카메라를 쓸 수 없어요. 크롬이나 사파리 최신 버전에서 열어 주세요.';
  return `카메라를 켜지 못했어요. 다시 열어 주세요.<small>${String(n || (e && e.message) || '').slice(0, 60)}</small>`;
}
