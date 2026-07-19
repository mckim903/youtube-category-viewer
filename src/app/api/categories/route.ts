import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { videos: true }
        }
      },
      orderBy: {
        title: 'asc'
      }
    })
    
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Categories error:', error)
    return NextResponse.json(
      { categories: [] },
      { status: 500 }
    )
  }
}