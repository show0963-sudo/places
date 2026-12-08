// 운영 설정: 이 파일만 고치면 된다. 비워 두면 해당 기능은 숨는다.
window.CL_CONFIG = {
  // 연습실과 같은 Supabase 프로젝트(practice). 브라우저 공개용 키(publishable)만 넣는다.
  // 랭킹을 켜려면 supabase/closet.sql 을 SQL Editor 에서 한 번 실행한다 (supabase/README.md).
  supabaseUrl: 'https://boudnoaiqamxvuqkhdtz.supabase.co',
  supabaseKey: 'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U',

  // 위치를 고르지 않았을 때 쓰는 날씨 기준 도시
  defaultPlace: { name: '서울', lat: 37.5665, lon: 126.978 },

  // 다른 방으로 가는 링크
  rooms: {
    practice: 'https://show0963-sudo.github.io/places/violin/',
    home: 'https://blessbannatt.com'
  }
};
