import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const q = query(collection(db, 'comments'), where('question_id', '==', params.id))
    const snap = await getDocs(q)
    const items = snap.docs.map(d => ({ 
      id: d.id, 
      ...d.data(),
      created_at: d.data().created_at?.toDate?.() || new Date()
    }))
    return NextResponse.json({ success: true, comments: items })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { userId, text } = await request.json()
    if (!userId || !text) {
      return NextResponse.json({ error: 'Eksik parametre' }, { status: 400 })
    }
    
    // Get user data for email
    const userDoc = await getDoc(doc(db, 'users', userId))
    const userData = userDoc.exists() ? userDoc.data() : null
    
    const ref = await addDoc(collection(db, 'comments'), {
      question_id: params.id,
      user_id: userId,
      user_email: userData?.email || 'anon@user.com',
      comment_text: text,
      created_at: serverTimestamp(),
    })
    return NextResponse.json({ success: true, id: ref.id })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

