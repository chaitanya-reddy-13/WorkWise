export enum ViewState {
  CHAT = 'CHAT',
  DOCUMENTS = 'DOCUMENTS',
  DIGITAL_TWIN = 'DIGITAL_TWIN',
  VOICE = 'VOICE',
  SETTINGS = 'SETTINGS'
}

export interface DocumentFile {
  id: string;
  name: string;
  type: 'PDF' | 'TXT' | 'DOCX';
  size: string;
  status: 'processed' | 'processing' | 'failed';
  uploadedAt: string;
  processedAt?: string;
  chunks: number;
}

export interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
  ragContext?: {
    source: string;
    section: string;
  }[];
  isStreaming?: boolean;
}

export interface TelemetryData {
  timestamp: string;
  temperature: number;
  pressure: number;
  speed: number;
  status: 'Running' | 'Stopped' | 'Maintenance';
}

export interface VoiceLog {
  id: string;
  query: string;
  responseSnippet: string;
  timestamp: string;
}
