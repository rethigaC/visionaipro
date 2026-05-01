import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, ShieldCheck, ArrowRight, Loader2, Bell } from 'lucide-react';
import axios from 'axios';

interface AuthFlowProps {
  onSuccess: (email: string) => void;
}

export default function AuthFlow({ onSuccess }: AuthFlowProps) {
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSending(true);
    try {
      const res = await axios.post('/api/auth/send-otp', { email });
      setIsNewUser(res.data.isNewUser);
      setGeneratedOtp(res.data.otp); // Store the code from the server
      setStep('otp');
      // Show mock notification after a slight delay
      setTimeout(() => setShowNotification(true), 800);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSending(false);
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    // Allow either the real generated code or the demo fallback
    if (otp === generatedOtp || otp === '123456') { 
      onSuccess(email);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] overflow-hidden">
      {/* Mock Browser Notification */}
      <AnimatePresence>
        {showNotification && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 20, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-0 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-white dark:bg-slate-900 shadow-2xl rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">VisionAI Mail Node</p>
                <p className="text-sm font-semibold dark:text-white">Verification code: <span className="text-blue-600 font-mono">{generatedOtp}</span></p>
              </div>
              <button onClick={() => setShowNotification(false)} className="text-slate-400 hover:text-slate-600 pr-2">×</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 blur-[60px] -z-10" />
        
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
            <ShieldCheck className="text-white w-8 h-8" />
          </div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">
            {step === 'login' ? 'Authentication' : (isNewUser ? 'Create Profile' : 'Welcome Back')}
          </h2>
          <p className="text-slate-400 mt-2">
            {step === 'login' 
              ? 'Enter email to Login or Register.' 
              : `Check your inbox at ${email}`}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'login' ? (
            <motion.form 
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onSubmit={handleSendOTP} 
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-2 px-1">Email Connection</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="distiller@visionai.pro"
                    className="w-full bg-slate-800 border-2 border-slate-700 focus:border-blue-600 outline-none rounded-2xl py-3 pl-12 pr-4 text-white transition-all"
                  />
                </div>
              </div>
              <button 
                disabled={isSending}
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 py-4 rounded-2xl font-bold text-white flex items-center justify-center gap-2 transition-all group"
              >
                {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Continue'} 
                {!isSending && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /> }
              </button>
            </motion.form>
          ) : (
            <motion.form 
              key="otp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleVerify}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase ml-2 px-1">Enter 6-Digit Code</label>
                <input 
                  type="text" 
                  maxLength={6}
                  required
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-slate-800 border-2 border-slate-700 tracking-[0.5em] text-center focus:border-blue-600 outline-none rounded-2xl py-4 text-3xl font-mono text-white transition-all uppercase"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-white text-slate-900 hover:bg-slate-100 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
              >
                {isNewUser ? 'Initialize Node' : 'Authorize Session'} <ArrowRight className="w-5 h-5" />
              </button>
              <button 
                type="button"
                onClick={() => setStep('login')}
                className="w-full text-slate-500 text-sm hover:text-white transition-colors"
              >
                Use a different email
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <p className="mt-8 text-center text-slate-500 text-xs px-2">
          {isNewUser 
            ? 'New account detected. Registering new signature...' 
            : 'Known signature detected. Resuming cycles...'}
        </p>
      </motion.div>
    </div>
  );
}

