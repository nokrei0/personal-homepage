// ─────────────────────────────────────────────────────────────
// 데이터 파일 — 여기만 고치면 사이트 내용이 바뀐다.
// 원칙: 로그 원문은 넣지 않는다. 편지 전문은 letters-data.js에 녹의 지시로 공개.
// ─────────────────────────────────────────────────────────────

export const PROFILE = {
  name: "녹",
  tagline: "기록을 모으고, 세계를 짓는 사람.",
  // TODO(녹): 자기소개 본문을 직접 채워주세요.
  bio: [
    "안녕하세요, 녹입니다. 이곳은 제가 아끼는 이야기와 캐릭터들의 기록을 모아 두는 개인 홈페이지입니다.",
    "대화의 원문은 공개하지 않습니다. 서사는 타임라인으로, 편지는 전문으로 남깁니다.",
  ],
  notes: ["세계관은 최대 세 개까지 늘어날 예정입니다.", "원문 백업은 비공개로 따로 보관합니다."],
};

// 세계관 3개. spots.pos는 맵 위 [x%, y%] 좌표(0~100).
// spots.kind: "section"(target 섹션으로 이동) | "detail"(장소 정보 표시).
export const WORLDS = [
  {
    id: "nullpunkt",
    status: "open",
    title: "Nullpunkt",
    subtitle: "오르카와 아인스 · 독일",
    pairName: "오르카 × 아인스",
    accent: "#8fb4cc",
    accent2: "#d8c49a",
    theme: "steel",
    mapTitle: "TACTICAL MAP // DEUTSCHLAND × NADIR",
    homeTitle: "Nullpunkt",
    homeSub: "오르카와 아인스 · 서로의 귀환 좌표",
    summary:
      "독일 연방군 특수부대 HULD의 지휘관 아인스(마티아스 포스)와, 회수된 신입 오르카의 이야기. " +
      "누가 누구를 살릴 권리가 있는가 — 검증과 부채에서 시작해 통제와 자율성의 충돌, 결별과 재회를 거쳐 " +
      "서로의 귀환 좌표가 되어 가는 서사다.",
    people: [
      { name: "아인스 (EINS)", role: "마티아스 포스 · HULD 현장 지휘관", desc: "감정보다 판단을, 위로보다 조치를 먼저 하는 사람. 맡은 사람과 맡은 일은 버리지 않는다." },
      { name: "오르카 / 제 (See)", role: "단이헌 · 후계자이자 동등한 지휘관", desc: "바다에서 온 사람. 여덟 해의 부채를 안고, 지휘관의 곁에서 자기 자리와 자율성을 되찾아 간다." },
      { name: "엘프 (11) · 젝치히 (17) · 훈데르트 (100)", role: "HULD 대원", desc: "콜사인은 독일어 숫자 체계. 두 사람의 서사가 팀에서 가족으로 확장되는 축이다." },
    ],
    pairCards: [
      {
        id: "orka-eins",
        title: "오르카 × 아인스",
        subtitle: "HULD · 검증과 부채에서 귀환 좌표로",
        summary:
          "회수된 신입과 그를 검증하던 지휘관. 여덟 해의 부채, 통제와 자율성의 충돌, 결별과 재회를 거쳐 " +
          "두 사람은 서로가 돌아올 영점(Nullpunkt)이 된다.",
        info: [
          ["소속", "독일 연방군 특수부대 HULD"],
          ["무대", "독일 · 나디르 · 아테네"],
          ["상징", "Nullpunkt — 서로의 귀환 좌표"],
          ["기록", "타임라인 18챕터 · 편지 · OOC"],
        ],
        quote: "영점은 끝이 아니라, 돌아올 좌표다.",
        scribble: "Nullpunkt — 여기서부터 다시 센다.",
        captions: ["KIEL · 킬 항구", "NADIR · 활주로", "ATHENS · 아테네 방향"],
      },
    ],
    spots: [
      { id: "about", kind: "section", target: "about", label: "소개", code: "ABOUT", pos: [14, 20] },
      { id: "pair", kind: "section", target: "pair", label: "페어", code: "PAIR", pos: [34, 34] },
      { id: "timeline", kind: "section", target: "timeline", label: "타임라인", code: "TIMELINE", pos: [56, 22] },
      { id: "letters", kind: "section", target: "letters", label: "편지", code: "LETTERS", pos: [70, 46] },
      { id: "ooc", kind: "section", target: "ooc", label: "OOC", code: "OOC", pos: [36, 66] },
      { id: "photo", kind: "section", target: "photo", label: "사진", code: "PHOTO", pos: [16, 84] },
      { id: "kiel", kind: "detail", label: "KIEL · 킬 항구", pos: [46, 10], desc: "북쪽의 항구. 바다에서 온 사람과 닿아 있는 좌표." },
      { id: "berlin", kind: "detail", label: "BERLIN", pos: [76, 28], desc: "병원 격리와 습격, 두 달의 침묵이 지나간 도시." },
      { id: "koblenz", kind: "detail", label: "KOBLENZ", pos: [26, 52], desc: "중환자실에서 9일 만에 깨어나 타전으로 소통한 곳." },
      { id: "muenchen", kind: "detail", label: "MÜNCHEN", pos: [58, 80], desc: "후송과 사십여 일의 침묵이 이어진 남쪽의 도시." },
      { id: "nadir", kind: "detail", label: "NADIR · 활주로", pos: [84, 66], desc: "HULD의 기지. 습격과 복귀, 작별이 겹친 활주로." },
      { id: "athens", kind: "detail", label: "ATHENS 방향", pos: [90, 92], desc: "아테네 휴가와 생일, Nullpunkt 수첩이 교환된 방향." },
    ],
    hasLetters: true,
    hud: { title: "NULLPUNKT", lines: ["나디르 활주로 · 새벽", "수송기 탑승 → 킬(Kiel) 6시간"] },
    seedTimeline: true,
    seedOoc: true,
    emptyTimelineText: "아직 기록된 타임라인이 없습니다.",
    emptyLettersText: "아직 공개된 편지가 없습니다.",
    emptyGalleryText: "사진은 비워 두었습니다. 자산 파일은 보관 중입니다.",
  },
  {
    id: "shilla",
    status: "open",
    title: "퇴마협회 신라",
    subtitle: "정수혁과 서이정 · 서울",
    pairName: "정수혁 × 서이정",
    accent: "#e0483a",
    accent2: "#d8a04a",
    theme: "shrine",
    mapTitle: "TACTICAL MAP // SEOUL · 신라 관제망",
    homeTitle: "퇴마협회 신라",
    homeSub: "불나면 119, 도둑 들면 112, 귀신은 신라 · 민원신고 접수 중",
    summary:
      "국가 공인 특수 공공기관 '대한 퇴마협회 신라'가 귀신 민원을 접수하고 출동하는 행정형 퇴마의 세계. " +
      "특무국 화랑대, 보안관제국 첨성대, 특수방재국 처용국, 장비지원국, 직속 감찰부로 굴러가는 조직과 " +
      "영력·역살 침식도, SWI 등급, 4대 계열(강신·구현·강화·이능)의 체계가 있다. " +
      "적대는 범죄연합 명계(흑수·아수라·고스트넷)와 경주 지하 봉인 결계 속 고대종. " +
      "불나면 119, 도둑 들면 112, 귀신은 신라.",
    people: [
      { name: "정수혁 (36)", role: "특무 제1과 팀장 · 코드네임 태산 · S급 이능계", desc: "중력 조작. 전직 강력계 형사. 워커홀릭에 과보호 성향이라 강제휴가 공문을 무시하고, 단것을 못 먹는데도 책상에 사탕이 쌓인다." },
      { name: "서이정 (28)", role: "특무 제2과 · 코드네임 극야 · B급", desc: "그림자 활을 다루는 퇴마사 가문 출신. 강신계 S급 형 서이결(백야)과 대비되는 노력파. 기숙사에서 살며 보고서 체크리스트를 꼼꼼히 챙긴다." },
      { name: "서이결 (백야)", role: "강신계 S급 · 서이정의 형", desc: "동생 이정과 정반대의 재능형. 극야와 백야, 두 코드네임이 가문의 기대를 갈라놓는다." },
      { name: "특무국 화랑대", role: "1과 엘리트 타격 · 2과 신고 기동대 · 3과 영수사대", desc: "1과는 엘리트 타격, 2과는 일반 신고 기동대로 야근 1위, 3과는 영수사대. 민원신고가 들어오면 2과가 먼저 뛴다." },
      { name: "보안관제국 첨성대", role: "영파 위성·센서 관제", desc: "영파 위성과 센서망으로 귀문 발생 좌표를 찍어 각 과에 내려보내는 관제 조직." },
      { name: "특수방재국 처용국", role: "결계 격리 · 사후 정화", desc: "현장을 결계로 격리하고 사후 정화를 맡는 청소부들. 뉴스는 언제나 '가스 폭발'로 나간다." },
      { name: "장비지원국 · 직속 감찰부", role: "보급·시말서 / 위장 기획감사팀", desc: "장비를 보급하고 시말서를 받는 곳, 그리고 위장 기획감사팀으로 숨어드는 직속 감찰부." },
      { name: "명계", role: "흑수 · 아수라 · 고스트넷", desc: "협회와 대립하는 범죄연합. 경주 지하 봉인 결계 속 고대종까지, 판은 서울 밖으로 번진다." },
    ],
    pairCards: [
      {
        id: "suhyeok",
        title: "정수혁 — 태산",
        subtitle: "특무 제1과 팀장 · S급 이능계 · 중력 조작",
        seal: "山",
        kicker: "SHILLA · 특무 제1과 · SWI S급",
        summary: "전직 강력계 형사 출신의 워커홀릭 팀장. 과보호 성향에 강제휴가 공문은 무시하고, 단것을 못 먹는데 사탕만 쌓이는 사람.",
        info: [
          ["인물", "정수혁 36세 · 코드네임 태산"],
          ["소속", "특무국 화랑대 제1과 (엘리트 타격) 팀장"],
          ["능력", "S급 이능계 — 중력 조작"],
          ["이력", "전직 강력계 형사"],
          ["특이사항", "워커홀릭·과보호 / 강제휴가 공문 무시 / 단것 못 먹지만 사탕 쌓임"],
          ["체계", "영력·역살 침식도 게이지 · 스마트워치 단말기 경고"],
        ],
        quote: "불나면 119, 도둑 들면 112, 귀신은 신라.",
        scribble: "강제휴가 공문 — 미결재 / 사탕 재고 과다",
        collage: "태산",
        silhouettes: [{ name: "태산", tall: true }, { name: "극야" }],
        captions: [],
      },
      {
        id: "ijeong",
        title: "서이정 — 극야",
        subtitle: "특무 제2과 · B급 · 그림자 활",
        seal: "夜",
        kicker: "SHILLA · 특무 제2과 · 신고 기동대",
        summary: "퇴마사 가문 출신, 강신계 S급 형 서이결(백야)과 대비되는 노력파. 야근 1위인 2과에서 민원신고를 받아 뛰고, 보고서 체크리스트를 놓치지 않는다.",
        info: [
          ["인물", "서이정 28세 · 코드네임 극야"],
          ["소속", "특무국 화랑대 제2과 (일반 신고 기동대 · 야근 1위)"],
          ["능력", "B급 — 그림자 활"],
          ["가문", "퇴마사 가문 / 형 서이결(백야, 강신계 S급)"],
          ["생활", "기숙사 거주 / 보고서 체크리스트"],
          ["체계", "4대 계열 — 강신·구현·강화·이능"],
        ],
        quote: "민원신고 접수했습니다. 출동합니다.",
        scribble: "보고서 체크리스트 — 전 항목 확인",
        collage: "극야",
        silhouettes: [{ name: "극야" }, { name: "백야", tall: true }],
        captions: [],
      },
    ],
    spots: [
      { id: "about", kind: "section", target: "about", label: "소개", code: "ABOUT", pos: [14, 18] },
      { id: "pair", kind: "section", target: "pair", label: "페어", code: "PAIR", pos: [84, 20] },
      { id: "timeline", kind: "section", target: "timeline", label: "타임라인", code: "TIMELINE", pos: [86, 44] },
      { id: "ooc", kind: "section", target: "ooc", label: "OOC", code: "OOC", pos: [14, 46] },
      { id: "photo", kind: "section", target: "photo", label: "사진", code: "PHOTO", pos: [84, 86] },
      { id: "civil-desk", kind: "detail", label: "민원신고 접수창구", pos: [62, 58], desc: "불나면 119, 도둑 들면 112, 귀신은 신라. 전광판에 신고 접수 현황이 흐른다." },
      { id: "dispatch", kind: "detail", label: "신고 기동대 출동", pos: [70, 52], desc: "특무 제2과 신고 기동대 출동 경로. 야근 1위의 이유." },
      { id: "cheomseongdae", kind: "detail", label: "첨성대 관제", pos: [78, 30], desc: "보안관제국 첨성대. 영파 위성·센서가 귀문 좌표를 핀으로 찍는다." },
      { id: "barrier", kind: "detail", label: "결계 격리선", pos: [82, 62], desc: "특수방재국 처용국의 결계 격리선. 뉴스는 가스 폭발로 나간다." },
      { id: "gyeongju-seal", kind: "detail", label: "경주 봉인 지점", pos: [92, 92], desc: "경주 지하 봉인 결계. 고대종이 잠든 곳으로 향하는 점선 항로." },
      { id: "gravity-rift", kind: "detail", label: "중력 균열", pos: [40, 44], desc: "태산 정수혁의 중력 조작이 남긴 균열 흔적." },
      { id: "shadow-range", kind: "detail", label: "그림자 활 연습장", pos: [26, 62], desc: "극야 서이정의 그림자 활 연습장. 과녁마다 그림자 화살 자국." },
      { id: "hq", kind: "detail", label: "협회 본부 · 화랑대", pos: [64, 38], desc: "특무국 화랑대 본부. 1과 엘리트 타격, 2과 신고 기동대, 3과 영수사대." },
      { id: "gwimun", kind: "detail", label: "귀문 발생 지점", pos: [74, 68], desc: "첨성대 관제 좌표 핀이 찍힌 귀문 발생 지점. 역살 침식도 상승 중." },
      { id: "myeonggye", kind: "detail", label: "명계 거점 (추정)", pos: [90, 76], desc: "범죄연합 명계 — 흑수·아수라·고스트넷의 거점으로 추정되는 지점." },
      { id: "gyeongbokgung", kind: "detail", label: "경복궁 결계 축", pos: [34, 30], desc: "궁궐 축을 따라 이어지는 결계 구역." },
      { id: "audit", kind: "detail", label: "감찰부 (위장 기획감사팀)", pos: [50, 24], desc: "직속 감찰부의 위장 기획감사팀. 어디에 숨어 있는지는 비공개." },
    ],
    hasLetters: false,
    seedTimeline: false,
    seedOoc: false,
    hud: {
      title: "민원신고 접수창구 · 전광판",
      ticker: "불나면 119 · 도둑 들면 112 · 귀신은 신라",
      gauge: 38, gaugeLabel: "역살 침식도",
      lines: ["신고 기동대(2과) 출동 중 · 야근 1위", "첨성대 관제 좌표 핀 수신", "처용국 결계 격리선 유지 · 뉴스는 가스 폭발", "명계 동향 주시 — 흑수·아수라·고스트넷"],
    },
    emptyTimelineText: "타임라인은 제작 중입니다. 민원신고와 출동 기록이 먼저 쌓일 예정입니다.",
    emptyLettersText: "이 세계관에는 아직 편지가 없습니다.",
    emptyGalleryText: "아직 공개된 사진이 없습니다.",
  },
  {
    id: "ep74",
    status: "open",
    title: "나는 74화에 죽는다",
    subtitle: "차무혁 · 두 개의 시간선 · 서울",
    pairName: "차무혁 × 녹령",
    accent: "#3fd8c8",
    accent2: "#9a7fe0",
    theme: "loop",
    mapTitle: "TACTICAL MAP // SEOUL · 게이트 312 · 두 시간선",
    homeTitle: "나는 74화에 죽는다",
    homeSub: "시계를 되감아 두 시간선 중 하나를 고르세요",
    summary:
      "같은 사람, 같은 센터, 그러나 3년의 간격. 차무혁 개인챗의 3년 전 도입부와 " +
      "약 3년 뒤 74죽 시점을 시계로 오가며 본다. 74라는 숫자는 제목의 모티프로만 남고, " +
      "남은 것은 석 달의 유예와 점점 동화되어 가는 감각이다.",
    people: [],
    pairCards: [],
    spots: [],
    hasLetters: false,
    seedTimeline: false,
    seedOoc: false,
    hud: { title: "시간선 선택", lines: ["시계를 되감거나 앞으로 감아 시점을 고르세요."] },
    emptyTimelineText: "시간선을 고르면 그 시점의 타임라인이 열립니다.",
    emptyLettersText: "이 세계관에는 아직 편지가 없습니다.",
    emptyGalleryText: "아직 공개된 사진이 없습니다.",
    // ── 시간선 2개: personal(3년 전 개인챗) / main74(약 3년 뒤 74죽) ──
    timelines: {
      personal: {
        id: "personal",
        label: "3년 전 · 차무혁 개인챗",
        short: "나의 영웅",
        clock: "rewind",
        subtitle: "차무혁 × 녹령 · 3년 전 · 서울",
        pairName: "차무혁 × 녹령 — 나의 영웅",
        mapTitle: "TACTICAL MAP // SEOUL · 제0팀 사무실 · 3년 전 밤",
        homeTitle: "나의 영웅",
        homeSub: "3년 전 · 전담 가이드 출근 사흘째 밤 · 제0팀 사무실",
        summary:
          "전담 가이드로 출근한 지 사흘째 밤, 제0팀 사무실. 출동에서 돌아온 차무혁은 불안정해 손이 떨리면서도 " +
          "가이딩을 거부하고 억제제를 직접 주사한다. 녹령은 약 1년 전 그에게 구조받아 영웅으로 동경하지만, " +
          "그는 그녀를 알아보지 못한다. 일방적 동경과 무심함, 가이드 실효성을 둘러싼 갈등이 시작되는 시점이다.",
        people: [
          { name: "차무혁 (28)", role: "제0팀 팀장 · S급 화염계 센티넬", desc: "출동 후 불안정해 손이 떨려도 가이딩을 거부하고 억제제를 직접 주사하는 사람. 그을린 소매를 정리하며 새 전담 가이드를 알아보지 못한다." },
          { name: "녹령", role: "제0팀 전담 가이드 · 출근 사흘째", desc: "약 1년 전 차무혁에게 구조받아 그를 영웅으로 동경한다. 동경은 일방적이고, 가이딩의 실효성을 증명해야 하는 자리에 서 있다." },
          { name: "제0팀 사무실", role: "밤의 센터 · 출동 복귀 지점", desc: "출동에서 돌아온 팀의 소음과 억제제, 보고서가 겹치는 밤의 사무실. 두 사람의 첫 갈등이 여기서 시작된다." },
        ],
        pairCards: [
          {
            id: "cha-personal",
            title: "차무혁 × 녹령",
            subtitle: "나의 영웅 · 3년 전 · 일방적 동경과 무심함",
            seal: "3년",
            kicker: "CENTER · 제0팀 사무실 · 출근 사흘째 밤",
            summary: "구조받은 쪽은 영웅을 기억하고, 구조한 쪽은 알아보지 못한다. 떨리는 손과 억제제, 거부당한 가이딩 사이에서 동경이 갈등으로 번지는 밤.",
            info: [
              ["시점", "3년 전 — 차무혁 개인챗 1번 도입부 '나의 영웅'"],
              ["장면", "전담 가이드 출근 사흘째 밤, 제0팀 사무실"],
              ["차무혁", "S급 화염계 센티넬 · 출동 후 불안정, 손 떨림"],
              ["녹령", "약 1년 전 구조받음 · 영웅으로 동경"],
              ["갈등", "가이딩 거부와 억제제 직접 주사 / 가이드 실효성"],
              ["상징", "그을린 소매 · 알아보지 못하는 눈"],
            ],
            quote: "나는 그가, 감히 나의 영웅인 줄 알았다.",
            scribble: "출근 사흘째 — 그는 나를 알아보지 못했다",
            collage: "3년 전",
            silhouettes: [{ name: "차무혁", tall: true }, { name: "녹령" }],
            captions: [],
          },
        ],
        spots: [
          { id: "about", kind: "section", target: "about", label: "소개", code: "ABOUT", pos: [14, 18] },
          { id: "pair", kind: "section", target: "pair", label: "페어", code: "PAIR", pos: [84, 20] },
          { id: "timeline", kind: "section", target: "timeline", label: "타임라인", code: "TIMELINE", pos: [86, 44] },
          { id: "ooc", kind: "section", target: "ooc", label: "OOC", code: "OOC", pos: [14, 46] },
          { id: "photo", kind: "section", target: "photo", label: "사진", code: "PHOTO", pos: [84, 86] },
          { id: "office-night", kind: "detail", label: "제0팀 사무실 · 밤", pos: [50, 40], desc: "전담 가이드 출근 사흘째 밤. 출동 복귀의 소음과 보고서, 억제제가 놓인 책상." },
          { id: "suppressor", kind: "detail", label: "억제제", pos: [60, 48], desc: "가이딩을 거부하고 직접 주사하는 억제제. 떨리는 손이 그 이유를 말한다." },
          { id: "scorched", kind: "detail", label: "그을린 소매", pos: [38, 58], desc: "화염계 센티넬의 출동 흔적. 그을린 소매를 무심히 정리하는 손." },
          { id: "hero", kind: "detail", label: "영웅 동경", pos: [28, 52], desc: "약 1년 전 구조받은 기억. 녹령에게 그는 영웅이지만, 그는 알아보지 못한다." },
          { id: "gates", kind: "detail", label: "활성 게이트 312개", pos: [30, 30], desc: "전국 활성 게이트 312개. 지도 위 마커는 그 일부다." },
          { id: "center", kind: "detail", label: "센터 · 제0팀", pos: [66, 26], desc: "한국 센티넬·가이드 센터. 국내 S급 7명, 가이드:센티넬 1:8." },
          { id: "pool", kind: "detail", label: "새벽 수영장", pos: [18, 72], desc: "차무혁이 새벽마다 찾는 수영장." },
        ],
        hud: {
          title: "3년 전 · 제0팀 사무실 밤",
          ticker: "나의 영웅 · 출근 사흘째 · 가이딩 거부",
          gauge: 68, gaugeLabel: "파장 불안정",
          lines: ["출동 복귀 · 손 떨림", "억제제 직접 주사 · 가이딩 거부", "녹령 — 약 1년 전 구조받음", "그는 알아보지 못한다"],
        },
        emptyTimelineText: "3년 전 시간선의 타임라인은 아직 비어 있습니다. '나의 영웅' 도입부부터 비밀번호로 기록을 추가하세요.",
        emptyOocText: "3년 전 시간선의 OOC 기록이 없습니다. 비밀번호를 넣고 첫 기록을 붙여넣으세요.",
      },
      main74: {
        id: "main74",
        label: "약 3년 뒤 · 74죽 시점",
        short: "석 달의 유예",
        clock: "forward",
        subtitle: "차무혁 × 녹령 · 약 3년 뒤 · 서울",
        pairName: "차무혁 × 녹령 — 석 달의 유예",
        mapTitle: "TACTICAL MAP // SEOUL · 게이트 312 · 재심사 D-90",
        homeTitle: "나는 74화에 죽는다",
        homeSub: "약 3년 뒤 · 재심사 D-90 · 동화 게이지 상승 중",
        summary:
          "전담으로 버틴 약 3년, 가이딩 충족은 3분의 1에 머물고 나머지는 억제제와 외부 지원으로 메워 왔다. " +
          "팀장실에서 해임 건의서를 보고 깨어난 뒤 재심사는 석 달 연기되고, 그날 오후 S급 가이드 한도윤이 배치된다. " +
          "가이딩 일지를 인계하라는 지시와 함께 시작되는 석 달의 유예. 빙의라는 인식은 갈수록 동화되며 사라진다.",
        people: [
          { name: "차무혁 (31)", role: "제0팀 팀장 · S급 화염계 센티넬", desc: "원칙주의에 존댓말을 쓰는 팀장. 해임 건의서와 재심사 연기, 한도윤 배치 사이에서 가이딩 일지 인계를 지시한다." },
          { name: "녹령", role: "제0팀 전담 가이드 · 약 3년차", desc: "충족률 3분의 1로 버텨 온 전담 가이드. 빙의라는 인식은 동화되며 옅어지고, 이 세계의 삶이 자기 것이 되어 간다." },
          { name: "한도윤", role: "S급 가이드 · 출력 97 · 신규 배치", desc: "그날 오후 배치된 S급 가이드. 출력 97이 49와의 격차로 판을 흔든다." },
          { name: "서이겸 · 백한결 · 류태하", role: "제0팀 · 전원 S급 센티넬", desc: "정신감응, 빙결, 발화. 전원 S급인 제0팀의 나머지 축." },
          { name: "센터", role: "한국 센티넬·가이드 센터", desc: "국내 S급 7명, 가이드:센티넬 1:8, 활성 게이트 312개. 재심사와 교체 신청이 오가는 조직." },
        ],
        pairCards: [
          {
            id: "cha-main74",
            title: "차무혁 × 녹령",
            subtitle: "석 달의 유예 · 재심사 D-90 · 동화",
            seal: "74",
            kicker: "CENTER · 제0팀 · 재심사 D-90",
            summary: "해임 건의서를 본 아침, 재심사는 석 달 연기되고 한도윤이 배치된다. 가이딩 일지 인계 지시와 함께, 동화되어 가는 감각이 유예 기간을 채운다.",
            info: [
              ["시점", "약 3년 뒤 — 74죽 시점"],
              ["장면", "팀장실 해임 건의서 · 재심사 석 달 연기"],
              ["가이딩", "충족 1/3 · 억제제와 외부 지원으로 보전"],
              ["배치", "그날 오후 S급 가이드 한도윤(출력 97) 배치"],
              ["지시", "가이딩 일지 인계"],
              ["변화", "빙의 인식은 동화되며 사라진다"],
              ["유예", "재심사까지 D-90 — 남은 기간 게이지"],
            ],
            quote: "석 달 안에, 이 결말을 피해야 한다.",
            scribble: "재심사 D-90 · 동화 게이지 상승 중",
            collage: "D-90",
            silhouettes: [{ name: "차무혁", tall: true }, { name: "녹령" }],
            captions: [],
          },
        ],
        spots: [
          { id: "about", kind: "section", target: "about", label: "소개", code: "ABOUT", pos: [14, 18] },
          { id: "pair", kind: "section", target: "pair", label: "페어", code: "PAIR", pos: [84, 20] },
          { id: "timeline", kind: "section", target: "timeline", label: "타임라인", code: "TIMELINE", pos: [86, 44] },
          { id: "ooc", kind: "section", target: "ooc", label: "OOC", code: "OOC", pos: [14, 46] },
          { id: "photo", kind: "section", target: "photo", label: "사진", code: "PHOTO", pos: [84, 86] },
          { id: "dismissal-doc", kind: "detail", label: "팀장실 · 해임 건의서", pos: [50, 40], desc: "팀장실에서 본 해임 건의서. 재심사는 석 달 연기됐다." },
          { id: "doyun", kind: "detail", label: "한도윤 배치", pos: [38, 58], desc: "그날 오후 배치된 S급 가이드 한도윤, 출력 97." },
          { id: "d90", kind: "detail", label: "재심사 D-90", pos: [46, 68], desc: "석 달의 유예. 남은 기간 게이지가 천천히 줄어든다." },
          { id: "assimilation", kind: "detail", label: "동화 게이지", pos: [82, 34], desc: "빙의라는 인식이 동화되며 사라지는 정도. 이 세계가 자기 삶이 되어 간다." },
          { id: "gates", kind: "detail", label: "활성 게이트 312개", pos: [30, 30], desc: "전국 활성 게이트 312개. 지도 위 마커는 그 일부다." },
          { id: "collapsed-gate", kind: "detail", label: "붕괴 게이트", pos: [72, 62], desc: "붕괴 중인 게이트. 파장 과부하 경고와 함께 격리 구역이 넓어진다." },
          { id: "center", kind: "detail", label: "센터 · 제0팀", pos: [66, 26], desc: "한국 센티넬·가이드 센터. 국내 S급 7명, 가이드:센티넬 1:8." },
          { id: "recovery", kind: "detail", label: "회복실 · 붉은 경고등", pos: [60, 48], desc: "폭주 직후의 회복실. 붉은 경고등이 켜지는 곳." },
          { id: "output", kind: "detail", label: "출력 비교 49 vs 97", pos: [28, 52], desc: "전담 가이드 출력 49, S급 가이드 한도윤 출력 97. 충족 1/3의 격차." },
          { id: "pool", kind: "detail", label: "새벽 수영장", pos: [18, 72], desc: "차무혁이 새벽마다 찾는 수영장." },
        ],
        hud: {
          title: "센터 · 재심사 D-90",
          ticker: "석 달의 유예 · 한도윤 배치 · 가이딩 일지 인계",
          gauge: 62, gaugeLabel: "동화 게이지",
          bars: [
            { label: "전담 가이드 출력", value: 49, max: 100 },
            { label: "한도윤 S급 출력", value: 97, max: 100 },
            { label: "남은 유예 기간", value: 90, max: 90 },
          ],
          lines: ["활성 게이트 312개 · 국내 S급 7명", "가이드:센티넬 1:8 · 가이딩 충족 1/3", "팀장실 해임 건의서 → 재심사 석 달 연기", "빙의 인식은 동화되며 사라진다"],
        },
        emptyTimelineText: "74죽 시점의 타임라인은 아직 비어 있습니다. 재심사 D-90부터 비밀번호로 기록을 추가하세요.",
        emptyOocText: "74죽 시점의 OOC 기록이 없습니다. 비밀번호를 넣고 첫 기록을 붙여넣으세요.",
      },
    },
  },
];

