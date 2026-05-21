import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { LogIn, Shield, User, Lock, Key, QrCode, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [securityKey, setSecurityKey] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (credentials: { u?: string, p?: string, k?: string }) => {
    const u = credentials.u || username;
    const p = credentials.p || password;
    const k = credentials.k || securityKey;

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p, securityKey: k })
      });
      if (res.ok) {
        const data = await res.json();
        login(data.user);
        navigate(data.user.role === 'STUDENT' ? '/exam' : '/admin');
      } else {
        alert('Login gagal. Periksa kembali username dan password.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (showScanner) {
      const scanner = new Html5QrcodeScanner("reader", { 
        fps: 10, 
        qrbox: { width: 250, height: 250 } 
      }, false);

      scanner.render((decodedText) => {
        try {
          const data = JSON.parse(decodedText);
          if (data.u && data.p) {
              scanner.clear();
              setShowScanner(false);
              handleLogin({ u: data.u, p: data.p });
          }
        } catch (e) {
          if (decodedText.includes(':')) {
              const [u, p] = decodedText.split(':');
              scanner.clear();
              setShowScanner(false);
              handleLogin({ u, p });
          }
        }
      }, (errorMessage) => {
          if (errorMessage?.includes('NotAllowedError') || errorMessage?.includes('Permission denied')) {
              console.error("Camera access denied");
          }
      });

      return () => {
        scanner.clear();
      };
    }
  }, [showScanner]);

  return (
    <div className="min-h-screen bg-zinc-100 flex items-center justify-center p-4 font-sans relative">
      <AnimatePresence>
        {showScanner && (
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-md"
            >
                <div className="max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl relative p-6">
                    <button 
                        onClick={() => setShowScanner(false)}
                        className="absolute top-4 right-4 p-2 bg-zinc-100 rounded-full hover:bg-zinc-200"
                    >
                        <X className="w-6 h-6" />
                    </button>
                    <h3 className="text-xl font-bold mb-4 text-center">Scan QR Kartu Ujian</h3>
                    <div id="reader" className="w-full rounded-2xl overflow-hidden border-2 border-dashed border-zinc-200"></div>
                    <p className="text-center text-xs text-zinc-400 mt-4 italic">Arahkan QR Code pada kartu ujian ke kamera</p>
                </div>
            </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-zinc-200"
      >
        <div className="bg-zinc-900 p-8 text-white text-center">
          <div className="bg-zinc-800 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-zinc-700">
            <Shield className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">CBT System Portal</h1>
          <p className="text-zinc-400 text-sm mt-1 uppercase tracking-widest font-mono">Secure Access System</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleLogin({}); }} className="p-8 space-y-6">
          <div className="space-y-4">
            <div className="relative">
              <User className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Username / NIS" 
                className="w-full pl-11 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
              <input 
                type="password" 
                placeholder="Password" 
                className="w-full pl-11 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="relative">
              <Key className="absolute left-3 top-3 w-5 h-5 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Security Key (Siswa)" 
                className="w-full pl-11 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                value={securityKey}
                onChange={(e) => setSecurityKey(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
              <button 
                type="submit"
                className="w-full bg-zinc-900 text-white font-bold py-3 rounded-xl hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 group shadow-lg shadow-zinc-200"
              >
                Masuk ke Aplikasi
                <LogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              
              <button 
                type="button"
                onClick={() => setShowScanner(true)}
                className="w-full bg-blue-50 text-blue-700 font-bold py-3 rounded-xl hover:bg-blue-100 transition-all flex items-center justify-center gap-2 border border-blue-100"
              >
                <QrCode className="w-5 h-5" />
                Scan QR Login
              </button>
          </div>
          
          <div className="text-center text-xs text-zinc-400 space-y-1">
            <p>Admin: admin / admin</p>
            <p>© 2024 CBT Exam System</p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
