import React, { createContext, useContext, useState, useEffect } from 'react';
import { Chat, Message, User, ThemeMode, AccentColor, AppLanguage } from '../types';
import { generateId } from '../lib/utils';

interface PersistenceContextType {
  user: User | null;
  chats: Chat[];
  currentChatId: string | null;
  messages: Message[];
  theme: ThemeMode;
  accent: AccentColor;
  isVoiceMode: boolean;
  language: AppLanguage;
  isLoading: boolean;
  login: (email: string) => Promise<void>;
  logout: () => void;
  createChat: (title: string) => string;
  setCurrentChatId: (id: string | null) => void;
  addMessage: (chatId: string, role: 'user' | 'assistant', content: string, imageUrl?: string) => Promise<void>;
  updateTheme: (theme: ThemeMode) => void;
  updateAccent: (accent: AccentColor) => void;
  updateLanguage: (lang: AppLanguage) => void;
  setVoiceMode: (enabled: boolean) => void;
  deleteChat: (id: string) => void;
  togglePin: (id: string) => void;
}

const PersistenceContext = createContext<PersistenceContextType | undefined>(undefined);

export const PersistenceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [accent, setAccent] = useState<AccentColor>('blue');
  const [language, setLanguage] = useState<AppLanguage>('English');
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load initial state
  useEffect(() => {
    const savedUser = localStorage.getItem('vpro_user');
    const savedChats = localStorage.getItem('vpro_chats');
    const savedTheme = localStorage.getItem('vpro_theme') as ThemeMode;
    const savedAccent = localStorage.getItem('vpro_accent') as AccentColor;
    const savedVoice = localStorage.getItem('vpro_voice') === 'true';
    const savedLang = (localStorage.getItem('vpro_lang') as AppLanguage) || 'English';

    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedChats) setChats(JSON.parse(savedChats));
    if (savedTheme) setTheme(savedTheme);
    if (savedAccent) setAccent(savedAccent);
    setLanguage(savedLang);
    setIsVoiceMode(savedVoice);
    
    setIsLoading(false);
  }, []);

  // Load messages when current chat changes
  useEffect(() => {
    if (currentChatId) {
      const savedMessages = localStorage.getItem(`vpro_msgs_${currentChatId}`);
      if (savedMessages) {
        setMessages(JSON.parse(savedMessages));
      } else {
        setMessages([]);
      }
    }
  }, [currentChatId]);

  // Persistence helpers
  const login = async (email: string) => {
    const newUser: User = { uid: generateId(), email, displayName: email.split('@')[0] };
    setUser(newUser);
    localStorage.setItem('vpro_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    setCurrentChatId(null);
    localStorage.removeItem('vpro_user');
  };

  const createChat = (title: string) => {
    const newChat: Chat = {
      id: generateId(),
      title,
      lastMessage: '',
      timestamp: Date.now(),
      isPinned: false,
      userId: user?.uid || 'guest'
    };
    const updatedChats = [newChat, ...chats];
    setChats(updatedChats);
    localStorage.setItem('vpro_chats', JSON.stringify(updatedChats));
    setCurrentChatId(newChat.id);
    return newChat.id;
  };

  const addMessage = async (chatId: string, role: 'user' | 'assistant', content: string, imageUrl?: string) => {
    const newMessage: Message = {
      id: generateId(),
      role,
      content,
      timestamp: Date.now(),
      imageUrl
    };
    
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    localStorage.setItem(`vpro_msgs_${chatId}`, JSON.stringify(updatedMessages));

    // Update chat last message
    const updatedChats = chats.map(c => 
      c.id === chatId ? { ...c, lastMessage: content, timestamp: Date.now() } : c
    ).sort((a, b) => (b.isPinned === a.isPinned ? b.timestamp - a.timestamp : b.isPinned ? 1 : -1));
    
    setChats(updatedChats);
    localStorage.setItem('vpro_chats', JSON.stringify(updatedChats));
  };

  const deleteChat = (id: string) => {
    const updatedChats = chats.filter(c => c.id !== id);
    setChats(updatedChats);
    localStorage.setItem('vpro_chats', JSON.stringify(updatedChats));
    localStorage.removeItem(`vpro_msgs_${id}`);
    if (currentChatId === id) setCurrentChatId(null);
  };

  const togglePin = (id: string) => {
    const updatedChats = chats.map(c => 
      c.id === id ? { ...c, isPinned: !c.isPinned } : c
    );
    setChats(updatedChats);
    localStorage.setItem('vpro_chats', JSON.stringify(updatedChats));
  };

  const updateTheme = (t: ThemeMode) => {
    setTheme(t);
    localStorage.setItem('vpro_theme', t);
  };

  const updateAccent = (a: AccentColor) => {
    setAccent(a);
    localStorage.setItem('vpro_accent', a);
  };

  const updateLanguage = (l: AppLanguage) => {
    setLanguage(l);
    localStorage.setItem('vpro_lang', l);
  };

  const setVoiceMode = (enabled: boolean) => {
    setIsVoiceMode(enabled);
    localStorage.setItem('vpro_voice', String(enabled));
  };

  return (
    <PersistenceContext.Provider value={{
      user, chats, currentChatId, messages, theme, accent, language, isVoiceMode, isLoading,
      login, logout, createChat, setCurrentChatId, addMessage, updateTheme, updateAccent, updateLanguage, setVoiceMode, deleteChat, togglePin
    }}>
      {children}
    </PersistenceContext.Provider>
  );
};

export const usePersistence = () => {
  const context = useContext(PersistenceContext);
  if (!context) throw new Error('usePersistence must be used within PersistenceProvider');
  return context;
};
