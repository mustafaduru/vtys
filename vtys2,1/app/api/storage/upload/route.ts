import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const userId = (formData.get('userId') as string) || 'anon'

    if (!file) {
      return NextResponse.json({ error: 'Dosya bulunamadı' }, { status: 400 })
    }

    const SUPABASE_URL = process.env.SUPABASE_URL as string
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
    const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET as string

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_BUCKET) {
      return NextResponse.json({ error: 'Supabase yapılandırması eksik' }, { status: 500 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const ext = (file.name.split('.').pop() || 'pdf').toLowerCase()
    const fileName = `${userId}-${Date.now()}.${ext}`
    const path = `${userId}/${fileName}`

    const { data, error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'application/pdf',
      })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Bucket özel (private) ise, imzalı URL oluştur
    const { data: signed, error: signedErr } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .createSignedUrl(path, 60 * 60) // 1 saat geçerli

    if (signedErr) {
      return NextResponse.json({ error: signedErr.message }, { status: 500 })
    }

    return NextResponse.json({ path, signedUrl: signed?.signedUrl, data })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

