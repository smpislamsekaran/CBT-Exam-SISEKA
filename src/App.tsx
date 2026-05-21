import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, createContext, useContext, useEffect } from 'react';
import { User } from './types';
import Login from './pages/Login';
import Dashboard from './pages/admin/Dashboard';
import MasterData from './pages/admin/MasterData';
import Administrasi from './pages/admin/Administrasi';
import BankSoal from './pages/admin/BankSoal';
import ManajemenUjian from './pages/admin/ManajemenUjian';
import AnalisisSoal from './pages/admin/AnalisisSoal';
import Monitoring from './pages/admin/Monitoring';
import Settings from './pages/admin/Settings';
import StudentExam from './pages/student/StudentExam';
import Tasks from './pages/admin/Tasks';
import Layout from './components/Layout';

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => useContext(AuthContext)!;

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cbt_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('cbt_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('cbt_user');
  };

  // Auto logout teacher after 10 mins (as per requirement)
  useEffect(() => {
    if (user?.role === 'TEACHER') {
        const timer = setTimeout(() => {
            logout();
            alert('Sesi guru berakhir (10 menit tidak aktif)');
        }, 10 * 60 * 1000);
        return () => clearTimeout(timer);
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Admin & Teacher Routes */}
          <Route element={<Layout />}>
            <Route path="/admin" element={user?.role === 'ADMIN' ? <Dashboard /> : <Navigate to="/login" />} />
            <Route path="/admin/master" element={user?.role === 'ADMIN' ? <MasterData /> : <Navigate to="/login" />} />
            <Route path="/admin/administrasi" element={<Administrasi />} />
            <Route path="/admin/bank-soal" element={<BankSoal />} />
            <Route path="/admin/ujian" element={<ManajemenUjian />} />
            <Route path="/admin/analisis" element={<AnalisisSoal />} />
            <Route path="/admin/monitoring" element={<Monitoring />} />
            <Route path="/admin/tasks" element={<Tasks />} />
            <Route path="/admin/settings" element={user?.role === 'ADMIN' ? <Settings /> : <Navigate to="/login" />} />
          </Route>

          {/* Student Routes */}
          <Route path="/exam" element={user?.role === 'STUDENT' ? <StudentExam /> : <Navigate to="/login" />} />

          <Route path="/" element={<Navigate to={user ? (user.role === 'STUDENT' ? '/exam' : '/admin') : '/login'} />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
