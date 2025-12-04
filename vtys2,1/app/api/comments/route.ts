import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/firebase'
import { 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc, 
  collection, 
  addDoc, 
  serverTimestamp, 
  query, 
  where, 
  getDocs, 
  orderBy,
  updateDoc,
  increment 
} from 'firebase/firestore'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const questionId = searchParams.get('questionId')
    const sortBy = searchParams.get('sortBy') || 'newest' // newest, oldest, popular
    
    if (!questionId) {
      return NextResponse.json({ error: 'Soru ID gerekli' }, { status: 400 })
    }
    
    let commentsQuery = query(
      collection(db, 'comments'), 
      where('question_id', '==', questionId)
    )
    
    // Apply sorting
    switch (sortBy) {
      case 'oldest':
        commentsQuery = query(commentsQuery, orderBy('created_at', 'asc'))
        break
      case 'popular':
        commentsQuery = query(commentsQuery, orderBy('like_count', 'desc'))
        break
      case 'newest':
      default:
        commentsQuery = query(commentsQuery, orderBy('created_at', 'desc'))
        break
    }
    
    const commentsSnapshot = await getDocs(commentsQuery)
    const comments = commentsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString()
    }))
    
    return NextResponse.json({ comments, questionId, sortBy })
  } catch (error) {
    console.error('Get comments error:', error)
    return NextResponse.json({ error: 'Yorumlar alınamadı' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, questionId, text } = await request.json()
    
    if (!userId || !questionId || !text) {
      return NextResponse.json({ error: 'Eksik parametreler' }, { status: 400 })
    }
    
    if (text.trim().length < 1) {
      return NextResponse.json({ error: 'Yorum metni boş olamaz' }, { status: 400 })
    }
    
    if (text.length > 1000) {
      return NextResponse.json({ error: 'Yorum 1000 karakterden uzun olamaz' }, { status: 400 })
    }
    
    // Check if question exists and is approved
    const questionDoc = await getDoc(doc(db, 'questions', questionId))
    if (!questionDoc.exists() || questionDoc.data().status !== 'approved') {
      return NextResponse.json({ error: 'Geçersiz soru' }, { status: 400 })
    }
    
    // Create comment
    const commentData = {
      user_id: userId,
      question_id: questionId,
      text: text.trim(),
      like_count: 0,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    }
    
    const commentRef = await addDoc(collection(db, 'comments'), commentData)
    
    // Update question comment count
    await updateDoc(doc(db, 'questions', questionId), {
      comment_count: increment(1)
    })
    
    return NextResponse.json({ 
      success: true, 
      commentId: commentRef.id,
      comment: {
        id: commentRef.id,
        ...commentData,
        created_at: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Create comment error:', error)
    return NextResponse.json({ error: 'Yorum oluşturulamadı' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { commentId, userId, text } = await request.json()
    
    if (!commentId || !userId || !text) {
      return NextResponse.json({ error: 'Eksik parametreler' }, { status: 400 })
    }
    
    // Get comment to verify ownership
    const commentDoc = await getDoc(doc(db, 'comments', commentId))
    if (!commentDoc.exists()) {
      return NextResponse.json({ error: 'Yorum bulunamadı' }, { status: 404 })
    }
    
    const commentData = commentDoc.data()
    if (commentData.user_id !== userId) {
      return NextResponse.json({ error: 'Bu yorumu düzenleme yetkiniz yok' }, { status: 403 })
    }
    
    if (text.trim().length < 1) {
      return NextResponse.json({ error: 'Yorum metni boş olamaz' }, { status: 400 })
    }
    
    if (text.length > 1000) {
      return NextResponse.json({ error: 'Yorum 1000 karakterden uzun olamaz' }, { status: 400 })
    }
    
    // Update comment
    await updateDoc(doc(db, 'comments', commentId), {
      text: text.trim(),
      updated_at: serverTimestamp()
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Update comment error:', error)
    return NextResponse.json({ error: 'Yorum güncellenemedi' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { commentId, userId } = await request.json()
    
    if (!commentId || !userId) {
      return NextResponse.json({ error: 'Eksik parametreler' }, { status: 400 })
    }
    
    // Get comment to verify ownership
    const commentDoc = await getDoc(doc(db, 'comments', commentId))
    if (!commentDoc.exists()) {
      return NextResponse.json({ error: 'Yorum bulunamadı' }, { status: 404 })
    }
    
    const commentData = commentDoc.data()
    if (commentData.user_id !== userId) {
      return NextResponse.json({ error: 'Bu yorumu silme yetkiniz yok' }, { status: 403 })
    }
    
    // Delete comment
    await deleteDoc(doc(db, 'comments', commentId))
    
    // Update question comment count
    await updateDoc(doc(db, 'questions', commentData.question_id), {
      comment_count: increment(-1)
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete comment error:', error)
    return NextResponse.json({ error: 'Yorum silinemedi' }, { status: 500 })
  }
}