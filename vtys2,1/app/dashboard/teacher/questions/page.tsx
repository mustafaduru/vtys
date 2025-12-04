"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import withAuth from "@/components/withAuth"
import { db } from "@/lib/firebase"
import { collection, query, where, getDocs, updateDoc, doc, deleteDoc } from "firebase/firestore"

function TeacherQuestionsPage() {
  const { user } = useAuth()
  const [drafts, setDrafts] = useState<Array<any>>([])
  const [approved, setApproved] = useState<Array<any>>([])
  const [loading, setLoading] = useState(false)

  const fetchData = async () => {
    if (!user?.uid) return
    setLoading(true)
    try {
      const dQuery = query(collection(db, "questions"), where("authorId", "==", user.uid), where("status", "==", "draft"))
      const aQuery = query(collection(db, "questions"), where("authorId", "==", user.uid), where("status", "==", "approved"))
      const dSnap = await getDocs(dQuery)
      const aSnap = await getDocs(aQuery)
      setDrafts(dSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setApproved(aSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [user?.uid])

  const approve = async (id: string) => { await updateDoc(doc(db, "questions", id), { status: "approved" }); fetchData() }
  const remove = async (id: string) => { await deleteDoc(doc(db, "questions", id)); fetchData() }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <h1 className="text-2xl font-semibold mb-4">Sorularım</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 rounded-lg p-4">
          <h2 className="text-xl mb-3">Taslaklar</h2>
          {loading ? <p>Yükleniyor...</p> : drafts.length === 0 ? <p>Taslak yok</p> : (
            <div className="space-y-3">
              {drafts.map(d => (
                <div key={d.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{d.question_text}</p>
                    <div className="text-xs text-slate-400">{d.topic} • {d.difficulty}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => approve(d.id)} className="h-8 px-3 rounded bg-green-600 text-white text-sm">Onayla</button>
                    <button onClick={() => remove(d.id)} className="h-8 px-3 rounded bg-red-600 text-white text-sm">Sil</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-slate-800 rounded-lg p-4">
          <h2 className="text-xl mb-3">Onaylanmış</h2>
          {loading ? <p>Yükleniyor...</p> : approved.length === 0 ? <p>Onaylanmış soru yok</p> : (
            <div className="space-y-3">
              {approved.map(d => (
                <div key={d.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{d.question_text}</p>
                    <div className="text-xs text-slate-400">{d.topic} • {d.difficulty}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => remove(d.id)} className="h-8 px-3 rounded bg-red-600 text-white text-sm">Sil</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default withAuth(TeacherQuestionsPage, { requireRole: 'teacher' })

