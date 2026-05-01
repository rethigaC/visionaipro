import React, { useState } from 'react';
import { usePersistence } from '../context/PersistenceContext';
import { 
  Plus, Search, Pin, MessageSquare, Trash2, 
  Settings, LogOut, Sun, Moon, Palette, ChevronLeft, Mic, MicOff, Globe
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AccentColor, ThemeMode, AppLanguage } from '../types';

export default function Sidebar() {
  const { 
    chats, currentChatId, setCurrentChatId, createChat, 
    deleteChat, togglePin, logout, user, theme, updateTheme, 
    accent, updateAccent, isVoiceMode, setVoiceMode, language, updateLanguage
  } = usePersistence();
  
  const [search, setSearch] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const filteredChats = chats.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const pinnedChats = filteredChats.filter(c => c.isPinned);
  const recentChats = filteredChats.filter(c => !c.isPinned);

  const accents: AccentColor[] = ['blue', 'purple', 'green', 'rose', 'amber'];

  return (
    <div className="w-80 h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors">
      {/* Header */}
      <div className="p-4 space-y-4">
        <button 
          onClick={() => createChat('New Discovery')}
          className="w-full flex items-center gap-3 px-4 py-3 accent-bg text-white rounded-2xl font-semibold transition-all accent-shadow"
        >
          <Plus className="w-5 h-5" /> New Chat
        </button>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search distillations..."
            className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)]/50 transition-all"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-6 pb-4">
        {pinnedChats.length > 0 && (
          <div className="space-y-1">
            <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
              <Pin className="w-3 h-3" /> Pinned
            </h3>
            {pinnedChats.map(chat => (
              <ChatItem 
                key={chat.id} 
                chat={chat} 
                active={currentChatId === chat.id}
                onClick={() => setCurrentChatId(chat.id)}
                onDelete={() => deleteChat(chat.id)}
                onPin={() => togglePin(chat.id)}
              />
            ))}
          </div>
        )}

        <div className="space-y-1">
          <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
            Recent History
          </h3>
          {recentChats.map(chat => (
            <ChatItem 
              key={chat.id} 
              chat={chat} 
              active={currentChatId === chat.id}
              onClick={() => setCurrentChatId(chat.id)}
              onDelete={() => deleteChat(chat.id)}
              onPin={() => togglePin(chat.id)}
            />
          ))}
          {filteredChats.length === 0 && (
            <div className="px-3 py-10 text-center">
              <p className="text-xs text-slate-500 italic">No cycles found.</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer / User */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        {showSettings ? (
          <div className="space-y-4 animate-fade-in">
            <button onClick={() => setShowSettings(false)} className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
              <ChevronLeft className="w-3 h-3" /> Back
            </button>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Appearance</span>
                <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-lg">
                  <button onClick={() => updateTheme('light')} className={cn("p-1.5 rounded-md transition-all", theme === 'light' && "bg-white shadow-sm")}><Sun className="w-3.5 h-3.5" /></button>
                  <button onClick={() => updateTheme('dark')} className={cn("p-1.5 rounded-md transition-all", theme === 'dark' && "bg-slate-700 shadow-sm text-white")}><Moon className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Accent</span>
                <div className="flex gap-1.5">
                  {accents.map(a => (
                    <button 
                      key={a}
                      onClick={() => updateAccent(a)}
                      className={cn(
                        "w-4 h-4 rounded-full border-2 transition-all",
                        a === 'blue' && "bg-blue-500",
                        a === 'purple' && "bg-purple-500",
                        a === 'green' && "bg-emerald-500",
                        a === 'rose' && "bg-rose-500",
                        a === 'amber' && "bg-amber-500",
                        accent === a ? "border-slate-900 dark:border-white scale-110" : "border-transparent"
                      )}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Node Language</span>
                <select 
                  value={language}
                  onChange={(e) => updateLanguage(e.target.value as AppLanguage)}
                  className="bg-slate-100 dark:bg-slate-800 text-[10px] font-bold py-1 px-2 rounded-lg outline-none cursor-pointer border-none"
                >
                  <option value="Auto">Auto Detect</option>
                  <option value="English">English</option>
                  <option value="Spanish">Español</option>
                  <option value="French">Français</option>
                  <option value="German">Deutsch</option>
                  <option value="Hindi">हिन्दी (Hindi)</option>
                  <option value="Tamil">தமிழ் (Tamil)</option>
                  <option value="Chinese">中文 (Chinese)</option>
                  <option value="Japanese">日本語 (Japanese)</option>
                </select>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Voice Synthesis</span>
                <button 
                  onClick={() => setVoiceMode(!isVoiceMode)}
                  className={cn(
                    "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                    isVoiceMode ? "accent-bg" : "bg-slate-300 dark:bg-slate-700"
                  )}
                >
                  <span className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    isVoiceMode ? "translate-x-4" : "translate-x-1"
                  )} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
                {user?.displayName?.[0].toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold truncate max-w-[100px]">{user?.displayName}</span>
                <span className="text-[10px] text-slate-500 font-medium">Premium Tier</span>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setShowSettings(true)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors text-slate-500 hover:text-slate-900 dark:hover:text-white">
                <Settings className="w-4 h-4" />
              </button>
              <button onClick={logout} className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors text-slate-500 hover:text-red-500">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatItem({ chat, active, onClick, onDelete, onPin }: any) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all",
        active ? "bg-slate-100 dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
      )}
    >
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all",
        active ? "bg-blue-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
      )}>
        <MessageSquare className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center bg-transparent">
          <p className={cn("text-sm font-semibold truncate", active ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300")}>
            {chat.title}
          </p>
        </div>
        <p className="text-[10px] text-slate-400 truncate mt-0.5">
          {chat.lastMessage || 'Start distilling data...'}
        </p>
      </div>

      <div className={cn(
        "flex-shrink-0 flex items-center gap-1 transition-all",
        active || "opacity-0 group-hover:opacity-100"
      )}>
        <button 
          onClick={(e) => { e.stopPropagation(); onPin(); }}
          className={cn("p-1 hover:text-blue-500 transition-colors", chat.isPinned && "text-blue-500")}
        >
          <Pin className="w-3 h-3" />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="p-1 hover:text-red-500 transition-colors text-slate-400"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
