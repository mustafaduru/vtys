'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { db } from '@/lib/firebase'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { Search, Book, History, Globe, FlaskConical, Bookmark, ThumbsUp, MessageCircle, BookmarkPlus } from 'lucide-react'
import CommentSection from '@/components/CommentSection'
import AnswerSubmission from '@/components/AnswerSubmission'

interface Question {
  id: string
  title: string
  type: string
  difficulty: string
  topic: string
  completed: boolean
  createdAt: string
  options?: string[]
  correct_index?: number
  question_data?: any
  final_explanation?: string
  comment_count?: number
  like_count?: number
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<Question[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [likes, setLikes] = useState<Record<string, boolean>>({})
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({})
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({})
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [selectedDifficulty, setSelectedDifficulty] = useState('Orta');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'popular' | 'difficulty'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [questionsPerPage] = useState(10);

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    const fetchDashboardData = async () => {
      setLoading(true)
      try {
        console.log('Fetching approved questions...')
        const questionsQuery = query(collection(db, 'questions'), where('status', '==', 'approved'))
        const questionsSnapshot = await getDocs(questionsQuery)
        console.log('Questions snapshot:', questionsSnapshot.docs.length)
        
        if (questionsSnapshot.empty) {
          console.log('No approved questions found')
          setQuestions([])
          setFilteredQuestions([])
          setLoading(false)
          return
        }

        const questionsData = questionsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        console.log('Questions data:', questionsData)

        // Fetch student answers
        let completedQuestionIds = new Set<string>()
        try {
          const answersQuery = query(collection(db, 'student_answers'), where('student_id', '==', user.uid))
          const answersSnapshot = await getDocs(answersQuery)
          const answersData = answersSnapshot.docs.map(doc => doc.data())
          completedQuestionIds = new Set(answersData.map(a => a.question_id))
          console.log('Completed questions:', completedQuestionIds)
        } catch (answerError) {
          console.warn('Could not fetch student answers:', answerError)
        }

        // Fetch favorites
        let favIds = new Set<string>()
        try {
          const favQuery = query(collection(db, 'favorites'), where('user_id', '==', user.uid))
          const favSnap = await getDocs(favQuery)
          favIds = new Set(favSnap.docs.map(d => d.data().question_id as string))
          console.log('Favorite question IDs:', favIds)
        } catch (favError) {
          console.warn('Could not fetch favorites:', favError)
        }

        // Format questions with better error handling
        const formattedQuestions: Question[] = questionsData.map((q: any) => {
          try {
            const rawType = q.question_type || q.type || (q.question_data && q.question_data.type)
            const t = String(rawType || '').toLowerCase().replace(/[-\s]/g, '_')
            let normalizedType: 'multiple_choice' | 'text' | 'essay' = 'multiple_choice'
            if (t.includes('essay') || t.includes('text') || t.includes('acik') || t.includes('açık')) {
              normalizedType = t.includes('essay') ? 'essay' : 'text'
            } else {
              normalizedType = 'multiple_choice'
            }
            let opts: string[] = []
            if (Array.isArray(q.options)) {
              opts = q.options.map((o: any) => typeof o === 'string' ? o : (o?.text ?? o?.value ?? String(o)))
            } else if (Array.isArray(q.question_data?.options)) {
              opts = q.question_data.options.map((o: any) => typeof o === 'string' ? o : (o?.text ?? o?.value ?? String(o)))
            } else if (t.includes('true') || t.includes('boolean')) {
              opts = ['Doğru', 'Yanlış']
            }
            const correctIdx = typeof q.correct_index === 'number' ? q.correct_index : (typeof q.question_data?.correct_index === 'number' ? q.question_data.correct_index : 0)
            return {
              id: q.id,
              title: q.question_text || q.title || 'Başlıksız Soru',
              type: normalizedType,
              difficulty: q.difficulty || 'Orta',
              topic: q.topic || 'Genel',
              completed: completedQuestionIds.has(q.id),
              createdAt: q.created_at?.toDate ? q.created_at.toDate().toISOString() : new Date().toISOString(),
              options: opts,
              correct_index: correctIdx,
              question_data: q.question_data || null,
              final_explanation: q.explanation || q.final_explanation || '',
              comment_count: q.comment_count || 0,
              like_count: q.like_count || 0
            }
          } catch (formatError) {
            console.error('Error formatting question:', q.id, formatError)
            return {
              id: q.id,
              title: 'Hatalı Soru',
              type: 'multiple_choice',
              difficulty: 'Orta',
              topic: 'Genel',
              completed: false,
              createdAt: new Date().toISOString(),
              options: [],
              correct_index: 0,
              question_data: null,
              final_explanation: '',
              comment_count: 0,
              like_count: 0
            }
          }
        }).filter(q => q !== null)

        console.log('Formatted questions:', formattedQuestions)
        setQuestions(formattedQuestions)
        setFavorites(favIds)
        
        // Fetch like data for all questions
        if (formattedQuestions.length > 0) {
          const questionIds = formattedQuestions.map(q => q.id)
          await fetchLikeData(questionIds)
        }
        
      } catch (error) {
        console.error('Dashboard verileri çekilirken hata:', error)
        // Show user-friendly error message
        setQuestions([])
        setFilteredQuestions([])
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [user])

  useEffect(() => {
    let tempQuestions = [...questions];

    // Filter by search term
    if (searchTerm) {
        tempQuestions = tempQuestions.filter(q => 
            q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (q.topic || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
    }

    // Filter by category
    if (selectedCategory && selectedCategory !== 'Tümü') {
        tempQuestions = tempQuestions.filter(q => (q.topic || '').toLowerCase() === selectedCategory.toLowerCase());
    }

    // Filter by difficulty
    if (selectedDifficulty) {
        tempQuestions = tempQuestions.filter(q => q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase());
    }

    // Sort questions
    switch (sortBy) {
        case 'newest':
            tempQuestions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            break;
        case 'oldest':
            tempQuestions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            break;
        case 'popular':
            tempQuestions.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
            break;
        case 'difficulty':
            const difficultyOrder = { 'Kolay': 1, 'Orta': 2, 'Zor': 3 };
            tempQuestions.sort((a, b) => {
                const aDifficulty = difficultyOrder[a.difficulty as keyof typeof difficultyOrder] || 0;
                const bDifficulty = difficultyOrder[b.difficulty as keyof typeof difficultyOrder] || 0;
                return aDifficulty - bDifficulty;
            });
            break;
    }

    // Pagination
    const startIndex = (currentPage - 1) * questionsPerPage;
    const endIndex = startIndex + questionsPerPage;
    const paginatedQuestions = tempQuestions.slice(startIndex, endIndex);

    setFilteredQuestions(paginatedQuestions);
  }, [searchTerm, selectedCategory, selectedDifficulty, sortBy, currentPage, questionsPerPage, questions]);


  const handleQuestionClick = (questionId: string) => {
    router.push(`/dashboard/question/${questionId}`)
  }

  const toggleLike = async (questionId: string) => {
    if (!user?.uid) return
    
    const isLiked = likes[questionId] || false
    const action = isLiked ? 'unlike' : 'like'
    
    try {
      const response = await fetch('/api/questions/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userId: user.uid, questionId }),
      })
      
      if (response.ok) {
        const result = await response.json()
        
        // Update like state
        setLikes(prev => ({ ...prev, [questionId]: result.liked }))
        
        // Update like count
        setLikeCounts(prev => ({
          ...prev,
          [questionId]: result.liked ? (prev[questionId] || 0) + 1 : Math.max(0, (prev[questionId] || 0) - 1)
        }))
      }
    } catch (error) {
      console.error('Like toggle error:', error)
    }
  }

  const toggleFavorite = async (questionId: string) => {
    if (!user?.uid) return
    const isFav = favorites.has(questionId)
    const res = await fetch('/api/questions/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: isFav ? 'unfavorite' : 'favorite', userId: user.uid, questionId }),
    })
    if (res.ok) {
      const next = new Set(favorites)
      if (isFav) next.delete(questionId)
      else next.add(questionId)
      setFavorites(next)
    }
  }

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set())

  const fetchLikeData = async (questionIds: string[]) => {
    if (!user?.uid) return
    
    try {
      const likeDataPromises = questionIds.map(async (questionId) => {
        const response = await fetch(`/api/questions/interact?questionId=${questionId}&userId=${user.uid}`)
        if (response.ok) {
          const data = await response.json()
          return { questionId, ...data }
        }
        return { questionId, likeCount: 0, userLiked: false }
      })
      
      const likeDataResults = await Promise.all(likeDataPromises)
      const newLikeCounts: Record<string, number> = {}
      const newLikes: Record<string, boolean> = {}
      
      likeDataResults.forEach(result => {
        newLikeCounts[result.questionId] = result.likeCount
        newLikes[result.questionId] = result.userLiked
      })
      
      setLikeCounts(newLikeCounts)
      setLikes(newLikes)
    } catch (error) {
      console.error('Like data fetch error:', error)
    }
  }



  const handleFilter = () => {
      console.log("Filtering with:", { searchTerm, selectedCategory, selectedDifficulty });
  }

  const handleClearFilters = () => {
      setSearchTerm('');
      setSelectedCategory('Tümü');
      setSelectedDifficulty('Orta');
      setCurrentPage(1);
  }

  const handlePageChange = (page: number) => {
      setCurrentPage(page);
  }

  const getTotalPages = () => {
      let tempQuestions = [...questions];
      
      if (searchTerm) {
          tempQuestions = tempQuestions.filter(q => 
              q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (q.topic || '').toLowerCase().includes(searchTerm.toLowerCase())
          );
      }
      
      if (selectedCategory && selectedCategory !== 'Tümü') {
          tempQuestions = tempQuestions.filter(q => (q.topic || '').toLowerCase() === selectedCategory.toLowerCase());
      }
      
      if (selectedDifficulty) {
          tempQuestions = tempQuestions.filter(q => q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase());
      }
      
      return Math.ceil(tempQuestions.length / questionsPerPage);
  }

  const toggleComments = (questionId: string) => {
    const newExpanded = new Set(expandedComments)
    if (newExpanded.has(questionId)) {
      newExpanded.delete(questionId)
    } else {
      newExpanded.add(questionId)
    }
    setExpandedComments(newExpanded)
  }


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Sorular yükleniyor...</p>
          <p className="text-slate-400 text-sm mt-2">Lütfen bekleyin, onaylanmış sorular getiriliyor.</p>
        </div>
      </div>
    )
  }

  const topicSet = Array.from(new Set(questions.map(q => q.topic).filter(Boolean)))
  const categories = ['Tümü', ...topicSet]

  return (
    <div className="bg-slate-900 font-display text-gray-200">
      <main className="container mx-auto px-4 py-8 flex-grow">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="lg:col-span-1">
            <div className="sticky top-24 space-y-8">
              {/* Sidebar content goes here */}
            </div>

              <div className="bg-slate-800 p-6 rounded-lg">
                <div className="mb-6">
                  <label className="flex flex-col w-full">
                    <div className="flex w-full flex-1 items-stretch rounded-lg h-12">
                      <div className="text-gray-400 flex bg-slate-900 items-center justify-center pl-4 rounded-l-lg">
                        <Search className="text-xl" />
                      </div>
                      <input 
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-lg text-white focus:outline-0 focus:ring-2 focus:ring-blue-500 focus:ring-inset border-none bg-slate-900 h-full placeholder:text-gray-500 pl-2 text-sm" 
                        placeholder="Anahtar kelime ile ara..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </label>
                </div>
                <div className="flex flex-col gap-4 border-t border-white/10 pt-6">
                  <h3 className="text-base font-semibold">Kategoriler</h3>
                  <div className="flex flex-col gap-2">
                    {categories.map(category => (
                      <a 
                        key={category}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${selectedCategory === category ? 'bg-blue-500/20 text-blue-400 font-medium' : 'hover:bg-white/10'}`}
                        onClick={() => setSelectedCategory(category)}
                      >
                        <p className="text-sm font-medium">{category}</p>
                      </a>
                    ))}
                  </div>
                </div>
                <div className="border-t border-white/10 pt-6 mt-6">
                  <h3 className="text-base font-semibold leading-tight tracking-[-0.015em] mb-3">Zorluk Seviyesi</h3>
                  <div className="flex">
                    <div className="flex h-10 flex-1 items-center justify-center rounded-lg bg-slate-900 p-1">
                      {['Kolay', 'Orta', 'Zor'].map(level => (
                        <label key={level} className="flex cursor-pointer h-full grow items-center justify-center overflow-hidden rounded-lg px-2 has-[:checked]:bg-slate-700 has-[:checked]:shadow-sm has-[:checked]:text-white text-gray-400 text-sm font-medium">
                          <span className="truncate">{level}</span>
                          <input 
                            className="sr-only" 
                            name="difficulty" 
                            type="radio" 
                            value={level}
                            checked={selectedDifficulty === level}
                            onChange={(e) => setSelectedDifficulty(e.target.value)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                <div className="flex gap-2 mt-8 border-t border-white/10 pt-6">
                  <button onClick={handleFilter} className="w-full h-10 flex items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors">Filtrele</button>
                  <button onClick={handleClearFilters} className="w-full h-10 flex items-center justify-center rounded-lg bg-white/10 text-gray-300 text-sm font-bold hover:bg-white/20 transition-colors">Temizle</button>
                </div>
              </div>
            </div>
          </aside>
          <div className="lg:col-span-3">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-2xl font-bold">Soru Havuzu</h1>
              <div className="flex items-center gap-4">
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="newest">En Yeni</option>
                  <option value="oldest">En Eski</option>
                  <option value="popular">En Popüler</option>
                  <option value="difficulty">Zorluk Seviyesi</option>
                </select>
                <span className="text-sm text-slate-400">
                  {filteredQuestions.length} soru gösteriliyor
                </span>
              </div>
            </div>
            <div className="space-y-4">
              {filteredQuestions.length > 0 ? filteredQuestions.map((question, index) => (
                index === 0 ? (
                  <div key={question.id} className="bg-slate-800 rounded-lg p-6 ring-2 ring-blue-500/50">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-lg font-semibold mb-2">{question.title}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full">{question.topic}</span>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${question.difficulty === 'Kolay' ? 'bg-green-500/10 text-green-400' : question.difficulty === 'Orta' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'}`}>{question.difficulty}</span>
                        </div>
                      </div>
                      <button onClick={() => toggleFavorite(question.id)} className={`text-gray-400 hover:text-blue-500 ${favorites.has(question.id) ? 'text-blue-500' : ''}`}>
                        <BookmarkPlus />
                      </button>
                    </div>
                    <div className="my-6">
                      <AnswerSubmission
                        questionId={question.id}
                        questionType={question.type}
                        options={question.options}
                        onSubmit={async (answer, isCorrect) => {
                          if (!user?.uid) return;
                          const res = await fetch('/api/questions/interact', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ 
                              action: 'answer', 
                              userId: user.uid, 
                              questionId: question.id, 
                              answer, 
                              isCorrect 
                            }),
                          })
                          if (res.ok) {
                            const next = questions.map(q => q.id === question.id ? { ...q, completed: true } : q)
                            setQuestions(next)
                            setFilteredQuestions(next)
                          }
                        }}
                        currentAnswer={selectedAnswers[question.id]}
                      />
                    </div>
                    <div className="flex items-center justify-between text-gray-400">
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => toggleLike(question.id)} 
                          className={`flex items-center gap-1.5 hover:text-blue-500 transition-colors ${
                            likes[question.id] ? 'text-blue-500' : ''
                          }`}
                        >
                          <ThumbsUp className="text-lg" />
                          <span className="text-sm font-medium">{likeCounts[question.id] || 0}</span>
                        </button>
                        <button 
                          onClick={() => toggleComments(question.id)}
                          className={`flex items-center gap-1.5 hover:text-blue-500 transition-colors ${
                            expandedComments.has(question.id) ? 'text-blue-500' : ''
                          }`}
                        >
                          <MessageCircle className="text-lg" />
                          <span className="text-sm font-medium">{question.comment_count || 0}</span>
                        </button>
                      </div>
                    </div>
                    {expandedComments.has(question.id) && (
                      <CommentSection 
                        questionId={question.id}
                        commentCount={question.comment_count || 0}
                        onCommentCountChange={(newCount) => {
                          setQuestions(prev => prev.map(q => 
                            q.id === question.id 
                              ? { ...q, comment_count: newCount }
                              : q
                          ))
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div key={question.id} onClick={() => handleQuestionClick(question.id)} className="bg-slate-800 rounded-lg p-6 hover:ring-2 hover:ring-blue-500/50 transition-all cursor-pointer">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-lg font-semibold mb-2">{question.title}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full">{question.topic}</span>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${question.difficulty === 'Kolay' ? 'bg-green-500/10 text-green-400' : question.difficulty === 'Orta' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'}`}>{question.difficulty}</span>
                        </div>
                      </div>
                      <button onClick={() => toggleFavorite(question.id)} className={`text-gray-400 hover:text-blue-500 ${favorites.has(question.id) ? 'text-blue-500' : ''}`}>
                        <BookmarkPlus />
                      </button>
                    </div>
                    <div className="flex items-center gap-4 mt-4 text-gray-400">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleLike(question.id)
                        }} 
                        className={`flex items-center gap-1.5 hover:text-blue-500 transition-colors ${
                          likes[question.id] ? 'text-blue-500' : ''
                        }`}
                      >
                        <ThumbsUp className="text-lg" />
                        <span className="text-sm font-medium">{likeCounts[question.id] || 0}</span>
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleComments(question.id)
                        }}
                        className={`flex items-center gap-1.5 hover:text-blue-500 transition-colors ${
                          expandedComments.has(question.id) ? 'text-blue-500' : ''
                        }`}
                      >
                        <MessageCircle className="text-lg" />
                        <span className="text-sm font-medium">{question.comment_count || 0}</span>
                      </button>
                    </div>
                  </div>
                )
              )) : (
                <div className="text-center py-12 bg-slate-800 rounded-lg">
                  <Book className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400 mb-2">
                    {questions.length === 0 ? 'Henüz onaylanmış soru bulunmuyor.' : 'Filtre kriterlerine uygun soru bulunamadı.'}
                  </p>
                  <p className="text-slate-500 text-sm">
                    {questions.length === 0 ? 'Öğretmenler tarafından oluşturulan sorular onaylandıkça burada görünecektir.' : 'Filtreleri temizlemeyi deneyin.'}
                  </p>
                  {questions.length === 0 && (
                    <button 
                      onClick={() => window.location.reload()} 
                      className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      Yeniden Dene
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {/* Pagination */}
            {getTotalPages() > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button 
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 bg-slate-800 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
                >
                  Önceki
                </button>
                
                {Array.from({ length: getTotalPages() }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 rounded-lg transition-colors ${
                      currentPage === page 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-slate-800 text-white hover:bg-slate-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                
                <button 
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === getTotalPages()}
                  className="px-3 py-2 bg-slate-800 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
                >
                  Sonraki
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
