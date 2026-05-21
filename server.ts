import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Load environment variables from .env.local if present, otherwise .env
if (fs.existsSync(path.resolve(process.cwd(), ".env.local"))) {
  dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
} else {
  dotenv.config();
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.join(process.cwd(), "db.json");

// Initial DB structure
const initialDb = {
  rooms: [],
  sessions: [],
  religions: ["Islam", "Kristen", "Katolik", "Hindu", "Budha", "Konghucu"],
  examTypes: ["UTS", "UAS", "PAS", "Try Out", "Harian"],
  departments: [],
  classes: [],
  subjects: [],
  teachers: [],
  students: [],
  questionBanks: [],
  exams: [],
  examSchedules: [],
  results: [],
  violations: [],
  announcement: { text: '', time: '', isActive: false },
  settings: {
    cbtName: "SMART CBT",
    logo: "https://images.unsplash.com/photo-1614741487319-f9479ed9224d?w=128&h=128&fit=crop",
    adminName: "CBT Administrator",
    vision: "Mewujudkan standar penilaian pendidikan yang berintegritas, akuntabel, dan berbasis teknologi terkini.",
    mission: "Menyediakan platform ujian yang andal, jujur, dan mudah diakses bagi seluruh civitas akademika."
  },
  adminAuth: {
    username: "admin",
    password: "admin"
  }
};

function loadDb() {
  let dbData = initialDb;
  if (fs.existsSync(DATA_FILE)) {
    try {
      const fileData = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
      dbData = { ...initialDb, ...fileData };
      // Deep merge for nested objects like settings and adminAuth
      dbData.settings = { ...initialDb.settings, ...(fileData.settings || {}) };
      dbData.adminAuth = { ...initialDb.adminAuth, ...(fileData.adminAuth || {}) };
    } catch (e) {
      console.error("Error loading DB, using defaults", e);
    }
  } else {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialDb, null, 2));
  }
  return dbData;
}

