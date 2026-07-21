# 카테고리 재구성 (8개 카테고리 × 6개국) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 카테고리를 과학기술/인공지능/IT/웹개발/교육/뉴스/노하우/스포츠 8개로 재구성하고 KR/US/GB/IN/RU/CN 6개국에서 수집한다.

**Architecture:** 공식 카테고리 5개는 `videos.list chart=mostPopular`(쿼터 1), 비공식 3개(인공지능/IT/웹개발)는 `search.list`(쿼터 100) + `videos.list` 2단계로 수집. Sync 시 전량 삭제 후 재수집.

**Tech Stack:** Next.js 16, TypeScript, Prisma 7 (+@prisma/adapter-pg), YouTube Data API v3, axios

**스펙:** `docs/superpowers/specs/2026-07-21-category-revamp-design.md`

> 참고: 이 프로젝트는 테스트 프레임워크가 없고 git 커밋은 사용자 명시 요청 시에만 수행한다. 검증은 build/lint + 실제 API 호출로 수행한다.

---

### Task 1: `src/lib/youtube.ts` 재작성

**Files:**
- Modify: `src/lib/youtube.ts` (전체 교체)

- [ ] **Step 1: 파일 전체를 아래 내용으로 교체**

기존 `YOUTUBE_CATEGORIES`(32개)와 dead code `fetchVideoCategories()`는 삭제된다 (다른 파일에서 import하지 않음을 grep으로 확인 완료).

```ts
import axios from 'axios'

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'
const API_KEY = process.env.YOUTUBE_API_KEY

// Collection regions (ISO 3166-1 alpha-2)
export const REGIONS = ['KR', 'US', 'GB', 'IN', 'RU', 'CN'] as const
export type Region = (typeof REGIONS)[number]

export interface CategoryDef {
  key: string                          // Category.youtubeId에 저장되는 고유키
  title: string
  icon: string
  type: 'chart' | 'search'
  youtubeCategoryId?: string           // chart 타입 전용
  keywords?: Record<Region, string>    // search 타입 전용
}

const AI = 'artificial intelligence'
const IT = 'information technology'
const WEB = 'web development'

export const CATEGORIES: CategoryDef[] = [
  { key: '28', title: '과학기술', icon: '🔬', type: 'chart', youtubeCategoryId: '28' },
  { key: 'ai', title: '인공지능', icon: '🤖', type: 'search', keywords: { KR: '인공지능', US: AI, GB: AI, IN: AI, RU: 'искусственный интеллект', CN: '人工智能' } },
  { key: 'it', title: 'IT', icon: '💻', type: 'search', keywords: { KR: 'IT 기술', US: IT, GB: IT, IN: IT, RU: 'информационные технологии', CN: '信息技术' } },
  { key: 'web-dev', title: '웹개발', icon: '🌐', type: 'search', keywords: { KR: '웹개발', US: WEB, GB: WEB, IN: WEB, RU: 'веб-разработка', CN: '网页开发' } },
  { key: '27', title: '교육', icon: '📚', type: 'chart', youtubeCategoryId: '27' },
  { key: '25', title: '뉴스', icon: '📰', type: 'chart', youtubeCategoryId: '25' },
  { key: '26', title: '노하우', icon: '💡', type: 'chart', youtubeCategoryId: '26' },
  { key: '17', title: '스포츠', icon: '⚽', type: 'chart', youtubeCategoryId: '17' },
]

export interface YouTubeVideo {
  id: string
  title: string
  description: string
  thumbnail: string
  channelTitle: string
  channelId: string
  publishedAt: string
  viewCount: string
  likeCount: string
  commentCount: string
  duration: string
  categoryId: string
}

function assertApiKey() {
  if (!API_KEY || API_KEY === 'your_youtube_api_key_here') {
    throw new Error('YOUTUBE_API_KEY is not configured. Add your API key to .env.local and restart the dev server.')
  }
}

async function get(path: string, params: Record<string, string>) {
  try {
    return await axios.get(`${YOUTUBE_API_BASE}${path}`, { params })
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const apiMessage = error.response?.data?.error?.message
      throw new Error(apiMessage || `YouTube API request failed (${error.response?.status ?? 'network error'})`)
    }
    throw error
  }
}

function mapVideoItem(item: any): YouTubeVideo {
  return {
    id: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
    channelTitle: item.snippet.channelTitle,
    channelId: item.snippet.channelId,
    publishedAt: item.snippet.publishedAt,
    viewCount: item.statistics.viewCount || '0',
    likeCount: item.statistics.likeCount || '0',
    commentCount: item.statistics.commentCount || '0',
    duration: item.contentDetails.duration,
    categoryId: item.snippet.categoryId,
  }
}

export async function fetchPopularVideos(categoryId: string, regionCode: string, maxResults = 50): Promise<YouTubeVideo[]> {
  assertApiKey()
  const response = await get('/videos', {
    part: 'snippet,statistics,contentDetails',
    chart: 'mostPopular',
    regionCode,
    videoCategoryId: categoryId,
    maxResults: maxResults.toString(),
    key: API_KEY!,
  })
  return response.data.items.map(mapVideoItem)
}

export async function searchVideos(query: string, regionCode: string, maxResults = 50): Promise<YouTubeVideo[]> {
  assertApiKey()
  const searchResponse = await get('/search', {
    part: 'snippet',
    type: 'video',
    order: 'viewCount',
    q: query,
    regionCode,
    maxResults: maxResults.toString(),
    key: API_KEY!,
  })

  const ids: string[] = searchResponse.data.items
    .map((item: { id?: { videoId?: string } }) => item.id?.videoId)
    .filter((id: string | undefined): id is string => Boolean(id))

  if (ids.length === 0) return []

  // search 결과에는 통계가 없으므로 videos.list로 2차 조회
  const videosResponse = await get('/videos', {
    part: 'snippet,statistics,contentDetails',
    id: ids.join(','),
    maxResults: maxResults.toString(),
    key: API_KEY!,
  })
  return videosResponse.data.items.map(mapVideoItem)
}

export function formatDuration(isoDuration: string): string {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return '0:00'

  const hours = parseInt(match[1] || '0')
  const minutes = parseInt(match[2] || '0')
  const seconds = parseInt(match[3] || '0')

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatViewCount(count: string | number): string {
  const num = typeof count === 'string' ? parseInt(count) : count
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1)}B`
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}
```

- [ ] **Step 2: 타입 체크로 확인**

Run: `npx tsc --noEmit 2>&1 | head -20`
Expected: `src/app/api/sync/route.ts`에서만 에러 (`YOUTUBE_CATEGORIES` 없음, `fetchPopularVideos` 인자 불일치) — Task 2에서 해결. `youtube.ts` 자체 에러는 없어야 함.

---

### Task 2: `src/app/api/sync/route.ts` 재작성

**Files:**
- Modify: `src/app/api/sync/route.ts` (전체 교체)

- [ ] **Step 1: 파일 전체를 아래 내용으로 교체**

```ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { fetchPopularVideos, searchVideos, CATEGORIES, REGIONS, type YouTubeVideo } from '@/lib/youtube'

