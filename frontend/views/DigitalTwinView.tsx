import React, { useState } from 'react';
import { Box, Activity, Thermometer, Gauge, Wind } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const MOCK_TELEMETRY = Array.from({ length: 20 }, (_, i) => ({
  time: `${10 + Math.floor(i/4)}:${(i%4)*15}`,
  temp: 65 + Math.random() * 10,
  pressure: 100 + Math.random() * 20,
}));

export const DigitalTwinView: React.FC = () => {
  const [selectedEquipment, setSelectedEquipment] = useState("Conveyor A1");

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6">
      {/* 3D Viewport Placeholder */}
      <div className="flex-1 bg-slate-900 rounded-xl overflow-hidden relative group border border-slate-700 shadow-lg">
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 pointer-events-none">
          <Box className="h-24 w-24 mb-4 opacity-50" />
          <h3 className="text-2xl font-light tracking-wider text-slate-400">DIGITAL TWIN RENDERER</h3>
          <p className="text-sm mt-2 opacity-70">Initialize Three.js WebGL context here</p>
        </div>
        
        {/* Mock Controls overlay */}
        <div className="absolute bottom-6 left-6 flex gap-2">
            <button className="px-3 py-1 bg-black/40 text-white text-xs rounded border border-white/20 hover:bg-white/10">Rotate</button>
            <button className="px-3 py-1 bg-black/40 text-white text-xs rounded border border-white/20 hover:bg-white/10">Zoom</button>
            <button className="px-3 py-1 bg-black/40 text-white text-xs rounded border border-white/20 hover:bg-white/10">Reset</button>
        </div>
        <div className="absolute top-6 right-6">
             <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/30 animate-pulse">
                LIVE DATA STREAM
             </span>
        </div>
      </div>

      {/* Right Info Panel */}
      <div className="w-full lg:w-[350px] flex flex-col space-y-4">
        {/* Equipment Selector */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Select Asset</label>
            <select 
                value={selectedEquipment}
                onChange={(e) => setSelectedEquipment(e.target.value)}
                className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-industrial-500 outline-none"
            >
                <option>Conveyor A1</option>
                <option>Boiler B2</option>
                <option>Robotic Arm C3</option>
            </select>
            <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-slate-500">Status</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-400">
                    RUNNING
                </span>
            </div>
        </div>

        {/* Telemetry Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
             <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                        <Thermometer className="h-5 w-5 text-red-500" />
                    </div>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Temperature</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">68.4°C</div>
                <div className="h-10 mt-2">
                     <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={MOCK_TELEMETRY}>
                            <Line type="monotone" dataKey="temp" stroke="#ef4444" strokeWidth={2} dot={false} />
                        </LineChart>
                     </ResponsiveContainer>
                </div>
             </div>

             <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <Gauge className="h-5 w-5 text-blue-500" />
                    </div>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Pressure</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">102.1 PSI</div>
                <div className="h-10 mt-2">
                     <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={MOCK_TELEMETRY}>
                            <Line type="monotone" dataKey="pressure" stroke="#3b82f6" strokeWidth={2} dot={false} />
                        </LineChart>
                     </ResponsiveContainer>
                </div>
             </div>

             <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
                        <Wind className="h-5 w-5 text-teal-500" />
                    </div>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Fan Speed</span>
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">2400 RPM</div>
                <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 mt-3">
                    <div className="bg-teal-500 h-2 rounded-full" style={{ width: '80%' }}></div>
                </div>
             </div>
        </div>
      </div>
    </div>
  );
};
