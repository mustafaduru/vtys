"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, getDoc, deleteDoc, updateDoc, query, where } from "firebase/firestore";

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: any;
  status: string;
}

interface AdminQuestion {
  id: string;
  question_text: string;
  question_type: string;
  status: string;
  created_at: any;
}

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [users, setUsers] = useState<UserData[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeTab, setActiveTab] = useState<'users' | 'drafts' | 'approved' | 'moderation' | 'statistics'>("users");
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'student' | 'teacher' | 'admin'>("all");


  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'inactive'>("all");
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'role' | 'createdAt'>("name");
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>("asc");
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<'none' | 'activate' | 'deactivate' | 'delete'>('none');

  const [draftQuestions, setDraftQuestions] = useState<AdminQuestion[]>([]);
  const [approvedQuestions, setApprovedQuestions] = useState<AdminQuestion[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalQuestions: 0,
    approvedQuestions: 0,
    totalStudents: 0,
    averageScore: 0,
    totalTeachers: 0,
    totalAdmins: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    questionsThisWeek: 0,
    questionsThisMonth: 0,
    totalComments: 0,
    totalLikes: 0,
    weeklyNewUsers: 0,
    monthlyNewUsers: 0
  });

  // Filtered users computation
  const filteredUsers = users.filter(user => {
    const matchesSearch = (user.name + ' ' + user.email).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || user.role === userRoleFilter;
    const matchesStatus = userStatusFilter === 'all' || 
      (userStatusFilter === 'active' && user.status === 'Aktif') ||
      (userStatusFilter === 'inactive' && user.status === 'Pasif');
    
    // Date range filtering
    let matchesDate = true;
    if (dateRange !== 'all' && user.createdAt) {
      const userDate = user.createdAt.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
      const now = new Date();
      
      switch (dateRange) {
        case 'today':
          matchesDate = userDate.toDateString() === now.toDateString();
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          matchesDate = userDate >= weekAgo;
          break;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          matchesDate = userDate >= monthAgo;
          break;
      }
    }
    
    return matchesSearch && matchesRole && matchesStatus && matchesDate;
  }).sort((a, b) => {
    let aValue: any, bValue: any;
    switch (sortBy) {
      case 'name':
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
        break;
      case 'email':
        aValue = a.email.toLowerCase();
        bValue = b.email.toLowerCase();
        break;
      case 'role':
        aValue = a.role;
        bValue = b.role;
        break;
      case 'createdAt':
        aValue = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        bValue = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        break;
      default:
        return 0;
    }
    
    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const handleRoleChange = async (userId: string, currentRole: string) => {
    const roles = ["student", "teacher", "admin"];
    const nextRole = roles[(roles.indexOf(currentRole) + 1) % roles.length];
    try {
      const userDoc = doc(db, "users", userId);
      await updateDoc(userDoc, { role: nextRole });
      setUsers(users.map(user => user.id === userId ? { ...user, role: nextRole } : user));
    } catch (error) {
      console.error("Error updating user role: ", error);
    }
  };

  const handleDelete = async (userId: string) => {
    const ok = typeof window !== 'undefined' ? window.confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?') : true;
    if (!ok) return;
    try {
      await deleteDoc(doc(db, "users", userId));
      setUsers(users.filter((user) => user.id !== userId));
    } catch (error) {
      console.error("Error deleting user: ", error);
      alert("Kullanıcı silinemedi");
    }
  };

  const handleBulkAction = async () => {
    if (selectedUsers.length === 0) return;
    
    const actionText = bulkAction === 'activate' ? 'aktif etmek' : 
                      bulkAction === 'deactivate' ? 'pasif etmek' : 'silmek';
    
    const ok = typeof window !== 'undefined' ? 
      window.confirm(`${selectedUsers.length} kullanıcıyı ${actionText} istediğinize emin misiniz?`) : true;
    
    if (!ok) return;

    try {
      for (const userId of selectedUsers) {
        const userDoc = doc(db, "users", userId);
        if (bulkAction === 'delete') {
          await deleteDoc(userDoc);
        } else if (bulkAction === 'activate' || bulkAction === 'deactivate') {
          await updateDoc(userDoc, { isActive: bulkAction === 'activate' });
        }
      }
      
      // Update local state
      if (bulkAction === 'delete') {
        setUsers(users.filter(user => !selectedUsers.includes(user.id)));
      } else {
        setUsers(users.map(user => 
          selectedUsers.includes(user.id) 
            ? { ...user, status: bulkAction === 'activate' ? 'Aktif' : 'Pasif' }
            : user
        ));
      }
      
      setSelectedUsers([]);
      setBulkAction('none');
    } catch (error) {
      console.error("Bulk action error: ", error);
      alert("İşlem sırasında hata oluştu");
    }
  };

  const handleUserSelect = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(filteredUsers.map(user => user.id));
    } else {
      setSelectedUsers([]);
    }
  };

  const exportUserData = () => {
    const csvContent = [
      ['ID', 'Ad', 'E-posta', 'Rol', 'Durum', 'Kayıt Tarihi'],
      ...filteredUsers.map(user => [
        user.id,
        user.name,
        user.email,
        user.role,
        user.status,
        user.createdAt?.toDate ? user.createdAt.toDate().toLocaleDateString() : 
        (user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-')
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kullanicilar_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersCollection = collection(db, "users");
        const usersSnapshot = await getDocs(usersCollection);
        const usersList: UserData[] = usersSnapshot.docs.map((d) => {
          const data: any = d.data();
          return {
            id: d.id,
            name: data.fullName ?? data.name ?? data.displayName ?? "",
            email: data.email ?? "",
            role: data.role ?? "student",
            createdAt: data.createdAt ?? null,
            status: data.isActive === false ? "Pasif" : "Aktif",
          } as UserData;
        });
        setUsers(usersList);
        setStats((prev) => ({ ...prev, totalUsers: usersList.length }));
      } catch (err) {
        console.error("Kullanıcılar çekilirken hata oluştu:", err);
      }
    };

    const fetchQuestions = async () => {
      try {
        const allQuestionsSnapshot = await getDocs(collection(db, 'questions'));
        const totalQuestions = allQuestionsSnapshot.size;

        const draftsQ = query(collection(db, 'questions'), where('status', '==', 'draft'));
        const approvedQ = query(collection(db, 'questions'), where('status', '==', 'approved'));
        const [draftsSnap, approvedSnap] = await Promise.all([
          getDocs(draftsQ),
          getDocs(approvedQ)
        ]);

        const toModel = (d: any): AdminQuestion => ({
          id: d.id,
          question_text: d.data().question_text || d.data().title || '',
          question_type: d.data().question_type || d.data().type || '',
          status: d.data().status || 'draft',
          created_at: d.data().created_at || d.data().createdAt || null,
        });

        setDraftQuestions(draftsSnap.docs.map(toModel));
        setApprovedQuestions(approvedSnap.docs.map(toModel));

        // Öğrenci sayısı ve ortalama puan
        const studentsQ = query(collection(db, 'users'), where('role', '==', 'student'));
        const studentsSnap = await getDocs(studentsQ);
        const totalStudents = studentsSnap.size;

        let totalScore = 0;
        let totalAnswers = 0;
        for (const s of studentsSnap.docs) {
          const answersQ = query(collection(db, 'student_answers'), where('student_id', '==', s.id));
          const answersSnap = await getDocs(answersQ);
          const correctAnswers = answersSnap.docs.filter((doc) => doc.data().is_correct).length;
          totalScore += correctAnswers;
          totalAnswers += answersSnap.size;
        }
        const averageScore = totalAnswers > 0 ? Math.round((totalScore / totalAnswers) * 100) : 0;

        // Additional statistics
        const teachersQ = query(collection(db, 'users'), where('role', '==', 'teacher'));
        const teachersSnap = await getDocs(teachersQ);
        const totalTeachers = teachersSnap.size;

        const adminsQ = query(collection(db, 'users'), where('role', '==', 'admin'));
        const adminsSnap = await getDocs(adminsQ);
        const totalAdmins = adminsSnap.size;

        // Aktif/Pasif kullanıcı sayısı
        const activeUsers = users.filter(u => u.status === 'Aktif').length;
        const inactiveUsers = users.filter(u => u.status === 'Pasif').length;

        // Bu hafta ve ayda oluşturulan sorular
        const now = new Date();
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const questionsThisWeek = allQuestionsSnapshot.docs.filter(doc => {
          const createdAt = doc.data().created_at?.toDate ? doc.data().created_at.toDate() : new Date(doc.data().created_at);
          return createdAt >= oneWeekAgo;
        }).length;

        const questionsThisMonth = allQuestionsSnapshot.docs.filter(doc => {
          const createdAt = doc.data().created_at?.toDate ? doc.data().created_at.toDate() : new Date(doc.data().created_at);
          return createdAt >= oneMonthAgo;
        }).length;

        // Toplam yorum ve beğeni sayıları
        const commentsSnapshot = await getDocs(collection(db, 'comments'));
        const totalComments = commentsSnapshot.size;

        const likesSnapshot = await getDocs(collection(db, 'question_likes'));
        const totalLikes = likesSnapshot.size;

        setStats({
          totalUsers: users.length,
          totalQuestions,
          approvedQuestions: approvedSnap.size,
          totalStudents,
          totalTeachers,
          totalAdmins,
          activeUsers: users.filter(u => u.status === 'Aktif').length,
          inactiveUsers: users.filter(u => u.status === 'Pasif').length,
          questionsThisWeek,
          questionsThisMonth,
          totalComments,
          totalLikes,
          weeklyNewUsers: users.filter(u => {
            const userDate = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt || 0);
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return userDate >= weekAgo;
          }).length,
          monthlyNewUsers: users.filter(u => {
            const userDate = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt || 0);
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return userDate >= monthAgo;
          }).length,
          averageScore,
        });
      } catch (err) {
        console.error('Sorular/istatistikler çekilirken hata:', err);
      }
    };

    const verifyRole = async () => {
      if (!user) {
        setChecking(false);
        router.push("/login");
        return;
      }
      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        const role = snap.exists() ? (snap.data() as any).role : null;
        setIsAdmin(role === "admin");
      } catch (e) {
        console.error("Admin rolü kontrol edilirken hata:", e);
      } finally {
        setChecking(false);
      }
    };

    if (user) {
      verifyRole();
      fetchUsers();
      fetchQuestions();
    } else if (!checking) {
      router.push("/login");
    }
  }, [user, router, checking]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-dark">
        <div className="text-center text-white">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p>Doğrulanıyor...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-dark">
        <div className="bg-[#111618] border border-[#3b4b54] rounded-xl p-8 max-w-md text-center text-white">
          <h2 className="text-xl font-semibold mb-1">Yetkisiz Erişim</h2>
          <p className="text-[#9db0b9] mb-6">
            Bu sayfaya sadece admin kullanıcılar erişebilir. Kullanıcı belgenize
            <code className="mx-1 px-1 bg-black/20 rounded">role: &apos;admin&apos;</code>
            ekledikten sonra tekrar deneyin.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 rounded-lg bg-primary/20 hover:bg-primary/30 text-primary"
          >
            Panele Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dark">
      <div className="bg-background-dark font-display text-[#E0E0E0]">
        <div className="relative flex min-h-screen w-full">
          {/* SideNavBar */}
          <aside className="flex h-screen min-h-full w-64 flex-col bg-[#111618] p-4 sticky top-0">
            <div className="flex flex-col gap-8">
              <div className="flex items-center gap-3 px-3">
                
              </div>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <a className="flex items-center gap-3 px-3 py-2 rounded-lg bg-primary/20" href="#">
                    <span className="material-symbols-outlined fill text-primary">dashboard</span>
                    <p className="text-primary text-sm font-medium leading-normal">Dashboard</p>
                  </a>
                  <a className="flex items-center gap-3 px-3 py-2 text-white hover:bg-white/10 rounded-lg transition-colors duration-200" href="#">
                    <span className="material-symbols-outlined">bar_chart</span>
                    <p className="text-sm font-medium leading-normal">Raporlar</p>
                  </a>
                  <a className="flex items-center gap-3 px-3 py-2 text-white hover:bg-white/10 rounded-lg transition-colors duration-200" href="#">
                    <span className="material-symbols-outlined">settings</span>
                    <p className="text-sm font-medium leading-normal">Ayarlar</p>
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-auto flex flex-col gap-4">
              
            </div>
          </aside>
          {/* Main Content */}
          <main className="flex-1 p-8">
            <div className="flex flex-col gap-6">
              {/* PageHeading & SearchBar */}
              <header className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-white text-4xl font-black leading-tight tracking-[-0.033em] min-w-72">
                  Yönetici Paneli
                </h2>
                <div className="flex-1 max-w-lg">
                  <label className="flex flex-col min-w-40 h-12 w-full">
                    <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                      <div className="text-[#9db0b9] flex border-none bg-[#111618] items-center justify-center pl-4 rounded-l-lg border-r-0">
                        <span className="material-symbols-outlined">search</span>
                      </div>
                      <input
                        className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-lg text-white focus:outline-0 focus:ring-2 focus:ring-primary border-none bg-[#111618] h-full placeholder:text-[#9db0b9] px-4 pl-2 text-base font-normal leading-normal"
                        placeholder="Kullanıcı, soru veya konu ara..."
                        defaultValue=""
                      />
                    </div>
                  </label>
                </div>
              </header>
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="flex min-w-[158px] flex-1 flex-col gap-2 rounded-lg p-6 border border-[#3b4b54] bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Toplam Öğretmen</p>
                  <p className="text-white tracking-tight text-2xl font-bold leading-tight">{stats.totalTeachers}</p>
                  <p className="text-[#28A745] text-base font-medium leading-normal">+2.5%</p>
                </div>
                <div className="flex min-w-[158px] flex-1 flex-col gap-2 rounded-lg p-6 border border-[#3b4b54] bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Toplam Öğrenci</p>
                  <p className="text-white tracking-tight text-2xl font-bold leading-tight">{stats.totalStudents}</p>
                  <p className="text-[#28A745] text-base font-medium leading-normal">+5.1%</p>
                </div>
                <div className="flex min-w-[158px] flex-1 flex-col gap-2 rounded-lg p-6 border border-[#3b4b54] bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Onay Bekleyen Sorular</p>
                  <p className="text-white tracking-tight text-2xl font-bold leading-tight">{draftQuestions.length}</p>
                  <p className="text-[#FD7E14] text-base font-medium leading-normal">-1.2%</p>
                </div>
                <div className="flex min-w-[158px] flex-1 flex-col gap-2 rounded-lg p-6 border border-[#3b4b54] bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Toplam Onaylanmış Soru</p>
                  <p className="text-white tracking-tight text-2xl font-bold leading-tight">{stats.approvedQuestions}</p>
                  <p className="text-[#28A745] text-base font-medium leading-normal">+8.0%</p>
                </div>
                <div className="flex min-w-[158px] flex-1 flex-col gap-2 rounded-lg p-6 border border-[#3b4b54] bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Haftalık Yeni Kayıtlar</p>
                  <p className="text-white tracking-tight text-2xl font-bold leading-tight">{stats.weeklyNewUsers}</p>
                  <p className="text-[#28A745] text-base font-medium leading-normal">+15%</p>
                </div>
              </div>
              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-2 flex min-w-72 flex-1 flex-col gap-2 rounded-lg border border-[#3b4b54] p-6 bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Popüler Konular</p>
                  <p className="text-white tracking-tight text-[32px] font-bold leading-tight truncate">Matematik</p>
                  <div className="flex gap-1">
                    <p className="text-[#9db0b9] text-base font-normal leading-normal">Bu Ay</p>
                    <p className="text-[#28A745] text-base font-medium leading-normal">+12%</p>
                  </div>
                  <div className="grid min-h-[180px] grid-flow-col gap-6 grid-rows-[1fr_auto] items-end justify-items-center px-3 pt-4">
                    <div className="bg-primary/30 w-full" style={{ height: "60%" }}></div>
                    <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">Mat</p>
                    <div className="bg-primary/30 w-full" style={{ height: "40%" }}></div>
                    <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">Fizik</p>
                    <div className="bg-primary w-full" style={{ height: "100%" }}></div>
                    <p className="text-primary text-[13px] font-bold leading-normal tracking-[0.015em]">Kimya</p>
                    <div className="bg-primary/30 w-full" style={{ height: "35%" }}></div>
                    <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">Biyo</p>
                    <div className="bg-primary/30 w-full" style={{ height: "20%" }}></div>
                    <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">Tarih</p>
                    <div className="bg-primary/30 w-full" style={{ height: "15%" }}></div>
                    <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">Edeb.</p>
                  </div>
                </div>
                <div className="lg:col-span-3 flex min-w-72 flex-1 flex-col gap-2 rounded-lg border border-[#3b4b54] p-6 bg-[#111618]">
                  <p className="text-white text-base font-medium leading-normal">Kullanıcı Aktivitesi (Son 30 Gün)</p>
                  <p className="text-white tracking-tight text-[32px] font-bold leading-tight truncate">{stats.averageScore}% Ortalama Doğru</p>
                  <div className="flex gap-1">
                    <p className="text-[#9db0b9] text-base font-normal leading-normal">Son 30 Gün</p>
                    <p className="text-[#28A745] text-base font-medium leading-normal">+7.5%</p>
                  </div>
                  <div className="flex min-h-[180px] flex-1 flex-col gap-8 py-4">
                    <svg
                      fill="none"
                      height="148"
                      preserveAspectRatio="none"
                      viewBox="-3 0 478 150"
                      width="100%"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M0 109C18.1538 109 18.1538 21 36.3077 21C54.4615 21 54.4615 41 72.6154 41C90.7692 41 90.7692 93 108.923 93C127.077 93 127.077 33 145.231 33C163.385 33 163.385 101 181.538 101C199.692 101 199.692 61 217.846 61C236 61 236 45 254.154 45C272.308 45 272.308 121 290.462 121C308.615 121 308.615 149 326.769 149C344.923 149 344.923 1 363.077 1C381.231 1 381.231 81 399.385 81C417.538 81 417.538 129 435.692 129C453.846 129 453.846 25 472 25V149H326.769H0V109Z"
                        fill="url(#paint0_linear_1131_5935_new)"
                      ></path>
                      <path
                        d="M0 109C18.1538 109 18.1538 21 36.3077 21C54.4615 21 54.4615 41 72.6154 41C90.7692 41 90.7692 93 108.923 93C127.077 93 127.077 33 145.231 33C163.385 33 163.385 101 181.538 101C199.692 101 199.692 61 217.846 61C236 61 236 45 254.154 45C272.308 45 272.308 121 290.462 121C308.615 121 308.615 149 326.769 149C344.923 149 344.923 1 363.077 1C381.231 1 381.231 81 399.385 81C417.538 81 417.538 129 435.692 129C453.846 129 453.846 25 472 25"
                        stroke="#2badee"
                        strokeLinecap="round"
                        strokeWidth="3"
                      ></path>
                      <defs>
                        <linearGradient
                          gradientUnits="userSpaceOnUse"
                          id="paint0_linear_1131_5935_new"
                          x1="236"
                          x2="236"
                          y1="1"
                          y2="149"
                        >
                          <stop stopColor="#2badee" stopOpacity="0.3"></stop>
                          <stop offset="1" stopColor="#2badee" stopOpacity="0"></stop>
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="flex justify-around">
                      <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">1. Hafta</p>
                      <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">2. Hafta</p>
                      <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">3. Hafta</p>
                      <p className="text-[#9db0b9] text-[13px] font-bold leading-normal tracking-[0.015em]">4. Hafta</p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Data Tables with Tabs */}
              <div className="flex flex-col gap-4">
                <div className="border-b border-[#3b4b54]">
                  <nav aria-label="Tabs" className="-mb-px flex gap-6">
                    <button onClick={() => setActiveTab('users')} className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${activeTab==='users' ? 'border-primary text-primary' : 'border-transparent text-[#9db0b9] hover:border-gray-500 hover:text-white'}`}>
                      Kullanıcı Yönetimi
                    </button>
                    <button onClick={() => setActiveTab('drafts')} className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${activeTab==='drafts' ? 'border-primary text-primary' : 'border-transparent text-[#9db0b9] hover:border-gray-500 hover:text-white'}`}>
                      Soru Taslakları
                    </button>
                    <button onClick={() => setActiveTab('approved')} className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${activeTab==='approved' ? 'border-primary text-primary' : 'border-transparent text-[#9db0b9] hover:border-gray-500 hover:text-white'}`}>
                      Onaylanmış Sorular
                    </button>
                  </nav>
                </div>
                {activeTab === 'users' && (
                  <div className="rounded-lg border border-[#3b4b54] bg-[#111618] overflow-hidden">
                    <div className="p-4 flex flex-wrap items-center gap-3">
                      <input
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                        placeholder="İsim veya e-posta ara"
                        className="w-full max-w-sm px-3 py-2 rounded-md bg-black/30 border border-[#3b4b54] text-white"
                      />
                      <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }} className="px-3 py-2 rounded-md bg-black/30 border border-[#3b4b54] text-white">
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                      </select>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[#3b4b54] text-sm">
                        <thead className="bg-black/20">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]" scope="col">Kullanıcı Adı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]" scope="col">E-posta</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]" scope="col">Rol</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]" scope="col">Kayıt Tarihi</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]" scope="col">Durum</th>
                            <th className="relative px-6 py-3" scope="col"><span className="sr-only">Eylemler</span></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3b4b54]">
                          {users
                            .filter(u => (u.name + ' ' + u.email).toLowerCase().includes(searchTerm.toLowerCase()))
                            .slice((currentPage-1)*pageSize, (currentPage-1)*pageSize + pageSize)
                            .map((u) => (
                              <tr key={u.id}>
                                <td className="whitespace-nowrap px-6 py-4 font-medium text-white">{u.name || '-'}</td>
                                <td className="whitespace-nowrap px-6 py-4 text-[#E0E0E0]">{u.email}</td>
                                <td className="whitespace-nowrap px-6 py-4 text-[#E0E0E0]">{u.role}</td>
                                <td className="whitespace-nowrap px-6 py-4 text-[#E0E0E0]">{u.createdAt?.toDate ? u.createdAt.toDate().toLocaleDateString() : (u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-')}</td>
                                <td className="whitespace-nowrap px-6 py-4">
                                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${u.status === 'Aktif' ? 'bg-green-900/50 text-[#28A745]' : 'bg-red-900/50 text-[#DC3545]'}`}>{u.status}</span>
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => handleRoleChange(u.id, u.role)} className="text-primary hover:text-primary/80 transition-colors"><span className="material-symbols-outlined text-xl">edit</span></button>
                                    <button onClick={() => handleDelete(u.id)} className="text-red-500 hover:text-red-400 transition-colors"><span className="material-symbols-outlined text-xl">delete</span></button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center justify-between p-4 text-sm text-[#9db0b9]">
                      <span>Toplam: {users.filter(u => (u.name + ' ' + u.email).toLowerCase().includes(searchTerm.toLowerCase())).length}</span>
                      <div className="flex items-center gap-2">
                        <button disabled={currentPage===1} onClick={() => setCurrentPage(p => Math.max(1, p-1))} className="px-3 py-1 rounded-md border border-[#3b4b54] text-white disabled:opacity-40">Önceki</button>
                        <span>Sayfa {currentPage}</span>
                        <button disabled={(currentPage)*pageSize >= users.filter(u => (u.name + ' ' + u.email).toLowerCase().includes(searchTerm.toLowerCase())).length} onClick={() => setCurrentPage(p => p+1)} className="px-3 py-1 rounded-md border border-[#3b4b54] text-white disabled:opacity-40">Sonraki</button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'drafts' && (
                  <div className="rounded-lg border border-[#3b4b54] bg-[#111618] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[#3b4b54] text-sm">
                        <thead className="bg-black/20">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Soru</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Tür</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Oluşturma</th>
                            <th className="px-6 py-3"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3b4b54]">
                          {draftQuestions.map((q) => (
                            <tr key={q.id}>
                              <td className="px-6 py-4 text-white">{q.question_text}</td>
                              <td className="px-6 py-4 text-[#E0E0E0]">{q.question_type}</td>
                              <td className="px-6 py-4 text-[#E0E0E0]">{q.created_at?.toDate ? q.created_at.toDate().toLocaleDateString() : (q.created_at ? new Date(q.created_at).toLocaleDateString() : '-')}</td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center gap-2">
                                  <button onClick={async () => { await updateDoc(doc(db, 'questions', q.id), { status: 'approved' }); setDraftQuestions(draftQuestions.filter(d => d.id !== q.id)); setApprovedQuestions([{...q, status:'approved'}, ...approvedQuestions]); }} className="text-primary hover:text-primary/80"><span className="material-symbols-outlined text-xl">check_circle</span></button>
                                  <button onClick={async () => { await deleteDoc(doc(db, 'questions', q.id)); setDraftQuestions(draftQuestions.filter(d => d.id !== q.id)); }} className="text-red-500 hover:text-red-400"><span className="material-symbols-outlined text-xl">delete</span></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeTab === 'approved' && (
                  <div className="rounded-lg border border-[#3b4b54] bg-[#111618] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[#3b4b54] text-sm">
                        <thead className="bg-black/20">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Soru</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Tür</th>
                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#9db0b9]">Oluşturma</th>
                            <th className="px-6 py-3"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3b4b54]">
                          {approvedQuestions.map((q) => (
                            <tr key={q.id}>
                              <td className="px-6 py-4 text-white">{q.question_text}</td>
                              <td className="px-6 py-4 text-[#E0E0E0]">{q.question_type}</td>
                              <td className="px-6 py-4 text-[#E0E0E0]">{q.created_at?.toDate ? q.created_at.toDate().toLocaleDateString() : (q.created_at ? new Date(q.created_at).toLocaleDateString() : '-')}</td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center gap-2">
                                  <button onClick={async () => { await updateDoc(doc(db, 'questions', q.id), { status: 'draft' }); setApprovedQuestions(approvedQuestions.filter(a => a.id !== q.id)); setDraftQuestions([{...q, status:'draft'}, ...draftQuestions]); }} className="text-[#9db0b9] hover:text-white"><span className="material-symbols-outlined text-xl">undo</span></button>
                                  <button onClick={async () => { await deleteDoc(doc(db, 'questions', q.id)); setApprovedQuestions(approvedQuestions.filter(a => a.id !== q.id)); }} className="text-red-500 hover:text-red-400"><span className="material-symbols-outlined text-xl">delete</span></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}