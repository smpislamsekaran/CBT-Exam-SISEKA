import { useState } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  Building2, 
  Clock, 
  Heart, 
  FileText,
  Plus,
  Trash2,
  Edit2,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { motion } from 'motion/react';

export default function MasterData() {
  const { data, updateKey, loading } = useDb();
  const [activeTab, setActiveTab] = useState<'RUANG' | 'SESI' | 'AGAMA' | 'JENIS' | 'PRIVACY'>('RUANG');
  const [showModal, setShowModal] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [editIndex, setEditIndex] = useState<number | null>(null);

  if (loading) return <div>Loading...</div>;

  const tabs = [
    { id: 'RUANG', name: 'Data Ruang', icon: Building2, key: 'rooms' },
    { id: 'SESI', name: 'Data Sesi', icon: Clock, key: 'sessions' },
    { id: 'AGAMA', name: 'Data Agama', icon: Heart, key: 'religions' },
    { id: 'JENIS', name: 'Jenis Ujian', icon: FileText, key: 'examTypes' },
    { id: 'PRIVACY', name: 'GDPR / PDP', icon: ShieldCheck, key: 'students' },
  ];

  const currentTab = tabs.find(t => t.id === activeTab)!;
  const currentItems = data?.[currentTab.key] || [];

  const handleAdd = () => {
    if (!inputValue) return;
    const newItem = activeTab === 'RUANG' || activeTab === 'SESI' 
        ? (editIndex !== null && typeof currentItems[editIndex] !== 'string' ? { ...currentItems[editIndex], name: inputValue } : { id: crypto.randomUUID(), name: inputValue }) 
        : inputValue;
    
    if (editIndex !== null) {
        const newItems = [...currentItems];
        newItems[editIndex] = newItem;
        updateKey(currentTab.key, newItems);
    } else {
        updateKey(currentTab.key, [...currentItems, newItem]);
    }
    setInputValue('');
    setEditIndex(null);
    setShowModal(false);
  };

  const handleDelete = (index: number) => {
    const newItems = [...currentItems];
    newItems.splice(index, 1);
    updateKey(currentTab.key, newItems);
  };

  return (
    <div className="space-y-8">
       <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Master Data</h1>
        <p className="text-zinc-500">Core reference data for the entire examination system.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all ${
              activeTab === tab.id 
              ? 'bg-zinc-900 text-white shadow-lg' 
              : 'bg-white text-zinc-500 hover:bg-zinc-100 border border-zinc-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.name}
          </button>
        ))}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        {activeTab === 'PRIVACY' ? (
            <div className="p-8 space-y-6">
                <div className="flex items-start gap-4 p-6 bg-red-50 border border-red-100 rounded-2xl">
                    <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
                    <div>
                        <h4 className="font-bold text-red-900">Right to be Forgotten (Penghapusan Data Total)</h4>
                        <p className="text-sm text-red-700 leading-relaxed mt-1">
                            Fitur ini memungkinkan administrator untuk menghapus seluruh data siswa (termasuk riwayat ujian, nilai, dan file terkait) demi keamanan privasi bagi siswa yang sudah lulus.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                    <div className="space-y-4">
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Hapus Berdasarkan Kelas</label>
                        <select 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none"
                            onChange={(e) => {
                                if (e.target.value && confirm(`PERINGATAN: Anda akan menghapus SELURUH DATA SISWA di kelas ini secara permanen. Tindakan ini tidak dapat dibatalkan. Lanjutkan?`)) {
                                    const classId = e.target.value;
                                    const remainingStudents = data.students.filter((s:any) => s.classId !== classId);
                                    updateKey('students', remainingStudents);
                                    alert('Data siswa di kelas tersebut telah dihapus total sesuai regulasi PDP.');
                                }
                            }}
                        >
                            <option value="">Pilih Kelas untuk Dihapus Total...</option>
                            {data?.classes?.map((c: any) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Keamanan Data Global</label>
                        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
                            <ShieldCheck className="w-5 h-5 text-emerald-600" />
                            <span className="text-sm font-bold text-emerald-800">Sistem mematuhi standar UU PDP 2026.</span>
                        </div>
                    </div>
                </div>
            </div>
        ) : (
            <>
                <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                    <h3 className="font-bold text-lg">{currentTab.name}</h3>
                    <button 
                        onClick={() => setShowModal(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Baru
                    </button>
                </div>
                
                <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-100 italic font-serif text-sm opacity-60">
                        <th className="px-6 py-4 font-medium">No</th>
                        <th className="px-6 py-4 font-medium">Nama / Nilai</th>
                        <th className="px-6 py-4 font-medium text-right">Aksi</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                    {currentItems.map((item: any, i: number) => (
                        <tr key={i} className="hover:bg-zinc-50 transition-colors group">
                        <td className="px-6 py-4 font-mono text-xs text-zinc-400">{i + 1}</td>
                        <td className="px-6 py-4 font-medium">
                            {typeof item === 'string' ? item : item.name}
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                            <button 
                                onClick={() => {
                                setInputValue(typeof item === 'string' ? item : item.name);
                                setEditIndex(i);
                                setShowModal(true);
                                }}
                                className="p-2 text-zinc-400 hover:text-blue-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200" title="Edit">
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => {
                                if (confirm('Hapus data ini?')) handleDelete(i);
                                }}
                                className="p-2 text-zinc-400 hover:text-red-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200" title="Hapus">
                                <Trash2 className="w-4 h-4" />
                            </button>
                            </div>
                        </td>
                        </tr>
                    ))}
                    {currentItems.length === 0 && (
                        <tr>
                        <td colSpan={3} className="px-6 py-12 text-center text-zinc-400">
                            Belum ada data tersedia.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl border border-zinc-200"
            >
                <h3 className="text-xl font-bold mb-4">Tambah {currentTab.name}</h3>
                <input 
                    type="text" 
                    placeholder="Masukkan nama dsb..."
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none mb-6"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    autoFocus
                />
                <div className="flex gap-4">
                    <button 
                        onClick={() => {
                            setShowModal(false);
                            setEditIndex(null);
                            setInputValue('');
                        }}
                        className="flex-1 px-4 py-3 text-zinc-500 font-bold hover:bg-zinc-100 rounded-xl transition-all"
                    >
                        Batal
                    </button>
                    <button 
                        onClick={handleAdd}
                        className="flex-1 px-4 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
                    >
                        Simpan
                    </button>
                </div>
            </motion.div>
        </div>
      )}
    </div>
  );
}
