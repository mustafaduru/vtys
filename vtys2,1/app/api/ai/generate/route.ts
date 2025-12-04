'use server'

import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

type GenerateBody = {
  text: string
  difficulty?: string
  count?: number
}

const ensureArrayJson = (raw: string) => {
  let s = raw.trim()
  if (s.startsWith('```')) {
    s = s.replace(/^```json\s*/i, '').replace(/^```\s*/i, '')
    s = s.replace(/```\s*$/i, '')
  }
  try {
    const parsed = JSON.parse(s)
    return parsed
  } catch {}
  const start = s.indexOf('[')
  const end = s.lastIndexOf(']')
  if (start !== -1 && end !== -1 && end > start) {
    const sub = s.substring(start, end + 1)
    const parsed = JSON.parse(sub)
    return parsed
  }
  throw new Error('Model JSON çıktısı çözümlenemedi')
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as GenerateBody
    const { text, difficulty = 'Orta', count = 5 } = body

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'text gerekli' }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY tanımlı değil' }, { status: 500 })
    }

    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

    const prompt = `Aşağıdaki ders içeriğine göre ${count} adet çoktan seçmeli soru üret.
Zorluk: ${difficulty}.
Her soru için tam olarak şu JSON şemasını kullan ve SADECE JSON döndür:
[
  { "question": "...", "options": ["A", "B", "C", "D"], "answer": "...", "explanation": "..." }
]
Kodu blokları, açıklama cümleleri, metin veya markdown ekleme. Sadece geçerli JSON.`

    const res = await model.generateContent(`${prompt}\n\nİçerik:\n${text}`)
    const raw = res.response.text()
    const json = ensureArrayJson(raw)

    if (!Array.isArray(json)) {
      return NextResponse.json({ error: 'JSON dizi formatında değil' }, { status: 500 })
    }

    const items = json.map((it: any) => ({
      question: String(it?.question ?? ''),
      options: Array.isArray(it?.options) ? it.options.map((o: any) => String(o)) : [],
      answer: String(it?.answer ?? ''),
      explanation: String(it?.explanation ?? '')
    }))

    return NextResponse.json(items, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Beklenmeyen hata' }, { status: 500 })
  }
}

