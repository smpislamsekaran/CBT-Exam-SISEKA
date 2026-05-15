import { useState, useRef, useEffect } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  FileText, 
  FileAudio, 
  Image as ImageIcon, 
  Plus, 
  Trash2, 
  Upload, 
  CheckCircle2, 
  XCircle,
  Hash,
  Type,
  Music,
  Download,
  Shuffle,
  Sigma
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as mammoth from 'mammoth';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import 'katex/dist/katex.min.css';
import katex from 'katex';
import { Question, QuestionBank, QuestionType } from '../../types';

// Assign katex to window for Quill formula module
if (typeof window !== 'undefined') {
    (window as any).katex = katex;
}

const QUILL_MODULES = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'script': 'sub'}, { 'script': 'super' }],
    ['formula', 'image', 'video'],
    ['clean'],
    [{ 'color': [] }, { 'background': [] }],
    ['table']
  ],
};

export default function BankSoal() {
  const { data, updateKey, loading } = useDb();
  const [selectedBank, setSelectedBank] = useState<QuestionBank | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [bankFormData, setBankFormData] = useState<any>({});
  const [questionFormData, setQuestionFormData] = useState<Partial<Question>>({
    type: 'PG',
    options: [{ id: '1', text: '', isCorrect: true }, { id: '2', text: '', isCorrect: false }]
  });

  if (loading) return <div>Loading...</div>;

  const banks = data?.questionBanks || [];

  const handleDeleteBank = (e: React.MouseEvent, bankId: string) => {
    e.stopPropagation();
    if (confirm('Hapus seluruh paket soal ini?')) {
        updateKey('questionBanks', banks.filter((b: any) => b.id !== bankId));
    }
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!selectedBank) return;
    if (confirm('Hapus soal ini?')) {
        const updatedBanks = banks.map((b: any) => 
            b.id === selectedBank.id ? { ...b, questions: b.questions.filter((q: any) => q.id !== questionId) } : b
        );
        updateKey('questionBanks', updatedBanks);
        setSelectedBank(updatedBanks.find((b: any) => b.id === selectedBank.id));
    }
  };

  const handleCreateBank = () => {
    const newBank: QuestionBank = {
      id: crypto.randomUUID(),
      name: bankFormData.name,
      subjectId: bankFormData.subjectId,
      classId: bankFormData.classId,
      teacherId: 'admin', // for now
      examType: bankFormData.examType,
      questions: [],
      createdAt: new Date().toISOString(),
      status: 'DRAFT'
    };
    updateKey('questionBanks', [...banks, newBank]);
    setBankFormData({});
    setShowModal(false);
  };

  const handleAddQuestion = () => {
    if (!selectedBank) return;
    const newQuestion: Question = {
      id: crypto.randomUUID(),
      type: questionFormData.type as QuestionType,
      text: questionFormData.text || '',
      options: questionFormData.options,
      correctAnswer: questionFormData.correctAnswer,
      points: Number(questionFormData.points) || 1,
      image: questionFormData.image,
      audio: questionFormData.audio,
      category: questionFormData.category,
      status: 'DRAFT'
    };

    const updatedBanks = banks.map((b: any) => 
      b.id === selectedBank.id ? { ...b, questions: [...b.questions, newQuestion] } : b
    );
    updateKey('questionBanks', updatedBanks);
    const updatedSelected = updatedBanks.find((b: any) => b.id === selectedBank.id);
    setSelectedBank(updatedSelected);
    setShowQuestionModal(false);
    setQuestionFormData({ type: 'PG', options: [{ id: '1', text: '', isCorrect: true }, { id: '2', text: '', isCorrect: false }] });
  };

  const handleImportWord = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedBank) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
        const arrayBuffer = evt.target?.result as ArrayBuffer;
        const result = await mammoth.extractRawText({ arrayBuffer });
        const text = result.value;
        
        // Simple parser for demonstrative purposes: splitting by number pattern
        const questionTexts = text.split(/\d+\./).filter(t => t.trim().length > 0);
        
        const newQuestions: Question[] = questionTexts.map(t => {
            const lines = t.trim().split('\n');
            return {
                id: crypto.randomUUID(),
                type: 'PG',
                text: lines[0],
                options: lines.slice(1).map((l, idx) => ({ id: crypto.randomUUID(), text: l, isCorrect: idx === 0 })),
                points: 1
            };
        });

        const updatedBanks = banks.map((b: any) => 
          b.id === selectedBank.id ? { ...b, questions: [...b.questions, ...newQuestions] } : b
        );
        updateKey('questionBanks', updatedBanks);
        setSelectedBank(updatedBanks.find((b: any) => b.id === selectedBank.id));
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Bank Soal</h1>
        <p className="text-zinc-500">Create, manage, and import question packages for examinations.</p>
      </div>

      {!selectedBank ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <button 
            onClick={() => setShowModal(true)}
            className="h-64 border-2 border-dashed border-zinc-200 rounded-3xl flex flex-col items-center justify-center gap-4 text-zinc-400 hover:border-zinc-400 hover:text-zinc-600 transition-all bg-white shadow-sm"
          >
            <Plus className="w-12 h-12" />
            <span className="font-bold">Buat Paket Soal Baru</span>
          </button>
          {banks.map((bank: any) => (
            <motion.div 
               layoutId={bank.id}
               onClick={() => setSelectedBank(bank)}
               key={bank.id} 
               className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm cursor-pointer hover:shadow-xl transition-all group relative overflow-hidden"
            >
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <FileText className="w-24 h-24 rotate-12" />
                </div>
                <div className="relative z-10">
                    <div className="flex justify-between items-start">
                        <div className="flex flex-col gap-2">
                            <span className="bg-zinc-100 text-zinc-500 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest w-fit">{bank.examType}</span>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded border tracking-tighter w-fit ${
                                bank.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                bank.status === 'REJECTED' ? 'bg-red-50 text-red-600 border-red-100' : 
                                'bg-zinc-100 text-zinc-500 border-zinc-200'
                            }`}>
                                {bank.status || 'DRAFT'}
                            </span>
                        </div>
                        <button 
                            onClick={(e) => handleDeleteBank(e, bank.id)}
                            className="p-2 text-zinc-400 hover:text-red-500 transition-colors bg-zinc-50 rounded-lg border border-zinc-200"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    <h3 className="text-xl font-bold mt-4 mb-2 text-zinc-900 leading-tight">{bank.name}</h3>
                    <div className="space-y-1 mb-6">
                        <p className="text-sm text-zinc-400 flex items-center gap-2"><BookMarked className="w-3 h-3" /> Mapel ID: {bank.subjectId}</p>
                        <p className="text-sm text-zinc-400 flex items-center gap-2"><GraduationCap className="w-3 h-3" /> Kelas ID: {bank.classId}</p>
                    </div>
                    <div className="pt-4 border-t border-zinc-100 flex items-center justify-between">
                        <p className="text-sm font-bold text-blue-600">{bank.questions?.length || 0} Soal</p>
                        <div className="flex -space-x-2">
                             <div className="w-8 h-8 rounded-full border-2 border-white bg-zinc-100 text-[10px] flex items-center justify-center font-bold text-zinc-500">TC</div>
                        </div>
                    </div>
                </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <button onClick={() => setSelectedBank(null)} className="text-sm font-bold flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors">
                    &larr; Kembali ke Daftar
                </button>
                <div className="flex gap-2">
                    <label className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 text-sm font-bold rounded-xl cursor-pointer hover:bg-blue-100 transition-all border border-blue-100">
                        <FileText className="w-4 h-4" />
                        Import Word (.docx)
                        <input type="file" className="hidden" accept=".docx" onChange={handleImportWord} />
                    </label>
                    <button 
                        onClick={() => setShowQuestionModal(true)}
                        className="bg-zinc-900 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-zinc-200"
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Soal
                    </button>
                </div>
            </div>

            <div className="bg-zinc-900 text-white p-8 rounded-3xl shadow-xl flex items-end justify-between overflow-hidden relative">
                <div className="relative z-10 w-full">
                    <div className="flex items-center justify-between gap-4 mb-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-3xl font-extrabold tracking-tight italic font-serif ">{selectedBank.name}</h2>
                            <span className={`text-xs font-black px-3 py-1 rounded-full border ${
                                selectedBank.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 
                                selectedBank.status === 'REJECTED' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 
                                'bg-zinc-700 text-zinc-400 border-zinc-600'
                            }`}>
                                {selectedBank.status || 'DRAFT'}
                            </span>
                        </div>
                        <div className="flex gap-2">
                             <button 
                                onClick={() => {
                                    const updatedBanks = banks.map((b: any) => b.id === selectedBank.id ? { ...b, status: 'APPROVED' } : b);
                                    updateKey('questionBanks', updatedBanks);
                                    setSelectedBank({ ...selectedBank, status: 'APPROVED' });
                                }}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-lg"
                             >
                                APPROVE BANK
                             </button>
                             <button 
                                onClick={() => {
                                    const updatedBanks = banks.map((b: any) => b.id === selectedBank.id ? { ...b, status: 'REJECTED' } : b);
                                    updateKey('questionBanks', updatedBanks);
                                    setSelectedBank({ ...selectedBank, status: 'REJECTED' });
                                }}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-lg"
                             >
                                REJECT BANK
                             </button>
                        </div>
                    </div>
                    <div className="flex gap-4 text-zinc-400 text-sm font-mono">
                        <span>QUESTIONS: {selectedBank.questions.length}</span>
                        <span>•</span>
                        <span>CREATED: {new Date(selectedBank.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
                 <div className="absolute -bottom-4 right-8 opacity-10">
                    <FileText className="w-32 h-32" />
                </div>
            </div>

            <div className="space-y-4 pb-20">
                {selectedBank.questions.map((q, idx) => (
                    <div key={q.id} className="bg-white border border-zinc-200 rounded-2xl p-6 hover:border-zinc-400 transition-all group">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-3">
                                    <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-xs font-bold font-mono">{idx + 1}</span>
                                    <span className="text-[10px] bg-zinc-100 px-2 py-1 rounded text-zinc-500 font-bold uppercase tracking-wider">{q.type}</span>
                                    {q.category && <span className="text-[10px] bg-blue-50 px-2 py-1 rounded text-blue-600 font-bold uppercase tracking-wider">{q.category}</span>}
                                    <span className="text-[10px] bg-emerald-50 px-2 py-1 rounded text-emerald-600 font-bold uppercase tracking-wider">Weight: {q.points}</span>
                                    <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider border ${
                                        q.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                        q.status === 'REJECTED' ? 'bg-red-50 text-red-600 border-red-100' :
                                        'bg-zinc-100 text-zinc-500 border-zinc-200'
                                    }`}>
                                        {q.status || 'DRAFT'}
                                    </span>
                                    {q.audio && <Music className="w-4 h-4 text-blue-500" />}
                                    {q.image && <ImageIcon className="w-4 h-4 text-emerald-500" />}
                                </div>
                                <div 
                                    className="prose prose-zinc prose-sm max-w-none text-zinc-900 font-medium mb-4 ql-editor !p-0"
                                    dangerouslySetInnerHTML={{ __html: q.text }}
                                />
                                {q.options && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {q.options.map((opt) => (
                                            <div key={opt.id} className={`p-4 rounded-xl border text-sm flex items-center justify-between ${opt.isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-zinc-50 border-zinc-100 text-zinc-600'}`}>
                                                <span>{opt.text}</span>
                                                {opt.isCorrect && <CheckCircle2 className="w-4 h-4" />}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => {
                                        const updatedBanks = banks.map((b: any) => 
                                            b.id === selectedBank.id ? { 
                                                ...b, 
                                                questions: b.questions.map((ques: any) => ques.id === q.id ? { ...ques, status: 'APPROVED' } : ques) 
                                            } : b
                                        );
                                        updateKey('questionBanks', updatedBanks);
                                        setSelectedBank(updatedBanks.find((b: any) => b.id === selectedBank.id));
                                    }}
                                    className="p-2 text-emerald-600 hover:bg-emerald-50 transition-all bg-zinc-50 rounded-lg border border-zinc-200"
                                    title="Approve Question"
                                >
                                    <CheckCircle2 className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => {
                                        const updatedBanks = banks.map((b: any) => 
                                            b.id === selectedBank.id ? { 
                                                ...b, 
                                                questions: b.questions.map((ques: any) => ques.id === q.id ? { ...ques, status: 'REJECTED' } : ques) 
                                            } : b
                                        );
                                        updateKey('questionBanks', updatedBanks);
                                        setSelectedBank(updatedBanks.find((b: any) => b.id === selectedBank.id));
                                    }}
                                    className="p-2 text-red-600 hover:bg-red-50 transition-all bg-zinc-50 rounded-lg border border-zinc-200"
                                    title="Reject Question"
                                >
                                    <XCircle className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="p-2 text-zinc-400 hover:text-red-500 transition-all bg-zinc-50 rounded-lg border border-zinc-200"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
                {selectedBank.questions.length === 0 && (
                    <div className="py-20 text-center text-zinc-400 italic font-serif">
                        Belum ada soal dalam paket ini. Silakan tambah atau import dari Word.
                    </div>
                )}
            </div>
        </div>
      )}

      {/* Package Creation Modal */}
      {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
                 <h3 className="text-2xl font-bold mb-6 italic font-serif">Paket Soal Baru</h3>
                 <div className="space-y-4 mb-8">
                     <input 
                        type="text" placeholder="Nama Paket Soal" className="w-full px-4 py-3 bg-zinc-50 border-2 border-transparent focus:border-zinc-900 rounded-2xl outline-none"
                        value={bankFormData.name || ''} onChange={(e) => setBankFormData({ ...bankFormData, name: e.target.value })}
                    />
                    <select 
                        className="w-full px-4 py-3 bg-zinc-50 border-2 border-transparent focus:border-zinc-900 rounded-2xl outline-none"
                        value={bankFormData.examType || ''} onChange={(e) => setBankFormData({ ...bankFormData, examType: e.target.value })}
                    >
                        <option value="">Jenis Ujian</option>
                        {data?.examTypes?.map((t: string) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select 
                        className="w-full px-4 py-3 bg-zinc-50 border-2 border-transparent focus:border-zinc-900 rounded-2xl outline-none"
                        value={bankFormData.subjectId || ''} onChange={(e) => setBankFormData({ ...bankFormData, subjectId: e.target.value })}
                    >
                        <option value="">Mata Pelajaran</option>
                        {data?.subjects?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                 </div>
                 <div className="flex gap-4">
                    <button onClick={() => setShowModal(false)} className="flex-1 font-bold py-3 text-zinc-500 hover:bg-zinc-100 rounded-2xl">Batal</button>
                    <button onClick={handleCreateBank} className="flex-1 font-bold py-3 bg-zinc-900 text-white rounded-2xl shadow-lg">Buat Paket</button>
                 </div>
            </motion.div>
          </div>
      )}

      {/* Question Modal */}
      {showQuestionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/50 backdrop-blur-sm overflow-y-auto">
            <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl my-8">
                 <h3 className="text-2xl font-bold mb-6 italic font-serif">Tambah Soal Baru</h3>
                 <div className="space-y-6 mb-8">
                     <div className="flex gap-4">
                        <select 
                            className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl"
                            value={questionFormData.type}
                            onChange={(e) => setQuestionFormData({ ...questionFormData, type: e.target.value as QuestionType })}
                        >
                            <option value="PG">Pilihan Ganda (PG)</option>
                            <option value="PGK">PG Kompleks</option>
                            <option value="ESSAY">Essay</option>
                            <option value="BS">Benar / Salah</option>
                            <option value="IS">Isian Singkat</option>
                        </select>
                        <div className="flex items-center gap-2">
                             <div className="flex flex-col">
                                <label className="text-[9px] font-bold text-zinc-400 uppercase ml-1">Bobot</label>
                                <input 
                                    type="number" placeholder="Poin" className="w-20 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl"
                                    value={questionFormData.points || ''} onChange={(e) => setQuestionFormData({ ...questionFormData, points: e.target.value as any })}
                                />
                             </div>
                        </div>
                     </div>
                     <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Kategori / Kompetensi Dasar</label>
                        <input 
                            type="text" placeholder="Misal: Gramatika, Penjumlahan, dll" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={questionFormData.category || ''} onChange={(e) => setQuestionFormData({ ...questionFormData, category: e.target.value })}
                        />
                     </div>
                     <div className="space-y-2">
                         <label className="text-xs font-bold text-zinc-400 uppercase">Konten Pertanyaan (Supports LaTeX, Images, Tables)</label>
                         <div className="bg-zinc-50 rounded-xl overflow-hidden border border-zinc-200">
                             <ReactQuill 
                                 theme="snow"
                                 value={questionFormData.text || ''}
                                 onChange={(content) => setQuestionFormData({ ...questionFormData, text: content })}
                                 modules={QUILL_MODULES}
                                 className="bg-white min-h-[200px]"
                             />
                         </div>
                     </div>
                     
                     {['ESSAY', 'IS'].includes(questionFormData.type!) && (
                         <div className="space-y-2">
                             <label className="text-xs font-bold text-zinc-400 uppercase">Kunci Jawaban (Auto-Grading)</label>
                             <input 
                                type="text"
                                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl"
                                placeholder="Masukkan kunci jawaban..."
                                value={questionFormData.correctAnswer as string || ''}
                                onChange={(e) => setQuestionFormData({ ...questionFormData, correctAnswer: e.target.value })}
                             />
                             <p className="text-[10px] text-zinc-400 italic">*Untuk isian singkat, sistem akan mengoreksi secara case-insensitive.</p>
                         </div>
                     )}

                     {['PG', 'PGK', 'BS'].includes(questionFormData.type!) && (
                         <div className="space-y-3">
                             <label className="text-xs font-bold text-zinc-400 uppercase">Opsi Jawaban</label>
                             {questionFormData.options?.map((opt, idx) => (
                                 <div key={opt.id} className="flex gap-3">
                                     <button 
                                        onClick={() => {
                                            const newOpts = [...(questionFormData.options || [])];
                                            if (questionFormData.type === 'PG') {
                                                newOpts.forEach(o => o.isCorrect = false);
                                                newOpts[idx].isCorrect = true;
                                            } else {
                                                newOpts[idx].isCorrect = !newOpts[idx].isCorrect;
                                            }
                                            setQuestionFormData({ ...questionFormData, options: newOpts });
                                        }}
                                        className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${opt.isCorrect ? 'bg-emerald-500 text-white' : 'bg-zinc-100 text-zinc-400'}`}
                                     >
                                         <CheckCircle2 className="w-5 h-5" />
                                     </button>
                                     <input 
                                        type="text" placeholder={`Opsi ${idx + 1}`} className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl"
                                        value={opt.text}
                                        onChange={(e) => {
                                            const newOpts = [...(questionFormData.options || [])];
                                            newOpts[idx].text = e.target.value;
                                            setQuestionFormData({ ...questionFormData, options: newOpts });
                                        }}
                                     />
                                     <button className="text-zinc-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                                 </div>
                             ))}
                             <button 
                                onClick={() => setQuestionFormData({ ...questionFormData, options: [...(questionFormData.options || []), { id: crypto.randomUUID(), text: '', isCorrect: false }] })}
                                className="text-xs font-bold text-blue-600 hover:underline"
                             >
                                + Tambah Opsi
                             </button>
                         </div>
                     )}
                 </div>
                 <div className="flex gap-4">
                    <button onClick={() => setShowQuestionModal(false)} className="flex-1 font-bold py-4 text-zinc-500 hover:bg-zinc-100 rounded-2xl">Batal</button>
                    <button onClick={handleAddQuestion} className="flex-1 font-bold py-4 bg-zinc-900 text-white rounded-2xl shadow-lg">Simpan Soal</button>
                 </div>
            </motion.div>
          </div>
      )}
    </div>
  );
}

const GraduationCap = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
)

const BookMarked = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M10 2v8l3-3 3 3V2"/>
    </svg>
)
