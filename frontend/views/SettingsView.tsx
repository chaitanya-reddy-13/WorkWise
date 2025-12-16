import React, { useState } from 'react';
import { ToggleLeft, ToggleRight, Database, Server, Cpu, Check, X, Moon, Sun } from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [darkMode, setDarkMode] = useState(false);
  
  const toggleDark = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
        
        {/* Appearance */}
        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Appearance</h2>
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-lg">
                <div className="flex items-center gap-3">
                    {darkMode ? <Moon className="h-5 w-5 text-indigo-400" /> : <Sun className="h-5 w-5 text-amber-500" />}
                    <div>
                        <div className="font-medium text-slate-900 dark:text-white">Dark Mode</div>
                        <div className="text-sm text-slate-500">Adjust the interface for low-light environments</div>
                    </div>
                </div>
                <button onClick={toggleDark} className="text-industrial-600 dark:text-industrial-400">
                    {darkMode ? <ToggleRight className="h-8 w-8" /> : <ToggleLeft className="h-8 w-8" />}
                </button>
            </div>
        </section>

        {/* AI Configuration */}
        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">AI & RAG Settings</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">LLM Provider</label>
                    <select className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-industrial-500">
                        <option>Groq (Llama 3 70B)</option>
                        <option>OpenAI (GPT-4o)</option>
                        <option>Anthropic (Claude 3.5)</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Embedding Model</label>
                    <select className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-industrial-500">
                        <option>HuggingFace (Local)</option>
                        <option>Cohere (Multilingual)</option>
                    </select>
                </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-4">
                    <div>
                         <div className="font-medium text-slate-900 dark:text-white">Strict Safety Filter</div>
                         <div className="text-sm text-slate-500">Prevent AI from answering hypothetical safety overrides</div>
                    </div>
                    <ToggleRight className="h-8 w-8 text-industrial-600" />
                </div>
            </div>
        </section>

        {/* Connections Status */}
        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">System Connections</h2>
            <div className="space-y-4">
                
                <div className="flex items-center justify-between p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Cpu className="h-5 w-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Groq API</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-slate-400">45ms latency</span>
                        <span className="flex items-center gap-1 text-sm text-green-600 font-medium bg-green-50 dark:bg-green-900/30 px-2 py-1 rounded">
                            <Check className="h-3 w-3" /> Connected
                        </span>
                    </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Database className="h-5 w-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Pinecone Vector DB</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-sm text-green-600 font-medium bg-green-50 dark:bg-green-900/30 px-2 py-1 rounded">
                            <Check className="h-3 w-3" /> Connected
                        </span>
                    </div>
                </div>

                <div className="flex items-center justify-between p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <div className="flex items-center gap-3">
                        <Server className="h-5 w-5 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">Factory IoT Gateway</span>
                    </div>
                    <div className="flex items-center gap-3">
                         <span className="flex items-center gap-1 text-sm text-red-600 font-medium bg-red-50 dark:bg-red-900/30 px-2 py-1 rounded">
                            <X className="h-3 w-3" /> Timeout
                        </span>
                    </div>
                </div>

            </div>
            <div className="mt-6 flex justify-end">
                <button className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700">
                    Run Diagnostics
                </button>
            </div>
        </section>
    </div>
  );
};
