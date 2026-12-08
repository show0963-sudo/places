# 옷장 코디 랭킹 켜기 (연습실과 같은 Supabase)

옷장 앱의 옷 사진·일정·기록은 모두 각자 기기 안에만 저장돼요. 서버에는 "랭킹에 올리기"를 누른 코디 사진, 닉네임, 좋아요만 올라가요.

1. https://supabase.com 에 로그인해서 **practice** 프로젝트를 열어요.
2. 왼쪽 **SQL Editor** → **New query** 를 누르고, 이 폴더의 `closet.sql` 내용을 통째로 붙여 넣은 뒤 **Run** 을 눌러요.
   - `closet_looks` 표: 올린 코디. `closet_likes` 표: 좋아요(한 사람이 한 코디에 한 번).
   - `closet_look_board` 보기: 좋아요 수를 붙인 랭킹판.
   - `looks` 저장소: 코디 사진(600KB 이하).
3. 구글 로그인 후 옷장으로 돌아오게 하기
   - **Authentication → URL Configuration** 의 **Redirect URLs** 에서 **Add URL** 을 누르고 `https://show0963-sudo.github.io/places/closet/` 를 더해요. (연습실 주소는 그대로 두세요.)
4. 끝. `config.js` 의 키는 연습실과 같아서 따로 바꿀 것이 없어요.

## 관리
- 부적절한 코디: **Table Editor → closet_looks** 에서 그 행의 `hidden` 을 `true` 로 바꾸면 랭킹에서 사라져요(올린 사람에게만 보여요).
- 사진 지우기: **Storage → looks** 에서 해당 파일을 지워요.
- 무료 플랜 저장소 1GB 기준으로 코디 사진(약 100KB)은 1만 장쯤 들어가요.
