import React, { useState } from 'react';
import { Mic, Play, QrCode, MicOff, Settings2 } from 'lucide-react';
import { VoiceLog } from '../types';

const MOCK_LOGS: VoiceLog[] = [
  { id: '1', query: "What is the current temp of Boiler B2?", responseSnippet: "Current temperature is 68.4 degrees Celsius.", timestamp: "10:15 AM" },
  { id: '2', query: "Stop the line.", responseSnippet: "I cannot execute control commands directly. Please use the manual override.", timestamp: "09:30 AM" },
];

export const VoiceView: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);

  return (
    <div className="max-w-3xl mx-auto h-full flex flex-col space-y-6">
        
        {/* PTT Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-8 flex flex-col items-center justify-center relative overflow-hidden">
            {isRecording && <div className="absolute inset-0 bg-red-500/5 animate-pulse" />}
            
            <div className="absolute top-4 right-4">
                 <button className="flex items-center gap-2 text-xs text-slate-500 hover:text-industrial-600 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700">
                    <Settings2 className="h-3 w-3" />
                    Default Mic (Jabra 510)
                 </button>
            </div>

            <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-8">Push to Talk</h2>
            
            <button 
                onMouseDown={() => setIsRecording(true)}
                onMouseUp={() => setIsRecording(false)}
                onTouchStart={() => setIsRecording(true)}
                onTouchEnd={() => setIsRecording(false)}
                className={`
                    h-48 w-48 rounded-full flex items-center justify-center transition-all duration-200 
                    ${isRecording 
                        ? 'bg-red-500 scale-95 shadow-inner ring-4 ring-red-200 dark:ring-red-900' 
                        : 'bg-industrial-600 hover:bg-industrial-500 shadow-xl hover:shadow-2xl hover:scale-105'}
                `}
            >
                {isRecording ? <Mic className="h-20 w-20 text-white animate-pulse" /> : <MicOff className="h-20 w-20 text-white" />}
            </button>
            
            <p className="mt-8 text-slate-500 font-medium animate-pulse">
                {isRecording ? "Listening..." : "Press and hold to speak"}
            </p>
        </div>

        {/* History */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 flex-1">
             <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Recent Voice Sessions</h3>
             <div className="space-y-4">
                {MOCK_LOGS.map(log => (
                    <div key={log.id} className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-700">
                        <div className="flex justify-between items-start mb-2">
                             <span className="text-xs font-mono text-slate-400">{log.timestamp}</span>
                             <button className="p-1 text-industrial-600 hover:bg-industrial-50 rounded-full">
                                <Play className="h-4 w-4" />
                             </button>
                        </div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">"{log.query}"</p>
                        <div className="mt-2 flex items-center gap-2">
                            <div className="w-1 h-8 bg-industrial-300 rounded-full"></div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 italic">AI: {log.responseSnippet}</p>
                        </div>
                    </div>
                ))}
             </div>
        </div>

        {/* Instructions / Mobile Connect */}
        <div className="bg-industrial-900 text-white rounded-xl p-6 flex items-center gap-6">
             <div className="bg-white p-2 rounded-lg flex-shrink-0">
                 <QrCode className="h-16 w-16 text-slate-900" />
             </div>
             <div>
                 <h4 className="font-bold text-lg">Connect Mobile Companion</h4>
                 <p className="text-industrial-200 text-sm mt-1">Scan this code with your mobile device to enable remote voice input and alerts while walking the floor.</p>
             </div>
        </div>
    </div>
  );
};
