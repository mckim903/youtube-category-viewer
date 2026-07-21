import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const categoryId = searchParams.get('categoryId')
  const limit = parseInt(searchParams.get('limit') || '50')
  
  try {
    const where = categoryId ? { categoryId } : {}
    
    const videos = await prisma.video.findMany({
      where,
      include: {
        category: true
      },
      orderBy: {
        viewCount: 'desc'
      },
      take: limit
    })

    // BigInt fields are not JSON-serializable — convert to string
    const serialized = videos.map((video) => ({
      ...video,
      viewCount: video.viewCount.toString(),
      likeCount: video.likeCount.toString(),
      commentCount: video.commentCount.toString(),
    }))

    return NextResponse.json({ videos: serialized })
  } catch (error) {
    console.error('Videos error:', error)
    return NextResponse.json(
      { videos: [] },
      { status: 500 }
    )
  }
}