# 별조각 원정대 · Starshard Squad

밝은 3D 액션 로그라이트. 브라우저에서 바로 해요 (three.js, 설치 없음).

## 자료 출처 (Credits)
- 3D 캐릭터·애니메이션·소품: **KayKit** by Kay Lousberg (www.kaylousberg.com), CC0 1.0
  - Adventurers Character Pack 1.0, Skeletons Character Pack 1.0, Medieval Hexagon Pack 1.0, Dungeon Remastered 1.0, Halloween Bits 1.0
  - 게임용으로 줄이고(애니메이션 분리, 메시 합치기, meshopt 압축) 다시 묶었어요.
- 3D 엔진: **three.js** r171 (MIT License, Copyright 2010-2024 three.js authors) — `lib/`
- 음악·효과음: Web Audio로 직접 만들었어요.
- 글꼴: Pretendard (SIL OFL 1.1)

## 구조
- `js/data.js` 영웅·적·섬·보스·축복·대장간·업적 데이터
- `js/engine.js` 렌더러, 자료 불러오기, 섬 만들기, 효과
- `js/game.js` 전투·보스·원정 흐름
- `js/ui.js` 캠프·전투 화면·창
- `js/audio.js` 효과음·배경 음악
- 랭킹: `../shared/rank.js` (게임 id `starshard`, 판 `score`·`week-YYYY-WW`·`tower`)
