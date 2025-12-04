'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

interface UserData {
  uid: string
  email: string
  fullName: string
  role: 'student' | 'teacher' | 'admin'
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

interface AuthContextType {
  user: User | null
  userData: UserData | null
  loading: boolean
  isTeacher: boolean
  isStudent: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType>({ 
  user: null, 
  userData: null,
  loading: true,
  isTeacher: false,
  isStudent: false,
  isAdmin: false
})

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user)
      
      if (user) {
        // Kullanıcı giriş yaptıysa, Firestore'dan rol bilgisini al
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid))
          if (userDoc.exists()) {
            const data = userDoc.data() as UserData
            setUserData(data)
          }
        } catch (error) {
          console.error('Kullanıcı verisi alınırken hata:', error)
          setUserData(null)
        }
      } else {
        // Kullanıcı çıkış yaptıysa, verileri temizle
        setUserData(null)
      }
      
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const isTeacher = userData?.role === 'teacher'
  const isStudent = userData?.role === 'student'
  const isAdmin = userData?.role === 'admin'

  return (
    <AuthContext.Provider value={{ 
      user, 
      userData,
      loading,
      isTeacher,
      isStudent,
      isAdmin
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
