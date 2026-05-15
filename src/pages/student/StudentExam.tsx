import { useState, useEffect, useRef } from 'react';
import { useDb } from '../../hooks/useDb';
import { useAuth } from '../../App';
import { 
  Shield, 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  HelpCircle, 
  CheckCircle,
  AlertTriangle,
  LogOut,
  ChevronDown,
  Monitor,
  Lock,
  Music,
  Type,
  Maximize2,
  Camera,
  Megaphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ExamSchedule, Question, ExamResult } from '../../types';
import StudentOnboarding from '../../components/StudentOnboarding';

export default function StudentExam() {
  const { data, updateKey, loading } = useDb();
  const { user, logout } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);

  const student = data?.students?.find((s: any) => s.id === user?.studentId);

  useEffect(() => {
    if (student && (!student.hasAcceptedPDP || !student.hasSeenOnboarding)) {
        setShowOnboarding(true);
    }
  }, [student]);

  const handleOnboardingComplete = (type: 'PDP' | 'TUTORIAL') => {
    if (!student) return;
    const updatedStudents = data.students.map((s: any) => 
        s.id === student.id 
        ? { ...s, [type === 'PDP' ? 'hasAcceptedPDP' : 'hasSeenOnboarding']: true } 
        : s
    );
    updateKey('students', updatedStudents);
    
    // Check if fully complete
    const updatedStudent = updatedStudents.find((s: any) => s.id === student.id);
    if (updatedStudent.hasAcceptedPDP && updatedStudent.hasSeenOnboarding) {
        setShowOnboarding(false);
    }
  };
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeExam, setActiveExam] = useState<ExamSchedule | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [fontSize, setFontSize] = useState<'NORMAL' | 'LARGE' | 'HUGE'>('NORMAL');
  const [securityKey, setSecurityKey] = useState('');
  const [dynamicToken, setDynamicToken] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [activeAnnouncement, setActiveAnnouncement] = useState<any>(null);
  const lastAnnouncementId = useRef<string | null>(null);

  // Announcement Listener
  useEffect(() => {
    if (data?.announcements?.length > 0) {
        const latest = data.announcements[0];
        // Only show if it's new (released in last 15 seconds) and we haven't seen this specific ID
        const announcementTime = new Date(latest.timestamp).getTime();
        const now = Date.now();
        if (now - announcementTime < 15000 && latest.id !== lastAnnouncementId.current) {
            setActiveAnnouncement(latest);
            lastAnnouncementId.current = latest.id;
            
            // Auto hide after 10 seconds
            const timer = setTimeout(() => {
                setActiveAnnouncement(null);
            }, 10000);
            return () => clearTimeout(timer);
        }
    }
  }, [data?.announcements]);

  // Camera Proctoring logic
  useEffect(() => {
    let stream: MediaStream | null = null;
    let snapshotInterval: NodeJS.Timeout | null = null;

    const startCamera = async () => {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            
            // Take snapshot every 15 seconds for monitoring
            snapshotInterval = setInterval(() => {
                if (videoRef.current && canvasRef.current && examResult && examResult.status === 'PROGRESS') {
                    const canvas = canvasRef.current;
                    const video = videoRef.current;
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext('2d');
                    ctx?.drawImage(video, 0, 0);
                    const snapshot = canvas.toDataURL('image/jpeg', 0.5);
                    
                    // Update snapshots in result
                    const updatedResult = { 
                        ...examResult, 
                        snapshots: [...(examResult.snapshots || []), snapshot].slice(-5) // Keep last 5
                    };
                    setExamResult(updatedResult);
                    updateKey('results', data.results.map((r: any) => r.id === examResult.id ? updatedResult : r));
                }
            }, 15000);
        } catch (err: any) {
            console.error("Camera access denied", err);
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                alert("Akses Kamera Ditolak! Monitoring ujian tidak dapat aktif. Silakan izinkan akses kamera di pengaturan browser Anda (klik ikon gembok di alamat bar).");
            } else {
                alert("Gagal mengakses kamera: " + err.message);
            }
        }
    };

    if (activeExam && !examResult?.endTime && !isLocked) {
        startCamera();
    }

    return () => {
        if (stream) stream.getTracks().forEach(track => track.stop());
        if (snapshotInterval) clearInterval(snapshotInterval);
    };
  }, [activeExam, examResult?.status, isLocked]);

  const addViolation = (type: string, message: string) => {
    if (!examResult) return;
    const newViolation = {
        type,
        message,
        time: new Date().toISOString()
    };
    
    // Lockdown behavior: fail immediately on first blur if lockdown mode is active
    const isLockdownViolation = activeExam?.lockdownMode && type === 'BLUR';
    
    const updatedResult = {
        ...examResult,
        violations: [...(examResult.violations || []), newViolation],
        // If lockdown violation, automatically finish the exam as well
        status: isLockdownViolation ? 'DONE' : examResult.status,
        endTime: isLockdownViolation ? new Date().toISOString() : examResult.endTime
    } as ExamResult;

    setExamResult(updatedResult);
    updateKey('results', data.results.map((r: any) => r.id === examResult.id ? updatedResult : r));
    
    if (isLockdownViolation) {
        setIsLocked(true);
        alert('BROWSER LOCKDOWN: Anda terdeteksi meninggalkan tab ujian. Ujian Anda telah OTOMATIS DISUBMIT dan akses dikunci.');
    } else if (updatedResult.violations.length >= 5) {
        setIsLocked(true);
        alert('AKUN ANDA TERKUNCI: Anda telah melakukan terlalu banyak pelanggaran. Silakan hubungi pengawas.');
    } else {
        alert(`PERINGATAN: ${message}! Pelanggaran dicatat.`);
    }
  };

  // Anti-cheat Listeners
  useEffect(() => {
    if (activeExam && !examResult?.endTime && !isLocked) {
        const handleBlur = () => {
            addViolation('BLUR', 'Mencoba keluar dari tab ujian');
        };
        
        const handleContextMenu = (e: MouseEvent) => e.preventDefault();
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && (e.key === 'c' || e.key === 'v')) {
                e.preventDefault();
                addViolation('COPY_PASTE', 'Mencoba melakukan Copy-Paste');
            }
        };

        window.addEventListener('blur', handleBlur);
        window.addEventListener('contextmenu', handleContextMenu);
        window.addEventListener('keydown', handleKeyDown);
        
        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('contextmenu', handleContextMenu);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }
  }, [activeExam, examResult]);

  // Timer logic
  useEffect(() => {
    if (activeExam && timeLeft > 0 && !examResult?.endTime && !isLocked) {
        const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
        return () => clearInterval(timer);
    }
  }, [activeExam, timeLeft, examResult, isLocked]);

  if (loading) return <div>Loading...</div>;

  const exams = data?.examSchedules?.filter((s:any) => s.isActive) || [];

  const startExam = (exam: ExamSchedule) => {
    if (securityKey !== exam.securityKey) {
        alert('Security Key Salah!');
        return;
    }
    if (exam.dynamicToken && dynamicToken !== exam.dynamicToken) {
        alert('Token Dinamis Salah atau sudah kadaluarsa! Silakan minta token terbaru ke pengawas.');
        return;
    }
    setActiveExam(exam);
    setTimeLeft(exam.duration * 60);
    // Initialize or resume result
    const existingResult = data.results?.find((r: any) => r.scheduleId === exam.id && r.studentId === user?.id);
    if (existingResult) {
        setExamResult(existingResult);
    } else {
        const newResult: ExamResult = {
            id: crypto.randomUUID(),
            scheduleId: exam.id,
            studentId: user?.id!,
            startTime: new Date().toISOString(),
            score: 0,
            answers: [],
            violations: [],
            status: 'PROGRESS'
        };
        setExamResult(newResult);
        updateKey('results', [...(data.results || []), newResult]);
    }
  };

  const currentBank = data?.questionBanks?.find((b: any) => b.id === activeExam?.questionBankId);
  const questions = currentBank?.questions?.filter((q: any) => q.status === 'APPROVED') || [];
  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (answer: any) => {
      if (!examResult) return;
      const newAnswers = [...examResult.answers];
      const existingIdx = newAnswers.findIndex(a => a.questionId === currentQuestion.id);
      if (existingIdx >= 0) {
          newAnswers[existingIdx].answer = answer;
      } else {
          newAnswers.push({ questionId: currentQuestion.id, answer });
      }
      const updatedResult = { ...examResult, answers: newAnswers };
      setExamResult(updatedResult);
      // Persist to "DB"
      updateKey('results', data.results.map((r: any) => r.id === examResult.id ? updatedResult : r));
  };

  const finishExam = () => {
      if (!examResult || !currentBank) return;
      if (!confirm('Yakin ingin menyelesaikan ujian?')) return;
      
      // Auto-grading logic with weights
      let earnedPoints = 0;
      let totalPossiblePoints = 0;
      
      // Calculate total weight
      questions.forEach(q => {
          totalPossiblePoints += Number(q.points || 1); 
      });

      examResult.answers.forEach(studentAns => {
          const question = questions.find(q => q.id === studentAns.questionId);
          if (question) {
              let isCorrect = false;
              if (question.type === 'PG') {
                  const correctOptionId = question.options?.find(o => o.isCorrect)?.id;
                  if (studentAns.answer === correctOptionId) isCorrect = true;
              } else if (question.type === 'BS') {
                  if (studentAns.answer === question.correctAnswer) isCorrect = true;
              } else if (question.type === 'IS') {
                  if (typeof question.correctAnswer === 'string' && 
                      studentAns.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim()) {
                      isCorrect = true;
                  }
              } else if (question.type === 'PGK') {
                  const correctIds = question.options?.filter(o => o.isCorrect).map(o => o.id).sort().join(',');
                  const studentIds = Array.isArray(studentAns.answer) ? studentAns.answer.sort().join(',') : '';
                  if (correctIds === studentIds) isCorrect = true;
              }
              
              if (isCorrect) {
                  earnedPoints += Number(question.points || 1);
              }
          }
      });

      const finalScore = totalPossiblePoints > 0 
        ? Math.round((earnedPoints / totalPossiblePoints) * 100) 
        : 0;

      const updatedResult: ExamResult = { 
          ...examResult, 
          endTime: new Date().toISOString(),
          score: finalScore,
          status: 'DONE'
      };
      setExamResult(updatedResult);
      updateKey('results', data.results.map((r: any) => r.id === examResult.id ? updatedResult : r));
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (isLocked) {
      return (
          <div className="min-h-screen bg-zinc-900 flex items-center justify-center p-8 text-center text-white">
              <div className="max-w-md space-y-6">
                    <Lock className="w-20 h-20 text-red-500 mx-auto" strokeWidth={1} />
                    <h1 className="text-4xl font-bold italic font-serif">Sistem Terkunci</h1>
                    <p className="text-zinc-400">
                        Anda telah melakukan lebih dari 5 kali pelanggaran (Pindah Tab / Deteksi Perangkat). Sesi ujian dibatalkan otomatis demi keamanan.
                    </p>
                    <button onClick={logout} className="px-8 py-3 bg-white text-black font-bold rounded-xl">Kembali Login</button>
              </div>
          </div>
      )
  }

  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col font-sans select-none">
      <header className="bg-white border-b border-zinc-200 h-20 flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-4">
            <img src={data?.settings?.logo} className="w-10 h-10 object-contain" alt="Logo" />
            <h1 className="font-extrabold text-xl font-serif italic text-zinc-900 tracking-tight uppercase">{data?.settings?.cbtName}</h1>
            <span className="h-6 w-[1px] bg-zinc-200"></span>
            <div className="hidden sm:block">
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{user?.name}</p>
                <p className="text-[10px] text-zinc-400 font-mono italic">NIS: {user?.studentId ? data?.students?.find((s:any) => s.id === user.studentId)?.nis : user?.username}</p>
            </div>
        </div>

        {activeExam && !examResult?.endTime && (
            <div className={`flex items-center gap-3 px-6 py-2 rounded-full font-mono font-bold border transition-colors ${timeLeft < 300 ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' : 'bg-zinc-900 text-white border-transparent shadow-lg'}`}>
                <Clock className="w-4 h-4" />
                {formatTime(timeLeft)}
            </div>
        )}

        <button onClick={logout} className="p-2 text-zinc-400 hover:text-red-500 transition-colors">
            <LogOut className="w-5 h-5" />
        </button>
      </header>

      {!activeExam ? (
        <div className="flex-1 p-8 max-w-4xl mx-auto w-full space-y-8">
             <div className="bg-blue-600 p-8 rounded-3xl text-white shadow-2xl relative overflow-hidden">
                <div className="relative z-10 flex gap-8 items-start">
                    <img src={data?.settings?.logo} className="w-20 h-20 rounded-2xl bg-white p-2 object-contain" alt="Logo" />
                    <div className="space-y-4">
                        <div className="space-y-0.5">
                            <h2 className="text-4xl font-bold tracking-tight italic font-serif leading-none">Selamat Datang, {user?.name.split(' ')[0]}</h2>
                            <p className="text-blue-100/60 text-xs font-bold uppercase tracking-widest">{data?.settings?.cbtName}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/10">
                            <div className="space-y-1">
                                <p className="text-[10px] font-black uppercase tracking-tighter opacity-50">Visi Kami</p>
                                <p className="text-xs italic leading-relaxed opacity-90">"{data?.settings?.vision}"</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-black uppercase tracking-tighter opacity-50">Misi Kami</p>
                                <p className="text-xs italic leading-relaxed opacity-90">"{data?.settings?.mission}"</p>
                            </div>
                        </div>
                    </div>
                </div>
                 <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Shield className="w-48 h-48" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {exams.map((exam: any) => (
                    <div key={exam.id} className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm group hover:shadow-xl transition-all border-b-4 border-b-zinc-200">
                        <div className="flex justify-between items-start mb-6">
                             <div className="bg-zinc-100 p-3 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                <Monitor className="w-6 h-6" />
                             </div>
                             <span className="text-[10px] font-bold bg-zinc-100 px-3 py-1 rounded-full uppercase tracking-widest text-zinc-500">{exam.duration} MIN</span>
                        </div>
                        <h3 className="text-2xl font-bold text-zinc-900 mb-2 leading-tight">{exam.name}</h3>
                        <p className="text-sm text-zinc-500 mb-8 italic">Mata Pelajaran: {data?.subjects?.find((s:any) => s.id === exam.questionBankId)?.name || 'Umum'}</p>
                        
                        <div className="space-y-4">
                             <div className="grid grid-cols-2 gap-2">
                                <input 
                                    type="text" placeholder="Security Key" className="px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-center tracking-widest text-sm outline-none focus:ring-2 focus:ring-zinc-900 uppercase"
                                    value={securityKey} onChange={(e) => setSecurityKey(e.target.value)}
                                />
                                <input 
                                    type="text" placeholder="Token" className="px-4 py-3 bg-blue-50 border border-blue-200 text-blue-600 rounded-xl font-mono text-center tracking-widest text-sm outline-none focus:ring-2 focus:ring-blue-600 uppercase placeholder:text-blue-300"
                                    value={dynamicToken} onChange={(e) => setDynamicToken(e.target.value)}
                                />
                             </div>
                             <button 
                                onClick={() => startExam(exam)}
                                className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg"
                             >
                                Mulai Kerjakan
                                <ChevronRight className="w-5 h-5" />
                             </button>
                        </div>
                    </div>
                ))}
                {exams.length === 0 && (
                    <div className="col-span-full py-20 text-center text-zinc-400 font-serif italic">
                         Belum ada jadwal ujian aktif untuk kelas Anda.
                    </div>
                )}
            </div>
        </div>
      ) : examResult?.status === 'DONE' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-zinc-900 text-white">
               <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center space-y-8">
                    <div className="bg-emerald-500 w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-2xl animate-bounce">
                        <CheckCircle className="w-12 h-12 text-white" />
                    </div>
                    <div className="space-y-4">
                        <h2 className="text-5xl font-black italic font-serif tracking-tighter">Ujian Selesai!</h2>
                        <p className="text-zinc-400 text-xl">Jawaban Anda berhasil disimpan ke sistem.</p>
                    </div>
                    <div className="bg-zinc-800 p-12 rounded-[40px] border border-zinc-700 shadow-2xl">
                         <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Skor Akhir Anda</p>
                         <p className="text-8xl font-black text-emerald-400 font-mono tracking-tighter">
                            {examResult?.score || 0}
                         </p>
                    </div>
                    <button onClick={() => setActiveExam(null)} className="text-zinc-500 hover:text-white font-bold transition-colors">
                        Kembali ke Beranda
                    </button>
               </motion.div>
          </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Sidebar Navigation */}
            <aside className="w-full lg:w-80 bg-white border-r border-zinc-200 overflow-y-auto p-6 space-y-6">
                {/* Camera Proctoring View */}
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border-2 border-zinc-200 shadow-inner group">
                    <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all" />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse shadow-[0_0_5px_red]"></div>
                        <span className="text-[8px] font-black text-white uppercase tracking-tighter bg-black/40 backdrop-blur-sm px-1.5 rounded">REC</span>
                    </div>
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                         <span className="text-[10px] font-bold text-white/50 bg-black/20 px-2 py-0.5 rounded backdrop-blur-sm">PROCTORING ACTIVE</span>
                         <Camera className="w-3 h-3 text-white/30" />
                    </div>
                </div>

                <div className="grid grid-cols-5 gap-2">
                    {questions.map((q, idx) => {
                        const answerObj = examResult?.answers.find(a => a.questionId === q.id);
                        const isAnswered = !!answerObj?.answer;
                        const isDoubt = answerObj?.isDoubt;
                        const isCurrent = currentQuestionIndex === idx;
                        return (
                            <button 
                                key={q.id}
                                onClick={() => setCurrentQuestionIndex(idx)}
                                className={`h-11 rounded-xl flex items-center justify-center text-xs font-bold border-2 transition-all ${
                                    isCurrent ? 'border-zinc-900 bg-zinc-900 text-white shadow-lg scale-110' : 
                                    isDoubt ? 'border-amber-500 bg-amber-400 text-white' :
                                    isAnswered ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-zinc-100 bg-zinc-50 text-zinc-400'
                                }`}
                            >
                                {idx + 1}
                            </button>
                        );
                    })}
                </div>
                
                <div className="pt-6 border-t border-zinc-100 space-y-4">
                     <div className="flex items-center justify-between text-xs font-bold text-zinc-400 uppercase tracking-widest">
                        <span>Progress</span>
                        <span>{Math.round((examResult?.answers.length || 0) / questions.length * 100)}%</span>
                     </div>
                     <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${(examResult?.answers.length || 0) / questions.length * 100}%` }}></div>
                     </div>
                </div>

                <div className="space-y-2">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Font Size</p>
                    <div className="flex gap-1 bg-zinc-100 p-1 rounded-xl">
                        {(['NORMAL', 'LARGE', 'HUGE'] as const).map(s => (
                            <button 
                                key={s} 
                                onClick={() => setFontSize(s)}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${fontSize === s ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500'}`}
                            >
                                {s === 'NORMAL' ? 'A' : s === 'LARGE' ? 'A+' : 'A++'}
                            </button>
                        ))}
                    </div>
                </div>

                <button 
                    onClick={finishExam}
                    className="w-full mt-4 py-4 bg-red-600 text-white font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-red-700 shadow-xl shadow-red-100 transition-all"
                >
                    Submit Ujian
                </button>
            </aside>

            {/* Question Area */}
            <main className="flex-1 bg-zinc-50 overflow-y-auto p-12">
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={currentQuestion?.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="max-w-2xl mx-auto space-y-8"
                    >
                         <div className="flex items-center gap-3">
                             <span className="px-4 py-1.5 bg-zinc-900 text-white rounded-full text-xs font-black italic">QUESTION {currentQuestionIndex + 1}</span>
                             <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Type: {currentQuestion?.type}</span>
                         </div>

                         <div className={cn(
                             "font-medium text-zinc-800 leading-relaxed bg-white p-8 rounded-3xl shadow-sm border border-zinc-200",
                             fontSize === 'LARGE' ? 'text-xl' : fontSize === 'HUGE' ? 'text-2xl' : 'text-lg'
                         )}>
                                <div dangerouslySetInnerHTML={{ __html: currentQuestion?.text || '' }} className="ql-editor !p-0" />
                                 
                                 {currentQuestion?.image && (
                                 <img src={currentQuestion.image} className="mt-8 rounded-2xl border-4 border-white shadow-xl max-h-80 object-contain mx-auto" />
                             )}

                             {currentQuestion?.audio && (
                                 <div className="mt-8 bg-zinc-900 p-6 rounded-2xl shadow-xl border border-zinc-800 flex items-center gap-6">
                                     <div className="bg-blue-600 p-3 rounded-xl animate-pulse">
                                         <Music className="w-6 h-6 text-white" />
                                     </div>
                                     <div className="flex-1 space-y-2">
                                         <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Listening Session</p>
                                         <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                                             <div className="h-full bg-blue-500 w-1/3"></div>
                                         </div>
                                     </div>
                                 </div>
                             )}
                         </div>

                         {currentQuestion?.options && (
                             <div className="grid grid-cols-1 gap-4">
                                 {currentQuestion.options.map(opt => {
                                     const isSelected = examResult?.answers.find(a => a.questionId === currentQuestion.id)?.answer === opt.id;
                                     return (
                                         <button 
                                            key={opt.id}
                                            onClick={() => handleAnswer(opt.id)}
                                            className={`p-6 rounded-3xl border-2 text-left transition-all flex items-center gap-6 group hover:scale-[1.02] ${
                                                isSelected 
                                                ? 'bg-zinc-900 text-white border-zinc-900 shadow-xl' 
                                                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                                            }`}
                                         >
                                             <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold font-mono transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-zinc-100 group-hover:bg-zinc-200'}`}>
                                                 {opt.id}
                                             </div>
                                             <span className={`font-bold ${fontSize === 'HUGE' ? 'text-xl' : 'text-lg'}`}>{opt.text}</span>
                                             {isSelected && <CheckCircle className="ml-auto w-6 h-6 text-blue-500" />}
                                         </button>
                                     );
                                 })}
                             </div>
                         )}

                         {currentQuestion?.type === 'ESSAY' && (
                             <textarea 
                                className="w-full p-8 rounded-3xl bg-white border border-zinc-200 shadow-sm outline-none focus:ring-4 focus:ring-zinc-900/5 min-h-[300px] text-lg"
                                placeholder="Ketikkan jawaban Anda disini..."
                                value={examResult?.answers.find(a => a.questionId === currentQuestion.id)?.answer || ''}
                                onChange={(e) => handleAnswer(e.target.value)}
                             />
                         )}

                         <div className="flex items-center gap-4 bg-amber-50 p-4 rounded-2xl border border-amber-100">
                             <input 
                                type="checkbox" 
                                id="doubt"
                                className="w-5 h-5 accent-amber-500"
                                checked={examResult?.answers.find(a => a.questionId === currentQuestion.id)?.isDoubt || false}
                                onChange={(e) => {
                                    if (!examResult) return;
                                    const newAnswers = [...examResult.answers];
                                    const existingIdx = newAnswers.findIndex(a => a.questionId === currentQuestion.id);
                                    if (existingIdx >= 0) {
                                        newAnswers[existingIdx].isDoubt = e.target.checked;
                                    } else {
                                        newAnswers.push({ questionId: currentQuestion.id, answer: '', isDoubt: e.target.checked });
                                    }
                                    const updatedResult = { ...examResult, answers: newAnswers };
                                    setExamResult(updatedResult);
                                    updateKey('results', data.results.map((r: any) => r.id === examResult.id ? updatedResult : r));
                                }}
                             />
                             <label htmlFor="doubt" className="text-sm font-bold text-amber-700 cursor-pointer">Tandai Ragu-ragu</label>
                         </div>

                         <div className="flex items-center justify-between pt-12">
                             <button 
                                disabled={currentQuestionIndex === 0}
                                onClick={() => setCurrentQuestionIndex(v => v - 1)}
                                className="px-8 py-3 rounded-2xl flex items-center gap-2 font-bold text-zinc-400 hover:text-zinc-900 disabled:opacity-30"
                             >
                                <ChevronLeft className="w-5 h-5" />
                                SEBELUMNYA
                             </button>
                             <button 
                                onClick={() => {
                                    if (currentQuestionIndex < questions.length - 1) {
                                        setCurrentQuestionIndex(v => v + 1);
                                    } else {
                                        finishExam();
                                    }
                                }}
                                className="px-10 py-4 bg-zinc-900 text-white rounded-2xl font-black italic shadow-xl shadow-zinc-200 hover:scale-105 transition-all text-sm tracking-widest"
                             >
                                {currentQuestionIndex === questions.length - 1 ? 'SELESAI' : 'BERIKUTNYA'}
                                {currentQuestionIndex !== questions.length - 1 && <ChevronRight className="ml-2 w-5 h-5 inline" />}
                             </button>
                         </div>
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
      )}

      {examResult?.violations?.length && examResult.violations.length > 0 && examResult.violations.length < 5 && (
          <div className="fixed bottom-8 right-8 bg-amber-500 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-bounce z-50 border-4 border-white">
              <AlertTriangle className="w-10 h-10" />
              <div>
                  <p className="font-black italic text-sm">PERINGATAN PELANGGARAN!</p>
                  <p className="text-xs font-bold opacity-80 underline">Terdeteksi meninggalkan layar ujian ({examResult.violations.length}/5)</p>
              </div>
          </div>
      )}

      {/* Broadcast Announcement Pop-up */}
      <AnimatePresence>
          {activeAnnouncement && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 50 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 50 }}
                className="fixed inset-x-0 top-20 z-[100] flex justify-center px-4 pointer-events-none"
              >
                  <div className="bg-zinc-900 border-4 border-blue-500 text-white p-8 rounded-[40px] shadow-2xl max-w-2xl w-full flex items-center gap-8 pointer-events-auto relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-8 opacity-5">
                          <Megaphone className="w-32 h-32" />
                      </div>
                      <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20 animate-pulse">
                          <Megaphone className="w-10 h-10 text-white" />
                      </div>
                      <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
                              <p className="text-[10px] font-black tracking-widest uppercase text-blue-400">PENGUMUMAN PUSAT</p>
                          </div>
                          <h3 className="text-2xl font-bold font-serif italic leading-tight">{activeAnnouncement.text}</h3>
                          <p className="text-xs text-zinc-500 font-mono italic">Sent by {activeAnnouncement.sender} • {new Date(activeAnnouncement.timestamp).toLocaleTimeString()}</p>
                      </div>
                      <button 
                        onClick={() => setActiveAnnouncement(null)}
                        className="absolute top-6 right-6 text-zinc-600 hover:text-white transition-colors"
                      >
                        <LogOut className="w-5 h-5 rotate-90" />
                      </button>
                  </div>
              </motion.div>
          )}
      </AnimatePresence>

      {showOnboarding && student && (
          <StudentOnboarding 
            student={student} 
            onComplete={handleOnboardingComplete} 
          />
      )}
    </div>
  );
}

function cn(...inputs: any[]) {
    return inputs.filter(Boolean).join(' ');
}
