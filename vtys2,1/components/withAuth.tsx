'use client'

import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ComponentType } from 'react'

interface WithAuthOptions {
  requireRole?: 'student' | 'teacher'
  redirectTo?: string
}

const withAuth = <P extends object>(
  WrappedComponent: ComponentType<P>, 
  options: WithAuthOptions = {}
) => {
  const Wrapper = (props: P) => {
    const { user, userData, loading, isTeacher, isStudent } = useAuth()
    const router = useRouter()
    const { requireRole, redirectTo = '/login' } = options

    useEffect(() => {
      if (!loading) {
        if (!user) {
          // Kullanıcı giriş yapmamışsa
          router.push(redirectTo)
        } else if (requireRole && userData) {
          // Rol kontrolü gerekiyorsa
          if (requireRole === 'teacher' && !isTeacher) {
            router.push('/dashboard')
          } else if (requireRole === 'student' && !isStudent) {
            router.push('/dashboard')
          }
        }
      }
    }, [user, userData, loading, router, requireRole, isTeacher, isStudent, redirectTo])

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )
    }

    if (!user || !userData) {
      return null
    }

    // Rol kontrolü
    if (requireRole) {
      if (requireRole === 'teacher' && !isTeacher) {
        return null
      }
      if (requireRole === 'student' && !isStudent) {
        return null
      }
    }

    return <WrappedComponent {...props} />
  }

  return Wrapper
}

// Kolay kullanım için özel HOC'ler
export const withTeacherAuth = <P extends object>(WrappedComponent: ComponentType<P>) => {
  return withAuth(WrappedComponent, { requireRole: 'teacher' })
}

export const withStudentAuth = <P extends object>(WrappedComponent: ComponentType<P>) => {
  return withAuth(WrappedComponent, { requireRole: 'student' })
}

export default withAuth
