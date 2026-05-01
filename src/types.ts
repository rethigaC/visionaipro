/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  imageUrl?: string;
  isGenerating?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: number;
  isPinned: boolean;
  userId: string;
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'blue' | 'purple' | 'green' | 'rose' | 'amber';
export type AppLanguage = 'English' | 'Spanish' | 'French' | 'German' | 'Hindi' | 'Tamil' | 'Chinese' | 'Japanese' | 'Auto';
