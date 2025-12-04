'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { MessageCircle, Send, Edit2, Trash2, Heart, Clock, TrendingUp } from 'lucide-react'

interface Comment {
  id: string
  user_id: string
  question_id: string
  text: string
  like_count: number
  created_at: string
  updated_at?: string
}

interface CommentSectionProps {
  questionId: string
  commentCount: number
  onCommentCountChange: (count: number) => void
}

export default function CommentSection({ questionId, commentCount, onCommentCountChange }: CommentSectionProps) {
  const { user, userData } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'popular'>('newest')
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  const fetchComments = async () => {
    if (!questionId) return
    
    try {
      const response = await fetch(`/api/comments?questionId=${questionId}&sortBy=${sortBy}`)
      if (response.ok) {
        const data = await response.json()
        setComments(data.comments || [])
      }
    } catch (error) {
      console.error('Yorumlar yüklenirken hata:', error)
    }
  }

  useEffect(() => {
    fetchComments()
  }, [questionId, sortBy])

  const handleSubmitComment = async () => {
    if (!user?.uid || !newComment.trim()) return
    
    setLoading(true)
    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.uid,
          questionId,
          text: newComment.trim()
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        setComments(prev => [data.comment, ...prev])
        setNewComment('')
        onCommentCountChange(commentCount + 1)
      }
    } catch (error) {
      console.error('Yorum gönderilirken hata:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditComment = async (commentId: string) => {
    if (!user?.uid || !editText.trim()) return
    
    try {
      const response = await fetch('/api/comments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentId,
          userId: user.uid,
          text: editText.trim()
        })
      })
      
      if (response.ok) {
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, text: editText.trim(), updated_at: new Date().toISOString() }
            : comment
        ))
        setEditingComment(null)
        setEditText('')
      }
    } catch (error) {
      console.error('Yorum düzenlenirken hata:', error)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!user?.uid) return
    
    try {
      const response = await fetch('/api/comments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentId,
          userId: user.uid
        })
      })
      
      if (response.ok) {
        setComments(prev => prev.filter(comment => comment.id !== commentId))
        onCommentCountChange(commentCount - 1)
      }
    } catch (error) {
      console.error('Yorum silinirken hata:', error)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return 'Az önce'
    if (diffInHours < 24) return `${diffInHours} saat önce`
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)} gün önce`
    return date.toLocaleDateString('tr-TR')
  }

  return (
    <div className="bg-slate-800 rounded-lg p-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          Yorumlar ({commentCount})
        </h3>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSortBy('newest')}
            className={`flex items-center gap-1 px-3 py-1 rounded text-sm transition-colors ${
              sortBy === 'newest' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
            }`}
          >
            <Clock className="w-4 h-4" />
            En Yeni
          </button>
          <button
            onClick={() => setSortBy('oldest')}
            className={`flex items-center gap-1 px-3 py-1 rounded text-sm transition-colors ${
              sortBy === 'oldest' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
            }`}
          >
            <Clock className="w-4 h-4" />
            En Eski
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`flex items-center gap-1 px-3 py-1 rounded text-sm transition-colors ${
              sortBy === 'popular' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Popüler
          </button>
        </div>
      </div>

      {/* Comment Input */}
      {user && (
        <div className="mb-6">
          <div className="flex gap-3">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Yorumunuzu yazın..."
              className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              maxLength={1000}
            />
            <button
              onClick={handleSubmitComment}
              disabled={loading || !newComment.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Gönder
            </button>
          </div>
          <div className="text-right text-xs text-gray-400 mt-1">
            {newComment.length}/1000
          </div>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Henüz yorum yapılmamış.</p>
            <p className="text-sm mt-1">İlk yorumu siz yapın!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="bg-slate-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                    {userData?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{userData?.fullName || 'Kullanıcı'}</div>
                    <div className="text-xs text-gray-400">{formatDate(comment.created_at)}</div>
                  </div>
                </div>
                
                {comment.user_id === user?.uid && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingComment(comment.id)
                        setEditText(comment.text)
                      }}
                      className="text-gray-400 hover:text-blue-400 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              
              {editingComment === comment.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full bg-slate-600 border border-slate-500 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={3}
                    maxLength={1000}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditComment(comment.id)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
                    >
                      Kaydet
                    </button>
                    <button
                      onClick={() => {
                        setEditingComment(null)
                        setEditText('')
                      }}
                      className="px-3 py-1 bg-slate-600 text-white rounded text-sm hover:bg-slate-500 transition-colors"
                    >
                      İptal
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-gray-200 text-sm mb-3">{comment.text}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <button className="flex items-center gap-1 hover:text-blue-400 transition-colors">
                      <Heart className="w-4 h-4" />
                      {comment.like_count || 0}
                    </button>
                    {comment.updated_at && comment.updated_at !== comment.created_at && (
                      <span className="text-xs text-gray-500">(düzenlendi)</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}