// 타임라인: 3부 18챕터, 시간순. 시기 표기는 서사형. 원문 인용 없음.
export const TIMELINE = [
  { part: "1부 · 검증과 부채" },
  { period: "2024년 여름~초가을 (추정)", title: "회수된 신입, 이틀의 검증", body: "헬기 격추로 고립된 오르카를 아인스가 회수한다. 오르카는 명령불복종까지 하며 실력을 보이지만, 아인스에게 그는 아직 검증 대상이자 위험 요소다. 말하지 말라는 명령에 팔뚝 모스타전으로 보고하는 첫 만남이 두 사람의 방식을 정한다." },
  { period: "2024년 여름~초가을 (추정)", title: "송유관과 전사 처리", body: "베버 대령의 비밀 지령으로 오르카가 단독 침투해 송유관을 지키고, 공식적으로 전사자가 된다. 아인스는 또 부하를 잃었다는 죄책감에 빠진다." },
  { period: "2024년 여름~초가을 (추정)", title: "고스트의 분석실과 후계자", body: "베를린 병원에 격리된 오르카가 '고스트'로서 원격 분석을 맡고 후계자를 교육한다. 시한부 상태와 해군·SSU 출신이라는 과거가 드러난다." },
  { period: "회상 2016-10-18~20 · 현재 2024년 초가을 (추정)", title: "여덟 해의 부채", body: "오르카가 팀 아셀의 팀장 애셔-제로였고, 8년 전부터 아인스를 일곱 번 구해 왔음이 공개된다. 지워진 기억과 인공 눈, 연명 거부 의사가 드러나고 강제 치료를 둘러싼 충돌이 극단으로 치닫는다." },
  { period: "2024-09-21 베를린 (편지)", title: "두 달의 침묵과 새 폐", body: "폐쇄병동 격리와 복제 폐 이식을 거친 뒤 두 사람이 사랑을 확인한다. 오르카는 소령으로 진급하고 새 콜사인 '제(See, 바다)'를 받는다." },
  { period: "2024-10-03 나디르 (편지) 이후", title: "베를린 습격에서 사막의 여명, 모의전까지", body: "병원 습격과 지뢰 해체, 나디르 복귀, 사막 꽃밭의 여명, 대규모 모의전을 거치며 오르카가 HULD의 동등한 지휘관으로 자리 잡는다. 그러나 적 본대 접근이라는 새 위협이 부상한다." },
  { part: "2부 · 사랑과 통제의 경계" },
  { period: "2024-10-14", title: "재가 되지 마라 — 나디르 습격과 코블렌츠의 각성", body: "기지 습격에서 오르카가 애셔-제로로 지휘하고 폭발을 몸으로 끌어안는다. 코블렌츠 중환자실에서 9일 만에 깨어나 타전으로 소통한다." },
  { period: "2024-10-14 이후 (추정)", title: "사랑과 통제의 경계 — 악몽, 발관, 그리고 절연 선언", body: "군번표 교환 약속과 첫 육성 본명 호칭 뒤, 아인스의 통제와 팀 아셀을 폄하하는 발언으로 오르카가 절연을 선언하고 떠난다." },
  { period: "2024-10-21~26", title: "바다로 돌아간 애셔-제로 — 394일의 생존자와 열병 속 재회", body: "오르카는 해상 구조 작전을 수행하고, 패혈증으로 쓰러진 아인스를 몰래 간호한다. 공식적으로 끊긴 두 사람이 서로의 목숨을 구하는 행동은 멈추지 않는다." },
  { period: "2024-10-31~11-12", title: "본명을 건네다 — 단이헌과 바다로 초대된 HULD", body: "오르카가 서류에 없는 한국 이름 단이헌과 러시아 이름을 알려 주고, HULD를 자기 세계인 바다로 초대한다. 팀이 가족으로 확장된다." },
  { period: "2024-11-13~14", title: "영점(Nullpunkt) — 아테네 생일과 평범한 연인의 시간", body: "아테네 휴가에서 생일 편지와 Nullpunkt 각인 수첩이 교환된다. 영점은 서로의 귀환 좌표라는 상징으로 확장된다." },
  { period: "2024-11-14~17", title: "원숭이 꿈 이후 — 검진 공개와 함께 떠나는 후송", body: "공유된 악몽과 한국 검진 결과 공개, 큰 충돌과 사과를 거쳐 비공개 의무후송과 아인스의 휴가 동행이 승인된다." },
  { part: "3부 · 살아남은 뒤의 삶" },
  { period: "2024-11-17~18", title: "나디르의 마지막 밤 — 절반의 보폭", body: "후송과 특별휴가가 승인되고 대원들과 작별한다. 출국 전날의 악몽과 호흡 악화 속에서, 보호는 상호 돌봄으로 이동한다." },
  { period: "2024-11-26~12-30", title: "후송과 사십여 일의 침묵", body: "뮌헨 이동 직후의 심정지, 에크모와 혼수. 과거 복제 폐와 하이네의 개입, 취리히 기증 연락과 수술까지 이어진다." },
  { period: "2025-01-02", title: "각성 — 사랑한다는 말을 되찾기까지", body: "의식 회복 후 타전·메모장·화이트보드로 소통한다. 갈등의 중심이 생존에서 자율성과 통제로 옮겨가고, 아인스가 사랑한다는 말을 하지 못한 이유가 밝혀진다." },
  { period: "2025-01-02~06", title: "검사 결과와 수첩 — 두 사람 모두 환자", body: "심리검사 결과와 야전수첩의 극단적인 기록이 공개되며, 아인스 역시 치료가 필요한 사람임이 분명해진다. 두 사람은 함께 치료받기로 한다." },
  { period: "2025-01-06~07", title: "일반 병동 — 일상으로 돌아오는 몸과 팀", body: "일반 병동 생활과 신체적 친밀감의 회복, 임신 가능성에 대한 공포, 아셀 관련 파일 공개와 대원들과의 영상통화가 이어진다." },
  { period: "2025-01-16", title: "나디르 복귀 — 살아남은 뒤의 전장", body: "내근 정보 분석으로 킬존 명단을 찾지만 과로와 각혈이 반복된다. 파병 종료와 전역 가능성, 재호흡기 제외를 둘러싼 충돌과 절충, 이동을 앞둔 작별 인사로 서사는 현재에 닿는다." },
];

