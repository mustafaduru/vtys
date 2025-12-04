import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { doc, setDoc, deleteDoc, getDoc, collection, addDoc, serverTimestamp, query, where, getDocs, updateDoc, increment, getCountFromServer } from 'firebase/firestore'

export async function POST(request: NextRequest) {
  try {
    const { action, userId, questionId, answer, isCorrect } = await request.json()
    console.log('Interaction API called:', { action, userId, questionId })
    
    if (!action || !userId || !questionId) {
      console.error('Missing parameters:', { action, userId, questionId })
      return NextResponse.json({ error: 'Eksik parametre' }, { status: 400 })
    }

    if (action === 'favorite') {
      try {
        const id = `${userId}_${questionId}`
        await setDoc(doc(db, 'favorites', id), { user_id: userId, question_id: questionId, created_at: serverTimestamp() })
        console.log('Favorite added successfully')
        return NextResponse.json({ ok: true })
      } catch (error) {
        console.error('Favorite error:', error)
        return NextResponse.json({ error: 'Favori eklenemedi' }, { status: 500 })
      }
    }

    if (action === 'unfavorite') {
      try {
        const id = `${userId}_${questionId}`
        await deleteDoc(doc(db, 'favorites', id))
        console.log('Favorite removed successfully')
        return NextResponse.json({ ok: true })
      } catch (error) {
        console.error('Unfavorite error:', error)
        return NextResponse.json({ error: 'Favori kaldırılamadı' }, { status: 500 })
      }
    }

    if (action === 'like') {
      try {
        const id = `${userId}_${questionId}`
        
        // Check if like already exists
        const likeDoc = await getDoc(doc(db, 'likes', id))
        if (likeDoc.exists()) {
          return NextResponse.json({ error: 'Zaten beğenilmiş' }, { status: 400 })
        }
        
        // Add like
        await setDoc(doc(db, 'likes', id), { 
          user_id: userId, 
          question_id: questionId, 
          created_at: serverTimestamp() 
        })
        
        // Increment like count in question
        await updateDoc(doc(db, 'questions', questionId), {
          like_count: increment(1)
        })
        
        console.log('Like added successfully')
        return NextResponse.json({ ok: true, liked: true })
      } catch (error) {
        console.error('Like error:', error)
        return NextResponse.json({ error: 'Beğeni eklenemedi' }, { status: 500 })
      }
    }

    if (action === 'unlike') {
      try {
        const id = `${userId}_${questionId}`
        
        // Check if like exists
        const likeDoc = await getDoc(doc(db, 'likes', id))
        if (!likeDoc.exists()) {
          return NextResponse.json({ error: 'Beğeni bulunamadı' }, { status: 400 })
        }
        
        // Remove like
        await deleteDoc(doc(db, 'likes', id))
        
        // Decrement like count in question
        await updateDoc(doc(db, 'questions', questionId), {
          like_count: increment(-1)
        })
        
        console.log('Like removed successfully')
        return NextResponse.json({ ok: true, liked: false })
      } catch (error) {
        console.error('Unlike error:', error)
        return NextResponse.json({ error: 'Beğeni kaldırılamadı' }, { status: 500 })
      }
    }

    if (action === 'answer') {
      if (typeof answer === 'undefined' || typeof isCorrect === 'undefined') {
        console.error('Answer data missing:', { answer, isCorrect })
        return NextResponse.json({ error: 'Cevap bilgisi eksik' }, { status: 400 })
      }
      try {
        const id = `${userId}_${questionId}`
        await setDoc(doc(db, 'student_answers', id), {
          student_id: userId,
          question_id: questionId,
          answer,
          is_correct: !!isCorrect,
          created_at: serverTimestamp(),
        })
        console.log('Answer submitted successfully')
        return NextResponse.json({ ok: true })
      } catch (error) {
        console.error('Answer error:', error)
        return NextResponse.json({ error: 'Cevap gönderilemedi' }, { status: 500 })
      }
    }

    console.error('Invalid action:', action)
    return NextResponse.json({ error: 'Geçersiz eylem' }, { status: 400 })
  } catch (e: any) {
    console.error('Interaction API error:', e)
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const questionId = searchParams.get('questionId')
    const userId = searchParams.get('userId')
    
    if (!questionId) {
      return NextResponse.json({ error: 'Soru ID gerekli' }, { status: 400 })
    }
    
    // Get total like count
    const likesQuery = query(collection(db, 'likes'), where('question_id', '==', questionId))
    const likesSnapshot = await getCountFromServer(likesQuery)
    const likeCount = likesSnapshot.data().count
    
    // Check if current user liked the question
    let userLiked = false
    if (userId) {
      const userLikeDoc = await getDoc(doc(db, 'likes', `${userId}_${questionId}`))
      userLiked = userLikeDoc.exists()
    }
    
    return NextResponse.json({ 
      likeCount, 
      userLiked,
      questionId 
    })
  } catch (error) {
    console.error('Get interaction data error:', error)
    return NextResponse.json({ error: 'Veri alınamadı' }, { status: 500 })
  }
}

