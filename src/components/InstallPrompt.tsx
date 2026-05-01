import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function InstallPrompt() {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Also show educational prompt for iOS users who don't get beforeinstallprompt
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isIOS && !isStandalone) {
      const lastShown = localStorage.getItem('vpro_install_prompt');
      const now = Date.now();
      // Show once every 24 hours
      if (!lastShown || now - parseInt(lastShown) > 86400000) {
        setShow(true);
      }
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShow(false);
      }
      setDeferredPrompt(null);
    } else {
      // iOS Guide
      alert("To install: Tap the Share button in your browser and select 'Add to Home Screen'.");
      setShow(false);
      localStorage.setItem('vpro_install_prompt', Date.now().toString());
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-sm"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xl flex items-center gap-4">
            <div className="w-12 h-12 accent-bg rounded-xl flex items-center justify-center text-white shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold">Install VisionAI Pro</h4>
              <p className="text-[10px] text-slate-500">Add to home screen for the full app experience.</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleInstall}
                className="accent-bg text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md"
              >
                Install
              </button>
              <button 
                onClick={() => setShow(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
