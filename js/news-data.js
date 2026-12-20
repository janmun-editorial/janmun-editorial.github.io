/* JANMUN notice catalogue. Dates are posting dates; updated is null until edited. */
window.JANMUN_NEWS = [
  {
    "id": "founding",
    "category": "notice",
    "title": "잔문 공식 SNS 활동 개시 안내",
    "status": "공개 완료",
    "date": "2026-11-24",
    "updated": "2026-12-08",
    "pinned": true,
    "body": [
      "잔문은 2026년 12월 7일 《언어 표본》 001 〈정상 용법 외〉를 공개하며 공식 SNS 활동을 시작했습니다. 후속 콘텐츠의 공개 일정은 확정 후 안내합니다.",
      "2027년은 시범 운영 예정입니다. SNS 활동 개시는 외부 원고 접수, 동인 모집, 출판 계약 또는 판매 개시를 의미하지 않습니다. 모집 일정은 별도로 안내하겠습니다."
    ],
    "links": [
      {
        "label": "설립의 말",
        "href": "#about"
      },
      {
        "label": "첫 콘텐츠 발행 기록",
        "href": "#normal-usage"
      }
    ]
  },
  {
    "id": "first-content",
    "category": "content",
    "title": "〈정상 용법 외〉 공개",
    "status": "공개 완료",
    "date": "2026-12-07",
    "updated": null,
    "pinned": false,
    "body": [
      "아홉 편의 소설에서 채집한 아홉 개의 문장.",
      "정규 편집 콘텐츠 《언어 표본》 001 〈정상 용법 외〉를 2026년 12월 7일 인스타그램과 스레드에 공개했습니다."
    ],
    "links": [
      {
        "label": "발행 기록",
        "href": "#normal-usage"
      },
      {
        "label": "Instagram",
        "href": "https://www.instagram.com/p/DgpPphTiQqm/"
      },
      {
        "label": "Threads",
        "href": "https://www.threads.com/share/BAefMWW3MX"
      }
    ]
  },
  {
    "id": "website",
    "category": "operations",
    "title": "잔문 홈페이지 안내",
    "status": "안내",
    "date": "2026-11-24",
    "updated": "2026-12-08",
    "pinned": false,
    "body": [
      "잔문의 홈페이지를 통해 설립의 말, 편집 철학, 창작 윤리, 동인, 총서, 투고 안내와 아카이브를 살펴볼 수 있도록 구성했습니다.",
      "이 홈페이지는 잔문의 문학적 지향, 발행 콘텐츠와 편집실 활동을 기록하는 공식 공간입니다. 정식 출판사 등록이나 원고 접수 개시를 의미하지 않으며, 모집 일정은 별도 공지합니다."
    ],
    "links": [
      {
        "label": "홈페이지",
        "href": "#home"
      },
      {
        "label": "아카이브",
        "href": "#archive"
      }
    ]
  },
  {
    "id": "members-preview",
    "category": "members",
    "title": "잔문 동인 모집 사전 안내",
    "status": "준비 중",
    "date": "2026-11-24",
    "updated": null,
    "pinned": false,
    "body": [
      "잔문 동인은 정기 모집을 통해 구성하는 소규모 온라인 문학 공동체를 지향합니다. 원고 합평, 작품 연구 및 문학 토론을 주요 활동으로 준비하고 있습니다.",
      "현재 신청을 받고 있지 않습니다. 모집 기간, 신청 방법, 선발 기준 및 활동 일정은 정식 공고에서 안내하겠습니다."
    ],
    "links": [
      {
        "label": "잔문 동인",
        "href": "#members"
      }
    ]
  },
  {
    "id": "submission-preview",
    "category": "submission",
    "title": "원고 접수에 관한 사전 안내",
    "status": "미접수",
    "date": "2026-11-24",
    "updated": "2026-12-06",
    "pinned": false,
    "body": [
      "잔문은 소설·문학적 산문·에세이를 대상으로 총서, 문예지 및 SNS 원고 접수를 준비합니다. 시·시집은 제외하며 투고와 심사는 무료입니다.",
      "현재 외부 원고를 접수하지 않습니다. 개인정보 및 계약 검수 후 모집 개시일을 별도로 공지합니다. 투고 안내에 사업별 운영 기준을 마련했으며, 투고 준비 노트는 개인용 기능으로 잔문에 제출되지 않습니다."
    ],
    "links": [
      {
        "label": "투고 안내",
        "href": "#submission"
      },
      {
        "label": "창작 윤리",
        "href": "#ethics"
      }
    ]
  },
  {
    "id": "first-anthology",
    "category": "publication",
    "title": "잔문총서 001 기획 안내",
    "status": "기획 중",
    "date": "2026-11-24",
    "updated": "2026-12-06",
    "pinned": false,
    "body": [
      "기존 첫 공동 소설집 기획을 잔문총서 001로 정리했습니다. 2027년 시범 운영 중 첫 종이책 출간을 목표로 하며 구체적인 구성과 일정은 미확정입니다.",
      "제목과 참여 작가, 수록작, 실제 제작 및 판매 일정은 아직 확정되지 않았습니다. 현재 예약 구매나 원고 접수를 진행하지 않습니다."
    ],
    "links": [
      {
        "label": "잔문 총서",
        "href": "#books"
      }
    ]
  }
];

/* Published notices derived only from explicitly approved catalogue entries. */
for (const article of (window.JANMUN_ARTICLES || []).filter(a => a.noticeId && a.noticeDate && a.noticeBody).sort((a,b) => b.archivedOn.localeCompare(a.archivedOn))) {
  if (window.JANMUN_NEWS.some(n => n.id === article.noticeId)) continue;
  window.JANMUN_NEWS.push({id:article.noticeId, category:"content", title:"〈"+article.title+"〉 공개", status:"공개 완료", date:article.noticeDate, updated:null, pinned:false, body:article.noticeBody, links:[{label:"작품 전문",href:"#"+article.id},...(article.social || []).map(([label,href])=>({label,href}))]});
}
