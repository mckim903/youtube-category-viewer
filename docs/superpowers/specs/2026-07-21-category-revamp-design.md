# 카테고리 재구성 설계 (8개 카테고리, 6개국 수집)

- 날짜: 2026-07-21
- 상태: 승인됨 (하이브리드 수집, 6개국 구성, 전량 삭제 후 재수집 방식 사용자 확인 완료)

## 목표

카테고리를 **과학기술, 인공지능, IT, 웹개발, 교육, 뉴스, 노하우, 스포츠** 8개로 재구성하고,
**6개국(KR, US, GB, IN, RU, CN)**의 인기 영상을 수집해 조회수 내림차순으로 표시한다.

## 배경 및 제약

- YouTube 공식 `videoCategoryId`에는 인공지능/IT/웹개발이 존재하지 않음 → 키워드 검색 필요
- `videos.list chart=mostPopular`는 쿼터 1/회, `search.list`는 쿼터 100/회 (일일 기본 쿼터 10,000)
- 검색 결과(`search.list`)에는 조회수 통계가 없어 `videos.list` 2차 조회 필요
- "소련"은 regionCode가 없어 **러시아(RU)로 대체** (사용자 확인)
- **중국(CN)은 YouTube 차단 국가**로 차트/검색 결과가 비거나 적을 수 있음 — 사용자 확인 후 포함

## 수집 지역 (6개국)

| regionCode | 국가 | 검색 키워드 언어 |
|-----------|------|----------------|
| KR | 한국 | 한국어 |
| US | 미국 | 영어 |
| GB | 영국 | 영어 |
| IN | 인도 | 영어 |
| RU | 러시아 | 러시아어 |
| CN | 중국 | 중국어 |

## 카테고리 정의

| 카테고리 | 아이콘 | 수집 방식 | KR | US/GB/IN | RU | CN |
|---------|--------|----------|----|----------|----|----|
| 과학기술 | 🔬 | 공식 차트 (ID 28) | - | - | - | - |
| 인공지능 | 🤖 | 키워드 검색 | 인공지능 | artificial intelligence | искусственный интеллект | 人工智能 |
| IT | 💻 | 키워드 검색 | IT 기술 | information technology | информационные технологии | 信息技术 |
| 웹개발 | 🌐 | 키워드 검색 | 웹개발 | web development | веб-разработка | 网页开发 |
| 교육 | 📚 | 키워드 검색 ⚠️ | 교육 | education | образование | 教育 |
| 뉴스 | 📰 | 공식 차트 (ID 25) | - | - | - | - |
| 노하우 | 💡 | 공식 차트 (ID 26, Howto & Style) | - | - | - | - |
| 스포츠 | ⚽ | 공식 차트 (ID 17) | - | - | - | - |

## 수집 흐름 (POST /api/sync)

1. `video.deleteMany()` → `category.deleteMany()` — **전량 삭제**
2. 8개 카테고리 행 생성 (`Category.youtubeId` 컬럼을 고유키로 재활용: 공식 ID `'28'` 또는 슬러그 `'ai'`)
3. 카테고리별 수집 (6개 regionCode 순회):
   - **차트형**: `videos.list chart=mostPopular & videoCategoryId={id} & regionCode={region} & maxResults=50` (쿼터 1 × 5지역 — CN 제외, 아래 "테스트 후 조정" 참고)
   - **검색형**: `search.list q={지역별 키워드} & type=video & order=viewCount & regionCode={region} & maxResults=50` (쿼터 100) → 반환된 영상 ID 목록으로 `videos.list id=...` 통계 조회 (쿼터 1) × 6지역
4. 수집된 영상은 `youtubeId` 기준 upsert (지역 간 중복 자동 제거)
5. 수집 중 오류가 나도 전체 Sync는 계속 진행하며, 실패한 카테고리/지역의 사유를 results에 포함
6. 완료 후 `{ success: true, results }` 반환 (results에는 카테고리별 수집 건수와 실패 메시지 포함)

### 쿼터 추산 (조정 후)

- 차트형 4개 × 5지역 × 1 = 20
- 검색형 4개 × 6지역 × 101 = 2,424
- **합계 ~2,444/1회 Sync** (일일 10,000 기준 약 4회 가능)

## 테스트 후 조정 (2026-07-21 라이브 Sync 검증 결과)

실제 Sync 실행에서 발견된 YouTube API 제약으로 아래와 같이 조정:

1. **교육(ID 27) 차트 미제공** — `chart=mostPopular & videoCategoryId=27`가 전 지역에서 "Requested entity was not found" 반환 → 교육을 검색형으로 전환 (키워드: 교육/education/образование/教育)
2. **CN 차트 미지원** — 차트 엔드포인트가 regionCode=CN을 "invalid region code"로 거부 (검색 엔드포인트는 정상) → 차트형 카테고리는 CN 지역 수집을 걸러내고, 검색형만 CN 수집

검증 완료: 8개 카테고리 전부 수집 성공(241-300건/카테고리), 인공지능 카테고리에 한국어/키릴/중문/영어 제목 혼재 확인.

### 허용하는 한계 (MVP)

- 한 영상이 여러 키워드 검색에 동시에 걸리면 마지막으로 처리된 카테고리에 귀속
- 검색형 카테고리는 "공식 차트"가 아닌 "조회수 높은 검색 결과" 기준
- CN 지역은 결과가 비거나 적을 수 있음 (정상 동작으로 간주)

## DB/스키마

- 스키마 변경 없음. `Category.youtubeId`를 고유키로 재활용 (공식 ID 또는 슬러그)
- 기존 데이터는 Sync의 전량 삭제 단계에서 자동 정리

## 코드 변경 범위

| 파일 | 변경 |
|------|------|
| `src/lib/youtube.ts` | `YOUTUBE_CATEGORIES` → 8개 정의(`key, title, icon, type: 'chart'\|'search', youtubeCategoryId?, keywords: Record<region, string>`)로 교체, `REGIONS = ['KR','US','GB','IN','RU','CN']` 상수 추가, `fetchPopularVideos()`에 `regionCode` 파라미터 추가, `searchVideos(query, regionCode, maxResults)` 함수 추가 (search.list → videos.list 2단계) |
| `src/app/api/sync/route.ts` | 전량 삭제 후 재수집, 차트/검색 분기, 6개 지역 루프 |
| UI | 변경 없음 (카테고리는 DB에서 동적 로드) |

## 에러 처리

- API 키 미설정/placeholder 시 기존 fail-fast 유지
- `search.list` 실패(쿼터 초과 등) 시 카테고리×지역 단위로 격리, 실패 메시지를 sync 결과에 포함

## 테스트 계획

1. `npm run build` + `npm run lint` 통과 (신규 에러 없음)
2. Sync 실행 (POST /api/sync)
3. `GET /api/categories` → 8개 카테고리 + 영상 수 확인
4. `GET /api/videos?categoryId=...` → 조회수 내림차순 정렬 확인
5. 검색형 카테고리(인공지능/IT/웹개발)에 다국가 콘텐츠가 존재하는지 확인
