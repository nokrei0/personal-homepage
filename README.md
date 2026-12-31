# 녹의 개인 홈페이지

GitHub Pages에서 바로 동작하는 정적 사이트. 빌드 과정 없음.

- 홈: 드래그·휠·핀치로 탐색하는 3D 와이어프레임 야간 도시 (Three.js 로컬 번들, `js/vendor/`)
- 타임라인: 중앙축 좌우 교대 카드, 시간순 서사 요약
- 자기소개 / 페어·세계관(최대 3개) / 편지 목록 / OOC 목록 / 갤러리

## 원문 비공개 원칙 (중요)

- 대화 로그 원문은 **이 저장소에 넣지 않는다.** 편지 전문은 녹의 지시로 `js/letters-data.js`에 공개한다.
- 서사는 타임라인 요약으로만 공개한다. OOC 추가 항목은 방문자 기기의 localStorage에만 저장되며 저장소에 올라가지 않는다.
- GitHub Pages 사이트와 공개 저장소는 누구나 볼 수 있다. 원본 백업은 비공개로 따로 보관한다.
- 새 내용을 추가할 때도 원문 인용을 붙여넣지 않는다.

## 로컬 실행

```bash
cd personal-homepage-github
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

(ES 모듈을 쓰므로 `file://`로 직접 열면 동작하지 않는다. 위처럼 서버로 열 것.)

## GitHub Pages 배포

1. GitHub에 저장소를 만든다 (이름 예: `nok-home` 또는 `<사용자명>.github.io`).
2. 이 폴더 내용을 저장소 루트에 푸시한다.
3. 저장소 Settings → Pages → Source: `Deploy from a branch`, Branch: `main` / `(root)` 선택.
4. 몇 분 뒤 `https://<사용자명>.github.io/<저장소명>/` 에서 열린다.
   - 저장소명이 `<사용자명>.github.io`이면 주소는 `https://<사용자명>.github.io/` 다.

## 데이터 수정 방법

내용은 전부 `js/data.js` 한 파일에 있다.

- `PROFILE`: 녹 자기소개 (본문은 직접 채우기)
- `WORLDS`: 세계관 최대 3개. `status: "soon"`을 `"open"`으로 바꾸고 내용을 채우면 열린다.
- `TIMELINE`: `{ part: "..." }`가 부 구분, 나머지는 `{ period, title, body }` 시간순 카드.
  카드는 자동으로 좌우 교대 배치된다.
- 편지 전문: `js/letters-data.js` (추출 스크립트로 생성). `OOC`: 기존 항목 설명만.
- `GALLERY`: `assets/`에 웹용 이미지를 넣고 항목 추가. 승인된 정본만.

디자인 규칙은 `DESIGN.md` 참고.

## v3
잠금화면(연출) → 세계관 선택 → Nullpunkt/퇴마협회 신라/나는 74화에 죽는다 접속. OOC·타임라인 추가는 고정 비밀번호(해시 검증) 뒤에만 가능하며, 추가분은 세계관별로 이 기기 브라우저에 저장됩니다.
