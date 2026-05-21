import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { 
  LayoutDashboard, 
  Database, 
  Users, 
  BookOpen, 
  ClipboardCheck, 
  BarChart3, 
  LogOut,
  Menu,
  ChevronRight,
  School,
  Monitor,
  Settings as SettingsIcon,
  ListTodo
} from 'lucide-react';
import { useState } from 'react';
import { useDb } from '../hooks/useDb';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout() {
  const { data } = useDb();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/admin', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Master Data', icon: Database, path: '/admin/master', roles: ['ADMIN'] },
    { name: 'Administrasi', icon: Users, path: '/admin/administrasi', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Bank Soal', icon: BookOpen, path: '/admin/bank-soal', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Manajemen Ujian', icon: ClipboardCheck, path: '/admin/ujian', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Analisis Soal', icon: BarChart3, path: '/admin/analisis', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Monitoring', icon: Monitor, path: '/admin/monitoring', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Google Tasks', icon: ListTodo, path: '/admin/tasks', roles: ['ADMIN', 'TEACHER'] },
    { name: 'Profil CBT', icon: SettingsIcon, path: '/admin/settings', roles: ['ADMIN'] },
  ];

  const filteredMenu = menuItems.filter(item => user && item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="bg-zinc-900 text-zinc-400 flex flex-col border-r border-zinc-800 relative z-20"
      >
        <div className="p-6 flex items-center gap-3">
          <div className="bg-blue-600 p-1 rounded-xl text-white">
            {data?.settings?.logo ? (
                <img src={data.settings.logo} className="w-8 h-8 object-cover rounded-lg" alt="Logo" />
            ) : (
                <School className="w-8 h-8 p-1" />
            )}
          </div>
          {isSidebarOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-black text-white tracking-tighter truncate text-lg italic font-serif">
              {data?.settings?.cbtName || 'CBT PANEL'}
            </motion.div>
          )}
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4">
          {filteredMenu.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl transition-all group overflow-hidden",
                  isActive ? "bg-white text-zinc-900 shadow-lg" : "hover:bg-zinc-800 hover:text-white"
                )}
              >
                <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-blue-600" : "text-zinc-500 group-hover:text-zinc-300")} />
                {isSidebarOpen && (
                  <span className="font-medium truncate">{item.name}</span>
                )}
                {isActive && isSidebarOpen && (
                  <ChevronRight className="ml-auto w-4 h-4" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800">
           <button 
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-red-900/20 hover:text-red-400 transition-all text-zinc-500"
            >
                <LogOut className="w-5 h-5 shrink-0" />
                {isSidebarOpen && <span className="font-medium">Logout</span>}
            </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-bottom border-zinc-200 bg-white flex items-center justify-between px-8 sticky top-0 z-10 shadow-sm">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-zinc-100 rounded-lg lg:hidden">
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex items-center gap-4 ml-auto">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-zinc-900">
                {user?.role === 'ADMIN' ? (data?.settings?.adminName || user?.name) : user?.name}
              </p>
              <p className="text-xs text-zinc-500 uppercase tracking-widest">{user?.role}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-zinc-200 border-2 border-white shadow-sm flex items-center justify-center font-bold text-zinc-600">
              {user?.name?.[0]}
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto w-full">
            <AnimatePresence mode="wait">
                <motion.div
                    key={location.pathname}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    <Outlet />
                </motion.div>
            </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
