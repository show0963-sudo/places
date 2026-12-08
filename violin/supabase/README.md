# 랭킹판 켜기 (Supabase 무료 + 구글 로그인)

1. https://supabase.com 에서 가입하고 **New project** 를 만들어요(이름 예: `violin-practice`, 지역은 Seoul). 데이터베이스 비밀번호는 본인만 보관해요.
2. 왼쪽 **SQL Editor** 에서 New query 를 열고, 이 폴더의 `schema.sql` 내용을 통째로 붙여 넣은 뒤 **Run** 해요.
   - `scores` 표: 누구나 읽기, 구글 로그인한 사람만 올리기, 수정과 삭제는 안 돼요. 100점은 유튜브 영상 링크가 있어야 하고, 한 사람이 같은 구간 100점은 한 번만 올려요.
   - `takes` 저장소: 연주 녹음(3MB 이하 오디오), 공개 읽기.
3. 구글 로그인 켜기
   - Google Cloud 콘솔(console.cloud.google.com)에서 새 프로젝트를 만들어요.
   - **Google Auth Platform** → 시작하기: 앱 이름, 지원 이메일을 넣고 대상(Audience)은 **외부**로 골라요. 그다음 **게시(프로덕션으로 푸시)** 해야 아무 구글 계정이나 로그인할 수 있어요.
   - **데이터 액세스(범위)** 에 `openid` 를 직접 더해요(email, profile은 기본으로 들어 있어요).
   - **클라이언트** → 클라이언트 만들기 → 웹 애플리케이션
     - 승인된 자바스크립트 원본: `https://show0963-sudo.github.io`
     - 승인된 리디렉션 URI: Supabase **Authentication → Sign In / Providers → Google** 화면에 보이는 Callback URL(`https://<프로젝트>.supabase.co/auth/v1/callback`)
   - 만들어진 클라이언트 ID와 보안 비밀을 Supabase Google 제공자 화면에 넣고 켜요.
   - Supabase **Authentication → URL Configuration**: Site URL 에 `https://show0963-sudo.github.io/places/violin/`, Redirect URLs 에도 같은 주소를 더해요.
4. **Project Settings → API**(또는 API Keys)에서 두 값을 복사해 `config.js` 에 넣어요.
   ```js
   supabaseUrl: 'https://xxxx.supabase.co',
   supabaseKey: 'sb_publishable_…',
   ```
   - 이 키는 원래 브라우저에 공개되도록 만든 키라 사이트에 들어가도 돼요(권한은 schema.sql 의 정책이 막아요).
   - **service_role / secret 키는 절대 넣지 마세요.** 그 키는 모든 권한을 가져요.
5. 배포하면 [랭킹] 탭과 결과 카드의 "랭킹에 올리기"가 켜져요.

## 대표 곡만 랭킹에 두기
`config.js` 의 `rankPieces` 에 곡 열쇠를 넣으면 그 곡만 랭킹에 올릴 수 있어요. 비워 두면 모든 곡이 돼요. 열쇠는 `scores` 표의 `piece_key` 칸에서 확인해요.

## 관리
- 100점 인증: **Table Editor → scores** 에서 영상을 확인한 행의 `verified` 를 `true` 로 바꾸면 화면에 "인증됨"이 붙어요.
- 부적절한 기록: 같은 화면에서 행을 삭제하고, **Storage → takes** 에서 녹음 파일을 삭제해요.
- 무료 플랜은 DB 500MB, 저장소 1GB이고, 일주일 동안 요청이 없으면 일시정지돼요(대시보드에서 다시 켜면 돼요).
- 점수는 각 기기에서 계산되므로 조작을 완전히 막을 수는 없어요. 영상과 녹음으로 확인하는 방식이에요.

## 후원
`config.js` 의 `donate` 칸에 이름, 토스 송금 링크와 QR, 계좌를 넣어 두었어요. 폰에서는 [토스로 후원하기] 단추가 토스 앱을 열고, PC에서는 QR 이미지와 [계좌번호 복사하기] 단추가 보여요.
