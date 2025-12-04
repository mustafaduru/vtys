'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { db } from '@/lib/firebase'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { User, Mail, Calendar, Award, Settings, Save, ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function Profile() {
  const { user } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [formData, setFormData] = useState({ fullName: '', bio: '', school: '', grade: '' })

  useEffect(() => {
    if (!user) return

    const fetchProfile = async () => {
      setLoading(true)
      try {
        const userDocRef = doc(db, 'users', user.uid)
        const userDoc = await getDoc(userDocRef)

        if (userDoc.exists()) {
          const userData = userDoc.data()
          const profileData = {
            fullName: userData.fullName || 'İsim Eklenmemiş',
            email: userData.email || '',
            role: userData.role || 'N/A',
            joinDate: userData.createdAt?.toDate().toLocaleDateString() || 'N/A',
            bio: userData.bio || '',
            school: userData.school || '',
            grade: userData.grade || '',
          }
          setProfile(profileData)
          setFormData({ fullName: profileData.fullName, bio: profileData.bio, school: profileData.school, grade: profileData.grade })
        }
      } catch (error) {
        console.error('Profil verileri alınırken hata oluştu:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    try {
      const userDocRef = doc(db, 'users', user.uid)
      await updateDoc(userDocRef, {
        fullName: formData.fullName,
        bio: formData.bio,
        school: formData.school,
        grade: formData.grade,
        updatedAt: new Date(),
      })

      setProfile((prev: any) => (prev ? { ...prev, fullName: formData.fullName, bio: formData.bio, school: formData.school, grade: formData.grade } : null))
      setEditing(false)
    } catch (error) {
      console.error('Profil güncellenirken hata oluştu:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Yükleniyor...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white text-lg">Profil bulunamadı.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-slate-800 rounded-lg shadow-xl p-8">
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-slate-300 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Geri</span>
            </button>
            <h1 className="text-3xl font-bold text-white">Profil</h1>
            <button
              onClick={() => setEditing(!editing)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              {editing ? 'İptal' : 'Düzenle'}
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-1 text-center">
              <h2 className="text-2xl font-semibold text-white mb-2">{profile.fullName}</h2>
              <p className="text-slate-400 capitalize text-lg">{profile.role}</p>
            </div>

            <div className="md:col-span-2">
              {editing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Tam Ad
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Okul</label>
                    <input
                      type="text"
                      value={formData.school}
                      onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Sınıf/Derece</label>
                    <input
                      type="text"
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Biyografi
                  </label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Kaydet
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                  <InfoRow icon={User} label="Ad" value={profile.fullName} />
                  <InfoRow icon={Mail} label="E-posta" value={profile.email} />
                  <InfoRow icon={Calendar} label="Katılma Tarihi" value={profile.joinDate} />
                  <InfoRow icon={Award} label="Rol" value={profile.role} isCapitalized />
                  {profile.school && <InfoRow icon={Award} label="Okul" value={profile.school} />}
                  {profile.grade && <InfoRow icon={Award} label="Sınıf/Derece" value={profile.grade} />}
                  {profile.bio && (
                    <div>
                      <p className="text-sm text-slate-400 mb-2">Biyografi</p>
                      <p className="text-white whitespace-pre-wrap">{profile.bio}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const InfoRow = ({ icon: Icon, label, value, isCapitalized = false }: any) => (
  <div className="flex items-center gap-4">
    <Icon className="w-6 h-6 text-slate-400" />
    <div>
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`text-white ${isCapitalized ? 'capitalize' : ''}`}>{value}</p>
    </div>
  </div>
)
