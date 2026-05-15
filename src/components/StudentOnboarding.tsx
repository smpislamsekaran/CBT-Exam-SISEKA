import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  ChevronRight, 
  HelpCircle, 
  ClipboardList, 
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';

interface OnboardingProps {
    student: any;
    onComplete: (type: 'PDP' | 'TUTORIAL') => void;
}

export default function StudentOnboarding({ student, onComplete }: OnboardingProps) {
  const [step, setStep] = useState(student.hasAcceptedPDP ? 'TUTORIAL' : 'PDP');
  const [tutorialStep, setTutorialStep] = useState(0);

  const tutorialSteps = [
    {
      title: 'Selamat Datang di Ekosistem Sekolah',
      desc: 'Sistem CBT ini sekarang sepenuhnya dikelola secara mandiri oleh sekolah. Data Anda aman dan terenkripsi.',
      icon: CheckCircle2,
      color: 'bg-emerald-500'
    },
    {
      title: 'Fitur Ragu-Ragu',
      desc: 'Anda bisa menandai soal jika belum yakin. Warna soal akan berubah menjadi kuning sebagai pengingat.',
      icon: HelpCircle,
      color: 'bg-amber-500'
    },
    {
      title: 'Unggah Jawaban Praktikum',
      desc: 'Untuk soal praktikum seperti DTF, Anda dapat mengklik ikon kamera untuk mengunggah foto hasil pekerjaan Anda.',
      icon: ImageIcon,
      color: 'bg-blue-500'
    },
    {
      title: 'Monitoring Real-time',
      desc: 'Pastikan tab browser tidak ditutup. Sistem mencatat setiap aktivitas untuk menjaga integritas ujian.',
      icon: AlertCircle,
      color: 'bg-red-500'
    }
  ];

  if (step === 'PDP') {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-zinc-900/90 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[40px] p-10 max-w-xl w-full shadow-2xl space-y-8"
          >
              <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center">
                  <ShieldCheck className="w-10 h-10 text-blue-600" />
              </div>
              
              <div className="space-y-4">
                  <h2 className="text-3xl font-bold font-serif italic text-zinc-900">Persetujuan Privasi & Data (UU PDP)</h2>
                  <div className="prose prose-sm text-zinc-500 leading-relaxed max-h-60 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-zinc-200">
                      <p>Kami sangat menghargai privasi Anda. Sesuai dengan UU Pelindungan Data Pribadi (PDP) 2026, kami menginformasikan bahwa:</p>
                      <ul className="list-disc pl-4 space-y-2">
                          <li>Sistem ini mengumpulkan data NIS, Nama, dan Kelas Anda untuk keperluan administrasi ujian.</li>
                          <li>Log aktivitas ujian (waktu mulai/selesai, perpindahan tab, snapshots) dicatat untuk menjaga integritas.</li>
                          <li>Data Anda tidak akan dibagikan ke pihak ketiga di luar ekosistem pendidikan sekolah.</li>
                          <li>Anda berhak meminta penghapusan data total (Right to be Forgotten) melalui admin sekolah setelah lulus.</li>
                      </ul>
                  </div>
              </div>

              <div className="pt-4 flex flex-col gap-3">
                  <button 
                    onClick={() => onComplete('PDP')}
                    className="w-full bg-zinc-900 text-white py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all shadow-xl"
                  >
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    Saya Mengerti & Setuju
                  </button>
                  <p className="text-[10px] text-zinc-400 text-center uppercase tracking-widest font-black">Konfirmasi Persetujuan Digital • {new Date().toLocaleDateString()}</p>
              </div>
          </motion.div>
      </div>
    );
  }

  const currentTutorial = tutorialSteps[tutorialStep];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-zinc-900/90 backdrop-blur-md">
        <AnimatePresence mode="wait">
            <motion.div 
              key={tutorialStep}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              className="bg-white rounded-[40px] p-12 max-w-xl w-full shadow-2xl text-center space-y-8 overflow-hidden relative"
            >
                <div className="absolute top-0 right-0 p-12 opacity-5 translate-x-1/2 -translate-y-1/2">
                    <currentTutorial.icon className="w-64 h-64" />
                </div>

                <div className={`w-24 h-24 ${currentTutorial.color} rounded-[32px] flex items-center justify-center mx-auto shadow-2xl`}>
                    <currentTutorial.icon className="w-12 h-12 text-white" />
                </div>

                <div className="space-y-4">
                    <h2 className="text-3xl font-bold font-serif italic text-zinc-900 leading-tight">{currentTutorial.title}</h2>
                    <p className="text-zinc-500 leading-relaxed text-lg px-4">{currentTutorial.desc}</p>
                </div>

                <div className="flex items-center justify-center gap-2">
                    {tutorialSteps.map((_, i) => (
                        <div key={i} className={`h-1.5 rounded-full transition-all ${i === tutorialStep ? 'w-8 bg-zinc-900' : 'w-2 bg-zinc-200'}`} />
                    ))}
                </div>

                <div className="pt-4">
                    <button 
                        onClick={() => {
                            if (tutorialStep < tutorialSteps.length - 1) {
                                setTutorialStep(prev => prev + 1);
                            } else {
                                onComplete('TUTORIAL');
                            }
                        }}
                        className="w-full bg-zinc-900 text-white py-5 rounded-3xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all shadow-xl"
                    >
                        {tutorialStep === tutorialSteps.length - 1 ? 'Mulai Sekarang' : 'Lanjut Panduan'}
                        <ChevronRight className="w-6 h-6" />
                    </button>
                </div>
            </motion.div>
        </AnimatePresence>
    </div>
  );
}
