'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { Heart, MessageCircle, Star, ArrowLeft, CheckCircle, XCircle, Flag } from 'lucide-react'
import withAuth from '@/components/withAuth'

interface Question {
  id: string
  question_type: string
  question_data: any
  final_explanation: string
  topic: string
  difficulty: string
  created_at: string
  user_interaction?: {
    is_liked?: boolean
    is_favorited?: boolean
    user_answer?: string
    is_correct?: boolean
  }
}

function QuestionPage({ params }: { params: { id: string } }) {
  const { user } = useAuth()
  const router = useRouter()
  const [question, setQuestion] = useState<Question | null>(null)
  const [loading, setLoading] = useState(true)
  const [userAnswer, setUserAnswer] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)

  useEffect(() => {
    fetchQuestion()
    fetchComments()
  }, [params.id])

  const fetchQuestion = async () => {
    try {
      const response = await fetch(`/api/questions/${params.id}?userId=${user?.uid}`)
      const data = await response.json()
      if (data.success) {
        setQuestion(data.question)
        if (data.question.user_interaction?.user_answer) {
          setUserAnswer(data.question.user_interaction.user_answer)
          setShowResult(true)
          setIsCorrect(data.question.user_interaction.is_correct)
        }
      }
    } catch (error) {
      console.error('Error fetching question:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    try {
      const response = await fetch(`/api/questions/${params.id}/comments`)
      const data = await response.json()
      if (data.success) {
        setComments(data.comments)
      }
    } catch (error) {
      console.error('Error fetching comments:', error)
    }
  }

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim()) return

    try {
      const response = await fetch('/api/questions/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'answer',
          questionId: params.id,
          userId: user?.uid,
          answer: userAnswer,
          isCorrect: isCorrect
        })
      })

      if (response.ok) {
        setShowResult(true)
      }
    } catch (error) {
      console.error('Error submitting answer:', error)
    }
  }

  const handleLike = async () => {
    try {
      const action = question?.user_interaction?.is_liked ? 'unlike' : 'like'
      const response = await fetch('/api/questions/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          questionId: params.id,
          userId: user?.uid
        })
      })

      if (response.ok) {
        setQuestion(prev => prev ? {
          ...prev,
          user_interaction: {
            ...prev.user_interaction,
            is_liked: !prev.user_interaction?.is_liked
          }
        } : null)
      }
    } catch (error) {
      console.error('Error liking question:', error)
    }
  }

  const handleFavorite = async () => {
    try {
      const response = await fetch('/api/questions/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'favorite',
          questionId: params.id,
          userId: user?.uid
        })
      })

      if (response.ok) {
        setQuestion(prev => prev ? {
          ...prev,
          user_interaction: {
            ...prev.user_interaction,
            is_favorited: !prev.user_interaction?.is_favorited
          }
        } : null)
      }
    } catch (error) {
      console.error('Error favoriting question:', error)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim() || submittingComment) return

    setSubmittingComment(true)
    try {
      const response = await fetch(`/api/questions/${params.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid,
          text: newComment
        })
      })

      if (response.ok) {
        setNewComment('')
        fetchComments()
      }
    } catch (error) {
      console.error('Error adding comment:', error)
    } finally {
      setSubmittingComment(false)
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

  const renderQuestionContent = () => {
    if (!question) return null

    const questionData = typeof question.question_data === 'string' 
      ? JSON.parse(question.question_data) 
      : question.question_data

    switch (question.question_type) {
      case 'multiple_choice':
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">{questionData.question}</h2>
            <div className="space-y-3">
              {questionData.options.map((option: string, index: number) => (
                <button
                  key={index}
                  onClick={() => {
                    setUserAnswer(option)
                    setIsCorrect(option === questionData.correctAnswer)
                  }}
                  disabled={showResult}
                  className={`w-full text-left p-4 rounded-lg border transition ${
                    userAnswer === option
                      ? showResult
                        ? option === questionData.correctAnswer
                          ? 'bg-green-500/20 border-green-500 text-green-400'
                          : 'bg-red-500/20 border-red-500 text-red-400'
                        : 'bg-blue-500/20 border-blue-500 text-blue-400'
                      : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-700'
                  } ${showResult ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )

      case 'true_false':
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">{questionData.question}</h2>
            <div className="grid grid-cols-2 gap-4">
              {['Doğru', 'Yanlış'].map((option) => (
                <button
                  key={option}
                  onClick={() => {
                    setUserAnswer(option)
                    setIsCorrect(option === (questionData.correctAnswer ? 'Doğru' : 'Yanlış'))
                  }}
                  disabled={showResult}
                  className={`p-4 rounded-lg border transition ${
                    userAnswer === option
                      ? showResult
                        ? option === (questionData.correctAnswer ? 'Doğru' : 'Yanlış')
                          ? 'bg-green-500/20 border-green-500 text-green-400'
                          : 'bg-red-500/20 border-red-500 text-red-400'
                        : 'bg-blue-500/20 border-blue-500 text-blue-400'
                      : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-700'
                  } ${showResult ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )

      case 'short_answer':
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">{questionData.question}</h2>
            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showResult}
              placeholder="Cevabınızı buraya yazın..."
              className={`w-full p-4 rounded-lg border bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 ${
                showResult
                  ? isCorrect
                    ? 'border-green-500'
                    : 'border-red-500'
                  : 'border-slate-600'
              }`}
              rows={4}
            />
          </div>
        )

      default:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">{questionData.question}</h2>
            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showResult}
              placeholder="Cevabınızı buraya yazın..."
              className={`w-full p-4 rounded-lg border bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 ${
                showResult
                  ? isCorrect
                    ? 'border-green-500'
                    : 'border-red-500'
                  : 'border-slate-600'
              }`}
              rows={6}
            />
          </div>
        )
    }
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

  if (!question) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Soru Bulunamadı</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition"
          >
            Anasayfaya Dön
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Geri Dön
          </button>
          
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-sm ${getDifficultyColor(question.difficulty)}`}>
              {question.difficulty === 'easy' ? 'Kolay' : 
               question.difficulty === 'medium' ? 'Orta' : 'Zor'}
            </span>
            <span className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-sm">
              {question.topic}
            </span>
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-8 mb-6 shadow-2xl">
          {renderQuestionContent()}

          {/* Submit Button */}
          {!showResult && (
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSubmitAnswer}
                disabled={!userAnswer.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg transition"
              >
                Cevabı Gönder
              </button>
            </div>
          )}

          {/* Result */}
          {showResult && (
            <div className={`mt-6 p-4 rounded-lg border ${
              isCorrect 
                ? 'bg-green-500/20 border-green-500 text-green-400' 
                : 'bg-red-500/20 border-red-500 text-red-400'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {isCorrect ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                <span className="font-semibold">
                  {isCorrect ? 'Tebrikler! Doğru cevap.' : 'Üzgünüz, yanlış cevap.'}
                </span>
              </div>
              <p className="text-sm">{question.final_explanation}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                question.user_interaction?.is_liked
                  ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                  : 'bg-slate-700/50 text-slate-300 border border-slate-600 hover:bg-slate-700'
              }`}
            >
              <Heart className={`w-5 h-5 ${question.user_interaction?.is_liked ? 'fill-current' : ''}`} />
              Beğen
            </button>
            
            <button
              onClick={handleFavorite}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                question.user_interaction?.is_favorited
                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50'
                  : 'bg-slate-700/50 text-slate-300 border border-slate-600 hover:bg-slate-700'
              }`}
            >
              <Star className={`w-5 h-5 ${question.user_interaction?.is_favorited ? 'fill-current' : ''}`} />
              Favorilere Ekle
            </button>
          </div>
          
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 text-slate-300 border border-slate-600 rounded-lg hover:bg-slate-700 transition">
            <Flag className="w-4 h-4" />
            Şikayet Et
          </button>
        </div>

        {/* Comments Section */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-8 shadow-2xl">
          <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Yorumlar ({comments.length})
          </h3>

          {/* Add Comment */}
          <div className="mb-6">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Yorumunuzu yazın..."
              className="w-full p-4 rounded-lg border bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 border-slate-600"
              rows={3}
            />
            <div className="mt-3 flex justify-end">
              <button
                onClick={handleAddComment}
                disabled={submittingComment || !newComment.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg transition"
              >
                {submittingComment ? 'Gönderiliyor...' : 'Yorum Yap'}
              </button>
            </div>
          </div>

          {/* Comments List */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-slate-400 text-center py-8">Henüz yorum yapılmamış.</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="bg-slate-700/50 rounded-lg p-4 border border-slate-600">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-white">{comment.user_email}</span>
                    <span className="text-sm text-slate-400">
                      {new Date(comment.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  <p className="text-slate-300">{comment.comment_text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default withAuth(QuestionPage)