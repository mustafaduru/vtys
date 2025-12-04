'use client'

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase'; // Supabase yerine Firestore'u import et
import { doc, getDoc } from 'firebase/firestore'; // Firestore fonksiyonlarını import et
import { useEffect, useState } from 'react';
import TeacherDashboard from '@/app/dashboard/teacher/page';
import StudentDashboard from '@/app/dashboard/student/page';
import withAuth from '@/components/withAuth';

function Dashboard() {
  const { user, loading } = useAuth();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;

    const fetchUserRole = async () => {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          setRole(userData.role);
        } else {
          console.error("Firestore'da kullanıcı bulunamadı.");
          // İsteğe bağlı: Kullanıcı bulunamazsa bir hata sayfasına yönlendir
          // router.push('/error'); 
        }
      } catch (error) {
        console.error('Kullanıcı rolü alınırken hata oluştu:', error);
      }
    };

    fetchUserRole();
  }, [user, loading]);

  if (loading || !role) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (role === 'teacher') {
    return <TeacherDashboard />;
  }

  if (role === 'student') {
    return <StudentDashboard />;
  }

  return null;
}

export default withAuth(Dashboard);