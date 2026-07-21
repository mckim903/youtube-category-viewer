'use client'

import { formatViewCount, formatDuration } from '@/lib/youtube'
import { Eye, ThumbsUp, MessageCircle, Clock } from 'lucide-react'

interface VideoCardProps {
  video: {
    id: string
    youtubeId: string
    title: string
    thumbnail: string
    channelTitle: string
    viewCount: string
    likeCount: string
    commentCount: string
    duration: string | null
    publishedAt: Date
    category: {
      title: string
      icon: string
    }
  }
  rank: number
}

export default function VideoCard({ video, rank }: VideoCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group">
      <a 
        href={`https://youtube.com/watch?v=${video.youtubeId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {/* Thumbnail */}
        <div className="relative aspect-video overflow-hidden bg-gray-900">
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          
          {/* Rank Badge */}
          <div className="absolute top-3 left-3 bg-red-600 text-white font-bold text-sm px-3 py-1 rounded-full shadow-lg">
            #{rank}
          </div>
          
          {/* Duration */}
          {video.duration && (
            <div className="absolute bottom-3 right-3 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(video.duration)}
            </div>
          )}
          
          {/* Category Badge */}
          <div className="absolute top-3 right-3 bg-blue-600/90 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
            <span>{video.category.icon}</span>
            <span className="hidden sm:inline">{video.category.title}</span>
          </div>
        </div>
        
        {/* Info */}
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors">
            {video.title}
          </h3>
          
          <p className="text-gray-500 text-sm mb-3 truncate">
            {video.channelTitle}
          </p>
          
          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4 text-blue-500" />
              <span className="font-medium">{formatViewCount(video.viewCount.toString())}</span>
            </div>
            
            <div className="flex items-center gap-1">
              <ThumbsUp className="w-4 h-4 text-green-500" />
              <span>{formatViewCount(video.likeCount.toString())}</span>
            </div>
            
            <div className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4 text-purple-500" />
              <span>{formatViewCount(video.commentCount.toString())}</span>
            </div>
          </div>
          
          <p className="text-xs text-gray-400 mt-2">
            {new Date(video.publishedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })}
          </p>
        </div>
      </a>
    </div>
  )
}