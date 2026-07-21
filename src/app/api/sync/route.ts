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
        // mostPopular 차트는 CN을 지원하지 않음 (invalid region code) — 검색형만 CN 수집
        if (category.type === 'chart' && region === 'CN') continue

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