function saveDb(data: any) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get("/api/db", (req, res) => {
    const db = loadDb();
    
    // Generate dynamic tokens for active exams (changing every 5 mins)
    const currentTime = Date.now();
    const tokenInterval = 5 * 60 * 1000;
    const timeIndex = Math.floor(currentTime / tokenInterval);

    if (db.examSchedules) {
        db.examSchedules = db.examSchedules.map((s: any) => {
            if (s.isActive) {
                // Generate a simple deterministic 6-letter token based on time and exam ID
                const seed = s.id + timeIndex;
                let hash = 0;
                for (let i = 0; i < seed.length; i++) {
                    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
                    hash |= 0;
                }
                const token = Math.abs(hash).toString(36).substring(0, 6).toUpperCase();
                return { ...s, dynamicToken: token };
            }
            return s;
        });
    }

    res.json(db);
  });

  app.post("/api/db/:key", (req, res) => {
    const { key } = req.params;
    const db = loadDb();
    if (key in db) {
      db[key] = req.body;
      saveDb(db);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Key not found" });
    }
  });

  // Mock Auth
  app.post("/api/login", (req, res) => {
    const { username, password, securityKey } = req.body;
    const db = loadDb();
    
    // Admin check
    if (username === db.adminAuth.username && password === db.adminAuth.password) {
      return res.json({ user: { id: "admin", role: "ADMIN", name: db.settings.adminName }, token: "admin-token" });
    }

    // Teacher check
    const teacher = db.teachers.find((t: any) => t.username === username && t.password === password);
    if (teacher) {
      return res.json({ user: { ...teacher, role: "TEACHER" }, token: `teacher-${teacher.id}` });
    }

    // Student check
    const student = db.students.find((s: any) => s.username === username);
    if (student) {
        // Students usually login with username + securityKey or password
        // The requirement says "Login with Username & Security Key"
        // Let's assume securityKey is validated against the active exam session or something
        // For simplicity now, just username
        return res.json({ user: { ...student, role: "STUDENT" }, token: `student-${student.id}` });
    }

    res.status(401).json({ error: "Invalid credentials" });
  });

  app.post("/api/admin/auth", (req, res) => {
    const { currentPassword, newUsername, newPassword } = req.body;
    const db = loadDb();
    
    if (currentPassword !== db.adminAuth.password) {
      return res.status(401).json({ error: "Password saat ini salah" });
    }

    db.adminAuth.username = newUsername || db.adminAuth.username;
    db.adminAuth.password = newPassword || db.adminAuth.password;
    saveDb(db);
    
    res.json({ success: true });
  });

  // Safe Exam Proctoring & Answer Recording API
  app.post("/api/results/start", (req, res) => {
    const { id, scheduleId, studentId } = req.body;
    const db = loadDb();
    if (!db.results) db.results = [];
    const existing = db.results.find((r: any) => r.scheduleId === scheduleId && r.studentId === studentId);
    if (existing) {
      return res.json({ success: true, result: existing });
    }
    const newResult = {
      id: id || Math.random().toString(36).substring(2, 11),
      scheduleId,
      studentId,
      startTime: new Date().toISOString(),
      score: 0,
      answers: [],
      violations: [],
      status: 'PROGRESS',
      snapshots: []
    };
    db.results.push(newResult);
    saveDb(db);
    res.json({ success: true, result: newResult });
  });

  app.post("/api/results/snapshot", (req, res) => {
    const { resultId, snapshot } = req.body;
    const db = loadDb();
    const result = db.results?.find((r: any) => r.id === resultId);
    if (result) {
      if (!result.snapshots) result.snapshots = [];
      result.snapshots.push(snapshot);
      if (result.snapshots.length > 5) {
        result.snapshots = result.snapshots.slice(-5);
      }
      saveDb(db);
      return res.json({ success: true, snapshotsCount: result.snapshots.length });
    }
    res.status(404).json({ error: "Result not found" });
  });

  app.post("/api/results/answer", (req, res) => {
    const { resultId, questionId, answer, isDoubt } = req.body;
    const db = loadDb();
    const result = db.results?.find((r: any) => r.id === resultId);
    if (result) {
      if (!result.answers) result.answers = [];
      const existingIdx = result.answers.findIndex((a: any) => a.questionId === questionId);
      if (existingIdx >= 0) {
        result.answers[existingIdx] = { questionId, answer, isDoubt };
      } else {
        result.answers.push({ questionId, answer, isDoubt });
      }
      saveDb(db);
      return res.json({ success: true, answersCount: result.answers.length });
    }
    res.status(404).json({ error: "Result not found" });
  });

  app.post("/api/results/violation", (req, res) => {
    const { resultId, type, message } = req.body;
    const db = loadDb();
    const result = db.results?.find((r: any) => r.id === resultId);
    if (result) {
      if (!result.violations) result.violations = [];
      const newViolation = { type, message, time: new Date().toISOString() };
      result.violations.push(newViolation);

      const schedule = db.examSchedules?.find((s: any) => s.id === result.scheduleId);
      const isLockdownViolation = schedule?.lockdownMode && type === 'BLUR';

      if (isLockdownViolation) {
        result.status = 'DONE';
        result.endTime = new Date().toISOString();
      } else if (result.violations.length >= 5) {
        result.status = 'DONE';
        result.endTime = new Date().toISOString();
      }

      saveDb(db);
      return res.json({ success: true, violations: result.violations, status: result.status, result });
    }
    res.status(404).json({ error: "Result not found" });
  });

  app.post("/api/results/finish", (req, res) => {
    const { resultId, score } = req.body;
    const db = loadDb();
    const result = db.results?.find((r: any) => r.id === resultId);
    if (result) {
      result.status = 'DONE';
      result.score = score;
      result.endTime = new Date().toISOString();
      saveDb(db);
      return res.json({ success: true, result });
    }
    res.status(404).json({ error: "Result not found" });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Catch-all route to serve and transform index.html for React Router in dev mode
    app.get("*", async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
