import { useState, useEffect } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  Users, 
  BookOpen, 
  ClipboardCheck, 
  Building2,
  TrendingUp,
  AlertCircle,
  Zap,
  Megaphone,
  Send
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';

export default function Dashboard() {
  const { data, loading, refresh, updateKey } = useDb();
  const [announcement, setAnnouncement] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleBroadcast = async () => {
    if (!announcement.trim()) return;
    setIsSending(true);
    
    const newAnnouncement = {
      id: Date.now().toString(),
      text: announcement,
      timestamp: new Date().toISOString(),
      sender: 'Administrator'
    };

    const currentAnnouncements = data?.announcements || [];
    await updateKey('announcements', [newAnnouncement, ...currentAnnouncements].slice(0, 50));
    
    setAnnouncement('');
    setIsSending(false);
    alert('Pengumuman berhasil disiarkan!');
  };

  useEffect(() => {
    const interval = setInterval(refresh, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [refresh]);

  if (loading && !data) return <div>Loading...</div>;

  const stats = [
    { name: 'Total Siswa', value: data?.students?.length || 0, icon: Users, color: 'bg-blue-500' },
    { name: 'Mata Pelajaran', value: data?.subjects?.length || 0, icon: BookOpen, color: 'bg-emerald-500' },
    { name: 'Ujian Aktif', value: data?.examSchedules?.filter((s:any) => s.isActive).length || 0, icon: ClipboardCheck, color: 'bg-amber-500' },
    { name: 'Ruang Ujian', value: data?.rooms?.length || 0, icon: Building2, color: 'bg-purple-500' },
  ];

  const activeTokens = data?.examSchedules?.filter((s: any) => s.isActive && s.dynamicToken) || [];

  const chartData = [
    { name: 'Senin', value: 400 },
    { name: 'Selasa', value: 300 },
    { name: 'Rabu', value: 500 },
    { name: 'Kamis', value: 200 },
    { name: 'Jumat', value: 600 },
    { name: 'Sabtu', value: 100 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Mission Control</h1>
            <p className="text-zinc-500">Overview of the examination system performance and resources.</p>
        </div>
        
        {/* Broadcast Announcement Bar */}
        <div className="bg-zinc-900 text-white p-4 rounded-3xl flex-1 max-w-xl flex items-center gap-4 shadow-xl border border-zinc-800">
            <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center animate-pulse">
                <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 flex items-center gap-2">
                <input 
                    type="text" 
                    placeholder="Broadcast pesan ke seluruh siswa..." 
                    className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-zinc-500"
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleBroadcast()}
                />
                <button 
                    onClick={handleBroadcast}
                    disabled={isSending || !announcement.trim()}
                    className="p-2 bg-white text-zinc-900 rounded-xl hover:bg-zinc-200 transition-all disabled:opacity-50"
                >
                    <Send className="w-4 h-4" />
                </button>
            </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <Zap className="w-6 h-6 text-blue-600" />
             <h2 className="text-xl font-bold italic font-serif">Token Ujian Real-time</h2>
          </div>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest bg-zinc-100 px-3 py-1 rounded-full">Updates every 5m</span>
        </div>

        {activeTokens.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeTokens.map((token: any) => (
                  <div key={token.id} className="bg-blue-600 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 border border-blue-500 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
                      <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
                          <Zap className="w-32 h-32" />
                      </div>
                      <div className="relative z-10">
                          <div className="flex items-center gap-2 mb-4">
                              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                              <span className="text-[10px] font-black tracking-widest uppercase opacity-70">Sesi Sedang Berjalan</span>
                          </div>
                          <h4 className="text-lg font-bold mb-1 truncate">{token.name}</h4>
                          <p className="text-xs opacity-60 mb-4">{data?.questionBanks?.find((b:any) => b.id === token.questionBankId)?.name || 'Paket Soal'}</p>
                          <div className="flex items-end justify-between border-t border-white/10 pt-4">
                              <div className="flex flex-col">
                                <span className="text-[10px] font-bold opacity-50 uppercase">Token Aktif</span>
                                <span className="text-5xl font-black font-mono tracking-tighter">{token.dynamicToken}</span>
                              </div>
                              <button 
                                onClick={() => {
                                    navigator.clipboard.writeText(token.dynamicToken);
                                    alert('Token disalin!');
                                }}
                                className="bg-white/20 hover:bg-white/30 p-2 rounded-xl backdrop-blur-sm transition-colors"
                              >
                                <ClipboardCheck className="w-5 h-5" />
                              </button>
                          </div>
                      </div>
                  </div>
              ))}
          </div>
        ) : (
          <div className="bg-zinc-50 border-2 border-dashed border-zinc-200 rounded-[32px] p-12 text-center">
             <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-zinc-300" />
             </div>
             <h3 className="font-bold text-zinc-900">Tidak Ada Ujian Aktif</h3>
             <p className="text-sm text-zinc-500 max-w-xs mx-auto mt-1">Aktifkan jadwal ujian pada menu Manajemen Ujian untuk memunculkan token otomatis di sini.</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex items-center gap-4 group hover:shadow-md transition-all">
            <div className={`${stat.color} p-3 rounded-xl text-white shadow-lg shadow-${stat.color.split('-')[1]}-200 group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">{stat.name}</p>
              <p className="text-2xl font-bold text-zinc-900 tracking-tight">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-zinc-400" />
              <h3 className="font-bold text-lg">Keaktifan Peserta</h3>
            </div>
            <select className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-zinc-900">
              <option>7 Hari Terakhir</option>
              <option>30 Hari Terakhir</option>
            </select>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="value" fill="#18181b" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-zinc-200 shadow-sm">
           <div className="flex items-center gap-2 mb-8">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-lg">Log Pelanggaran</h3>
            </div>
            <div className="space-y-6">
                {[1,2,3,4].map((i) => (
                    <div key={i} className="flex gap-4 pb-6 border-b border-zinc-100 last:border-0 last:pb-0">
                        <div className="w-10 h-10 shrink-0 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center font-bold">
                            P
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-zinc-900 truncate">Siswa {i} - Kelas X-A</p>
                            <p className="text-xs text-zinc-500 mb-1">Deteksi pindah tab (Pelanggaran ke-2)</p>
                            <p className="text-[10px] text-zinc-400 font-mono">12:0{i}:15 PM</p>
                        </div>
                    </div>
                ))}
            </div>
            <button className="w-full mt-6 py-3 border border-zinc-200 rounded-xl text-sm font-medium hover:bg-zinc-50 transition-colors">
                Lihat Semua Laporan
            </button>
        </div>
      </div>
    </div>
  );
}
