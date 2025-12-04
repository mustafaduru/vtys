'use client'

import { useAuth } from '@/context/AuthContext'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { Home, User, BookOpen, Upload, LogOut, LogIn, UserPlus, GraduationCap, UserCircle } from 'lucide-react'

export default function Header() {
  const { user, userData, loading, isTeacher, isStudent } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/')
    } catch (error) {
      console.error('Çıkış yapılırken hata:', error)
    }
  }

  if (loading) {
    return (
      <nav className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700/50 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-slate-600 rounded animate-pulse"></div>
            <div className="w-32 h-6 bg-slate-600 rounded animate-pulse"></div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-20 h-8 bg-slate-600 rounded animate-pulse"></div>
            <div className="w-20 h-8 bg-slate-600 rounded animate-pulse"></div>
          </div>
        </div>
      </nav>
    )
  }

  return (
    <nav className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700/50 px-6 py-4 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Logo ve Ana Bağlantılar */}
        <div className="flex items-center space-x-8">
          <Link href="/" className="text-2xl font-bold text-white hover:text-blue-400 transition">
            AI Soru Platformu
          </Link>
          
          {user && userData && (
            <div className="flex items-center space-x-4">
              {/* Tek Panel Butonu - Rol bazlı yönlendirme */}
              {isTeacher ? (
                <Link
                  href="/dashboard/teacher"
                  className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
                >
                  <UserCircle className="w-4 h-4" />
                  <span>Öğretmen Paneli</span>
                </Link>
              ) : isStudent ? (
                <Link
                  href="/dashboard/student"
                  className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Öğrenci Paneli</span>
                </Link>
              ) : null}

              {/* Ortak Panel Linkleri */}
              {isTeacher && (
                <>
                  <Link
                    href="/dashboard/teacher/questions"
                    className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Sorularım</span>
                  </Link>
                  <Link
                    href="/dashboard/teacher/drafts"
                    className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Taslaklar</span>
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* Kullanıcı Menüsü */}
        <div className="flex items-center space-x-4">
          {user && userData ? (
            <>
              {/* Kullanıcı Bilgisi */}
              <div className="flex items-center space-x-3 text-slate-300">
                <div className="text-right">
                  <div className="text-sm font-medium text-white">{userData.fullName}</div>
                  <div className="text-xs text-slate-400">
                    {isTeacher ? 'Öğretmen' : isStudent ? 'Öğrenci' : 'Kullanıcı'}
                  </div>
                </div>
                <User className="w-5 h-5" />
              </div>

              {/* Profil ve Çıkış */}
              <Link
                href="/dashboard/profile"
                className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
              >
                <User className="w-4 h-4" />
                <span>Profil</span>
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-slate-300 hover:text-red-400 transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
              >
                <LogOut className="w-4 h-4" />
                <span>Çıkış</span>
              </button>
            </>
          ) : (
            /* Giriş Yapmamış Kullanıcı */
            <>
              <Link
                href="/login"
                className="flex items-center space-x-2 text-slate-300 hover:text-white transition px-3 py-2 rounded-lg hover:bg-slate-700/50"
              >
                <LogIn className="w-4 h-4" />
                <span>Giriş</span>
              </Link>
              
              <Link
                href="/register"
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>Kayıt Ol</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
