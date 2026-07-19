import axios from 'axios'

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'
const API_KEY = process.env.YOUTUBE_API_KEY

// YouTube video category IDs
export const YOUTUBE_CATEGORIES = [
  { id: '1', title: 'Film & Animation', icon: '🎬' },
  { id: '2', title: 'Autos & Vehicles', icon: '🚗' },
  { id: '10', title: 'Music', icon: '🎵' },
  { id: '15', title: 'Pets & Animals', icon: '🐾' },
  { id: '17', title: 'Sports', icon: '⚽' },
  { id: '18', title: 'Short Movies', icon: '🎞️' },
  { id: '19', title: 'Travel & Events', icon: '✈️' },
  { id: '20', title: 'Gaming', icon: '🎮' },
  { id: '21', title: 'Videoblogging', icon: '📹' },
  { id: '22', title: 'People & Blogs', icon: '👥' },
  { id: '23', title: 'Comedy', icon: '😂' },
  { id: '24', title: 'Entertainment', icon: '🎭' },
  { id: '25', title: 'News & Politics', icon: '📰' },
  { id: '26', title: 'Howto & Style', icon: '🎨' },
  { id: '27', title: 'Education', icon: '📚' },
  { id: '28', title: 'Science & Technology', icon: '🔬' },
  { id: '29', title: 'Nonprofits & Activism', icon: '🌍' },
  { id: '30', title: 'Movies', icon: '🎥' },
  { id: '31', title: 'Anime/Animation', icon: '🇯🇵' },
  { id: '32', title: 'Action/Adventure', icon: '⚔️' },
  { id: '33', title: 'Classics', icon: '🏛️' },
  { id: '34', title: 'Comedy', icon: '🤣' },
  { id: '35', title: 'Documentary', icon: '📄' },
  { id: '36', title: 'Drama', icon: '🎭' },
  { id: '37', title: 'Family', icon: '👨‍👩‍👧‍👦' },
  { id: '38', title: 'Foreign', icon: '🌐' },
  { id: '39', title: 'Horror', icon: '👻' },
  { id: '40', title: 'Sci-Fi/Fantasy', icon: '🚀' },
  { id: '41', title: 'Thriller', icon: '😱' },
  { id: '42', title: 'Shorts', icon: '⏱️' },
  { id: '43', title: 'Shows', icon: '📺' },
  { id: '44', title: 'Trailers', icon: '🎪' },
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

export async function fetchPopularVideos(categoryId?: string, maxResults = 50): Promise<YouTubeVideo[]> {
  if (!API_KEY) {
    throw new Error('YOUTUBE_API_KEY is not configured')
  }

  const params: Record<string, string> = {
    part: 'snippet,statistics,contentDetails',
    chart: 'mostPopular',
    regionCode: 'US',
    maxResults: maxResults.toString(),
    key: API_KEY,
  }

  if (categoryId) {
    params.videoCategoryId = categoryId
  }

  const response = await axios.get(`${YOUTUBE_API_BASE}/videos`, { params })

  return response.data.items.map((item: any) => ({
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
  }))
}

export async function fetchVideoCategories(): Promise<{ id: string; title: string; icon: string }[]> {
  return YOUTUBE_CATEGORIES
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