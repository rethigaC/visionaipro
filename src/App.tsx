import React, { useState, useEffect } from 'react';
import { usePersistence } from './context/PersistenceContext';
import LandingPage from './components/LandingPage';
import AuthFlow from './components/AuthFlow';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import InstallPrompt from './components/InstallPrompt';
import { cn } from './lib/utils';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const { user, login, theme, accent, isLoading } = usePersistence();
  const [view, setView] = useState<'landing' | 'auth' | 'app'>('landing');

  useEffect(() => {
    // Apply theme to root for dark: modifiers to work globally
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    
    // Set accent color variable
    const colors = {
      blue: '#2563eb',
      purple: '#9333ea',
      green: '#059669',
      rose: '#e11d48',
      amber: '#d97706'
    };
    root.style.setProperty('--accent', colors[accent]);
  }, [theme, accent]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950">
        <div className="w-20 h-20 border-8 border-blue-600 border-t-transparent rounded-full animate-spin shadow-[0_0_50px_rgba(37,99,235,0.3)]" />
      </div>
    );
  }

  const currentView = user ? 'app' : view;

  return (
    <div className={cn(
      "h-screen w-screen overflow-hidden transition-colors duration-500",
      theme === 'dark' ? 'dark' : '',
      accent === 'blue' && '[--accent:#2563eb]',
      accent === 'purple' && '[--accent:#9333ea]',
      accent === 'green' && '[--accent:#059669]',
      accent === 'rose' && '[--accent:#e11d48]',
      accent === 'amber' && '[--accent:#d97706]'
    )}>
      <AnimatePresence mode="wait">
        {currentView === 'landing' && (
          <motion.div 
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LandingPage onStart={() => setView('auth')} />
          </motion.div>
        )}
        
        {currentView === 'auth' && (
          <motion.div 
            key="auth"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <AuthFlow onSuccess={(email) => login(email)} />
          </motion.div>
        )}

        {currentView === 'app' && (
          <motion.div 
            key="app"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-full w-full flex bg-white dark:bg-slate-950 transition-colors"
          >
            <Sidebar />
            <main className="flex-1 h-full overflow-hidden">
              <ChatWindow />
            </main>
          </motion.div>
        )}
      </AnimatePresence>
      <InstallPrompt />
    </div>
  );
}

