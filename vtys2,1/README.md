# AI Destekli Öğrenci-Öğretmen Soru Üretim Platformu

Bu proje, Next.js, Firebase ve Tailwind CSS kullanılarak geliştirilmiş, yapay zeka destekli bir soru üretim ve paylaşım platformudur. Öğretmen panelinde Gemini (Google Generative AI) ile metinden ve PDF’den çoktan seçmeli soru üretimi desteklenir.

## Projenin Amacı

Öğretmenlerin kolayca sorular oluşturmasına, bu soruları öğrencilerle paylaşmasına ve öğrencilerin bu soruları çözerek kendilerini geliştirmelerine olanak tanıyan interaktif bir eğitim platformu oluşturmak.

## Teknolojiler

- **Framework**: Next.js
- **Kimlik Doğrulama**: Firebase Authentication
- **Veritabanı**: Firestore
- **Dosya Depolama**: Firebase Storage
- **Stil**: Tailwind CSS
- **Dil**: TypeScript

## Kurulum

Projeyi yerel makinenizde çalıştırmak için aşağıdaki adımları izleyin:

1. **Depoyu klonlayın:**
   ```bash
   git clone <depo_url>
   cd <proje_dizini>
   ```

2. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

3. **Firebase Yapılandırması:**
   - Firebase projenizi oluşturun.
   - Proje ayarlarından web uygulamanızın yapılandırma bilgilerini alın.
   - Proje kök dizininde `.env` adında bir dosya oluşturun ve aşağıdaki değişkenleri kendi Firebase yapılandırma bilgilerinizle doldurun:

     ```
     NEXT_PUBLIC_FIREBASE_API_KEY=...
     NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
     NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
     NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
     NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
     NEXT_PUBLIC_FIREBASE_APP_ID=...
     ```

4. **Geliştirme Sunucusunu Başlatın:**
   ```bash
   npm run dev
   ```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışacaktır.

## PDF’den Soru Üretimi

- API: `POST /api/ai/generate-from-pdf`
  - Body: `{ path?: string, signedUrl?: string, difficulty?: string, count?: number }`
  - Çalışma: PDF’i indirir, metni çıkarır (`pdf-parse`; başarısız olursa fallback `pdfjs-dist/build/pdf`), Gemini `gemini-1.5-flash` ile soru üretir.
- Öğretmen panelinde “PDF’den AI Üret” butonu bu API’yi çağırır ve sonuçları `generated` state’ine kaydeder.

## Ortam Değişkenleri

- `.env` içinde:
  - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `GEMINI_API_KEY`

## Geliştirme İpuçları

- Sunucu tarafı route eklediğinizde, paket kurduğunuzda veya `.env` değiştirdiğinizde dev sunucuyu yeniden başlatın:
  - Windows: `Ctrl+C` → `rmdir /s /q .next` → `npm run dev`
- Üretim testi: `npm run build` → `npm run start`
- Geliştirme sırasında görülen `net::ERR_ABORTED` prefetch/fast refresh logları genellikle kritik değildir.

## Sorun Giderme

- PDF görsel ağırlıklı (tarama) ise metin çıkarımı boş dönebilir; OCR fallback istenirse eklenebilir.
