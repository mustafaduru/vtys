import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: Request) {
  try {
    const { path } = await req.json()
    if (!path) {
      return NextResponse.json({ error: 'path gerekli' }, { status: 400 })
    }

    const SUPABASE_URL = process.env.SUPABASE_URL as string
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
    const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET as string

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_BUCKET) {
      return NextResponse.json({ error: 'Supabase yapılandırması eksik' }, { status: 500 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    const { error } = await supabase.storage.from(SUPABASE_BUCKET).remove([path])
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

