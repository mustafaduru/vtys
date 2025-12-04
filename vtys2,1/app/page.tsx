'use client'

import { useRouter } from 'next/navigation'
import { tr } from '@/lib/i18n'
import { BookOpen, ArrowRight, Sparkles, CheckCircle, Clock, Shield } from 'lucide-react'

export default function Home() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Global Header layout.tsx içerisinden gelir; burada ekstra nav yok */}

      <main className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-20 mt-20">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
              {tr.home.title.split(' ')[0]}
            </span>{' '}
            {tr.home.title.split(' ').slice(1).join(' ')}
          </h1>
          <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto">
            {tr.home.subtitle}
          </p>

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => router.push('/register')}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition duration-200 flex items-center gap-2"
            >
              {tr.home.getStarted}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Özellikler Bölümü */}
        <section className="mb-20">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Öne Çıkan Özellikler</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
              <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">AI ile Akıllı Sorular</h3>
              <p className="text-slate-400 text-sm">İçeriğinize göre otomatik oluşturulan çoktan seçmeli, doğru/yanlış ve açık uçlu sorular.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
              <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">İlerleme ve Başarı Takibi</h3>
              <p className="text-slate-400 text-sm">Günlük performans grafikleri ve tamamlanan sorularla öğrenme yolculuğunu görün.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
              <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-yellow-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Hızlı ve Kolay Kullanım</h3>
              <p className="text-slate-400 text-sm">Dakikalar içinde kayıt olun, içeriği girin ve sorularınızı oluşturun.</p>
            </div>
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6 shadow-2xl">
              <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Güvenli Dosya Erişimi</h3>
              <p className="text-slate-400 text-sm">PDF’leriniz kullanıcıya özel olarak saklanır ve imzalı URL’lerle görüntülenir.</p>
            </div>
          </div>
        </section>

        {/* Nasıl Çalışır Bölümü */}
        <section className="mb-24">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Nasıl Çalışır?</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {step: 1, title: 'Kayıt Ol', desc: 'Hızlıca kayıt olun ve profilinizi oluşturun.'},
              {step: 2, title: 'İçeriği Girin', desc: 'Metin yazın veya PDF yükleyin.'},
              {step: 3, title: 'AI Soru Üretsin', desc: 'İçeriğinize uygun sorular otomatik oluşsun.'},
              {step: 4, title: 'İlerlemenizi İzleyin', desc: 'Grafikler ve istatistiklerle performansınızı görün.'},
            ].map((item) => (
              <div key={item.step} className="bg-slate-800/40 rounded-xl border border-slate-700 p-6">
                <div className="text-slate-400 text-sm mb-2">Adım {item.step}</div>
                <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* İkincil CTA */}
        <section className="text-center">
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-8">
            <h3 className="text-white text-2xl font-semibold mb-2">Hazır mısınız?</h3>
            <p className="text-slate-400 mb-6">Hemen başlayın ve AI ile öğrenme deneyiminizi güçlendirin.</p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push('/register')}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition duration-200 flex items-center gap-2"
              >
                Ücretsiz Başla
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => router.push('/login')}
                className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg transition duration-200"
              >
                Zaten hesabım var
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
