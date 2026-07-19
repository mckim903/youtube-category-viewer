'use client'

import VideoCard from './VideoCard'

interface Video {
  id: string
  youtubeId: string
  title: string
  thumbnail: string
  channelTitle: string
  viewCount: bigint
  likeCount: bigint
  commentCount: bigint
  duration: string | null
  publishedAt: Date
  category: {
    title: string
    icon: string
  }
}

interface VideoListProps {
  videos: Video[]
  loading?: boolean
}

export default function VideoList({ videos, loading = false }: VideoListProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm overflow-hidden animate-pulse">
            <div className="aspect-video bg-gray-300" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-gray-300 rounded w-3/4" />
              <div className="h-3 bg-gray-300 rounded w-1/2" />
              <div className="flex gap-4">
                <div className="h-3 bg-gray-300 rounded w-16" />
                <div className="h-3 bg-gray-300 rounded w-16" />
                <div className="h-3 bg-gray-300 rounded w-16" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }
  
  if (videos.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="text-6xl mb-4">📹</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No videos found</h3>
        <p className="text-gray-500">Try syncing with YouTube API to fetch videos</p>
      </div>
    )
  }
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {videos.map((video, index) => (
        <VideoCard key={video.id} video={video} rank={index + 1} />
      ))}
    </div>
  )
}