"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import withAuth from "@/components/withAuth"
import { db } from "@/lib/firebase"
import { collection, query, where, getDocs, deleteDoc, doc } from "firebase/firestore"
import { Filter, Search, Trash2 } from "lucide-react"

function TeacherApproved() {
  const { user } = useAuth()
  const [questions, setQuestions] = useState<Array<any>>([])
  const [filtered, setFiltered] = useState<Array<any>>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  const fetchQuestions = async () => {
    if (!user?.uid) {
      setLoading(false)
      return
    }
    
    setLoading(true)
    try {
      const qy = query(collection(db, "questions"), where("authorId", "==", user.uid), where("status", "==", "approved"))
      const snap = await getDocs(qy)
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setQuestions(items)
      setFiltered(items)
    } catch (error) {
      console.error('Error fetching approved questions:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchQuestions() }, [user?.uid])
  useEffect(() => {
    const s = search.trim().toLowerCase()
    setFiltered(s ? questions.filter(q => (q.question_text || "").toLowerCase().includes(s) || (q.topic || "").toLowerCase().includes(s)) : questions)
  }, [search, questions])

  const remove = async (id: string) => { await deleteDoc(doc(db, "questions", id)); fetchQuestions() }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">Yükleniyor...</div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <h1 className="text-2xl font-semibold mb-4">Onaylanmış Sorular</h1>
      <div className="bg-slate-800 rounded-lg p-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Soru ara..." className="w-full pl-10 pr-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500" />
        </div>
      </div>
      <div className="bg-slate-800 rounded-lg p-4">
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <Filter className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">Kriterlere uygun soru bulunamadı</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(d => (
              <div key={d.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{d.question_text}</p>
                  <div className="text-xs text-slate-400">{d.topic} • {d.difficulty}</div>
                </div>
                <button onClick={() => remove(d.id)} className="h-8 px-3 rounded bg-red-600 text-white text-sm flex items-center gap-2"><Trash2 className="w-4 h-4" />Sil</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default withAuth(TeacherApproved, { requireRole: 'teacher' })

