import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { fetchPopularVideos, YOUTUBE_CATEGORIES } from '@/lib/youtube'

export async function POST() {
  try {
    const results = []
    
    // Sync top 10 categories to avoid rate limits
    for (const category of YOUTUBE_CATEGORIES.slice(0, 10)) {
      try {
        const videos = await fetchPopularVideos(category.id, 50)
        
        let dbCategory = await prisma.category.findUnique({
          where: { youtubeId: category.id }
        })
        
        if (!dbCategory) {
          dbCategory = await prisma.category.create({
            data: {
              youtubeId: category.id,
              title: category.title,
              description: `${category.title} videos`,
              icon: category.icon,
            }
          })
        }
        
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
        
        results.push({ category: category.title, count: videos.length })
      } catch (error) {
        console.error(`Error fetching category ${category.id}:`, error)
        results.push({ category: category.title, count: 0, error: true })
      }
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