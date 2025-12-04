import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || ''
    let path: string | undefined
    let signedUrl: string | undefined
    let buffer: Buffer | undefined
    if (contentType.includes('multipart/form-data')) {
      const fd = await (req as any).formData()
      const file = fd.get('file') as File | null
      console.log('Extract FormData:', {
        hasFile: !!file,
        name: file?.name,
        type: file?.type,
        size: (file as any)?.size,
      })
      if (file) {
        const ab = await file.arrayBuffer()
        buffer = Buffer.from(ab)
        console.log('Extract buffer length:', buffer.length)
        if (!buffer || buffer.length === 0) {
          return NextResponse.json({ error: 'PDF dosyası boş veya okunamadı' }, { status: 400 })
        }
      }
    } else {
      const body = await req.json()
      path = body.path
      signedUrl = body.signedUrl
    }
    if (!buffer && !path && !signedUrl) {
      return NextResponse.json({ error: 'path/signedUrl veya dosya gerekli' }, { status: 400 })
    }

    let url = signedUrl as string | undefined
    if (path) {
      const SUPABASE_URL = process.env.SUPABASE_URL as string
      const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
      const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET as string
      if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_BUCKET) {
        return NextResponse.json({ error: 'Supabase yapılandırması eksik' }, { status: 500 })
      }
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
      const { data, error } = await supabase.storage.from(SUPABASE_BUCKET).download(path as string)
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      const ab = await (data as Blob).arrayBuffer()
      buffer = Buffer.from(ab)
    }
    if (!buffer && !url) {
      const SUPABASE_URL = process.env.SUPABASE_URL as string
      const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string
      const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET as string
      if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SUPABASE_BUCKET) {
        return NextResponse.json({ error: 'Supabase yapılandırması eksik' }, { status: 500 })
      }
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
      const { data: signed, error } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .createSignedUrl(path as string, 60 * 10)
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
      url = signed?.signedUrl
    }

    if (!buffer && !url) {
      return NextResponse.json({ error: 'İmzalı URL üretilemedi' }, { status: 500 })
    }

    if (!buffer && url) {
      const resp = await fetch(url as string)
      if (!resp.ok) {
        return NextResponse.json({ error: `PDF indirilemedi: ${resp.status} ${resp.statusText}` }, { status: 500 })
      }
      const ab = await resp.arrayBuffer()
      buffer = Buffer.from(ab)
    }
    let text = ''
    try {
      const mod: any = await import('pdf-parse')
      const parse: any = (mod && mod.default) ? mod.default : mod
      const parsed = await parse(buffer as Buffer)
      text = String(parsed?.text || '').trim()
    } catch (e) {
      // pdf-parse başarısız ise pdfjs-dist ile fallback
      try {
        const pdfjs: any = await import('pdfjs-dist/build/pdf')
        const task = (pdfjs as any).getDocument({ data: new Uint8Array(buffer as Buffer) })
        const doc = await task.promise
        let acc = ''
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p)
          const content = await page.getTextContent()
          acc += content.items.map((i: any) => i.str).join(' ') + '\n'
        }
        text = acc.trim()
      } catch (fallbackErr) {
        return NextResponse.json({ error: (fallbackErr as any)?.message || 'PDF metni çıkarılamadı' }, { status: 500 })
      }
    }
    if (!text) {
      return NextResponse.json({ error: 'PDF metni çıkarılamadı' }, { status: 500 })
    }
    return NextResponse.json({ text })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Beklenmeyen hata' }, { status: 500 })
  }
}
