import { NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { collection, addDoc, query as fsQuery, where, getDocs, serverTimestamp } from 'firebase/firestore'

// GET all questions (with status filter)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  try {
    const base = collection(db, 'questions')
    const q = status ? fsQuery(base, where('status', '==', status)) : fsQuery(base)
    const snap = await getDocs(q)
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    return NextResponse.json(items)
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Soru listesi alınamadı' }, { status: 500 })
  }
}

// POST a new question (as draft)
export async function POST(request: Request) {
  try {
    const question = await request.json()
    const ref = await addDoc(collection(db, 'questions'), {
      ...question,
      status: question.status || 'draft',
      created_at: serverTimestamp(),
    })
    return NextResponse.json({ id: ref.id })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Soru oluşturulamadı' }, { status: 500 })
  }
}
