import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { db } from '@/lib/firebase'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'

export async function POST(request: NextRequest) {
  const { text, count, type, save, authorId, topic, difficulty, publish } = await request.json()

  if (!text || !count || !type) {
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
  }

  // Not: Üretim isteğini serbest bırakıyoruz; kayıt yetkisini Firestore kuralları belirleyecek.

  const systemPrompt = `Sen, farklı öğrenci seviyeleri için eğitici ve düşündürücü sorular hazırlama konusunda uzman bir eğitim materyali geliştiricisisin.
Görevin: Sana sağlanan aşağıdaki metinden ${count} adet ${type} soru üretmektir.
Kurallar:
- Her soru için bir 'question_text', 'correct_answer' ve 'explanation' (neden doğru olduğunu açıklayan 1–2 cümle) üret.
- Çoktan seçmeliyse 4 seçenek üret (A, B, C, D) ve doğru cevabı belirt.
- Cevaplar doğrudan metinden kopya olmasın; anlam yorumlaması gerektirsin.
- Çıktıyı mutlaka aşağıdaki JSON formatında ver.

Çıktı formatı:
{
  "questions": [
    {
      "question_type": "mcq",
      "question_text": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correct_answer": "B",
      "explanation": "..."
    }
  ]
}`

  try {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY tanımlı değil' }, { status: 500 })
    }
    const openai = new OpenAI({ apiKey })
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0].message.content
    if (!content) {
      return NextResponse.json({ error: 'No content from OpenAI' }, { status: 500 })
    }
    const jsonResponse = JSON.parse(content)

    if (save) {
      const idxMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 }
      const createdIds: string[] = []
      for (const q of Array.isArray(jsonResponse.questions) ? jsonResponse.questions : []) {
        const opts: string[] = Array.isArray(q.options) ? q.options : []
        const correctIdx = typeof q.correct_answer === 'string' ? idxMap[q.correct_answer.trim()[0]] ?? 0 : 0
        const docRef = await addDoc(collection(db, 'questions'), {
          question_text: q.question_text,
          question_type: q.question_type || type,
          topic: q.topic || topic || 'Genel',
          difficulty: q.difficulty || difficulty || 'Orta',
          status: publish ? 'approved' : 'draft',
          authorId: authorId || 'anon',
          options: opts,
          correct_index: correctIdx,
          explanation: q.explanation || '',
          created_at: serverTimestamp(),
        })
        createdIds.push(docRef.id)
      }
      return NextResponse.json({ inserted: createdIds.length, ids: createdIds })
    }

    return NextResponse.json(jsonResponse.questions)
  } catch (error) {
    console.error('OpenAI API error:', error)
    return NextResponse.json({ error: 'Failed to generate questions from OpenAI' }, { status: 500 })
  }
}
