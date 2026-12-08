// 운영 설정 — 이 파일만 고치면 된다. 비워 두면 해당 기능은 숨는다.
window.VP_CONFIG = {
  // Supabase 프로젝트 (Project Settings → API). 브라우저에 공개되도록 만든 키(anon / publishable)만 넣는다.
  // service_role / secret 키는 절대 넣지 않는다.
  supabaseUrl: '',
  supabaseKey: '',

  // 후원 — 쓰는 칸만 채운다. 송금 링크(토스·카카오페이)가 있으면 계좌번호 없이도 된다.
  donate: {
    text: '',      // 예: '앱이 도움이 됐다면 커피 한 잔 후원해 주세요'
    url: '',       // 예: 토스 송금 링크, 카카오페이 송금 QR 링크
    bank: '',      // 예: '○○은행'
    account: '',   // 계좌번호 — 직접 입력
    holder: ''     // 예금주
  }
};
