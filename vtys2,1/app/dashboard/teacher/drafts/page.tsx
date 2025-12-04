'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { Eye, CheckCircle, XCircle, Filter, Search, Plus, Edit, Trash2 } from 'lucide-react'
import withAuth from '@/components/withAuth'
import { db } from '@/lib/firebase'
import { collection, query, where, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore'

interface Question {
  id: string
  question_text: string
  question_type: string
  difficulty: string
  topic: string
  status: 'draft' | 'approved' | 'rejected'
  created_at: string
  ai_explanation?: string
}

function TeacherDrafts() {
  const { user } = useAuth()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'draft' | 'approved' | 'rejected'>('all')
  const [filterType, setFilterType] = useState<'all' | 'mcq' | 'true_false' | 'short_answer' | 'essay'>('all')

  useEffect(() => {
    fetchQuestions()
  }, [])

  useEffect(() => {
    let filtered = questions
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(q => q.status === filterStatus)
    }
    
    if (filterType !== 'all') {
      filtered = filtered.filter(q => q.question_type === filterType)
    }
    
    if (searchTerm) {
      filtered = filtered.filter(q => 
        q.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.topic.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }
    
    setFilteredQuestions(filtered)
  }, [questions, filterStatus, filterType, searchTerm])

  const fetchQuestions = async () => {
    if (!user?.uid) {
      setLoading(false)
      return
    }
    
    try {
      const qy = query(collection(db, 'questions'), where('status', '==', 'draft'), where('authorId', '==', user.uid))
      const snap = await getDocs(qy)
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any
      setQuestions(items)
    } catch (error) {
      console.error('Error fetching questions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (questionId: string) => {
    try {
      await updateDoc(doc(db, 'questions', questionId), { status: 'approved', approvedBy: user?.uid })
      fetchQuestions()
    } catch (error) {
      console.error('Error approving question:', error)
    }
  }

  const handleReject = async (questionId: string) => {
    try {
      await updateDoc(doc(db, 'questions', questionId), { status: 'rejected', rejectedBy: user?.uid })
      fetchQuestions()
    } catch (error) {
      console.error('Error rejecting question:', error)
    }
  }

  const handleDelete = async (questionId: string) => {
    if (confirm('Bu soruyu silmek istediğinize emin misiniz?')) {
      try {
        await deleteDoc(doc(db, 'questions', questionId))
        fetchQuestions()
      } catch (error) {
        console.error('Error deleting question:', error)
      }
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/20 text-green-400'
      case 'rejected': return 'bg-red-500/20 text-red-400'
      default: return 'bg-yellow-500/20 text-yellow-400'
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'mcq': return 'Çoktan Seçmeli'
      case 'true_false': return 'Doğru/Yanlış'
      case 'short_answer': return 'Kısa Cevap'
      case 'essay': return 'Açık Uçlu'
      default: return type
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Taslak Sorular</h1>
          <p className="text-slate-400">AI tarafından oluşturulan soruları inceleyin ve yönetin</p>
        </div>

        {/* Filtreleme ve Arama */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 mb-8 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="draft">Taslak</option>
                <option value="approved">Onaylandı</option>
                <option value="rejected">Reddedildi</option>
              </select>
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
          </div>
        </div>

        {/* Soru Listesi */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-white">
              Sorular ({filteredQuestions.length})
            </h2>
            <button
              onClick={() => router.push('/dashboard/teacher')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Yeni Soru Oluştur
            </button>
          </div>

          <div className="space-y-4">
            {filteredQuestions.length === 0 ? (
              <div className="text-center py-12">
                <Filter className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400 mb-4">
                  {searchTerm || filterStatus !== 'all' || filterType !== 'all'
                    ? 'Filtrelerinize uygun soru bulunamadı'
                    : 'Henüz hiç sorunuz yok'
                  }
                </p>
                <button
                  onClick={() => router.push('/dashboard/teacher')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
                >
                  İlk Soruyu Oluştur
                </button>
              </div>
            ) : (
              filteredQuestions.map((question) => (
                <div
                  key={question.id}
                  className="bg-slate-700/50 border border-slate-600 rounded-lg p-4 hover:bg-slate-700/70 transition"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-white font-medium mb-2 line-clamp-2">
                        {question.question_text}
                      </h3>
                      <div className="flex items-center gap-3 text-sm text-slate-400">
                        <span className="bg-slate-600 px-2 py-1 rounded text-xs">
                          {getTypeLabel(question.question_type)}
                        </span>
                        <span>{question.topic}</span>
                        <span>{new Date(question.created_at).toLocaleDateString('tr-TR')}</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(question.status)}`}>
                          {question.status === 'draft' ? 'Taslak' : 
                           question.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => setSelectedQuestion(question)}
                        className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition"
                        title="Detayları Gör"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      
                      {question.status === 'draft' && (
                        <>
                          <button
                            onClick={() => handleApprove(question.id)}
                            className="p-2 text-green-400 hover:bg-green-500/20 rounded-lg transition"
                            title="Onayla"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => handleReject(question.id)}
                            className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition"
                            title="Reddet"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      
                      <button
                        onClick={() => handleDelete(question.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Soru Detay Modal */}
        {selectedQuestion && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-2xl border border-slate-700 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-white">Soru Detayları</h3>
                  <button
                    onClick={() => setSelectedQuestion(null)}
                    className="text-slate-400 hover:text-white transition"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Soru</label>
                    <p className="text-white bg-slate-700/50 p-3 rounded-lg">{selectedQuestion.question_text}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Tür</label>
                      <p className="text-white bg-slate-700/50 p-3 rounded-lg">{getTypeLabel(selectedQuestion.question_type)}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">Konu</label>
                      <p className="text-white bg-slate-700/50 p-3 rounded-lg">{selectedQuestion.topic}</p>
                    </div>
                  </div>
                  
                  {selectedQuestion.ai_explanation && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">AI Açıklaması</label>
                      <p className="text-white bg-slate-700/50 p-3 rounded-lg">{selectedQuestion.ai_explanation}</p>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                    <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(selectedQuestion.status)}`}>
                      {selectedQuestion.status === 'draft' ? 'Taslak' : 
                       selectedQuestion.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                    </span>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedQuestion(null)}
                        className="px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition"
                      >
                        Kapat
                      </button>
                      
                      {selectedQuestion.status === 'draft' && (
                        <>
                          <button
                            onClick={() => {
                              handleApprove(selectedQuestion.id)
                              setSelectedQuestion(null)
                            }}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
                          >
                            Onayla
                          </button>
                          
                          <button
                            onClick={() => {
                              handleReject(selectedQuestion.id)
                              setSelectedQuestion(null)
                            }}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                          >
                            Reddet
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default withAuth(TeacherDrafts, { requireRole: 'teacher' })
