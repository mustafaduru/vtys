import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || 'anon'

    const SUPABASE_URL = process.env.SUPABASE_URL as string
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
    const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET as string

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_BUCKET) {
      return NextResponse.json({ error: 'Supabase yapılandırması eksik' }, { status: 500 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const { data: files, error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .list(userId, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const items = [] as Array<{ name: string; path: string; signedUrl?: string }>
    for (const f of files || []) {
      const path = `${userId}/${f.name}`
      const { data: signed } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .createSignedUrl(path, 60 * 60)
      items.push({ name: f.name, path, signedUrl: signed?.signedUrl })
    }

    return NextResponse.json({ items })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Bilinmeyen hata' }, { status: 500 })
  }
}

