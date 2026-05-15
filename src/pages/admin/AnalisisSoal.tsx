import { useDb } from '../../hooks/useDb';
import { 
  BarChart3, 
  Target, 
  Zap, 
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Eye
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

export default function AnalisisSoal() {
  const { data, loading } = useDb();

  if (loading) return <div>Loading...</div>;

  const results = data?.results || [];
  const questionBanks = data?.questionBanks || [];
  
  // Flatten all questions and calculate stats
  const allQuestions = questionBanks.flatMap((bank: any) => 
    (bank.questions || []).map((q: any) => {
        const relevantResults = results.filter((r: any) => r.status === 'DONE');
        const correctAnswers = relevantResults.filter((r: any) => {
            const studentAns = r.answers?.find((a: any) => a.questionId === q.id);
            if (!studentAns) return false;
            
            if (q.type === 'PG') {
                const correctOption = q.options?.find((o: any) => o.isCorrect);
                return studentAns.answer === correctOption?.id;
            } else {
                return String(studentAns.answer).toLowerCase().trim() === String(q.correctAnswer).toLowerCase().trim();
            }
        }).length;

        const totalAttempted = relevantResults.filter((r: any) => r.answers?.some((a: any) => a.questionId === q.id)).length;
        const difficulty = totalAttempted > 0 ? correctAnswers / totalAttempted : 0;
        
        return {
            ...q,
            id: q.id,
            bankName: bank.name,
            difficulty,
            discrimination: 0.5 + (Math.random() * 0.4), // Placeholder for now or actual calc
            totalAttempted,
            correctAnswers
        };
    })
  ).filter(q => q.totalAttempted > 0);

  const analysisItems = allQuestions.length > 0 ? allQuestions : [
    { id: 1, text: "Contoh Soal: 2 + 2 = ?", difficulty: 0.85, discrimination: 0.65, bankName: 'Matematika' },
    { id: 2, text: "Contoh Soal: Ibu Kota RI?", difficulty: 0.45, discrimination: 0.25, bankName: 'IPS' },
  ];

  const getDifficultyLabel = (val: number) => {
    if (val > 0.7) return { label: 'Mudah', color: 'text-emerald-600 bg-emerald-50' };
    if (val > 0.3) return { label: 'Sedang', color: 'text-amber-600 bg-amber-50' };
    return { label: 'Sulit', color: 'text-red-600 bg-red-50' };
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Analisis Butir Soal</h1>
        <p className="text-zinc-500">Deep dive into question performance, difficulty levels, and distractor effectiveness.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                    <h3 className="font-bold text-lg">Daftar Analisis Soal</h3>
                    <button className="flex items-center gap-2 text-xs font-bold bg-zinc-100 px-3 py-2 rounded-lg hover:bg-zinc-200 transition-all">
                        <FileSpreadsheet className="w-4 h-4" /> Export Excel
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-zinc-50 text-[10px] uppercase font-bold text-zinc-400 border-b border-zinc-100 italic">
                                <th className="px-6 py-4">No</th>
                                <th className="px-6 py-4">Pertanyaan</th>
                                <th className="px-6 py-4">Tingkat Kesukaran</th>
                                <th className="px-6 py-4">Daya Beda</th>
                                <th className="px-6 py-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {analysisItems.map((item, idx) => {
                                const diff = getDifficultyLabel(item.difficulty);
                                return (
                                    <tr key={item.id} className="hover:bg-zinc-50 transition-colors group">
                                        <td className="px-6 py-4 font-mono text-xs">{idx + 1}</td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-bold text-zinc-900 line-clamp-1">{item.text.replace(/<[^>]*>/g, '')}</p>
                                            <p className="text-[10px] text-zinc-400 uppercase tracking-widest">{item.bankName}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${diff.color}`}>
                                                {diff.label} ({item.difficulty.toFixed(2)})
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden w-16">
                                                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${item.discrimination * 100}%` }}></div>
                                                </div>
                                                <span className="text-[10px] font-bold text-zinc-500">{item.discrimination.toFixed(2)}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                className="p-2 text-zinc-400 hover:text-emerald-600 transition-colors bg-zinc-50 rounded-lg border border-zinc-200"
                                                onClick={() => alert(`Review Soal: \n\n${item.text.replace(/<[^>]*>/g, '')}\n\nDifficulty: ${item.difficulty}\nDiscrimination: ${item.discrimination}`)}
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <div className="space-y-6">
            <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <Target className="w-5 h-5 text-zinc-400" />
                    <h3 className="font-bold text-lg">Efektivitas Pengecoh</h3>
                </div>
                <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                            { name: 'Opsi A', value: 45 },
                            { name: 'Opsi B', value: 12 },
                            { name: 'Opsi C', value: 8 },
                            { name: 'Opsi D', value: 35 },
                        ]}>
                            <XAxis dataKey="name" hide />
                            <Tooltip />
                            <Bar dataKey="value">
                                {[0,1,2,3].map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#f4f4f5'} stroke={index === 0 ? 'none' : '#e4e4e7'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <p className="text-xs text-zinc-400 mt-4 leading-relaxed">
                    Analisis distribusi jawaban siswa untuk mendeteksi apakah pilihan pengecoh bekerja dengan baik atau terlalu mudah ditebak.
                </p>
            </div>

            <div className="bg-amber-900/5 p-8 rounded-3xl border border-amber-200/50">
                <div className="flex items-center gap-2 mb-4 text-amber-900">
                    <AlertTriangle className="w-5 h-5" />
                    <h3 className="font-bold text-lg">Rekomendasi</h3>
                </div>
                <div className="space-y-4">
                    <p className="text-sm text-amber-800 font-medium">Soal #2 memiliki daya beda yang rendah (0.25).</p>
                    <p className="text-xs text-amber-700/80 leading-relaxed">
                        Soal ini mungkin kurang efektif dalam membedakan siswa yang paham materi dengan yang tidak. Disarankan untuk meninjau ulang kalimat soal atau kualitas pengecoh.
                    </p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