export async function POST() {
  const apiKey = process.env.YOUTUBE_API_KEY
  if (!apiKey || apiKey === 'your_youtube_api_key_here') {
    return NextResponse.json(
      { success: false, error: 'YOUTUBE_API_KEY is not configured. Add your API key to .env.local and restart the dev server.' },
      { status: 500 }
    )
  }

  try {
    // 전량 삭제 후 재수집
    await prisma.video.deleteMany()
    await prisma.category.deleteMany()

    const results = []

    for (const category of CATEGORIES) {
      const dbCategory = await prisma.category.create({
        data: {
          youtubeId: category.key,
          title: category.title,
          description: `${category.title} videos`,
          icon: category.icon,
        }
      })

      let total = 0
      const errors: string[] = []

      for (const region of REGIONS) {
        try {
          const videos: YouTubeVideo[] = category.type === 'chart'
            ? await fetchPopularVideos(category.youtubeCategoryId!, region, 50)
            : await searchVideos(category.keywords![region], region, 50)

          for (const video of videos) {
            await prisma.video.upsert({
              where: { youtubeId: video.id },
              update: {
                title: video.title,
                description: video.description,
                thumbnail: video.thumbnail,
                channelTitle: video.channelTitle,
                channelId: video.channelId,
                viewCount: BigInt(video.viewCount),
                likeCount: BigInt(video.likeCount),
                commentCount: BigInt(video.commentCount),
                duration: video.duration,
                categoryId: dbCategory.id,
              },
              create: {
                youtubeId: video.id,
                title: video.title,
                description: video.description,
                thumbnail: video.thumbnail,
                channelTitle: video.channelTitle,
                channelId: video.channelId,
                publishedAt: new Date(video.publishedAt),
                viewCount: BigInt(video.viewCount),
                likeCount: BigInt(video.likeCount),
                commentCount: BigInt(video.commentCount),
                duration: video.duration,
                categoryId: dbCategory.id,
              }
            })
          }
          total += videos.length
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error'
          console.error(`Error syncing ${category.title}/${region}:`, message)
          errors.push(`${region}: ${message}`)
        }
      }

      results.push(errors.length > 0
        ? { category: category.title, count: total, error: true, message: errors.join(' | ') }
        : { category: category.title, count: total })
    }

    return NextResponse.json({ success: true, results })
  } catch (error) {
    console.error('Sync error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to sync videos' },
      { status: 500 }
    )
  }
}
```

- [ ] **Step 2: 타입 체크 통과 확인**

Run: `npx tsc --noEmit`
Expected: 에러 없음 (종료 코드 0)

---

### Task 3: 빌드 + lint 검증

**Files:** 없음 (검증만)

- [ ] **Step 1: 빌드**

Run: `npm run build`
Expected: `✓ Compiled successfully` + `Finished TypeScript` + 라우트 목록 출력

- [ ] **Step 2: lint — 신규 에러 없음 확인**

Run: `npm run lint 2>&1 | tail -2`
Expected: `4 problems (3 errors, 1 warning)` — 기존 항목(page.tsx 2개, youtube.ts `mapVideoItem`의 `any` 1개, VideoCard img warning 1개)만 남고 개수가 늘지 않아야 함

---

### Task 4: 실제 Sync + 데이터 검증

**Files:** 없음 (실행 검증만). 사전 조건: `npx prisma dev` DB 서버와 사용자의 `npm run dev`(포트 3000)가 실행 중이어야 함.

- [ ] **Step 1: Sync 실행**

Run: `curl -s -X POST http://localhost:3000/api/sync --max-time 600`
Expected: `{"success":true,"results":[{"category":"과학기술","count":...},...]}` 형태. 8개 항목, 대부분 `count` 100 이상 (6지역 × 50, 중복 제외). CN 지역은 결과가 적을 수 있음. 소요 시간 수 분 가능.

