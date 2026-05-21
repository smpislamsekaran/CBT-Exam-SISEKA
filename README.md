# CBT System Portal 🛡️

A comprehensive, secure Computer-Based Test (CBT) portal for schools, featuring real-time role-based access for Admins, Teachers, and Students, integrated device camera proctoring, and advanced anti-cheating monitoring mechanisms.

---

## 📋 Prerequisites / Persyaratan

Aplikasi ini memerlukan **Node.js** terinstal di komputer Anda.

---

## 🛠️ Langkah-Langkah Menjalankan Aplikasi (Setup Guide)

Ikuti petunjuk di bawah ini untuk menginstal, mengonfigurasi, dan menjalankan aplikasi CBT System Portal secara lokal atau setelah Anda mengunduh dari GitHub:

### 1. Install Dependencies (Instalasi Library)
Jalankan perintah berikut di terminal/command prompt direktori utama proyek Anda untuk mengunduh dan menginstal semua modul ketergantungan:
```bash
npm install
```

### 2. Set the `GEMINI_API_KEY` in `.env.local` (Konfigurasi Kunci API)
Salin berkas `.env.example` ke `.env.local`, atau buat file baru bernama **`.env.local`** di direktori root aplikasi Anda, kemudian isi dengan API Key Gemini Anda:
```env
# .env.local
GEMINI_API_KEY="masukkan_api_key_gemini_anda_di_sini"
```

### 3. Run the App (Jalankan Aplikasi)
Jalankan aplikasi dalam mode pengembangan lokal dengan mengeksekusi perintah berikut:
```bash
npm run dev
```

Server pengembangan akan berjalan secara otomatis, dan aplikasi web dapat langsung diakses di browser Anda!

---

## ✨ Fitur Unggulan Progresif

- **Camera Proctoring & Pre-Check Calibration**: Modul pengaman yang memverifikasi kamera webcam aktif sebelum siswa diperkenankan masuk ke lembar ujian.
- **Anti-Tab Switching (Lockdown Mode)**: Fitur opsional per mapel yang secara instan mengirimkan submit otomatis apabila siswa mencoba berpindah jendela/tab browser.
- **Real-Time Live Monitoring Panel**: Memungkinkan pengawas memantau status pengerjaan, sisa waktu, snapshot kamera langsung siswa, serta catatan riwayat pelanggaran dengan diagram d3/recharts terintegrasi.
- **Admin, Guru, & Siswa Suite**: Dilengkapi bank soal, manajemen jadwal kelas, token dinamis harian, dan fitur ekspor analisis laporan (PDF/Excel-ready).
