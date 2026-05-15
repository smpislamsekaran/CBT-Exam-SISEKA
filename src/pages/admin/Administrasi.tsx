import { useState } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  Users, 
  UserSquare2, 
  BookMarked, 
  Network,
  GraduationCap,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  Download,
  Eye,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export default function Administrasi() {
  const { data, updateKey, loading } = useDb();
  const [activeTab, setActiveTab] = useState<'JURUSAN' | 'KELAS' | 'MAPEL' | 'GURU' | 'SISWA'>('JURUSAN');
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [formData, setFormData] = useState<any>({ religion: 'Islam' });
  const [searchTerm, setSearchTerm] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  if (loading) return <div>Loading...</div>;

  const handlePrintCards = async () => {
    setIsGenerating(true);
    const doc = new jsPDF();
    const students = data?.students || [];
    
    // Config
    const cardWidth = 90;
    const cardHeight = 55;
    const margin = 10;
    let x = margin;
    let y = margin;

    for (let i = 0; i < students.length; i++) {
        const student = students[i];
        const studentClass = data?.classes?.find((c: any) => c.id === student.classId)?.name || '-';
        
        // Draw Card Border
        doc.setDrawColor(200);
        doc.roundedRect(x, y, cardWidth, cardHeight, 3, 3);
        
        // Header
        doc.setFillColor(30, 41, 59); // zinc-800
        doc.roundedRect(x, y, cardWidth, 12, 3, 3, 'F');
        doc.setTextColor(255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('KARTU PESERTA UJIAN CBT', x + cardWidth / 2, y + 8, { align: 'center' });
        
        // Content
        doc.setTextColor(0);
        doc.setFontSize(8);
        doc.text(`Nama: ${student.name}`, x + 5, y + 20);
        doc.text(`Kelas: ${studentClass}`, x + 5, y + 25);
        doc.text(`Username: ${student.username}`, x + 5, y + 35);
        doc.text(`Password: 123456`, x + 5, y + 40); // Default password for now
        
        // QR Code
        const qrContent = JSON.stringify({ u: student.username, p: '123456' });
        const qrDataUrl = await QRCode.toDataURL(qrContent, { margin: 1, width: 100 });
        doc.addImage(qrDataUrl, 'PNG', x + cardWidth - 25, y + 15, 20, 20);
        
        doc.setFontSize(6);
        doc.setTextColor(150);
        doc.text('Scan untuk Login Cepat', x + cardWidth - 15, y + 38, { align: 'center' });

        // Update coordinates for next card
        x += cardWidth + 10;
        if (x + cardWidth > 210) {
            x = margin;
            y += cardHeight + 10;
        }
        
        if (y + cardHeight > 290) {
            doc.addPage();
            x = margin;
            y = margin;
        }
    }

    doc.save(`Kartu_Ujian_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsGenerating(false);
  };

  const tabs = [
    { id: 'JURUSAN', name: 'Jurusan', icon: Network, key: 'departments' },
    { id: 'KELAS', name: 'Kelas', icon: GraduationCap, key: 'classes' },
    { id: 'MAPEL', name: 'Mata Pelajaran', icon: BookMarked, key: 'subjects' },
    { id: 'GURU', name: 'Data Guru', icon: UserSquare2, key: 'teachers' },
    { id: 'SISWA', name: 'Data Siswa', icon: Users, key: 'students' },
  ];

  const currentTab = tabs.find(t => t.id === activeTab)!;
  const currentItems = data?.[currentTab.key] || [];

  const handleAdd = () => {
    if (formData.id) {
        updateKey(currentTab.key, currentItems.map((it: any) => it.id === formData.id ? formData : it));
    } else {
        const newItem = { id: crypto.randomUUID(), ...formData };
        updateKey(currentTab.key, [...currentItems, newItem]);
    }
    setFormData({});
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    updateKey(currentTab.key, currentItems.filter((item: any) => item.id !== id));
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const dataImport = XLSX.utils.sheet_to_json(ws);
      
      const newItems = dataImport.map((row: any) => ({
        id: crypto.randomUUID(),
        name: row.Nama || row.name,
        username: row.Username || row.username || (row.NIS || row.nis),
        nis: row.NIS || row.nis || '',
        classId: row.KelasID || row.classId || '',
        religion: row.Agama || row.religion || 'Islam'
      }));

      updateKey(currentTab.key, [...currentItems, ...newItems]);
    };
    reader.readAsBinaryString(file);
  };

  const getDepartmentName = (id: string) => data?.departments?.find((d: any) => d.id === id)?.name || '-';

  return (
    <div className="space-y-8">
       <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Administrasi Sekolah</h1>
        <p className="text-zinc-500">Manage organizational structures, personnel, and students.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-3 px-6 py-4 rounded-xl font-medium transition-all ${
              activeTab === tab.id 
              ? 'bg-zinc-900 text-white shadow-xl scale-105 z-10' 
              : 'bg-white text-zinc-500 hover:bg-zinc-100 border border-zinc-200'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.name}
          </button>
        ))}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-zinc-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <h3 className="font-bold text-lg">{currentTab.name}</h3>
                {activeTab === 'SISWA' && (
                    <div className="flex gap-2">
                        <label className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg cursor-pointer border border-emerald-100 hover:bg-emerald-100 transition-colors">
                            <FileSpreadsheet className="w-4 h-4" />
                            Import Excel
                            <input type="file" className="hidden" accept=".xlsx,.xls" onChange={handleImportExcel} />
                        </label>
                        <button 
                            onClick={handlePrintCards}
                            disabled={isGenerating}
                            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 text-white text-xs font-bold rounded-lg hover:bg-black transition-colors disabled:opacity-50"
                        >
                            <Download className="w-4 h-4" />
                            {isGenerating ? 'Generating...' : 'Cetak Kartu'}
                        </button>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-2 flex-1 max-w-md">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                    <input 
                        type="text" 
                        placeholder={`Cari ${currentTab.name}...`}
                        className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-zinc-900"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <button 
                    onClick={() => {
                        setFormData({});
                        setShowModal(true);
                    }}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 shrink-0"
                >
                    <Plus className="w-4 h-4" />
                    Tambah
                </button>
            </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-100 italic font-serif text-sm opacity-60">
                <th className="px-6 py-4 font-medium">No</th>
                <th className="px-6 py-4 font-medium">Nama</th>
                <th className="px-6 py-4 font-medium">Kode / Detail</th>
                <th className="px-6 py-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {currentItems.filter((it:any) => it.name?.toLowerCase().includes(searchTerm.toLowerCase())).map((item: any, i: number) => (
                <tr key={item.id} className="hover:bg-zinc-50 transition-colors group">
                  <td className="px-6 py-4 font-mono text-xs text-zinc-400">{i + 1}</td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-zinc-900">{item.name}</p>
                    {item.nis && <p className="text-[10px] text-zinc-400 font-mono tracking-tighter">NIS: {item.nis}</p>}
                    {item.nip && <p className="text-[10px] text-zinc-400 font-mono tracking-tighter">NIP: {item.nip}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-zinc-500">
                      {activeTab === 'KELAS' ? getDepartmentName(item.departmentId) : (item.code || item.username || '-')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => setShowDetail(item)}
                        className="p-2 text-zinc-400 hover:text-emerald-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200" title="Review">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                            setFormData(item);
                            setShowModal(true);
                        }}
                        className="p-2 text-zinc-400 hover:text-blue-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200" title="Edit">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                            if(confirm('Hapus data ini?')) handleDelete(item.id);
                        }}
                        className="p-2 text-zinc-400 hover:text-red-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {currentItems.length === 0 && (
                <tr>
                   <td colSpan={4} className="px-6 py-12 text-center text-zinc-400 italic">
                      Belum ada data tersedia. Silakan tambah atau import data.
                   </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl border border-zinc-200"
            >
                <h3 className="text-xl font-bold mb-6 italic font-serif">Input Data {currentTab.name}</h3>
                <div className="space-y-4 mb-8">
                    <div>
                        <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Nama Lengkap</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900"
                            placeholder="Contoh: Matematika / Teknik Informatika..."
                            value={formData.name || ''}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    {activeTab === 'KELAS' && (
                         <div>
                            <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Jurusan</label>
                            <select 
                                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={formData.departmentId || ''}
                                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                            >
                                <option value="">Pilih Jurusan</option>
                                {data?.departments?.map((d: any) => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                            </select>
                         </div>
                    )}
                    {(activeTab === 'JURUSAN' || activeTab === 'MAPEL') && (
                        <div>
                             <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Kode</label>
                            <input 
                                type="text" 
                                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
                                placeholder="Contoh: TKJ / MAT-X"
                                value={formData.code || ''}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            />
                        </div>
                    )}
                    {(activeTab === 'GURU' || activeTab === 'SISWA') && (
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">{activeTab === 'GURU' ? 'NIP' : 'NIS'}</label>
                                <input 
                                    type="text" 
                                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
                                    value={formData[activeTab === 'GURU' ? 'nip' : 'nis'] || ''}
                                    onChange={(e) => setFormData({ ...formData, [activeTab === 'GURU' ? 'nip' : 'nis']: e.target.value })}
                                />
                             </div>
                             <div>
                                <label className="text-xs font-bold text-zinc-400 uppercase mb-1 block">Username</label>
                                <input 
                                    type="text" 
                                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
                                    value={formData.username || ''}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                             </div>
                        </div>
                    )}
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={() => setShowModal(false)}
                        className="flex-1 px-4 py-4 text-zinc-500 font-bold hover:bg-zinc-100 rounded-xl transition-all"
                    >
                        Batalkan
                    </button>
                    <button 
                        onClick={handleAdd}
                        className="flex-1 px-4 py-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all shadow-lg"
                    >
                        Simpan Data
                    </button>
                </div>
            </motion.div>
        </div>
      )}

      {showDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
             <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative">
                  <button onClick={() => setShowDetail(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900">
                      <Plus className="w-6 h-6 rotate-45" />
                  </button>
                  <div className="text-center space-y-4">
                      <div className="w-24 h-24 bg-zinc-100 rounded-full mx-auto flex items-center justify-center border-4 border-white shadow-lg overflow-hidden">
                          {showDetail.photo ? <img src={showDetail.photo} alt="P" /> : <UserSquare2 className="w-12 h-12 text-zinc-300" />}
                      </div>
                      <div>
                          <h3 className="text-2xl font-bold font-serif italic text-zinc-900">{showDetail.name}</h3>
                          <p className="text-sm font-bold text-blue-600 uppercase tracking-widest">{activeTab}</p>
                      </div>
                      <div className="bg-zinc-50 p-6 rounded-2xl flex flex-col gap-3 text-left border border-zinc-100">
                           <div className="flex justify-between border-b border-zinc-100 pb-2">
                               <span className="text-xs font-bold text-zinc-400 uppercase">IDENTITAS</span>
                               <span className="text-sm font-mono text-zinc-900">{showDetail.nis || showDetail.nip || '-'}</span>
                           </div>
                           <div className="flex justify-between border-b border-zinc-100 pb-2">
                               <span className="text-xs font-bold text-zinc-400 uppercase">USERNAME</span>
                               <span className="text-sm font-mono text-zinc-900">{showDetail.username || '-'}</span>
                           </div>
                           <div className="flex justify-between">
                               <span className="text-xs font-bold text-zinc-400 uppercase">RELIGION</span>
                               <span className="text-sm text-zinc-900">{showDetail.religion || 'Islam'}</span>
                           </div>
                      </div>
                      <button onClick={() => setShowDetail(null)} className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl shadow-lg">Tutup</button>
                  </div>
             </motion.div>
          </div>
      )}
    </div>
  );
}
