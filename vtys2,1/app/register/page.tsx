'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'
import { tr } from '@/lib/i18n'
import { Mail, Lock, ArrowRight, Loader2, User, GraduationCap, UserCircle } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  const validateForm = () => {
    if (!email.trim()) {
      setError(tr.register.errors.emailRequired)
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(tr.register.errors.invalidEmail)
      return false
    }
    if (!password) {
      setError(tr.register.errors.passwordRequired)
      return false
    }
    if (password.length < 6) {
      setError(tr.register.errors.passwordTooShort)
      return false
    }
    if (password !== confirmPassword) {
      setError(tr.register.errors.passwordMismatch)
      return false
    }
    if (!fullName.trim()) {
      setError('Adınızı giriniz')
      return false
    }
    return true
  }

  const createUserInFirestore = async (user: any) => {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        fullName: fullName,
        role: role,
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true
      })
      return true
    } catch (error) {
      console.error('Firestore kullanıcı oluşturma hatası:', error)
      setError('Kullanıcı veritabanına eklenirken hata oluştu')
      return false
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!validateForm()) return

    setLoading(true)
    try {
      // Firebase Authentication ile kullanıcı oluştur
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      
      // Kullanıcı profilini güncelle (displayName)
      await updateProfile(userCredential.user, {
        displayName: fullName
      })
      
      // Firestore'da kullanıcı dokümanını oluştur
      const firestoreSuccess = await createUserInFirestore(userCredential.user)
      
      if (!firestoreSuccess) {
        throw new Error('Firestore kullanıcı oluşturulamadı')
      }
      
      // Email doğrulama gönder
      await sendEmailVerification(userCredential.user)
      
      // Başarılı kayıt sonrası mesaj göster
      setSuccessMessage('Kaydınız başarıyla oluşturuldu! Doğrulama e-postası gönderildi. Artık giriş yapabilirsiniz.')
      setLoading(false) // Yükleme durumunu sonlandır

    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        setError(tr.register.errors.emailInUse)
      } else if (error.code === 'auth/weak-password') {
        setError(tr.register.errors.weakPassword)
      } else if (error.code === 'auth/invalid-email') {
        setError(tr.register.errors.invalidEmail2)
      } else {
        setError(tr.register.errors.registrationFailed)
      }
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-8 shadow-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">{tr.register.title}</h1>
            <p className="text-slate-400">{tr.register.subtitle}</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-green-400 text-sm">{successMessage}</p>
            </div>
          )}

          {/* Rol Seçimi */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-200 mb-3">
              Hesap Türü
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  role === 'student'
                    ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                    : 'border-slate-600 bg-slate-700/50 text-slate-300 hover:border-slate-500'
                }`}
              >
                <GraduationCap className="w-5 h-5 mx-auto mb-1" />
                <div className="text-sm font-medium">Öğrenci</div>
              </button>
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`p-3 rounded-lg border-2 transition-all ${
                  role === 'teacher'
                    ? 'border-green-500 bg-green-500/20 text-green-300'
                    : 'border-slate-600 bg-slate-700/50 text-slate-300 hover:border-slate-500'
                }`}
              >
                <UserCircle className="w-5 h-5 mx-auto mb-1" />
                <div className="text-sm font-medium">Öğretmen</div>
              </button>
            </div>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                Adınız Soyadınız
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Adınız Soyadınız"
                  className="w-full pl-10 pr-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                {tr.common.email}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                {tr.common.password}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                {tr.common.confirmPassword}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition"
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {tr.common.loading}
                </>
              ) : (
                <>
                  {tr.register.createAccount}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-700">
            <p className="text-slate-400 text-center text-sm">
              {tr.register.haveAccount}{' '}
              <a href="/login" className="text-blue-400 hover:text-blue-300 transition">
                {tr.register.signIn}
              </a>
            </p>
          </div>
        </div>

        <p className="text-slate-500 text-xs text-center mt-6">
          {tr.register.terms}
        </p>
      </div>
    </div>
  )
}