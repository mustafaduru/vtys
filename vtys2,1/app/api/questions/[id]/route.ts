import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { doc, updateDoc, deleteDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore'

// GET individual question with user interactions
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    // Get question data
    const questionDoc = await getDoc(doc(db, 'questions', params.id))
    if (!questionDoc.exists()) {
      return NextResponse.json({ error: 'Soru bulunamadı' }, { status: 404 })
    }

    const questionData = questionDoc.data()
    
    // Check if student can access this question
    if (questionData.status !== 'approved' && !userId) {
      return NextResponse.json({ error: 'Bu soruya erişim izniniz yok' }, { status: 403 })
    }

    // Get user interactions if userId is provided
    let userInteraction = null
    if (userId) {
      // Check if user answered this question
      const answerQuery = query(
        collection(db, 'student_answers'), 
        where('student_id', '==', userId), 
        where('question_id', '==', params.id)
      )
      const answerSnap = await getDocs(answerQuery)
      const userAnswer = answerSnap.docs[0]?.data()

      // Check if user liked this question
      const likeQuery = query(
        collection(db, 'likes'), 
        where('user_id', '==', userId), 
        where('question_id', '==', params.id)
      )
      const likeSnap = await getDocs(likeQuery)

      // Check if user favorited this question
      const favQuery = query(
        collection(db, 'favorites'), 
        where('user_id', '==', userId), 
        where('question_id', '==', params.id)
      )
      const favSnap = await getDocs(favQuery)

      userInteraction = {
        is_liked: !likeSnap.empty,
        is_favorited: !favSnap.empty,
        user_answer: userAnswer?.answer || '',
        is_correct: userAnswer?.is_correct || false
      }
    }

    return NextResponse.json({ 
      success: true, 
      question: {
        id: params.id,
        ...questionData,
        user_interaction: userInteraction
      }
    })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Soru getirilemedi' }, { status: 500 })
  }
}

// PUT to update a specific question
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const updateData = await request.json()
    await updateDoc(doc(db, 'questions', params.id), updateData)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Soru güncellenemedi' }, { status: 500 })
  }
}

// DELETE: Belirli bir soruyu sil
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await deleteDoc(doc(db, 'questions', params.id))
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Soru silinemedi' }, { status: 500 })
  }
}
