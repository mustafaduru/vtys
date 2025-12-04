'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { db } from '@/lib/firebase'
import { collection, query, where, getDocs, updateDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore'
import { tr } from '@/lib/i18n'
import { Upload, FileText, Sparkles, Eye, ArrowRight, Plus, User, CheckCircle } from 'lucide-react'
import withAuth from '@/components/withAuth'

function TeacherDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState<Array<{ question: string; options: string[]; answer: string; explanation: string }>>([])
  const [questionType, setQuestionType] = useState('mcq')
  const [questionCount, setQuestionCount] = useState(5)
  const [aiTopic, setAiTopic] = useState('Genel')
  const [aiDifficulty, setAiDifficulty] = useState('Orta')
  const [autoPublish, setAutoPublish] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [myPdfs, setMyPdfs] = useState<Array<{ name: string; signedUrl?: string }>>([])
  const [loadingMyPdfs, setLoadingMyPdfs] = useState(false)
  const [pdfActionLoading, setPdfActionLoading] = useState<string | null>(null)
  const [stats, setStats] = useState({
    totalQuestions: 0,
    approvedQuestions: 0,
    totalStudents: 0,
    averageScore: 0
  })
  // Manuel soru ekleme formu durumları
  const [manualTitle, setManualTitle] = useState('')
  const [manualTopic, setManualTopic] = useState('Genel')
  const [manualDifficulty, setManualDifficulty] = useState('Orta')
  const [manualType, setManualType] = useState<'mcq' | 'open_ended'>('mcq')
  const [options, setOptions] = useState<string[]>(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState<number>(0)
  const [addingManual, setAddingManual] = useState(false)
  const [myDrafts, setMyDrafts] = useState<Array<{ id: string; question_text: string; topic: string; difficulty: string }>>([])
  const [loadingDrafts, setLoadingDrafts] = useState(false)

  const handleGenerateQuestions = async () => {
    if (!content.trim()) {
      alert('Lütfen içerik girin')
      return
    }

    if (!user) {
      alert('Lütfen giriş yapın')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: content, difficulty: aiDifficulty, count: questionCount }),
      })
      const data = await response.json()
      console.log('AI generate result:', data)
      if (!response.ok) {
        alert(data?.error || 'Soru üretimi başarısız')
      } else {
        setGenerated(Array.isArray(data) ? data : [])
        alert(`Toplam ${Array.isArray(data) ? data.length : 0} soru üretildi!`)
      }
    } catch (error) {
      console.error('Error generating questions:', error)
      alert('Soru oluşturulurken hata oluştu')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setContent(e.target?.result as string)
      }
      reader.readAsText(file)
    }
  }

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setPdfError('Lütfen PDF dosyası seçin')
      return
    }

    setPdfError(null)
    setUploadingPdf(true)
    setPdfUrl(null)

    try {
      const form = new FormData()
      form.append('file', file)
      form.append('userId', user?.uid || 'anon')

      const res = await fetch('/api/storage/upload', { method: 'POST', body: form })
      const json = await res.json()

      if (!res.ok) {
        setPdfError(json?.error || 'Yükleme sırasında hata oluştu')
      } else {
        setPdfUrl(json?.signedUrl || null)
      }
    } catch (err: any) {
      setPdfError(err?.message || 'Beklenmeyen bir hata oluştu')
    } finally {
      setUploadingPdf(false)
    }
  }

  useEffect(() => {
    if (!user) return

    const fetchTeacherStats = async () => {
      try {
        // Toplam soru sayısı
        const questionsSnapshot = await getDocs(collection(db, 'questions'))
        const totalQuestions = questionsSnapshot.size

        // Onaylı soru sayısı
        const approvedQuery = query(collection(db, 'questions'), where('status', '==', 'approved'))
        const approvedSnapshot = await getDocs(approvedQuery)
        const approvedQuestions = approvedSnapshot.size

        // Toplam öğrenci sayısı
        const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'))
        const studentsSnapshot = await getDocs(studentsQuery)
        const totalStudents = studentsSnapshot.size

        // Ortalama puan (tüm öğrencilerin ortalaması)
        let totalScore = 0
        let totalAnswers = 0
        
        for (const studentDoc of studentsSnapshot.docs) {
          const studentId = studentDoc.id
          const answersQuery = query(collection(db, 'student_answers'), where('student_id', '==', studentId))
          const answersSnapshot = await getDocs(answersQuery)
          
          const correctAnswers = answersSnapshot.docs.filter(doc => doc.data().is_correct).length
          totalScore += correctAnswers
          totalAnswers += answersSnapshot.size
        }

        const averageScore = totalAnswers > 0 ? Math.round((totalScore / totalAnswers) * 100) : 0

        setStats({
          totalQuestions,
          approvedQuestions,
          totalStudents,
          averageScore
        })
      } catch (error) {
        console.error('Öğretmen istatistikleri çekilirken hata:', error)
      }
    }

    fetchTeacherStats()
  }, [user])

  useEffect(() => {
    const fetchDrafts = async () => {
      if (!user?.uid) return
      setLoadingDrafts(true)
      try {
        const qy = query(collection(db, 'questions'), where('authorId', '==', user.uid), where('status', '==', 'draft'))
        const snap = await getDocs(qy)
        setMyDrafts(snap.docs.map(d => ({ id: d.id, question_text: d.data().question_text, topic: d.data().topic, difficulty: d.data().difficulty })))
      } catch (e) {
      } finally {
        setLoadingDrafts(false)
      }
    }
    fetchDrafts()
  }, [user?.uid])

  const approveDraft = async (id: string) => {
    await updateDoc(doc(db, 'questions', id), { status: 'approved' })
    setMyDrafts(myDrafts.filter(d => d.id !== id))
  }

  const fetchMyPdfs = async () => {
    if (!user?.uid) return
    setLoadingMyPdfs(true)
    try {
      const res = await fetch(`/api/storage/list?userId=${user.uid}`)
      const json = await res.json()
      if (res.ok) {
        setMyPdfs(json?.items || [])
      }
    } catch (e) {
      // ignore
    } finally {
      setLoadingMyPdfs(false)
    }
  }

  useEffect(() => {
    fetchMyPdfs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Global Header kullanılıyor; burada ekstra nav ve başlık kaldırıldı */}
      <div className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-white">İçerik ve Soru Üretimi</h2>
          <p className="text-slate-400 text-sm">Metin girin veya dosya yükleyin, AI ile taslak sorular oluşturun.</p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <select value={aiTopic} onChange={e => setAiTopic(e.target.value)} className="px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white">
              <option>Genel</option>
              <option>Matematik</option>
              <option>Tarih</option>
              <option>Coğrafya</option>
              <option>Fen</option>
            </select>
            <select value={aiDifficulty} onChange={e => setAiDifficulty(e.target.value)} className="px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white">
              <option>Kolay</option>
              <option>Orta</option>
              <option>Zor</option>
            </select>
            <label className="flex items-center gap-2 text-slate-300">
              <input type="checkbox" checked={autoPublish} onChange={e => setAutoPublish(e.target.checked)} />
              Otomatik yayınla
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* İçerik Girişi */}
          <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <FileText className="w-6 h-6 text-blue-400" />
              <h2 className="text-2xl font-semibold text-white">İçerik Yükle</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Metin İçeriği
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Ders içeriğinizi buraya yazın veya dosya yükleyin..."
                  className="w-full h-48 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition resize-none"
                />
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition">
                  <Upload className="w-4 h-4" />
                  Metin/Dosya Yükle (içerik olarak)
                  <input
                    type="file"
                    accept=".txt,.doc,.docx"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-slate-400 text-sm">veya yukarıya yazın</span>
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-slate-300 text-sm">PDF Yükleme (Supabase Storage)</p>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition">
                    <Upload className="w-4 h-4" />
                    PDF Yükle
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadingPdf && (
                    <span className="text-blue-400 text-sm">PDF yükleniyor...</span>
                  )}
                  {pdfError && (
                    <span className="text-red-400 text-sm">{pdfError}</span>
                  )}
                  {pdfUrl && (
                    <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="text-green-400 text-sm underline">
                      Yüklenen PDF&apos;i Gör
                    </a>
                  )}
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-slate-300 text-sm">Yüklediğim PDF&apos;ler</p>
                    <button onClick={fetchMyPdfs} className="text-blue-400 text-xs underline">Yenile</button>
                  </div>
                  {loadingMyPdfs ? (
                    <p className="text-slate-400 text-sm">Yükleniyor...</p>
                  ) : myPdfs.length === 0 ? (
                    <p className="text-slate-500 text-sm">Henüz PDF yüklemediniz.</p>
                  ) : (
                    <ul className="space-y-2">
                      {myPdfs.map((f) => (
                        <li key={f.name} className="flex items-center justify-between gap-3 text-slate-300 text-sm">
                          <div className="flex items-center gap-2">
                            <a
                              href={f.signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-blue-400"
                            >
                              {f.name}
                            </a>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-700 text-white"
                              disabled={!!pdfActionLoading}
                              onClick={async () => {
                                if (!user?.uid) return
                                setPdfActionLoading(`gen-${f.name}`)
                                try {
                                  // signedUrl'den dosyayı indir ve FormData içinde gönder
                                  const resp = await fetch(f.signedUrl as string)
                                  if (!resp.ok) {
                                    alert('PDF indirilemedi')
                                  } else {
                                    const blob = await resp.blob()
                                    const file = new File([blob], f.name, { type: 'application/pdf' })
                                    const form = new FormData()
                                    form.append('file', file)
                                    form.append('difficulty', aiDifficulty)
                                    form.append('count', String(questionCount))
                                    const res = await fetch('/api/ai/generate-from-pdf', {
                                      method: 'POST',
                                      body: form
                                    })
                                    const json = await res.json()
                                    if (!res.ok) {
                                      alert(json?.error || 'PDF’den soru üretilemedi')
                                    } else {
                                      console.log('PDF AI generate result:', json)
                                      setGenerated(Array.isArray(json) ? json : [])
                                      alert(`PDF’den ${Array.isArray(json) ? json.length : 0} soru üretildi!`)
                                    }
                                  }
                                } catch (e) {
                                  console.error(e)
                                  alert('PDF’den soru üretilemedi')
                                } finally {
                                  setPdfActionLoading(null)
                                }
                              }}
                            >
                              {pdfActionLoading === `gen-${f.name}` ? 'Üretiliyor...' : 'PDF’den AI Üret'}
                            </button>
                            <button
                              className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white"
                              disabled={!!pdfActionLoading}
                              onClick={async () => {
                                if (!user?.uid) return
                                setPdfActionLoading(`del-${f.name}`)
                                try {
                                  const res = await fetch('/api/storage/delete', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ path: `${user.uid}/${f.name}` })
                                  })
                                  const json = await res.json()
                                  if (!res.ok) {
                                    alert(json?.error || 'Silme başarısız')
                                  } else {
                                    setMyPdfs(prev => prev.filter(x => x.name !== f.name))
                                  }
                                } catch (e) {
                                  console.error(e)
                                  alert('Silme başarısız')
                                } finally {
                                  setPdfActionLoading(null)
                                }
                              }}
                            >
                              {pdfActionLoading === `del-${f.name}` ? 'Siliniyor...' : 'Sil'}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Soru Türü
                </label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                >
                  <option value="mcq">Çoktan Seçmeli</option>
                  <option value="true_false">Doğru/Yanlış</option>
                  <option value="short_answer">Kısa Cevap</option>
                  <option value="essay">Açık Uçlu</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Soru Adedi
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                />
              </div>
            </div>
          </div>

          {/* AI Soru Üretme */}
          <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="w-6 h-6 text-purple-400" />
              <h2 className="text-2xl font-semibold text-white">AI ile Soru Üretin</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4">
                <h3 className="text-white font-medium mb-2">AI Özellikleri</h3>
                <ul className="text-slate-400 text-sm space-y-1">
                  <li>• Otomatik soru oluşturma</li>
                  <li>• Farklı zorluk seviyeleri</li>
                  <li>• Açıklamalı çözümler</li>
                  <li>• Çoktan seçmeli, doğru/yanlış, açık uçlu</li>
                </ul>
              </div>

              <button
                onClick={handleGenerateQuestions}
                disabled={loading || !content.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-purple-600/50 disabled:to-blue-600/50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-lg transition duration-200 flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Üretiliyor...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    AI ile Soru Üret
                  </>
                )}
              </button>

              <p className="text-slate-500 text-xs text-center">
                AI, içeriğinize uygun kaliteli sorular oluşturacaktır
              </p>
              {generated.length > 0 && (
                <div className="mt-4 bg-slate-800/40 border border-slate-700 rounded-lg p-4 text-slate-200">
                  <p className="text-sm mb-2">Üretilen sorular (önizleme):</p>
                  <ul className="space-y-2 text-sm">
                    {generated.slice(0, 5).map((g: { question: string; options: string[] }, i: number) => (
                      <li key={i}>
                        <span className="font-medium">{g.question}</span>
                        {Array.isArray(g.options) && g.options.length > 0 && (
                          <span className="text-slate-400"> — {g.options.join(', ')}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Manuel Soru Ekleme */}
        <div className="mt-10 bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <Plus className="w-6 h-6 text-green-400" />
            <h2 className="text-2xl font-semibold text-white">Manuel Soru Ekle</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Soru Başlığı/Metni</label>
              <textarea
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Soru metnini yazın..."
                className="w-full h-28 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-green-500 focus:bg-slate-700 transition resize-none"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">Konu</label>
                <input
                  value={manualTopic}
                  onChange={(e) => setManualTopic(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-green-500"
                  placeholder="Örn. Matematik"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">Zorluk</label>
                <select
                  value={manualDifficulty}
                  onChange={(e) => setManualDifficulty(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                >
                  <option>Kolay</option>
                  <option>Orta</option>
                  <option>Zor</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-slate-200 mb-2">Soru Tipi</label>
            <select
              value={manualType}
              onChange={(e) => setManualType(e.target.value as 'mcq' | 'open_ended')}
              className="w-full max-w-xs px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-green-500"
            >
              <option value="mcq">Çoktan Seçmeli</option>
              <option value="open_ended">Açık Uçlu</option>
            </select>
          </div>

          {manualType === 'mcq' && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {options.map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-sm font-medium text-slate-200 mb-2">Seçenek {String.fromCharCode(65 + idx)}</label>
                  <input
                    value={opt}
                    onChange={(e) => {
                      const arr = [...options]
                      arr[idx] = e.target.value
                      setOptions(arr)
                    }}
                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-green-500"
                    placeholder={`Seçenek ${String.fromCharCode(65 + idx)}`}
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">Doğru Seçenek</label>
                <select
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(Number(e.target.value))}
                  className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-green-500"
                >
                  <option value={0}>A</option>
                  <option value={1}>B</option>
                  <option value={2}>C</option>
                  <option value={3}>D</option>
                </select>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={async () => {
                if (!user) {
                  alert('Lütfen giriş yapın')
                  return
                }
                if (!manualTitle.trim()) {
                  alert('Soru metni gerekli')
                  return
                }
                if (manualType === 'mcq' && options.some(o => !o.trim())) {
                  alert('Tüm seçenekleri doldurun')
                  return
                }
                setAddingManual(true)
                try {
                  await addDoc(collection(db, 'questions'), {
                    question_text: manualTitle,
                    question_type: manualType,
                    topic: manualTopic,
                    difficulty: manualDifficulty,
                    status: autoPublish ? 'approved' : 'draft',
                    authorId: user.uid,
                    options: manualType === 'mcq' ? options : [],
                    correct_index: manualType === 'mcq' ? correctIndex : null,
                    created_at: serverTimestamp()
                  })
                  setManualTitle('')
                  setManualTopic('Genel')
                  setManualDifficulty('Orta')
                  setManualType('mcq')
                  setOptions(['', '', '', ''])
                  setCorrectIndex(0)
                  alert('Soru taslak olarak eklendi!')
                } catch (err) {
                  console.error('Manuel soru ekleme hatası:', err)
                  alert('Soru eklenemedi')
                } finally {
                  setAddingManual(false)
                }
              }}
              className="bg-green-600 hover:bg-green-500 text-white px-5 py-2 rounded-lg transition disabled:opacity-50"
              disabled={addingManual}
            >
              {addingManual ? 'Ekleniyor...' : 'Soru Ekle'}
            </button>
            <p className="text-slate-400 text-sm">Durum: {autoPublish ? 'Onaylanmış' : 'Taslak'}</p>
          </div>
        </div>

        {/* Hızlı Erişim Kartları */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-800/30 backdrop-blur-xl rounded-xl border border-slate-700/50 p-6 hover:bg-slate-800/50 transition cursor-pointer"
               onClick={() => router.push('/dashboard/teacher/drafts')}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-yellow-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Taslaklar</h3>
            </div>
            <p className="text-slate-400 text-sm mb-4">
              AI tarafından oluşturulan taslak soruları inceleyin ve düzenleyin
            </p>
            <div className="flex items-center text-yellow-400 text-sm">
              <span>Görüntüle</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-xl rounded-xl border border-slate-700/50 p-6 hover:bg-slate-800/50 transition cursor-pointer" onClick={() => router.push('/dashboard/teacher/approved')}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Onaylanan</h3>
            </div>
            <p className="text-slate-400 text-sm mb-4">
              Onayladığınız soruları ve istatistiklerini görün
            </p>
            <div className="flex items-center text-green-400 text-sm">
              <span>Görüntüle</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>

          <div className="bg-slate-800/30 backdrop-blur-xl rounded-xl border border-slate-700/50 p-6 hover:bg-slate-800/50 transition cursor-pointer">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                <Plus className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Yeni Soru</h3>
            </div>
            <p className="text-slate-400 text-sm mb-4">
              Manuel olarak yeni bir soru oluşturun
            </p>
            <div className="flex items-center text-blue-400 text-sm">
              <span>Oluştur</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </div>
        </div>
        <div className="mt-8">
          <h3 className="text-xl font-semibold text-white mb-4">Taslaklarım</h3>
          <div className="bg-slate-800 rounded-lg p-4">
            {loadingDrafts ? (
              <p className="text-slate-400">Yükleniyor...</p>
            ) : myDrafts.length === 0 ? (
              <p className="text-slate-400">Taslak bulunmuyor</p>
            ) : (
              <div className="space-y-3">
                {myDrafts.map(d => (
                  <div key={d.id} className="flex items-center justify-between">
                    <div className="text-white">
                      <p className="font-medium">{d.question_text}</p>
                      <div className="text-xs text-slate-400">{d.topic} • {d.difficulty}</div>
                    </div>
                    <button onClick={() => approveDraft(d.id)} className="h-8 px-3 rounded bg-green-600 text-white text-sm">Onayla</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default withAuth(TeacherDashboard)
