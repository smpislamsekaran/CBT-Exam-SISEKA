import { useState } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  Calendar, 
  Clock, 
  Play, 
  Square, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Key,
  ShieldCheck,
  Power,
  Eye,
  Zap,
  FileText,
  Users
} from 'lucide-react';
import { motion } from 'motion/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ExamSchedule } from '../../types';

export default function ManajemenUjian() {
  const { data, updateKey, loading } = useDb();
  const [showModal, setShowModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [formData, setFormData] = useState<Partial<ExamSchedule>>({
    isActive: false,
    shuffleQuestions: true,
    shuffleOptions: true,
    securityKey: Math.random().toString(36).substring(2, 8).toUpperCase()
  });

  if (loading) return <div>Loading...</div>;

  const schedules = data?.examSchedules || [];

  const handleGenerateReport = async (schedule: ExamSchedule) => {
    setIsGenerating(true);
    const doc = new jsPDF();
    const bank = data?.questionBanks?.find((b: any) => b.id === schedule.questionBankId);
    const subject = data?.subjects?.find((s: any) => s.id === bank?.subjectId);
    const results = data?.results?.filter((r: any) => r.scheduleId === schedule.id) || [];
    const students = data?.students?.filter((s: any) => s.classId === bank?.classId) || [];
    
    // 1. BERITA ACARA PAGE
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('BERITA ACARA PELAKSANAAN UJIAN', 105, 20, { align: 'center' });
    doc.line(20, 25, 190, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const details = [
        ['Nama Ujian', `: ${schedule.name}`],
        ['Mata Pelajaran', `: ${subject?.name || '-'}`],
        ['Waktu', `: ${schedule.date} (${schedule.startTime} - ${schedule.endTime})`],
        ['Ruang', `: ${data?.rooms?.find((r: any) => r.id === data?.students?.find((s: any) => s.classId === bank?.classId)?.roomId)?.name || 'Default Room'}`],
    ];

    let startY = 40;
    details.forEach(detail => {
        doc.text(detail[0], 25, startY);
        doc.text(detail[1], 70, startY);
        startY += 7;
    });

    const stats = [
        ['Jumlah Peserta Seharusnya', `: ${students.length} orang`],
        ['Jumlah Peserta Hadir', `: ${results.length} orang`],
        ['Jumlah Peserta Tidak Hadir', `: ${students.length - results.length} orang`],
        ['Jumlah Pelanggaran Tercatat', `: ${results.reduce((acc: number, r: any) => acc + (r.violations?.length || 0), 0)} kasus`],
    ];

    startY += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('STATISTIK KEHADIRAN & PELAKSANAAN', 25, startY);
    doc.setFont('helvetica', 'normal');
    startY += 7;
    stats.forEach(stat => {
        doc.text(stat[0], 25, startY);
        doc.text(stat[1], 70, startY);
        startY += 7;
    });

    // Violation Logs Table
    startY += 10;
    doc.setFont('helvetica', 'bold');
    doc.text('LOG PELANGGARAN PESERTA', 25, startY);
    
    const violationsData = results.flatMap((r: any) => {
        const student = students.find(s => s.id === r.studentId);
        return (r.violations || []).map((v: any) => [
            student?.name || 'Unknown',
            v.type,
            v.message,
            new Date(v.time).toLocaleTimeString()
        ]);
    });

    autoTable(doc, {
        startY: startY + 5,
        head: [['Nama Siswa', 'Tipe', 'Pesan', 'Waktu']],
        body: violationsData.length > 0 ? violationsData : [['-', 'Tidak ada pelanggaran', '-', '-']],
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59] }
    });

    // Signatures
    let finalY = (doc as any).lastAutoTable.finalY + 30;
    doc.text('Tanda Tangan Pengawas,', 140, finalY);
    doc.line(140, finalY + 20, 180, finalY + 20);
    doc.text('( ___________________ )', 140, finalY + 25);

    // 2. DAFTAR HADIR PAGE
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('DAFTAR HADIR PESERTA UJIAN', 105, 20, { align: 'center' });
    doc.line(20, 25, 190, 25);

    const attendanceData = students.map((s: any, idx: number) => {
        const result = results.find(r => r.studentId === s.id);
        return [
            idx + 1,
            s.name,
            s.nis,
            result ? (result.status === 'DONE' ? 'Selesai' : 'Sedang Mengerjakan') : 'Tidak Hadir',
            result ? new Date(result.startTime).toLocaleTimeString() : '-',
            '' // Signature space
        ];
    });

    autoTable(doc, {
        startY: 40,
        head: [['No', 'Nama Siswa', 'NIS', 'Status', 'Jam Mulai', 'Tanda Tangan']],
        body: attendanceData,
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59] },
        columnStyles: {
            0: { cellWidth: 10 },
            5: { cellWidth: 40 }
        }
    });

    doc.save(`Berita_Acara_${schedule.name}_${new Date().toISOString().split('T')[0]}.pdf`);
    setIsGenerating(false);
  };

  const handleCreate = () => {
    const newSchedule: ExamSchedule = {
      id: crypto.randomUUID(),
      ...formData as any
    };
    updateKey('examSchedules', [...schedules, newSchedule]);
    setShowModal(false);
  };

  const toggleStatus = (id: string) => {
    updateKey('examSchedules', schedules.map((s: any) => 
      s.id === id ? { ...s, isActive: !s.isActive } : s
    ));
  };

  const handleDelete = (id: string) => {
    if (confirm('Hapus jadwal ujian ini?')) {
        updateKey('examSchedules', schedules.filter((s: any) => s.id !== id));
    }
  };

  const getBankName = (id: string) => data?.questionBanks?.find((b: any) => b.id === id)?.name || '-';

  return (
    <div className="space-y-8">
       <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Manajemen Ujian</h1>
        <p className="text-zinc-500">Configure schedules, activate tests, and monitor participant status.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-8 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                <div>
                     <h3 className="font-bold text-xl italic font-serif">Jadwal Ujian Aktif</h3>
                     <p className="text-sm text-zinc-400">Total {schedules.length} jadwal terdaftar</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="bg-zinc-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-zinc-800 transition-all shadow-lg"
                >
                    <Plus className="w-5 h-5" />
                    Buat Jadwal Baru
                </button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-zinc-50 text-[10px] uppercase tracking-widest text-zinc-400 font-bold border-b border-zinc-100 italic">
                            <th className="px-8 py-4">Status</th>
                            <th className="px-8 py-4">Nama Ujian / Paket</th>
                            <th className="px-8 py-4">Waktu & Durasi</th>
                            <th className="px-8 py-4">Security Key</th>
                            <th className="px-8 py-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {schedules.map((s: any) => (
                            <tr key={s.id} className="hover:bg-zinc-50 transition-colors group">
                                <td className="px-8 py-6">
                                    <button 
                                        onClick={() => toggleStatus(s.id)}
                                        className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                                            s.isActive 
                                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                                            : 'bg-zinc-50 text-zinc-400 border-zinc-200'
                                        }`}
                                    >
                                        <Power className="w-3 h-3" />
                                        {s.isActive ? 'AKTIF' : 'NON-AKTIF'}
                                    </button>
                                </td>
                                <td className="px-8 py-6">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <p className="font-bold text-zinc-900">{s.name}</p>
                                            {s.dynamicToken && (
                                                <div className="flex items-center gap-1 bg-blue-600 text-white px-2 py-0.5 rounded-full animate-pulse shadow-[0_0_8px_rgba(37,99,235,0.4)]">
                                                    <Zap className="w-2.5 h-2.5 fill-current" />
                                                    <span className="text-[9px] font-black tracking-widest">{s.dynamicToken}</span>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-zinc-400">{getBankName(s.questionBankId)}</p>
                                    </div>
                                </td>
                                <td className="px-8 py-6">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2 text-sm text-zinc-600">
                                            <Calendar className="w-3 h-3" /> {s.date}
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                                            <Clock className="w-3 h-3" /> {s.startTime} - {s.endTime} ({s.duration}m)
                                        </div>
                                    </div>
                                </td>
                                <td className="px-8 py-6 font-mono text-sm font-bold text-blue-600 tracking-widest">
                                    {s.securityKey}
                                </td>
                                <td className="px-8 py-6 text-right">
                                    <div className="flex items-center justify-end gap-3">
                                        <button 
                                            onClick={() => handleGenerateReport(s)}
                                            disabled={isGenerating}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm group/btn" 
                                            title="Cetak Berita Acara & Daftar Hadir"
                                        >
                                            <FileText className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} />
                                            <span className="text-[10px] font-black uppercase tracking-tighter">Laporan</span>
                                        </button>
                                        <div className="flex items-center gap-1 border-l border-zinc-100 pl-3">
                                            <button className="p-2 text-zinc-400 hover:text-emerald-500 border border-zinc-50 hover:border-zinc-200 rounded-lg transition-all" title="Review Detail">
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button className="p-2 text-zinc-400 hover:text-zinc-600 border border-zinc-50 hover:border-zinc-200 rounded-lg transition-all" title="Reset Peserta">
                                                <RotateCcw className="w-4 h-4" />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(s.id)}
                                                className="p-2 text-zinc-400 hover:text-red-500 border border-zinc-50 hover:border-zinc-200 rounded-lg transition-all" title="Hapus">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>

      {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl">
                 <h3 className="text-2xl font-bold mb-6 italic font-serif flex items-center gap-3">
                    <ShieldCheck className="w-6 h-6 text-blue-600" />
                    Penjadwalan Ujian
                 </h3>
                 <div className="space-y-4 mb-8">
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Nama Ujian</label>
                        <input 
                            type="text" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Pilih Paket Soal</label>
                        <select 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={formData.questionBankId || ''} onChange={(e) => setFormData({ ...formData, questionBankId: e.target.value })}
                        >
                            <option value="">Pilih Bank Soal</option>
                            {data?.questionBanks?.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Tanggal</label>
                            <input 
                                type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={formData.date || ''} onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Durasi (Menit)</label>
                            <input 
                                type="number" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={formData.duration || ''} onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Sesi Ujian (Load Balancing)</label>
                        <select 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={formData.sessionId || ''} onChange={(e) => setFormData({ ...formData, sessionId: e.target.value })}
                        >
                            <option value="">Pilih Sesi</option>
                            {data?.sessions?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Jam Mulai</label>
                            <input 
                                type="time" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={formData.startTime || ''} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Jam Selesai</label>
                            <input 
                                type="time" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={formData.endTime || ''} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-6 pt-2">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" checked={formData.shuffleQuestions} onChange={(e) => setFormData({ ...formData, shuffleQuestions: e.target.checked })} />
                            <span className="text-xs font-bold text-zinc-600">Acak Soal</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" checked={formData.shuffleOptions} onChange={(e) => setFormData({ ...formData, shuffleOptions: e.target.checked })} />
                            <span className="text-xs font-bold text-zinc-600">Acak Opsi</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input type="checkbox" checked={formData.lockdownMode} onChange={(e) => setFormData({ ...formData, lockdownMode: e.target.checked })} />
                            <span className="text-xs font-bold text-red-600 flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3" /> Browser Lockdown
                            </span>
                        </label>
                    </div>
                 </div>
                 <div className="flex gap-4">
                    <button onClick={() => setShowModal(false)} className="flex-1 font-bold py-4 text-zinc-500 hover:bg-zinc-100 rounded-2xl uppercase tracking-widest text-xs">Batalkan</button>
                    <button onClick={handleCreate} className="flex-1 font-bold py-4 bg-zinc-900 text-white rounded-2xl shadow-lg uppercase tracking-widest text-xs">Simpan Jadwal</button>
                 </div>
            </motion.div>
          </div>
      )}
    </div>
  );
}
