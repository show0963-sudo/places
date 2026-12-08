// 운영 설정: 이 파일만 고치면 된다. 비워 두면 해당 기능은 숨는다.
window.VP_CONFIG = {
  // Supabase 프로젝트 (Project Settings → API). 브라우저에 공개되도록 만든 키(anon / publishable)만 넣는다.
  // service_role / secret 키는 절대 넣지 않는다. 구글 로그인 설정은 supabase/README.md 참고.
  supabaseUrl: 'https://boudnoaiqamxvuqkhdtz.supabase.co',
  supabaseKey: 'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U',

  // 랭킹 대표 곡: 곡 열쇠(piece_key) 목록. 비워 두면 모든 곡을 랭킹에 올릴 수 있다.
  // 예: ['os:12345', 'sample:minuet:violin']  (열쇠는 Supabase scores 표의 piece_key 칸에서 확인)
  rankPieces: [],

  // 더 보기 메뉴 링크. https 주소만 쓰고, 비워 두면 "준비 중"으로 보인다.
  more: {
    shop: '',                                   // 쇼핑몰 주소
    shorts: 'https://www.youtube.com/channel/UCV-pzpRojzRJpxXtMFShkjw/shorts', // 유튜브 쇼츠 채널(Bless You)
    studio: 'https://studio.blessbannatt.com',  // 쇼츠 장소 페이지
    room: 'https://os.blessbannatt.com/space/'  // 누크 OS 3D 스튜디오(꾸미기 단추·방에 놓기). 내 방 구역이 있으면 room·zone을 붙여요
  },

  // 후원: 폰은 토스 앱을 바로 열고, PC는 QR과 계좌 복사를 보여 준다.
  donate: {
    name: '블레스 누크',
    text: '이 앱이 연습에 도움이 됐다면 커피 한 잔으로 응원해 주세요.',
    tossLink: 'supertoss://send?amount=0&bank=KB%EA%B5%AD%EB%AF%BC%EC%9D%80%ED%96%89&accountNo=95550096362&origin=qr',
    tossQr: 'donate-toss.png',
    url: '',          // https 송금 링크가 따로 있으면(예: toss.me/아이디) 여기에
    // 계좌번호·예금주는 공개 저장소에 두지 않아요. QR과 토스 바로 열기만 써요
    bank: '',
    account: '',
    holder: ''
  }
};