- [ ] **Step 2: 카테고리 8개 확인**

Run: `curl -s http://localhost:3000/api/categories | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);for(const c of j.categories)console.log(c.icon, c.title, '-', c._count.videos, 'videos')})"`
Expected: 과학기술/인공지능/IT/웹개발/교육/뉴스/노하우/스포츠 8개, 각 영상 수 표시

- [ ] **Step 3: 조회수 내림차순 정렬 확인**

Run: `curl -s "http://localhost:3000/api/videos?limit=5" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);for(const v of j.videos)console.log(v.viewCount, '|', v.category.title, '|', v.title.slice(0,40))})"`
Expected: viewCount가 내림차순으로 출력

- [ ] **Step 4: 다국가 콘텐츠 확인 (검색형 카테고리)**

Run: `curl -s "http://localhost:3000/api/categories" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',async()=>{const j=JSON.parse(d);const ai=j.categories.find(c=>c.title==='인공지능');const r=await fetch('http://localhost:3000/api/videos?categoryId='+ai.id+'&limit=50');const v=await r.json();const titles=v.videos.map(x=>x.title).join(' ');console.log('인공지능 videos:', v.videos.length);console.log('한국어 포함:', /[가-힣]/.test(titles));console.log('키릴/중문 등 다국어 포함:', /[\u0400-\u04FF\u4E00-\u9FFF]/.test(titles))})"`
Expected: 영상 존재 + 한국어 외 다국어 타이틀 존재 (여러 지역 수집 증거)

---

## Self-Review 체크리스트 결과

- 스펙 커버리지: 8개 카테고리 정의(Task 1), 6개국(Task 1 REGIONS), 하이브리드 수집(Task 1 `searchVideos`/`fetchPopularVideos`), 전량 삭제(Task 2), 에러 격리(Task 2 try/catch), 테스트(Tasks 3-4) — 모두 커버
- 타입 일관성: `CATEGORIES`(key/title/icon/type/youtubeCategoryId/keywords) ↔ sync route 사용 일치, `fetchPopularVideos(categoryId, regionCode, maxResults)` 시그니처 일치
- Placeholder 없음