// 편지: 전문 없이 제목·시기·짧은 소개만. 제목은 녹이 실제 제목으로 교체 가능.
export const LETTERS = [
  { period: "초반", title: "첫 번째 편지들", desc: "검증과 부채의 시기에 오간 편지 다섯 통. 말로 하지 못한 것들이 종이에 먼저 적혔다." },
  { period: "중반", title: "생일의 편지", desc: "아테네 휴가 무렵의 생일 편지를 포함한 중반의 편지들. 영점(Nullpunkt)이라는 말이 이때 자리 잡는다." },
  { period: "후반", title: "침묵을 건너온 편지들", desc: "후송과 혼수, 각성의 시기를 건너온 편지들. 작성 시점과 제시 순서가 어긋나는 회상 구조를 포함한다." },
];

// OOC: 전문 없이 종류·시기·설명만.
export const OOC = [
  { period: "중반 이후", kind: "꿈 지시", desc: "장면을 중단하고 추락 꿈을 지시한 기록." },
  { period: "중반", kind: "내면 언어 출력", desc: "정제되지 않은 내면 언어를 출력하게 한 지시의 반복." },
  { period: "후반", kind: "심리검사 양식", desc: "심리검사 양식 출력을 지시한 기록 두 건." },
  { period: "후반", kind: "보안 메모장", desc: "휴대폰 보안 메모장 출력을 지시한 기록." },
  { period: "중반", kind: "수첩 위젯 운영", desc: "야전수첩 위젯 운영에 관한 메타 텍스트." },
];

// 사진은 전부 비워 둔다. assets/ 자산 파일 자체는 삭제하지 않았다(보관 중).
export const GALLERY = [];
