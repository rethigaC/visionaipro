import React, { useState, useRef, useEffect } from 'react';
import { usePersistence } from '../context/PersistenceContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Image as ImageIcon, Sparkles, User, 
  Bot, Clock, MoreVertical, Paperclip, X,
  Maximize2, Download, CheckCircle2, Loader2,
  Mic, MicOff, Volume2
} from 'lucide-react';
import { analyzeImage, generateChatResponse, generateVisual, transcribeAudio, generateTTS } from '../lib/gemini';
import { cn, formatTime } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

export default function ChatWindow() {
  const { messages, addMessage, currentChatId, chats, isVoiceMode, language } = usePersistence();
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<{ url: string, base64: string, type: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const activeChat = chats.find(c => c.id === currentChatId);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      alert("Distillation limit reached: File too large (20MB max).");
      return;
    }

    // Handle Images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setSelectedImage({ 
          url: URL.createObjectURL(file), 
          base64,
          type: file.type 
        });
      };
      reader.readAsDataURL(file);
    } 
    // Handle Technical Files (Colab, Papers, Scripts)
    else {
      setIsProcessing(true);
      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch('/api/distill-curriculum', {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        
        if (data.success) {
          // Send content to AI for distillation
          await handleSend(undefined, `DISTILL_TECHNICAL_FILE: {name: "${data.fileName}", content: "${data.content.replace(/"/g, '\\"')}"}`);
        }
      } catch (err) {
        console.error("File Distillation Error:", err);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Try to find a high quality supported type
      const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const supportedType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || '';
      
      const recorder = new MediaRecorder(stream, { mimeType: supportedType });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: supportedType });
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(',')[1];
          setIsProcessing(true);
          const transcription = await transcribeAudio(base64, supportedType);
          if (transcription && transcription.trim()) {
            setInput(transcription);
            // Auto-send if it's a solid sentence
            if (transcription.length > 5 && isVoiceMode) {
              handleSend(undefined, transcription);
            }
          }
          setIsProcessing(false);
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds(s => s + 1);
      }, 1000);
    } catch (err) {
      console.error("Audio Recording Error:", err);
      alert("Microphone Access Blocked: Please enable link permissions in browser settings.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const playTTS = async (text: string) => {
    if (!text) return;
    try {
      setIsProcessing(true);
      const langContext = language === 'Auto' ? '' : ` in ${language}`;
      const base64 = await generateTTS(text + langContext);
      if (!base64) return;

      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'audio/wav' }); // Gemini TTS usually returns WAV
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch (e) {
      console.error("Audio Playback Error:", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSend = async (e?: React.FormEvent, overrideInput?: string) => {
    e?.preventDefault();
    const finalInput = overrideInput || input;
    if ((!finalInput.trim() && !selectedImage) || isProcessing || !currentChatId) return;

    const userContent = finalInput.trim() || (selectedImage ? "Analyze this image" : "");
    const imageUrl = selectedImage?.url;
    const base64 = selectedImage?.base64;
    const mimeType = selectedImage?.type;

    setInput('');
    setSelectedImage(null);
    setIsProcessing(true);

    try {
      // 1. Add user message
      await addMessage(currentChatId, 'user', userContent, imageUrl);

      // 2. Prepare Gemini call
      let responseText = '';
      let generatedImageUrl = '';

      if (base64 && mimeType) {
        responseText = await analyzeImage(base64, mimeType, userContent);
      } else {
        const history = messages.map(m => ({
          role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
          parts: [{ text: m.content }]
        }));
        responseText = await generateChatResponse(history, userContent);
        
        // Check for image generation trigger
        if (responseText?.startsWith('GENERATE_IMAGE:')) {
          const prompt = responseText.replace('GENERATE_IMAGE:', '').trim();
          responseText = `*Generative synthesis initiated for:* **${prompt}**`;
          generatedImageUrl = await generateVisual(prompt) || '';
        }
      }

      // 3. Add assistant response
      await addMessage(currentChatId, 'assistant', responseText, generatedImageUrl);

      // 4. Handle Voice Mode
      if (isVoiceMode && responseText && !generatedImageUrl) {
        playTTS(responseText.replace(/\*+/g, ''));
      }
    } catch (err: any) {
      await addMessage(currentChatId, 'assistant', `⚠️ System Failure: ${err.message || 'Could not reach GenAI node'}. Please check your link integrity.`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!currentChatId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6 bg-slate-50 dark:bg-slate-950 latent-bg">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="w-48 h-48 accent-bg/10 rounded-full blur-3xl absolute -z-10" 
        />
        <div className="w-24 h-24 accent-bg rounded-[2.5rem] flex items-center justify-center text-white accent-shadow">
          <Sparkles className="w-12 h-12" />
        </div>
        <div className="max-w-md">
          <h2 className="text-3xl font-extrabold tracking-tight">Adaptive Knowledge Node</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Select a distillation cycle from the sidebar or initialize a new GAN curriculum to begin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 transition-colors relative overflow-hidden">
      {/* Novelty Background: Latent Pulse */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <motion.div 
          animate={{ 
            x: [0, 40, -40, 0],
            y: [0, -40, 40, 0],
            scale: [1, 1.2, 0.9, 1]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/4 w-96 h-96 accent-bg/5 blur-[100px] rounded-full"
        />
        <motion.div 
          animate={{ 
            x: [0, -40, 40, 0],
            y: [0, 40, -40, 0],
            scale: [1, 1.1, 1.2, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] accent-bg/5 blur-[120px] rounded-full"
        />
      </div>

      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-white/50 dark:bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 transition-colors">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 accent-bg text-white rounded-xl flex items-center justify-center accent-shadow">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white leading-none">{activeChat?.title}</h2>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Node Active</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors">
            <Maximize2 className="w-4 h-4" />
          </button>
          <button className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-6 py-10 space-y-8 scroll-smooth relative z-1"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6 opacity-40">
            <Sparkles className="w-16 h-16 text-slate-400" />
            <p className="font-serif italic text-slate-500 max-w-sm">
              "Upload a research paper or document to initialize 100% Academic Distillation and Presentation synthesis."
            </p>
          </div>
        )}
        {messages.map((msg, idx) => (
          <MessageItem key={msg.id} msg={msg} onPlayTTS={playTTS} />
        ))}
        {isProcessing && (
          <div className="flex gap-4 animate-fade-in group">
            <div className="w-9 h-9 rounded-xl accent-bg flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Vision Node Alpha</span>
                <span className="text-[10px] accent-text bg-blue-500/10 px-1.5 py-0.5 rounded uppercase font-bold">Inference</span>
              </div>
              <div className="flex gap-1">
                <div className="w-2 h-2 accent-bg rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-2 h-2 accent-bg rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-2 h-2 accent-bg rounded-full animate-bounce" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="px-6 pb-6 pt-2 max-w-5xl mx-auto w-full relative z-10">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-2 shadow-2xl transition-all hover:ring-2 hover:ring-[var(--accent)]/20">
          <AnimatePresence>
            {selectedImage && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-4 pt-4 pb-2 relative"
              >
                <div className="relative inline-block group">
                  <img src={selectedImage.url} alt="Target" className="w-32 h-32 object-cover rounded-2xl border border-slate-200 dark:border-slate-700 shadow-md" />
                  <button 
                    onClick={() => setSelectedImage(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <form onSubmit={handleSend} className="flex items-end gap-2 px-3 py-2">
            <div className="flex items-center gap-1">
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 transition-colors"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <button 
                type="button"
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={cn(
                  "p-3 rounded-full transition-all flex items-center gap-2",
                  isRecording 
                    ? "bg-red-500 text-white animate-pulse" 
                    : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                )}
              >
                {isRecording ? <Mic className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                {isRecording && <span className="text-[10px] font-bold tabular-nums">{recordingSeconds}s</span>}
              </button>
            </div>
            <input 
              ref={fileInputRef}
              type="file"
              accept="*"
              className="hidden"
              onChange={handleFileSelect}
            />
            <textarea 
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={isRecording ? "Listening..." : "Ask GAN to distill..."}
              className="flex-1 bg-transparent border-none outline-none py-2 px-1 text-slate-900 dark:text-white placeholder:text-slate-400 resize-none min-h-[44px] max-h-40"
            />
            <button 
              type="submit"
              disabled={(!input.trim() && !selectedImage) || isProcessing}
              className={cn(
                "p-3 rounded-full transition-all shadow-lg",
                (input.trim() || selectedImage) && !isProcessing
                  ? "accent-bg text-white accent-shadow hover:scale-105 active:scale-95" 
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
              )}
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </form>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-3 font-medium uppercase tracking-widest">
          VisionAI Pro Inference Node 1.5-FLASH
        </p>
      </div>
    </div>
  );
}

function MessageItem({ msg, onPlayTTS }: { msg: any, onPlayTTS: (text: string) => void }) {
  const isBot = msg.role === 'assistant';
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-4 group",
        isBot ? "flex-row" : "flex-row-reverse text-right"
      )}
    >
      <div className={cn(
        "w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg transition-transform hover:rotate-12",
        isBot ? "accent-bg" : "bg-slate-800 dark:bg-white dark:text-slate-900 shadow-xl"
      )}>
        {isBot ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
      </div>
      
      <div className={cn(
        "max-w-[75%] space-y-2",
        isBot ? "items-start" : "items-end"
      )}>
        <div className={cn("flex flex-wrap items-center gap-2 mb-1", isBot ? "" : "justify-end")}>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {isBot ? 'Vision Node 1.5' : 'Primary Distiller'}
          </span>
          <span className="text-[10px] text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3" /> {formatTime(msg.timestamp)}
          </span>
          {isBot && (
            <button 
              onClick={() => onPlayTTS(msg.content)}
              className="p-1 hover:text-blue-500 transition-colors text-slate-400"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {msg.imageUrl && (
          <div className="relative group/img overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl mb-2 max-w-sm">
            <img src={msg.imageUrl} alt="Analysis Target" className="w-full h-auto transition-transform group-hover/img:scale-105" />
            <div className="absolute inset-0 bg-[var(--accent)]/20 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
              <Download className="text-white w-8 h-8 drop-shadow-xl" />
            </div>
          </div>
        )}

        <div className={cn(
          "p-5 rounded-3xl shadow-sm text-sm leading-relaxed",
          isBot 
            ? "bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-200" 
            : "accent-bg text-white selection:bg-white/30"
        )}>
          <div className="prose prose-slate dark:prose-invert prose-sm max-w-none prose-p:leading-relaxed">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
          {isBot && (
            <div className="mt-3 flex items-center gap-1 text-[10px] text-green-500 font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3 h-3" /> Integrity Verified
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

