// 운영 설정: 이 파일만 고치면 된다. 비워 두면 해당 기능은 숨는다.
window.GYM_CONFIG = {
  // 연습실·옷장과 같은 Supabase 프로젝트(practice). 브라우저 공개용 키(publishable)만 넣는다.
  // 랭킹은 게임방과 같은 표(game_scores, game='gym')를 같이 써요. 새 표는 필요 없어요.
  supabaseUrl: 'https://boudnoaiqamxvuqkhdtz.supabase.co',
  supabaseKey: 'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U',

  // 3D 스튜디오(운동방 꾸미기)와 다른 방 링크
  studio: 'https://claude.ai/artifact/S2HSbWqanGphrXaUbM1RJu',
  rooms: {
    practice: 'https://show0963-sudo.github.io/places/violin/',
    closet: 'https://show0963-sudo.github.io/places/closet/',
    home: 'https://blessbannatt.com'
  }
};
