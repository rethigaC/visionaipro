import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import multer from 'multer';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)){
    fs.mkdirSync(uploadsDir);
}

// Configure Multer for File Analysis
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 20 * 1024 * 1024 } // 20MB limit
});

// Email Transporter Factory
function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465');

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock DB
  const users = new Set(['rethiga0405@gmail.com']); // Seed with user's email

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', server: 'VisionAI Pro Backend' });
  });

  // OTP Route
  app.post('/api/auth/send-otp', async (req, res) => {
    const { email } = req.body;
    // Generate a secure random 6-digit code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    console.log(`[AUTH] Initiative: Sending OTP ${otp} to ${email}`);
    
    const isNewUser = !users.has(email);
    if (isNewUser) {
      users.add(email);
    }

    const transporter = getTransporter();
    
    if (transporter) {
      try {
        await transporter.sendMail({
          from: `"VisionAI Pro" <${process.env.SMTP_USER}>`,
          to: email,
          subject: "Verification Code: VisionAI Node Authorization",
          text: `Your VisionAI Pro verification code is: ${otp}`,
          html: `
            <div style="font-family: sans-serif; background: #020617; color: #f8fafc; padding: 40px; border-radius: 24px; max-width: 600px; margin: auto;">
              <h1 style="color: #2563eb; font-size: 24px; font-weight: 800;">VisionAI Node Authorization</h1>
              <p style="color: #94a3b8; font-size: 16px;">A distillation session has been initiated for this email address.</p>
              <div style="background: #1e293b; padding: 24px; border-radius: 16px; text-align: center; margin: 30px 0;">
                <span style="font-family: monospace; font-size: 48px; font-weight: 800; letter-spacing: 12px; color: #ffffff;">${otp}</span>
              </div>
              <p style="color: #64748b; font-size: 12px;">If you did not request this, please ignore this email.</p>
            </div>
          `
        });
        console.log(`✅ Email successfully dispatched to ${email}`);
      } catch (error) {
        console.error(`❌ Failed to send email to ${email}:`, error);
      }
    } else {
      console.warn("⚠️ SMTP credentials missing. Proceeding with mock verification only.");
    }

    res.json({ 
      success: true, 
      message: transporter ? 'OTP sent to your email' : 'OTP sent (Mock mode - no SMTP config)',
      isNewUser,
      otp // Returning OTP for ease of testing in dev
    });
  });

  // Technical Paper / Colab Distillation Endpoint
  app.post('/api/distill-curriculum', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No node file received' });
      }

      const filePath = req.file.path;
      const fileContent = fs.readFileSync(filePath, 'utf8');
      
      // Cleanup
      fs.unlinkSync(filePath);

      // Return processed summary (Frontend will send this to Gemini)
      // We send it back so Gemini can handle the heavy semantic analysis
      res.json({ 
        success: true, 
        fileName: req.file.originalname,
        content: fileContent.substring(0, 30000) // Truncate if extreme
      });
    } catch (err) {
      console.error("Distillation Node Error:", err);
      res.status(500).json({ error: 'Internal Distillation Failure' });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 VisionAI Pro running at http://localhost:${PORT}`);
  });
}

startServer();
