'use client'

import { useState, useEffect, useCallback } from 'react'
import CategoryNav from '@/components/CategoryNav'
import VideoList from '@/components/VideoList'
import { RefreshCw, TrendingUp, Play } from 'lucide-react'

interface Category {
  id: string
  youtubeId: string
  title: string
  icon: string
  _count: { videos: number }
}

interface Video {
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

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([])
  const [videos, setVideos] = useState<Video[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  
  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/categories')
      const data = await res.json()
      setCategories(data.categories || [])
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    }
  }, [])
  
  const fetchVideos = useCallback(async (categoryId?: string | null) => {
    setLoading(true)
    try {
      const url = categoryId 
        ? `/api/videos?categoryId=${categoryId}&limit=50`
        : '/api/videos?limit=50'
      const res = await fetch(url)
      const data = await res.json()
      setVideos(data.videos || [])
    } catch (error) {
      console.error('Failed to fetch videos:', error)
    } finally {
      setLoading(false)
    }
  }, [])
  
  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/sync', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        // Sync wipes and recreates categories (new ids) — reset selection to "All"
        setSelectedCategory(null)
        await fetchCategories()
        await fetchVideos(null)
        const failed = data.results.filter((r: any) => r.error)
        if (failed.length > 0) {
          alert(`Sync failed: ${failed[0].message || 'Unknown error'}`)
        } else {
          alert(`Sync complete! Fetched videos from ${data.results.length} categories`)
        }
      } else {
        alert('Sync failed: ' + data.error)
      }
    } catch (error) {
      alert('Sync error: ' + error)
    } finally {
      setSyncing(false)
    }
  }
  
  const handleSelectCategory = (categoryId: string | null) => {
    setSelectedCategory(categoryId)
    fetchVideos(categoryId)
  }
  
  useEffect(() => {
    fetchCategories()
    fetchVideos()
  }, [fetchCategories, fetchVideos])
  
  const totalViews = videos.reduce((sum, v) => sum + Number(v.viewCount), 0)
  
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-red-600 p-2 rounded-lg">
                <Play className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">YouTube Category Viewer</h1>
                <p className="text-xs text-gray-500 hidden sm:block">Ranked by view count across categories</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
                <TrendingUp className="w-4 h-4 text-red-500" />
                <span className="text-sm font-medium">
                  {videos.length} videos • {totalViews > 0 ? (totalViews / 1e9).toFixed(1) + 'B' : '0'} views
                </span>
              </div>
              
              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{syncing ? 'Syncing...' : 'Sync'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <CategoryNav
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
        />
        
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {selectedCategory 
              ? `${categories.find(c => c.id === selectedCategory)?.title || 'Category'} Videos`
              : 'All Popular Videos'
            }
          </h2>
          <span className="text-sm text-gray-500">
            Sorted by view count (highest first)
          </span>
        </div>
        
        <VideoList videos={videos} loading={loading} />
      </main>
    </div>
  )
}