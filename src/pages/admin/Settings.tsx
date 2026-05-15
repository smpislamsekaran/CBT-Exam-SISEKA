import { useState, useEffect } from 'react';
import { useDb } from '../../hooks/useDb';
import { 
  Settings as SettingsIcon, 
  Save, 
  Upload, 
  User, 
  Layout, 
  Globe,
  Lock,
  Key,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';

export default function Settings() {
  const { data, updateKey, loading } = useDb();
  const [formData, setFormData] = useState({
    cbtName: '',
    logo: '',
    adminName: '',
    vision: '',
    mission: ''
  });

  const [authForm, setAuthForm] = useState({
    currentPassword: '',
    newUsername: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (data?.settings) {
      setFormData(data.settings);
    }
  }, [data]);

  const handleSave = async () => {
    await updateKey('settings', formData);
    alert('Pengaturan umum berhasil disimpan!');
  };

  const handleUpdateAuth = async () => {
    if (authForm.newPassword && authForm.newPassword !== authForm.confirmPassword) {
        alert('Konfirmasi password tidak cocok!');
        return;
    }

    try {
        const res = await fetch('/api/admin/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                currentPassword: authForm.currentPassword,
                newUsername: authForm.newUsername || undefined,
                newPassword: authForm.newPassword || undefined
            })
        });

        if (res.ok) {
            alert('Kredensial login berhasil diperbarui! Silakan gunakan kredensial baru saat login berikutnya.');
            setAuthForm({ currentPassword: '', newUsername: '', newPassword: '', confirmPassword: '' });
        } else {
            const error = await res.json();
            alert(error.error || 'Gagal memperbarui kredensial');
        }
    } catch (err) {
        alert('Terjadi kesalahan server');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData({ ...formData, logo: reader.result as string });
        };
        reader.readAsDataURL(file);
    }
  };

  if (loading && !data) return <div>Loading settings...</div>;

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 italic font-serif">Pengaturan Profil CBT</h1>
        <p className="text-zinc-500">Konfigurasi identitas aplikasi dan profil administrator.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-12">
        <div className="md:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm text-center">
                <div className="relative inline-block mb-4">
                    <img 
                        src={formData.logo || 'https://via.placeholder.com/150'} 
                        className="w-32 h-32 rounded-3xl object-cover border-4 border-white shadow-xl" 
                        alt="Logo" 
                    />
                    <label className="absolute -bottom-2 -right-2 bg-blue-600 text-white p-2 rounded-xl cursor-pointer shadow-lg hover:bg-blue-700 transition-all">
                        <Upload className="w-4 h-4" />
                        <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                    </label>
                </div>
                <h3 className="font-bold text-zinc-900">{formData.cbtName || 'App Name'}</h3>
                <p className="text-xs text-zinc-400 font-mono tracking-widest uppercase mt-1">CBT System Identity</p>
            </div>

            <div className="bg-zinc-900 p-6 rounded-3xl text-white shadow-xl">
                 <div className="flex items-center gap-3 mb-4">
                     <Globe className="w-5 h-5 text-zinc-400" />
                     <span className="text-xs font-bold tracking-widest uppercase">System Status</span>
                 </div>
                 <p className="text-sm text-zinc-400 mb-6">Application is running on production mode with version 1.0.0-PRO.</p>
                 <div className="flex items-center justify-between text-[10px] font-bold">
                     <span className="text-emerald-400">ONLINE</span>
                     <span className="opacity-40 uppercase">Lat: 12ms</span>
                 </div>
            </div>
        </div>

        <div className="md:col-span-2 space-y-6">
            {/* General Settings Card */}
            <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-6">
                <div className="flex items-center gap-3 mb-2 border-b border-zinc-100 pb-4">
                    <Layout className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-lg">General Identity</h3>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Nama Aplikasi CBT</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={formData.cbtName}
                            onChange={(e) => setFormData({ ...formData, cbtName: e.target.value })}
                            placeholder="e.g SMART CBT"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Nama Display Administrator</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                            value={formData.adminName}
                            onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                            placeholder="e.g John Doe"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Visi Sekolah / CBT</label>
                        <textarea 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900 h-24"
                            value={formData.vision}
                            onChange={(e) => setFormData({ ...formData, vision: e.target.value })}
                            placeholder="Motto atau visi utama..."
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Misi Sekolah / CBT</label>
                        <textarea 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900 h-24"
                            value={formData.mission}
                            onChange={(e) => setFormData({ ...formData, mission: e.target.value })}
                            placeholder="Langkah-langkah misi..."
                        />
                    </div>
                </div>

                <div className="pt-4">
                    <button 
                        onClick={handleSave}
                        className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all shadow-lg"
                    >
                        <Save className="w-5 h-5" />
                        Simpan Identitas Umum
                    </button>
                </div>
            </div>

            {/* Security Credentials Card */}
            <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Lock className="w-24 h-24" />
                </div>
                
                <div className="flex items-center gap-3 mb-2 border-b border-zinc-100 pb-4">
                    <Lock className="w-5 h-5 text-red-600" />
                    <h3 className="font-bold text-lg">Keamanan Akun Admin</h3>
                </div>

                <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    <p className="text-xs text-amber-700 leading-relaxed">
                        Mengubah username atau password akan mengubah kredensial login Anda. Pastikan Anda mengingat kredensial baru tersebut.
                    </p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Username Admin Baru (Opsional)</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
                            value={authForm.newUsername}
                            onChange={(e) => setAuthForm({ ...authForm, newUsername: e.target.value })}
                            placeholder="Biarkan kosong jika tidak ingin mengubah"
                        />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Password Baru</label>
                            <input 
                                type="password" 
                                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={authForm.newPassword}
                                onChange={(e) => setAuthForm({ ...authForm, newPassword: e.target.value })}
                                placeholder="********"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 tracking-widest uppercase mb-1 block">Konfirmasi Password</label>
                            <input 
                                type="password" 
                                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-zinc-900"
                                value={authForm.confirmPassword}
                                onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                                placeholder="********"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100">
                        <label className="text-[10px] font-bold text-red-600 tracking-widest uppercase mb-1 block">Verifikasi Password Saat Ini</label>
                        <input 
                            type="password" 
                            className="w-full px-4 py-3 bg-red-50/30 border border-red-100 rounded-2xl outline-none focus:ring-2 focus:ring-red-600"
                            value={authForm.currentPassword}
                            onChange={(e) => setAuthForm({ ...authForm, currentPassword: e.target.value })}
                            placeholder="Wajib diisi untuk konfirmasi perubahan"
                        />
                    </div>
                </div>

                <div className="pt-4">
                    <button 
                        onClick={handleUpdateAuth}
                        disabled={!authForm.currentPassword}
                        className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-red-700 transition-all shadow-lg shadow-red-100 disabled:opacity-50 disabled:grayscale"
                    >
                        <Save className="w-5 h-5" />
                        Perbarui Kredensial Login
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
