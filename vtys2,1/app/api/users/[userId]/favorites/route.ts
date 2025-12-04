import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore'

// GET: Kullanıcının favori sorularını getir
export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    // For now, allow any authenticated user to view their own favorites
    // You can add additional authentication checks here if needed

    // Get user's favorite questions
    const favQuery = query(
      collection(db, 'favorites'), 
      where('user_id', '==', params.userId)
    )
    const favSnap = await getDocs(favQuery)
    const favoriteIds = favSnap.docs.map(doc => doc.data().question_id)

    if (favoriteIds.length === 0) {
      return NextResponse.json({ success: true, questions: [] })
    }

    // Get question details for each favorite
    const questions = []
    for (const questionId of favoriteIds) {
      const questionDoc = await getDoc(doc(db, 'questions', questionId))
      if (questionDoc.exists() && questionDoc.data().status === 'approved') {
        questions.push({
          id: questionId,
          ...questionDoc.data(),
          user_interaction: {
            is_favorited: true,
            favorited_at: favSnap.docs.find(f => f.data().question_id === questionId)?.data().created_at
          }
        })
      }
    }

    return NextResponse.json({ success: true, questions })
  } catch (error) {
    console.error('Favoriler API hatası:', error)
    return NextResponse.json({ error: 'Beklenmeyen bir hata oluştu' }, { status: 500 })
  }
}

// POST: Favorilere ekle veya kaldır
export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    // For now, allow any authenticated user to manage their own favorites
    // You can add additional authentication checks here if needed

    const { questionId, action } = await request.json()

    if (!questionId || !action) {
      return NextResponse.json({ error: 'Soru ID ve aksiyon gerekli' }, { status: 400 })
    }

    if (!['add', 'remove'].includes(action)) {
      return NextResponse.json({ error: 'Geçersiz aksiyon' }, { status: 400 })
    }

    const favId = `${params.userId}_${questionId}`

    if (action === 'add') {
      // Add to favorites
      await setDoc(doc(db, 'favorites', favId), {
        user_id: params.userId,
        question_id: questionId,
        created_at: new Date()
      })
    } else {
      // Remove from favorites
      await deleteDoc(doc(db, 'favorites', favId))
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Favoriler API hatası:', error)
    return NextResponse.json({ error: 'Beklenmeyen bir hata oluştu' }, { status: 500 })
  }
}