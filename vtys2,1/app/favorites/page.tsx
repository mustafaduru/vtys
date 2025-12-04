'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { Heart, Star, Filter, Search, ArrowLeft, MessageCircle, Clock } from 'lucide-react'
import withAuth from '@/components/withAuth'

interface Question {
  id: string
  question_type: string
  question_data: any
  topic: string
  difficulty: string
  created_at: string
  user_interaction?: {
    is_liked: boolean
    is_favorited: boolean
    favorited_at: string
  }
}

function FavoritesPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'multiple_choice' | 'true_false' | 'short_answer' | 'essay'>('all')
  const [filterDifficulty, setFilterDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'difficulty'>('newest')

  useEffect(() => {
    fetchFavorites()
  }, [])

  useEffect(() => {
    let filtered = questions

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(q => q.question_type === filterType)
    }

    // Filter by difficulty
    if (filterDifficulty !== 'all') {
      filtered = filtered.filter(q => q.difficulty === filterDifficulty)
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(q => {
        const questionData = typeof q.question_data === 'string' 
          ? JSON.parse(q.question_data) 
          : q.question_data
        const questionText = questionData.question || ''
        return questionText.toLowerCase().includes(searchTerm.toLowerCase()) ||
               q.topic.toLowerCase().includes(searchTerm.toLowerCase())
      })
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.user_interaction?.favorited_at || b.created_at).getTime() - 
                 new Date(a.user_interaction?.favorited_at || a.created_at).getTime()
        case 'oldest':
          return new Date(a.user_interaction?.favorited_at || a.created_at).getTime() - 
                 new Date(b.user_interaction?.favorited_at || b.created_at).getTime()
        case 'difficulty':
          const difficultyOrder = { easy: 1, medium: 2, hard: 3 }
          return difficultyOrder[a.difficulty as keyof typeof difficultyOrder] - 
                 difficultyOrder[b.difficulty as keyof typeof difficultyOrder]
        default:
          return 0
      }
    })

    setFilteredQuestions(filtered)
  }, [questions, searchTerm, filterType, filterDifficulty, sortBy])

  const fetchFavorites = async () => {
    try {
      const response = await fetch(`/api/users/${user?.uid}/favorites`)
      const data = await response.json()
      if (data.success) {
        setQuestions(data.questions)
      }
    } catch (error) {
      console.error('Error fetching favorites:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveFavorite = async (questionId: string) => {
    try {
      const response = await fetch('/api/questions/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          userId: user?.uid,
          actionType: 'favorite'
        })
      })

      if (response.ok) {
        setQuestions(prev => prev.filter(q => q.id !== questionId))
      }
    } catch (error) {
      console.error('Error removing favorite:', error)
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500/20 text-green-400'
      case 'medium': return 'bg-yellow-500/20 text-yellow-400'
      case 'hard': return 'bg-red-500/20 text-red-400'
      default: return 'bg-slate-500/20 text-slate-400'
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'multiple_choice': return 'Çoktan Seçmeli'
      case 'true_false': return 'Doğru/Yanlış'
      case 'short_answer': return 'Kısa Cevap'
      case 'essay': return 'Açık Uçlu'
      default: return type
    }
  }

  const getQuestionPreview = (question: Question) => {
    const questionData = typeof question.question_data === 'string' 
      ? JSON.parse(question.question_data) 
      : question.question_data
    return questionData.question || 'Soru yüklenemedi'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
              Geri Dön
            </button>
            <div>
              <h1 className="text-4xl font-bold text-white">Favorilerim</h1>
              <p className="text-slate-400 mt-1">Favorilediğiniz soruları burada görüntüleyin</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Star className="w-8 h-8 text-yellow-400 fill-current" />
            <span className="text-2xl font-bold text-white">{filteredQuestions.length}</span>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 mb-8 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Soru ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            
            <div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              >
                <option value="all">Tüm Türler</option>
                <option value="multiple_choice">Çoktan Seçmeli</option>
                <option value="true_false">Doğru/Yanlış</option>
                <option value="short_answer">Kısa Cevap</option>
                <option value="essay">Açık Uçlu</option>
              </select>
            </div>
            
            <div>
              <select
                value={filterDifficulty}
                onChange={(e) => setFilterDifficulty(e.target.value as any)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              >
                <option value="all">Tüm Zorluklar</option>
                <option value="easy">Kolay</option>
                <option value="medium">Orta</option>
                <option value="hard">Zor</option>
              </select>
            </div>
            
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              >
                <option value="newest">En Yeni</option>
                <option value="oldest">En Eski</option>
                <option value="difficulty">Zorluğa Göre</option>
              </select>
            </div>
          </div>
        </div>

        {/* Questions Grid */}
        {filteredQuestions.length === 0 ? (
          <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-12 shadow-2xl text-center">
            <Star className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {questions.length === 0 ? 'Henüz favori sorunuz yok' : 'Filtreye uygun soru bulunamadı'}
            </h3>
            <p className="text-slate-400 mb-6">
              {questions.length === 0 
                ? 'Soruları çözerken favorilere eklemek için kalp butonuna tıklayın' 
                : 'Filtre ayarlarınızı değiştirmeyi deneyin'
              }
            </p>
            {questions.length === 0 && (
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition"
              >
                Sorulara Göz At
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredQuestions.map((question) => (
              <div key={question.id} className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl hover:bg-slate-800/70 transition">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-600 px-2 py-1 rounded text-xs text-slate-300">
                      {getTypeLabel(question.question_type)}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getDifficultyColor(question.difficulty)}`}>
                      {question.difficulty === 'easy' ? 'Kolay' : 
                       question.difficulty === 'medium' ? 'Orta' : 'Zor'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveFavorite(question.id)}
                    className="text-red-400 hover:text-red-300 transition"
                    title="Favorilerden Kaldır"
                  >
                    <Heart className="w-5 h-5 fill-current" />
                  </button>
                </div>

                <div className="mb-4">
                  <h3 className="text-white font-medium mb-2 line-clamp-3">
                    {getQuestionPreview(question)}
                  </h3>
                  <span className="text-sm text-slate-400">{question.topic}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Clock className="w-4 h-4" />
                    <span>
                      {new Date(question.user_interaction?.favorited_at || question.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => router.push(`/question/${question.id}`)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition"
                    >
                      Görüntüle
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default withAuth(FavoritesPage)