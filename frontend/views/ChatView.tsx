import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, FileText, Bot, User, CheckCircle, AlertCircle, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { DocumentFile, Message } from '../types';
import { sendChat, sendChatStream, listDocuments, ApiDocument, ApiError } from '../api';

export const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(true); // Default to streaming
  const [docs, setDocs] = useState<DocumentFile[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Load documents from backend so we can show real context
    const loadDocs = async () => {
      try {
        setLoadingDocs(true);
        const apiDocs: ApiDocument[] = await listDocuments(0, 50);
        const mapped: DocumentFile[] = apiDocs.map((d) => ({
          id: d.id,
          name: d.filename,
          type: d.fileType.toUpperCase() as DocumentFile['type'],
          size: '', // size not returned by API in this view
          status: d.status as DocumentFile['status'],
          uploadedAt: d.uploadedAt,
          chunks: 0,
        }));
        setDocs(mapped);
        setSelectedDocs(mapped.map((d) => d.id)); // select all by default
      } catch (e) {
        console.error('Failed to load documents', e);
      } finally {
        setLoadingDocs(false);
      }
    };
    loadDocs();
  }, []);

  const getErrorMessage = (error: unknown): string => {
    if (error instanceof ApiError) {
      if (error.status === 0) {
        return 'Unable to connect to server. Please check your internet connection and try again.';
      }
      if (error.status === 429) {
        return 'Rate limit exceeded. Please wait a moment and try again.';
      }
      if (error.status === 404) {
        return 'The requested resource was not found.';
      }
      if (error.status === 500) {
        return 'Server error occurred. Please try again later.';
      }
      return error.message || 'An error occurred';
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'An unexpected error occurred. Please try again.';
  };

  const handleSend = async (retryQuery?: string) => {
    const query = retryQuery || inputValue.trim();
    if (!query) return;
    
    setError(null);
    setRetrying(false);
    
    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const newUserMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, newUserMsg]);
    if (!retryQuery) {
      setInputValue('');
    }

    try {
      setSending(true);
      
      if (isStreaming) {
        // Streaming response
        const aiMsgId = (Date.now() + 1).toString();
        const newAiMsg: Message = {
          id: aiMsgId,
          role: 'ai',
          content: '',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isStreaming: true,
        };
        setMessages(prev => [...prev, newAiMsg]);

        let fullContent = '';
        try {
          for await (const chunk of sendChatStream(query)) {
            if (chunk.error) {
              throw new Error(chunk.error);
            }
            if (chunk.done) {
              break;
            }
            if (chunk.chunk) {
              fullContent += chunk.chunk;
              setMessages(prev => prev.map(m => 
                m.id === aiMsgId 
                  ? { ...m, content: fullContent, isStreaming: false }
                  : m
              ));
            }
          }
        } catch (streamError) {
          // Remove the streaming message if error occurred
          setMessages(prev => prev.filter(m => m.id !== aiMsgId));
          throw streamError;
        }
      } else {
        // Non-streaming response
        const res = await sendChat(query, false);
        const newAiMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'ai',
          content: res.response,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages(prev => [...prev, newAiMsg]);
      }
    } catch (e: unknown) {
      const errorMessage = getErrorMessage(e);
      const isRetryable = e instanceof ApiError && e.retryable;
      
      const errorMsg: Message = {
        id: (Date.now() + 2).toString(),
        role: 'ai',
        content: `**Error:** ${errorMessage}${isRetryable ? '\n\nYou can try again using the retry button.' : ''}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMsg]);
      setError(errorMessage);
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  };

  const handleRetry = () => {
    // Find the last user message and retry
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      setRetrying(true);
      // Remove the last error message if it exists
      setMessages(prev => {
        const filtered = prev.filter(m => m.role !== 'ai' || !m.content.startsWith('**Error:**'));
        return filtered;
      });
      handleSend(lastUserMsg.content);
    }
  };

  const toggleDocSelection = (id: string) => {
    setSelectedDocs(prev => 
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex h-full flex-col lg:flex-row bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Left Column: Documents (Hidden on small mobile unless toggled, but visible for this layout) */}
      <div className="hidden lg:flex w-[35%] flex-col border-r border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Context Documents</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Filter documents..." 
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-industrial-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {loadingDocs && (
            <div className="text-xs text-slate-500 px-2 py-1">Loading documents…</div>
          )}
          {docs.map(doc => (
            <div 
              key={doc.id}
              onClick={() => toggleDocSelection(doc.id)}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                selectedDocs.includes(doc.id) 
                  ? 'bg-white dark:bg-slate-800 border-industrial-500 shadow-sm ring-1 ring-industrial-500' 
                  : 'bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex justify-between items-start mb-1">
                <div className="flex items-center space-x-2 overflow-hidden">
                  <FileText className={`h-4 w-4 flex-shrink-0 ${selectedDocs.includes(doc.id) ? 'text-industrial-600' : 'text-slate-400'}`} />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{doc.name}</span>
                </div>
                {doc.status === 'processed' && <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />}
                {doc.status === 'processing' && <Loader2 className="h-4 w-4 text-amber-500 animate-spin flex-shrink-0" />}
                {doc.status === 'failed' && <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />}
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 pl-6">
                <span>{doc.uploadedAt}</span>
                <span className={`uppercase px-1.5 py-0.5 rounded ${
                  doc.status === 'processed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                  doc.status === 'processing' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                  'bg-red-100 text-red-700'
                }`}>{doc.status}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="p-3 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 text-xs text-center text-slate-500">
          {selectedDocs.length} documents selected for RAG
        </div>
      </div>

      {/* Right Column: Chat */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900">
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                  msg.role === 'ai' ? 'bg-industrial-100 dark:bg-industrial-900 text-industrial-600' : 'bg-slate-200 dark:bg-slate-700 text-slate-600'
                }`}>
                  {msg.role === 'ai' ? <Bot className="h-5 w-5" /> : <User className="h-5 w-5" />}
                </div>
                
                <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-industrial-600 text-white rounded-tr-none' 
                      : msg.content.startsWith('**Error:**')
                      ? 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 rounded-tl-none border border-red-200 dark:border-red-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none border border-slate-200 dark:border-slate-700'
                  }`}>
                    {msg.content.startsWith('**Error:**') ? (
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            className="prose prose-sm dark:prose-invert max-w-none prose-red dark:prose-red"
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    ) : (
                      <>
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          className="whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none"
                        >
                          {msg.content}
                        </ReactMarkdown>
                        {msg.isStreaming && <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse"/>}
                      </>
                    )}
                  </div>
                  
                  {msg.content.startsWith('**Error:**') && (
                    <div className="mt-2">
                      <button
                        onClick={handleRetry}
                        disabled={sending || retrying}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <RefreshCw className={`h-3 w-3 ${retrying ? 'animate-spin' : ''}`} />
                        {retrying ? 'Retrying...' : 'Retry'}
                      </button>
                    </div>
                  )}
                  
                  {msg.role === 'ai' && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        Using RAG context
                      </span>
                      {msg.ragContext?.map((ctx, idx) => (
                        <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {ctx.source} <span className="ml-1 text-slate-400">[{ctx.section}]</span>
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="text-[10px] text-slate-400 mt-1">{msg.timestamp}</span>
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="relative flex items-end gap-2 max-w-4xl mx-auto">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask WorkWise about procedures, troubleshooting, or safety..."
              className="flex-1 min-h-[50px] max-h-[150px] w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-industrial-500 focus:border-transparent text-sm resize-none dark:text-white"
            />
            <div className="flex flex-col gap-2">
               <button 
                onClick={() => handleSend()}
                disabled={!inputValue.trim() || sending}
                className="h-[50px] w-[50px] flex items-center justify-center bg-industrial-600 hover:bg-industrial-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl shadow-sm transition-colors"
              >
                {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </div>
          </div>
          {error && (
            <div className="max-w-4xl mx-auto mb-2">
              <div className="flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-400">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            </div>
          )}
          <div className="flex justify-between items-center mt-2 max-w-4xl mx-auto text-xs text-slate-500">
             <div className="flex items-center gap-2">
                <label className="flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isStreaming} 
                    onChange={(e) => setIsStreaming(e.target.checked)}
                    className="form-checkbox h-3 w-3 text-industrial-600 rounded border-slate-300 focus:ring-industrial-500" 
                  />
                  <span className="ml-1.5">Stream response</span>
                </label>
             </div>
             <span>Context: {selectedDocs.length} documents active</span>
          </div>
        </div>
      </div>
    </div>
  );
};
