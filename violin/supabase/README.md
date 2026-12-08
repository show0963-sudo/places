# 랭킹판 켜기 (Supabase, 무료)

1. https://supabase.com 에서 가입 → **New project** (이름 예: `violin-practice`, 지역은 Seoul(Northeast Asia)). 데이터베이스 비밀번호는 본인만 보관.
2. 왼쪽 **SQL Editor** → New query → 이 폴더의 `schema.sql` 내용을 통째로 붙여넣고 **Run**.
   - `scores` 표(누구나 읽기·올리기, 수정·삭제 불가, 닉네임당 1분 3건 제한)와
   - `takes` 저장소(연주 녹음, 3MB 이하 오디오, 공개 읽기)가 만들어집니다.
3. **Project Settings → API**(또는 API Keys)에서 두 값을 복사:
   - Project URL — `https://xxxx.supabase.co`
   - **publishable 키**(`sb_publishable_…`) 또는 옛 **anon public** 키
4. 앱 폴더의 `config.js` 에 넣기:
   ```js
   supabaseUrl: 'https://xxxx.supabase.co',
   supabaseKey: 'sb_publishable_…',
   ```
   - 이 키는 원래 브라우저에 공개되도록 만든 키라 사이트에 들어가도 됩니다(권한은 위 SQL 의 정책이 막습니다).
   - **service_role / secret 키는 절대 넣지 마세요.** 그 키는 모든 권한을 가집니다.
5. 배포하면 🏆 탭과 결과 카드의 "랭킹에 올리기"가 켜집니다.

## 관리
- 부적절한 닉네임·녹음은 Supabase 대시보드 **Table Editor → scores** 에서 행을 지우고, **Storage → takes** 에서 파일을 지우면 됩니다(대시보드는 관리자 권한).
- 무료 플랜은 DB 500MB · 저장소 1GB · 일주일 동안 요청이 없으면 일시정지됩니다(대시보드에서 다시 켜면 됨).
- 점수는 각 기기에서 계산되므로 조작이 불가능하진 않습니다. 함께 올라간 녹음으로 확인하는 방식입니다.

## 후원
`config.js` 의 `donate` 칸을 채우면 🏆 탭 아래에 후원 카드가 나옵니다. 토스·카카오페이 송금 링크(`url`)만 넣어도 되고, 계좌(`bank`·`account`·`holder`)를 넣으면 "계좌 복사" 버튼이 생깁니다.
