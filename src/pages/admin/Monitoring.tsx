import { useState, useEffect } from 'react';
import { useDb } from '../../hooks/useDb';
import { Camera, RefreshCw, User, ShieldAlert, CheckCircle2, XCircle, RotateCcw, AlertTriangle, Search, Download, Megaphone, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';

export default function Monitoring() {
  const { data, loading, refresh, updateKey } = useDb();
  const [activeTab, setActiveTab] = useState<'LIVE' | 'ATTENDANCE' | 'VIOLATIONS'>('LIVE');
  const [searchTerm, setSearchTerm] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  
  useEffect(() => {
    const interval = setInterval(refresh, 5000); // Auto refresh every 5s
    return () => clearInterval(interval);
  }, [refresh]);

  if (loading && !data) return <div>Loading monitor...</div>;

  const results = data?.results || [];
  const students = data?.students || [];
  
  const activeResults = results.filter((r: any) => r.status === 'PROGRESS');
  const finishedResults = results.filter((r: any) => r.status === 'DONE');
  
  // All violations from all results
  const allViolations = results.flatMap((r: any) => 
    (r.violations || []).map((v: any) => ({
        ...v,
        studentName: students.find((s: any) => s.id === r.studentId)?.name || 'Unknown',
        studentId: r.studentId,
        resultId: r.id
    }))
  ).sort((a: any, b: any) => new Date(b.time).getTime() - new Date(a.time).getTime());

  const handleResetSession = (resultId: string) => {
    if (confirm('Reset sesi login siswa ini? Siswa akan bisa login kembali dari awal.')) {
        updateKey('results', results.filter((r: any) => r.id !== resultId));
    }
  };

  const handleExport = () => {
    const exportData = students.filter((s:any) => s.name?.toLowerCase().includes(searchTerm.toLowerCase())).map((student: any) => {
        const result = results.find((r: any) => r.studentId === student.id);
        const schedule = data?.examSchedules?.find((s:any) => s.id === result?.scheduleId);
        const bank = data?.questionBanks?.find((b:any) => b.id === schedule?.questionBankId);
        const subject = data?.subjects?.find((s:any) => s.id === bank?.subjectId);
        const studentClass = data?.classes?.find((c:any) => c.id === student.classId);

        return {
            'NIS': student.username,
            'Nama Lengkap': student.name,
            'Kelas': studentClass?.name || '-',
            'Mata Pelajaran': subject?.name || '-',
            'Nilai': result?.score || 0,
            'Status': result?.status || 'BELUM MULAI',
            'Pelanggaran': result?.violations?.length || 0,
            'Waktu Selesai': result?.endTime ? new Date(result.endTime).toLocaleString() : '-'
        };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hasil Ujian");
    
    const wscols = [
        {wch: 15}, {wch: 30}, {wch: 15}, {wch: 25}, {wch: 10}, {wch: 15}, {wch: 15}, {wch: 25}
    ];
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, `Hasil_Ujian_CBT_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleSendAnnouncement = () => {
    if (!announcementText.trim()) return;
    updateKey('announcement', {
        text: announcementText,
        time: new Date().toISOString(),
        isActive: true
    });
    setAnnouncementText('');
    alert('Pengumuman telah dikirim ke seluruh siswa!');
  };

  const handleClearAnnouncement = () => {
    updateKey('announcement', { text: '', time: '', isActive: false });
  };

  return (
    <div className="space-y-8">
      {/* Broadcast Announcement Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-[32px] text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 -rotate-12 translate-x-12 -translate-y-12">
            <Megaphone className="w-64 h-64" />
        </div>
        <div className="relative z-10 flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <Megaphone className="w-6 h-6" />
            </div>
            <div>
                <h3 className="font-bold text-lg leading-tight italic font-serif">Broadcast Pengumuman</h3>
                <p className="text-blue-100 text-[10px] font-black uppercase tracking-widest opacity-60">Kirim instruksi ke semua siswa secara real-time</p>
            </div>
        </div>
        <div className="relative z-10 flex-1 w-full max-w-2xl flex items-center gap-2">
            <input 
                type="text" 
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder="Misal: Sisa waktu 15 menit lagi, harap teliti kembali..."
                className="flex-1 bg-white/10 border border-white/20 px-6 py-3 rounded-2xl outline-none focus:bg-white/20 transition-all placeholder:text-blue-200/50"
            />
            <button 
                onClick={handleSendAnnouncement}
                className="bg-white text-blue-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-50 transition-all shadow-lg shrink-0"
            >
                <Send className="w-4 h-4" />
                <span>Kirim</span>
            </button>
            {data?.announcement?.isActive && (
                <button 
                   onClick={handleClearAnnouncement}
                   className="bg-red-500 text-white p-3 rounded-2xl hover:bg-red-600 transition-all shadow-lg"
                   title="Hapus Pengumuman Aktif"
                >
                   <XCircle className="w-5 h-5" />
                </button>
            )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Monitoring Ujian</h1>
            <p className="text-zinc-500">Pantau aktivitas siswa dan integritas ujian secara real-time.</p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-100 p-1 rounded-2xl">
            <button 
                onClick={() => setActiveTab('LIVE')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'LIVE' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
                Live Feed
            </button>
            <button 
                onClick={() => setActiveTab('ATTENDANCE')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'ATTENDANCE' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
                Kehadiran
            </button>
            <button 
                onClick={() => setActiveTab('VIOLATIONS')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'VIOLATIONS' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
                Log Pelanggaran
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Mengerjakan</p>
              <div className="flex gap-2 items-end">
                <span className="text-3xl font-black text-blue-600 font-mono tracking-tighter">{activeResults.length}</span>
                <span className="text-xs text-zinc-400 font-bold mb-1">SISWA</span>
              </div>
          </div>
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Selesai</p>
              <div className="flex gap-2 items-end">
                <span className="text-3xl font-black text-emerald-600 font-mono tracking-tighter">{finishedResults.length}</span>
                <span className="text-xs text-zinc-400 font-bold mb-1">SISWA</span>
              </div>
          </div>
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Pelanggaran</p>
              <div className="flex gap-2 items-end">
                <span className="text-3xl font-black text-red-600 font-mono tracking-tighter">{allViolations.length}</span>
                <span className="text-xs text-zinc-400 font-bold mb-1">INSIDEN</span>
              </div>
          </div>
          <div className="bg-zinc-900 p-6 rounded-3xl text-white shadow-xl">
               <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <p className="text-[10px] font-bold opacity-60 uppercase tracking-widest">Sistem Status</p>
               </div>
               <div className="flex justify-between items-end">
                    <span className="text-lg font-bold uppercase italic font-serif">Proctoring On</span>
                    <span className="text-[10px] font-mono opacity-40 uppercase">v1.2</span>
               </div>
          </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'LIVE' && (
          <motion.div 
            key="live"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {activeResults.map((result: any) => {
              const student = students.find((s: any) => s.id === result.studentId);
              const latestSnapshot = result.snapshots?.[result.snapshots.length - 1];
              
              return (
                <div key={result.id} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm hover:shadow-md transition-all group">
                    <div className="aspect-video bg-zinc-900 relative">
                        {latestSnapshot ? (
                            <img src={latestSnapshot} className="w-full h-full object-cover" alt="Student Feed" />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 bg-zinc-900">
                                <Camera className="w-8 h-8 mb-2 opacity-20" />
                                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">No Signal</span>
                            </div>
                        )}
                        <div className="absolute top-2 left-2 flex items-center gap-2">
                            <div className="bg-red-600 w-2 h-2 rounded-full animate-pulse shadow-[0_0_8px_rgba(220,38,38,0.8)]"></div>
                            <span className="text-[10px] font-black text-white bg-black/40 backdrop-blur-md px-2 py-0.5 rounded tracking-tighter">LIVE</span>
                        </div>
                        <button 
                            onClick={() => handleResetSession(result.id)}
                            className="absolute bottom-2 right-2 bg-white/20 hover:bg-white/90 hover:text-zinc-900 text-white p-2 rounded-xl backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all border border-white/20"
                            title="Reset Sesi"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="p-4 bg-white">
                        <div className="flex items-center justify-between mb-2">
                            <h4 className="font-bold text-sm text-zinc-900 truncate">{student?.name || 'Unknown Student'}</h4>
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded italic whitespace-nowrap">
                                {data?.examSchedules?.find((s:any) => s.id === result.scheduleId)?.name?.substring(0, 10)}...
                            </span>
                        </div>
                        
                        {/* Progressive Activity Bar */}
                        <div className="mb-3">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-[8px] font-bold text-zinc-400 uppercase">Progress Ujian</span>
                                <span className="text-[8px] font-bold text-blue-600">
                                    {result.answers?.length || 0} / {
                                        data?.questionBanks?.find((b:any) => 
                                            b.id === data?.examSchedules?.find((s:any) => s.id === result.scheduleId)?.questionBankId
                                        )?.questions?.length || 0
                                    }
                                </span>
                            </div>
                            <div className="w-full h-1 bg-zinc-100 rounded-full overflow-hidden">
                                <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${((result.answers?.length || 0) / (data?.questionBanks?.find((b:any) => b.id === data?.examSchedules?.find((s:any) => s.id === result.scheduleId)?.questionBankId)?.questions?.length || 1)) * 100}%` }}
                                    className="h-full bg-blue-500 rounded-full"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                             <p className="text-[10px] text-zinc-400 font-mono">NIS: {student?.username}</p>
                             <div className="flex items-center gap-1">
                                 <ShieldAlert className={`w-3 h-3 ${result.violations?.length > 0 ? 'text-red-500' : 'text-zinc-200'}`} />
                                 <span className="text-[10px] font-bold text-zinc-400">{result.violations?.length || 0}</span>
                             </div>
                        </div>
                    </div>
                </div>
              );
            })}
            {activeResults.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-zinc-100 italic text-zinc-400 font-serif">
                    Belum ada siswa yang sedang mengerjakan ujian.
                </div>
            )}
          </motion.div>
        )}

        {activeTab === 'ATTENDANCE' && (
           <motion.div 
             key="attendance"
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0, y: -10 }}
             className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm"
           >
                <div className="p-6 border-b border-zinc-100 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <h3 className="font-bold text-zinc-900">Dashboard Kehadiran Siswa</h3>
                        <button 
                            onClick={handleExport}
                            className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-all"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Export Excel
                        </button>
                    </div>
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                        <input 
                            type="text" 
                            className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-zinc-900"
                            placeholder="Cari nama atau NIS..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-zinc-50 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">
                                <th className="px-6 py-4">Siswa</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Progress/Nilai</th>
                                <th className="px-6 py-4">Pelanggaran</th>
                                <th className="px-6 py-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {students.filter((s:any) => s.name?.toLowerCase().includes(searchTerm.toLowerCase())).map((student: any) => {
                                const result = results.find((r: any) => r.studentId === student.id);
                                let status: 'NOT_STARTED' | 'PROGRESS' | 'DONE' = 'NOT_STARTED';
                                if (result) status = result.status;

                                return (
                                    <tr key={student.id} className="hover:bg-zinc-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center font-bold text-xs text-zinc-400">
                                                    {student.name?.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-zinc-900">{student.name}</p>
                                                    <p className="text-[10px] font-mono text-zinc-400">{student.username}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {status === 'PROGRESS' && (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-600 ring-1 ring-blue-500/20">
                                                    <RefreshCw className="w-3 h-3 animate-spin" /> MENGERJAKAN
                                                </span>
                                            )}
                                            {status === 'DONE' && (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
                                                    <CheckCircle2 className="w-3 h-3" /> SELESAI
                                                </span>
                                            )}
                                            {status === 'NOT_STARTED' && (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-400 ring-1 ring-zinc-200">
                                                    <XCircle className="w-3 h-3" /> BELUM MULAI
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {status === 'PROGRESS' && (
                                                <div className="flex flex-col gap-1">
                                                    <div className="w-24 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                                                        <div 
                                                            className="h-full bg-blue-600" 
                                                            style={{ 
                                                                width: `${(result.answers?.length / (data?.questionBanks?.find((b:any) => b.id === data?.examSchedules?.find((sc:any) => sc.id === result.scheduleId)?.questionBankId)?.questions?.length || 1)) * 100}%` 
                                                            }} 
                                                        />
                                                    </div>
                                                    <span className="text-[9px] font-bold text-zinc-400 whitespace-nowrap">
                                                        {result.answers?.length || 0} / {data?.questionBanks?.find((b:any) => b.id === data?.examSchedules?.find((sc:any) => sc.id === result.scheduleId)?.questionBankId)?.questions?.length || 0} SOAL
                                                    </span>
                                                </div>
                                            )}
                                            {status === 'DONE' && (
                                                <span className="font-mono font-bold text-zinc-900">{result.score || 0}</span>
                                            )}
                                            {status === 'NOT_STARTED' && <span className="text-zinc-300">-</span>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1">
                                                <ShieldAlert className={`w-3 h-3 ${result?.violations?.length > 0 ? 'text-red-500' : 'text-zinc-200'}`} />
                                                <span className="text-xs text-zinc-400 font-bold">{result?.violations?.length || 0}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {result && (
                                                <button 
                                                    onClick={() => handleResetSession(result.id)}
                                                    className="p-2 text-zinc-400 hover:text-zinc-900 border border-transparent hover:border-zinc-200 rounded-lg transition-all"
                                                    title="Reset Sesi Login"
                                                >
                                                    <RotateCcw className="w-4 h-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
           </motion.div>
        )}

        {activeTab === 'VIOLATIONS' && (
            <motion.div 
               key="violations"
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               className="space-y-4"
            >
                {allViolations.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {allViolations.map((v: any, i: number) => (
                            <div key={i} className="bg-white border-l-4 border-l-red-500 border border-zinc-200 p-6 rounded-3xl flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center gap-6">
                                    <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                                        <AlertTriangle className="w-6 h-6 text-red-500" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-bold text-zinc-900">{v.studentName}</h4>
                                            <span className="text-[10px] font-bold text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded uppercase tracking-widest">{new Date(v.time).toLocaleTimeString()}</span>
                                        </div>
                                        <p className="text-sm text-zinc-500">{v.message}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={() => handleResetSession(v.resultId)}
                                        className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-xl shadow-lg hover:bg-black transition-all"
                                    >
                                        Hentikan & Reset Siswa
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="py-20 text-center bg-white rounded-[40px] border border-zinc-200">
                        <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-xl">
                            <ShieldAlert className="w-10 h-10" />
                        </div>
                        <h3 className="text-lg font-bold text-zinc-900 italic font-serif">Aman Terkendali</h3>
                        <p className="text-sm text-zinc-500 max-w-xs mx-auto mt-2">Belum ada aktivitas mencurigakan yang terdeteksi oleh sistem.</p>
                    </div>
                )}
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
