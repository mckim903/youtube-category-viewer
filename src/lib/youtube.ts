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
const EDU = 'education'

export const CATEGORIES: CategoryDef[] = [
  { key: '28', title: '과학기술', icon: '🔬', type: 'chart', youtubeCategoryId: '28' },
  { key: 'ai', title: '인공지능', icon: '🤖', type: 'search', keywords: { KR: '인공지능', US: AI, GB: AI, IN: AI, RU: 'искусственный интеллект', CN: '人工智能' } },
  { key: 'it', title: 'IT', icon: '💻', type: 'search', keywords: { KR: 'IT 기술', US: IT, GB: IT, IN: IT, RU: 'информационные технологии', CN: '信息技术' } },
  { key: 'web-dev', title: '웹개발', icon: '🌐', type: 'search', keywords: { KR: '웹개발', US: WEB, GB: WEB, IN: WEB, RU: 'веб-разработка', CN: '网页开发' } },
  // 교육: videoCategoryId 27의 mostPopular 차트가 전 지역에서 제공되지 않아 검색형으로 수집
  { key: 'education', title: '교육', icon: '📚', type: 'search', keywords: { KR: '교육', US: EDU, GB: EDU, IN: EDU, RU: 'образование', CN: '教育' } },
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
