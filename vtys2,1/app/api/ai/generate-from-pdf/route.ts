import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

// Node.js runtime zorunlu (pdf işlemleri için)
export const runtime = 'nodejs';

export async function POST(req: Request) {
  console.log("🚀 PDF İşleme Başladı (Safe Mode)...");

  try {
    // 1. pdf-parse kütüphanesini güvenli şekilde yükle
    let pdfParse;
    try {
      pdfParse = require("pdf-parse");
    } catch (e) {
      console.error("❌ 'pdf-parse' kütüphanesi bulunamadı. Lütfen 'npm install pdf-parse' çalıştırın.");
      return NextResponse.json({ error: "Sunucu yapılandırma hatası: pdf-parse eksik." }, { status: 500 });
    }

    // 2. Form verisini al
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const difficulty = formData.get("difficulty") as string || "Orta";
    const count = formData.get("count") || 5;

    if (!file) {
      console.error("❌ Dosya yok!");
      return NextResponse.json({ error: "Dosya yüklenmedi." }, { status: 400 });
    }

    console.log(`📂 Dosya: ${file.name}, Tip: ${file.type}, Boyut: ${file.size}`);

    // 3. Dosyayı Buffer'a çevir
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 4. PDF Okuma
    let pdfText = "";
    try {
      const data = await pdfParse(buffer);
      pdfText = data.text;
    } catch (error) {
      console.error("❌ PDF Parse Hatası:", error);
      return NextResponse.json({ error: "PDF dosyası okunamadı. Bozuk veya şifreli olabilir." }, { status: 500 });
    }

    if (!pdfText || pdfText.trim().length < 50) {
      console.error("❌ PDF içeriği çok kısa veya boş.");
      return NextResponse.json({ error: "PDF içeriği okunamadı (Metin içermiyor olabilir)." }, { status: 400 });
    }

    console.log(`✅ PDF Okundu. Uzunluk: ${pdfText.length} karakter.`);

    // 5. Gemini AI Çağrısı
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      Sen bir soru hazırlama asistanısın. Aşağıdaki metni analiz et.
      Zorluk: ${difficulty}
      Soru Sayısı: ${count}
      
      Çıktı Formatı: SADECE geçerli bir JSON dizisi (array). Markdown yok.
      [
        {
          "question": "Soru metni",
          "options": ["A", "B", "C", "D"],
          "answer": "Doğru cevap",
          "explanation": "Açıklama"
        }
      ]

      METİN:
      ${pdfText.slice(0, 20000)}
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let textResponse = response.text();

    // Temizlik
    textResponse = textResponse.replace(/```json/g, "").replace(/```/g, "").trim();
    
    // JSON Parse Testi
    const questions = JSON.parse(textResponse);
    
    return NextResponse.json(questions);

  } catch (error: any) {
    console.error("💥 SUNUCU HATASI:", error);
    return NextResponse.json(
      { error: error.message || "Bilinmeyen sunucu hatası" }, 
      { status: 500 }
    );
  }
}