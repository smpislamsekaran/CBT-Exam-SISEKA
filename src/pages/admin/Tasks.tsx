import React, { useState, useEffect } from 'react';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken 
} from '../../lib/firebaseAuth';
import { 
  CheckCircle, 
  Circle, 
  Trash2, 
  Plus, 
  Calendar, 
  RotateCw, 
  LogOut, 
  ListTodo, 
  Check, 
  Loader2, 
  Sparkles, 
  CheckSquare, 
  Clock, 
  AlertCircle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TaskList {
  id: string;
  title: string;
}

interface Task {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
}

export default function Tasks() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [activeListId, setActiveListId] = useState<string>('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  
  // Task input states
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newDue, setNewDue] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Task list input states
  const [newListName, setNewListName] = useState('');
  const [isAddingList, setIsAddingList] = useState(false);

  // Success/error statuses
  const [notification, setNotification] = useState<{ text: string; isError?: boolean } | null>(null);

  const showNotification = (text: string, isError = false) => {
    setNotification({ text, isError });
    setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setNeedsAuth(false);
        fetchTaskLists(token);
      },
      () => {
        setGoogleUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setNeedsAuth(false);
        await fetchTaskLists(result.accessToken);
        showNotification('Berhasil terhubung dengan Google Tasks!');
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      showNotification('Gagal terhubung dengan Google: ' + err?.message, true);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Apakah Anda ingin memutuskan koneksi Google Tasks?')) {
      await logout();
      setGoogleUser(null);
      setNeedsAuth(true);
      setTaskLists([]);
      setTasks([]);
      setActiveListId('');
      showNotification('Sesi Google diputuskan');
    }
  };

  const fetchTaskLists = async (token?: string) => {
    const accessToken = token || await getAccessToken();
    if (!accessToken) return;

    setIsLoading(true);
    try {
      const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch task lists');
      const data = await res.json();
      
      const lists = data.items || [];
      setTaskLists(lists);
      
      if (lists.length > 0 && !activeListId) {
        setActiveListId(lists[0].id);
        fetchTasks(lists[0].id, accessToken);
      } else if (activeListId) {
        fetchTasks(activeListId, accessToken);
      }
    } catch (err: any) {
      console.error(err);
      showNotification('Gagal mengambil daftar tugas', true);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTasks = async (listId: string, token?: string) => {
    const accessToken = token || await getAccessToken();
    if (!accessToken || !listId) return;

    setIsLoadingTasks(true);
    try {
      const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks?showCompleted=true&showHidden=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch tasks');
      const data = await res.json();
      setTasks(data.items || []);
    } catch (err: any) {
      console.error(err);
      showNotification('Gagal mengambil tugas', true);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  const handleListChanges = (listId: string) => {
    setActiveListId(listId);
    fetchTasks(listId);
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;

    const accessToken = await getAccessToken();
    if (!accessToken) return;

    setIsAddingList(true);
    try {
      const res = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ title: newListName })
      });
      if (!res.ok) throw new Error('Gagal membuat daftar tugas');
      const data = await res.json();
      setTaskLists(prev => [...prev, data]);
      setActiveListId(data.id);
      setNewListName('');
      setIsAddingList(false);
      fetchTasks(data.id, accessToken);
      showNotification('Daftar tugas baru berhasil dibuat!');
    } catch (err: any) {
      console.error(err);
      showNotification('Gagal membuat daftar tugas', true);
      setIsAddingList(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !activeListId) return;

    const accessToken = await getAccessToken();
    if (!accessToken) return;

    setIsAddingTask(true);
    try {
      // due date must be formatted in RFC 3339 (e.g., 2026-05-20T00:00:00.000Z)
      const dueFormatted = newDue ? new Date(newDue).toISOString() : undefined;

      const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${activeListId}/tasks`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          title: newTitle,
          notes: newNotes || undefined,
          due: dueFormatted
        })
      });
      if (!res.ok) throw new Error('Gagal menambah tugas');
      const data = await res.json();
      setTasks(prev => [data, ...prev]);
      setNewTitle('');
      setNewNotes('');
      setNewDue('');
      showNotification('Tugas ditambahkan ke Google Tasks!');
    } catch (err: any) {
      console.error(err);
      showNotification('Gagal menambahkan tugas', true);
    } finally {
      setIsAddingTask(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    const accessToken = await getAccessToken();
    if (!accessToken || !activeListId) return;

    const newStatus = task.status === 'completed' ? 'needsAction' : 'completed';
    
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));

    try {
      const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${activeListId}/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          status: newStatus,
          // If unmarking as completed, clear the completed time
          completed: newStatus === 'needsAction' ? null : new Date().toISOString()
        })
      });
      
      if (!res.ok) throw new Error('Gagal memperbarui status tugas');
      const data = await res.json();
      
      // Update actual data
      setTasks(prev => prev.map(t => t.id === task.id ? data : t));
      showNotification(newStatus === 'completed' ? 'Tugas diselesaikan!' : 'Tugas dibuka kembali');
    } catch (err: any) {
      console.error(err);
      // Revert optimism
      setTasks(prev => prev.map(t => t.id === task.id ? task : t));
      showNotification('Gagal memperbarui status tugas', true);
    }
  };

  const handleDeleteTask = async (taskId: string, title: string) => {
    // MANDATORY confirmation dialog for destructive operation on user-owned data
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus tugas "${title}" dari Google Tasks? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    const accessToken = await getAccessToken();
    if (!accessToken || !activeListId) return;

    // Optimistic update
    const previousTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== taskId));

    try {
      const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${activeListId}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Gagal menghapus tugas');
      showNotification('Tugas berhasil dihapus dari Google Tasks!');
    } catch (err: any) {
      console.error(err);
      // Revert optimism
      setTasks(previousTasks);
      showNotification('Gagal menghapus tugas', true);
    }
  };

  // Add prefills
  const prefillCbtTasks = async (templateTitle: string, templateNotes: string) => {
    if (!activeListId) {
      showNotification('Harap buat atau pilih daftar tugas terlebih dahulu', true);
      return;
    }

    const accessToken = await getAccessToken();
    if (!accessToken) return;

    try {
      const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${activeListId}/tasks`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          title: templateTitle,
          notes: templateNotes,
          due: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString() // due in 2 days
        })
      });
      if (!res.ok) throw new Error('Gagal memproses template');
      const data = await res.json();
      setTasks(prev => [data, ...prev]);
      showNotification(`Tugas "${templateTitle}" ditambahkan!`);
    } catch (err: any) {
      console.error(err);
      showNotification('Gagal menambahkan template tugas', true);
    }
  };

  const cbtTemplates = [
    { title: '📝 Siapkan Bank Soal Baru', notes: 'Membuat bank soal mapel ujian, lengkapi dengan bobot & tingkat kesulitan.' },
    { title: '📅 Atur Jadwal & Token', notes: 'Konfigurasi jadwal tes di menu Manajemen Ujian & siapkan token dinamis.' },
    { title: '💳 Cetak Kartu Peserta', notes: 'Cetak dan bagikan kartu peserta yang berisi username login CBT untuk siswa.' },
    { title: '📡 Simulasi Server & Client', notes: 'Cek koneksi internet, perangkat login murid, dan pastikan kamera pengawas aktif.' },
    { title: '📊 Analisis Capaian Nilai', notes: 'Download hasil ujian dalam skema Excel, lalu lakukan analisis distribusi tingkat kesulitan soal.' }
  ];

  if (needsAuth) {
    return (
      <div className="max-w-xl mx-auto mt-16 p-8 bg-white border border-zinc-200/80 rounded-3xl shadow-xl flex flex-col items-center">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
          <ListTodo className="w-8 h-8 font-black" />
        </div>
        
        <h2 className="text-2xl font-bold text-zinc-900 tracking-tight text-center italic font-serif">
          Integrasi Google Tasks
        </h2>
        
        <p className="text-sm text-zinc-500 text-center mt-3 max-w-sm leading-relaxed">
          Kelola seluruh tugas persiapan, pembuatan jadwal, pembuatan soal, dan rekap ujian Anda secara real-time langsung ke akun Google Anda.
        </p>

        <div className="mt-8 w-full border-t border-zinc-100 pt-8 flex justify-center">
          {/* Official Google Sign In button styling according to skill specs */}
          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="flex items-center gap-3 px-6 py-3.5 bg-zinc-950 text-white rounded-2xl font-bold tracking-tight shadow-lg hover:bg-zinc-800 transition-all border border-zinc-800 disabled:opacity-50"
          >
            {isLoggingIn ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
            )}
            <span>Hubungkan Ke Google Tasks</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 text-white ${notification.isError ? 'bg-red-600' : 'bg-green-600'}`}
          >
            {notification.isError ? <AlertCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
            <span className="font-semibold text-sm">{notification.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Panel */}
      <div className="bg-gradient-to-r from-zinc-900 to-zinc-850 p-6 rounded-[32px] text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 -rotate-12 translate-x-12 -translate-y-12">
            <ListTodo className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <ListTodo className="w-6 h-6 text-blue-400" />
            </div>
            <div>
                <h3 className="font-bold text-lg leading-tight italic font-serif">Google Tasks Workspace</h3>
                <p className="text-zinc-400 text-[10px] font-mono uppercase tracking-widest">
                  Terhubung sebagai: {googleUser?.email}
                </p>
            </div>
        </div>
        
        <div className="relative z-10 flex items-center gap-2">
            <button 
              onClick={() => fetchTaskLists()}
              disabled={isLoading}
              className="p-3 bg-zinc-800 hover:bg-zinc-700/80 rounded-2xl transition-all text-white border border-zinc-750 disabled:opacity-50"
              title="Refresh Data"
            >
              <RotateCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button 
                onClick={handleLogout}
                className="bg-red-650 hover:bg-red-600 text-white px-5 py-3 rounded-2xl font-semibold text-sm flex items-center gap-2 transition-all shadow-md"
            >
                <LogOut className="w-4 h-4" />
                <span>Putuskan Sesi</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: List Selectors & CBT Suggestions */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl space-y-4 shadow-sm">
            <h4 className="font-bold text-sm text-zinc-900 uppercase tracking-wider flex items-center gap-2">
               Daftar Tugas / Tasklists
            </h4>
            
            {isLoading && taskLists.length === 0 ? (
               <div className="flex justify-center py-6">
                 <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
               </div>
            ) : (
              <div className="space-y-1.5">
                {taskLists.map(list => (
                  <button
                    key={list.id}
                    onClick={() => handleListChanges(list.id)}
                    className={`w-full text-left px-4 py-3 rounded-2xl font-medium text-sm flex items-center justify-between transition-all ${activeListId === list.id ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-zinc-650 hover:bg-zinc-55 hover:text-zinc-900'}`}
                  >
                    <span className="truncate">{list.title}</span>
                    {activeListId === list.id && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleCreateList} className="flex gap-2 pt-2 border-t border-zinc-100">
              <input
                type="text"
                placeholder="Daftar baru..."
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                disabled={isAddingList}
                className="flex-1 bg-zinc-50 border border-zinc-250 px-4 py-2.5 rounded-xl text-sm outline-none focus:border-blue-500 focus:bg-white transition-all text-zinc-900 placeholder:text-zinc-400"
              />
              <button
                type="submit"
                disabled={isAddingList}
                className="p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Quick CBT Templates */}
          <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200 p-6 rounded-3xl space-y-4 shadow-inner">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
              <h4 className="font-bold text-sm text-zinc-900 uppercase tracking-wider">
                 Template Tugas CBT
              </h4>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Tambahkan tugas penjaminan mutu dan operasional ujian CBT ke Google Tasks dalam 1 klik.
            </p>

            <div className="space-y-2 pt-1 max-h-[300px] overflow-y-auto pr-1">
              {cbtTemplates.map((tpl, idx) => (
                <button
                  key={idx}
                  onClick={() => prefillCbtTasks(tpl.title, tpl.notes)}
                  className="w-full text-left p-3 rounded-2xl hover:bg-white hover:shadow-md border border-transparent hover:border-zinc-200 transition-all text-xs font-semibold text-zinc-700 space-y-1 group"
                >
                  <div className="flex items-center justify-between text-zinc-900">
                    <span className="group-hover:text-blue-650 truncate">{tpl.title}</span>
                    <Plus className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-all text-blue-600" />
                  </div>
                  <p className="text-[11px] text-zinc-400 font-normal leading-normal line-clamp-2">{tpl.notes}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Active Tasks List */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* New Task Form */}
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl shadow-sm">
            <h4 className="font-bold text-sm text-zinc-950 uppercase tracking-wider mb-4">
              Buat Tugas Baru
            </h4>
            <form onSubmit={handleAddTask} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-bold">Judul Tugas</label>
                  <input
                    type="text"
                    required
                    placeholder="Misal: Selesaikan verifikasi soal fisika"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-250 px-4 py-3 rounded-2xl text-sm outline-none focus:border-blue-500 focus:bg-white transition-all text-zinc-900 placeholder:text-zinc-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-bold">Tenggat Waktu (Optional)</label>
                  <input
                    type="date"
                    value={newDue}
                    onChange={(e) => setNewDue(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-250 px-4 py-3 rounded-2xl text-sm outline-none focus:border-blue-500 focus:bg-white transition-all text-zinc-900 text-zinc-500"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-bold">Deskripsi / Catatan Tambahan</label>
                <textarea
                  placeholder="Tambahkan instruksi detail atau informasi pelengkap disini..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  rows={2}
                  className="w-full bg-zinc-50 border border-zinc-250 px-4 py-3 rounded-2xl text-sm outline-none focus:border-blue-500 focus:bg-white transition-all text-zinc-900 placeholder:text-zinc-400 resize-none"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isAddingTask || !newTitle.trim()}
                  className="px-6 py-3.5 bg-zinc-950 hover:bg-zinc-850 text-white rounded-2xl font-bold text-sm flex items-center gap-2 transition-all shadow-md disabled:opacity-50"
                >
                  {isAddingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  <span>Tambah ke Google Tasks</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active Tasks list */}
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h4 className="font-bold text-sm text-zinc-950 uppercase tracking-wider">
                 Daftar Tugas Aktif
              </h4>
              <span className="text-xs bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full font-mono text-[10px]">
                {tasks.length} item
              </span>
            </div>

            {isLoadingTasks ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <p className="text-xs text-zinc-400 tracking-wide">Sinkronisasi dengan Google Tasks...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
                <CheckSquare className="w-10 h-10 text-zinc-300" />
                <p className="text-sm font-semibold text-zinc-700">Semua tugas beres!</p>
                <p className="text-xs text-zinc-450 max-w-xs">Tidak ada tugas aktif di daftar ini. Tambahkan tugas baru atau pilih template di samping kiri.</p>
              </div>
            ) : (
              <div className="space-y-3 divide-y divide-zinc-50">
                {tasks.map(task => {
                  const isCompleted = task.status === 'completed';
                  return (
                    <div 
                      key={task.id}
                      className={`flex items-start justify-between gap-4 py-3.5 first:pt-0 ${isCompleted ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start gap-4">
                        <button 
                          onClick={() => handleToggleTask(task)}
                          className="mt-0.5 text-zinc-400 hover:text-blue-600 transition-all shrink-0"
                        >
                          {isCompleted ? (
                            <CheckCircle className="w-5 h-5 text-green-600 fill-green-50" />
                          ) : (
                            <Circle className="w-5 h-5 hover:scale-110 active:scale-90 transition-transform" />
                          )}
                        </button>
                        
                        <div className="space-y-1">
                          <p className={`text-sm font-semibold tracking-tight text-zinc-900 ${isCompleted ? 'line-through text-zinc-400 decoration-zinc-300' : ''}`}>
                            {task.title}
                          </p>
                          {task.notes && (
                            <p className="text-xs text-zinc-505 leading-relaxed bg-zinc-50 border border-zinc-100 rounded-lg p-2 max-w-xl">
                              {task.notes}
                            </p>
                          )}
                          {task.due && (
                            <div className="flex items-center gap-1.5 text-[10px] text-zinc-450 font-semibold font-mono">
                              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                              <span>Tenggat: {new Date(task.due).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteTask(task.id, task.title)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0"
                        title="Hapus Tugas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
