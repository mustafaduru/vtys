'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { onAuthStateChanged, sendEmailVerification, User } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { tr } from '@/lib/i18n'
import { Mail, ArrowRight, Loader2, CheckCircle } from 'lucide-react'

export default function VerifyEmailPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [verified, setVerified] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        await currentUser.reload() // Get latest user data
        if (currentUser.emailVerified) {
          setVerified(true)
          setTimeout(() => router.push('/login'), 2000)
        } else {
          setLoading(false)
        }
      } else {
        router.push('/register')
      }
    })

    return () => unsubscribe()
  }, [router])

  const handleResendEmail = async () => {
    if (!user) return
    
    setResending(true)
    setResendSuccess(false)
    setError(null)
    try {
      await sendEmailVerification(user)
      setResendSuccess(true)
      setTimeout(() => setResendSuccess(false), 3000)
    } catch (err: any) {
      console.error('Error resending verification email:', err)
      setError(tr.verifyEmail.resendError)
    } finally {
      setResending(false)
    }
  }

  const checkVerificationStatus = async () => {
    if (!user) return
    setLoading(true)
    await user.reload()
    if (user.emailVerified) {
      setVerified(true)
      setTimeout(() => router.push('/login'), 2000)
    } else {
      setError(tr.verifyEmail.notVerifiedYet)
      setTimeout(() => setError(null), 3000)
    }
    setLoading(false)
  }

  if (loading && !verified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="ml-4 text-lg">{tr.verifyEmail.checkingStatus}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-8 shadow-2xl">
          {!verified ? (
            <>
              <div className="mb-8 flex justify-center">
                <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center">
                  <Mail className="w-8 h-8 text-blue-400" />
                </div>
              </div>

              <h1 className="text-3xl font-bold text-white mb-2 text-center">
                {tr.verifyEmail.title}
              </h1>
              <p className="text-slate-400 text-center mb-2">
                {tr.verifyEmail.subtitle}
              </p>
              <p className="text-slate-300 text-sm text-center mb-8 font-semibold">
                {user?.email}
              </p>

              <div className="bg-slate-700/30 border border-slate-600/50 rounded-lg p-4 mb-6">
                <p className="text-slate-300 text-sm text-center">
                  <span className="font-semibold">{tr.verifyEmail.didntReceive}</span>
                  <br />
                  {tr.verifyEmail.didntReceiveDesc}
                </p>
              </div>

              <button
                onClick={checkVerificationStatus}
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition duration-200 flex items-center justify-center gap-2 mb-4"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {tr.verifyEmail.checking}
                  </>
                ) : (
                  <>
                    {tr.verifyEmail.iVerified}
                    <CheckCircle className="w-5 h-5" />
                  </>
                )}
              </button>

              <button
                onClick={handleResendEmail}
                disabled={resending}
                className="w-full bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700/50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition duration-200 flex items-center justify-center gap-2"
              >
                {resending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {tr.verifyEmail.resending}
                  </>
                ) : (
                  <>
                    {tr.verifyEmail.resendEmail}
                    <Mail className="w-5 h-5" />
                  </>
                )}
              </button>
              
              {resendSuccess && (
                <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <p className="text-green-400 text-sm text-center">{tr.verifyEmail.resendSuccess}</p>
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 text-sm text-center">{error}</p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="mb-8 flex justify-center">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
              </div>

              <h1 className="text-3xl font-bold text-white mb-2 text-center">
                {tr.verifyEmail.verifiedTitle}
              </h1>
              <p className="text-slate-400 text-center mb-8">
                {tr.verifyEmail.verifiedSubtitle}
              </p>

              <div className="flex justify-center">
                 <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
              </div>
            </>
          )}
        </div>

        <p className="text-slate-500 text-xs text-center mt-6">
          {tr.verifyEmail.terms}
        </p>
      </div>
    </div>
  )
}
