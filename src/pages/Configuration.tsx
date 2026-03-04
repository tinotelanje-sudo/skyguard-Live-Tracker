import React, { useState } from 'react';
import { RadarConfig } from '../types';
import { Settings, Terminal, Cpu, Database, Save, RefreshCw, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { optimizeConfiguration } from '../services/aiOptimizerService';

export default function Configuration({ config, setConfig, logs, objectsCount }: { 
  config: RadarConfig, 
  setConfig: React.Dispatch<React.SetStateAction<RadarConfig>>,
  logs: string[],
  objectsCount: number
}) {
  const [localConfig, setLocalConfig] = useState(config);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setConfig(localConfig);
    setAiReasoning(null);
  };

  const handleAIOptimize = async () => {
    setIsOptimizing(true);
    setAiReasoning(null);
    try {
      const result = await optimizeConfiguration(config, logs, objectsCount);
      if (result) {
        const { reasoning, ...newConfig } = result;
        setLocalConfig(newConfig);
        setAiReasoning(reasoning);
      }
    } catch (error) {
      console.error("AI Optimization failed:", error);
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto grid grid-cols-12 gap-8">
      <div className="col-span-12">
        <h2 className="text-3xl font-bold text-white tracking-tight">INTERNAL RADAR CONFIG</h2>
        <p className="text-emerald-700">Hardware-level parameters and system diagnostic interface.</p>
      </div>

      {/* Settings Form */}
      <div className="col-span-7 space-y-6">
        <form onSubmit={handleSave} className="bg-[#0d0d0f] p-8 rounded-2xl border border-emerald-900/20 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase opacity-40">Operating Frequency (MHz)</label>
              <input 
                type="number" 
                step="0.1"
                value={localConfig.frequency}
                onChange={(e) => setLocalConfig({...localConfig, frequency: parseFloat(e.target.value)})}
                className="w-full bg-black/40 border border-emerald-900/30 rounded-xl px-4 py-3 text-emerald-400 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase opacity-40">Sensitivity Threshold (%)</label>
              <input 
                type="range" 
                min="0"
                max="100"
                value={localConfig.sensitivity}
                onChange={(e) => setLocalConfig({...localConfig, sensitivity: parseInt(e.target.value)})}
                className="w-full h-2 bg-emerald-900/20 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] font-mono opacity-40">
                <span>0%</span>
                <span>{localConfig.sensitivity}%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase opacity-40">Operation Mode</label>
              <select 
                value={localConfig.mode}
                onChange={(e) => setLocalConfig({...localConfig, mode: e.target.value as any})}
                className="w-full bg-black/40 border border-emerald-900/30 rounded-xl px-4 py-3 text-emerald-400 focus:outline-none focus:border-emerald-500 transition-colors"
              >
                <option value="active">Active Scanning</option>
                <option value="passive">Passive Listening</option>
                <option value="stealth">Stealth Mode</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase opacity-40">Radar Module</label>
              <select 
                value={localConfig.module}
                onChange={(e) => setLocalConfig({...localConfig, module: e.target.value as any})}
                className="w-full bg-black/40 border border-emerald-900/30 rounded-xl px-4 py-3 text-emerald-400 focus:outline-none focus:border-emerald-500 transition-colors"
              >
                <option value="WiFi">WiFi (2.4/5GHz)</option>
                <option value="LoRa">LoRa (915MHz)</option>
                <option value="UHF">UHF (Ultra High Freq)</option>
                <option value="VHF">VHF (Very High Freq)</option>
                <option value="AM/FM">AM/FM Modulation</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex gap-4">
            <button 
              type="submit"
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-black font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            >
              <Save className="w-5 h-5" />
              APPLY CONFIGURATION
            </button>
            <button 
              type="button"
              onClick={handleAIOptimize}
              disabled={isOptimizing}
              className="px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(79,70,229,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isOptimizing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              AI OPTIMIZE
            </button>
          </div>
        </form>

        <AnimatePresence>
          {aiReasoning && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="bg-indigo-900/20 border border-indigo-500/30 p-4 rounded-xl"
            >
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Claude AI Optimization Logic</span>
              </div>
              <p className="text-xs text-indigo-100 italic leading-relaxed">
                "{aiReasoning}"
              </p>
              <p className="text-[8px] mt-2 opacity-40 uppercase font-bold">Settings updated in form. Click Apply to confirm.</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#0d0d0f] p-4 rounded-xl border border-emerald-900/20 flex flex-col items-center gap-2">
            <Cpu className="w-6 h-6 opacity-40" />
            <span className="text-[10px] font-bold opacity-40">CPU LOAD</span>
            <span className="text-xl font-bold">12.4%</span>
          </div>
          <div className="bg-[#0d0d0f] p-4 rounded-xl border border-emerald-900/20 flex flex-col items-center gap-2">
            <Database className="w-6 h-6 opacity-40" />
            <span className="text-[10px] font-bold opacity-40">BUFFER</span>
            <span className="text-xl font-bold">2.1 GB</span>
          </div>
          <div className="bg-[#0d0d0f] p-4 rounded-xl border border-emerald-900/20 flex flex-col items-center gap-2">
            <RefreshCw className="w-6 h-6 opacity-40 animate-spin-slow" />
            <span className="text-[10px] font-bold opacity-40">UPTIME</span>
            <span className="text-xl font-bold">42:15</span>
          </div>
        </div>
      </div>

      {/* System Logs */}
      <div className="col-span-5 flex flex-col gap-4">
        <div className="bg-black border border-emerald-900/30 rounded-2xl flex-1 flex flex-col overflow-hidden">
          <div className="bg-emerald-900/20 px-4 py-3 border-b border-emerald-900/30 flex items-center gap-2">
            <Terminal className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">System Diagnostics Log</span>
          </div>
          <div className="flex-1 p-4 font-mono text-[10px] overflow-y-auto space-y-1 scrollbar-hide">
            {logs.map((log, i) => (
              <div key={i} className={log.includes('CRITICAL') ? 'text-red-500' : 'text-emerald-500/60'}>
                {log}
              </div>
            ))}
            {logs.length === 0 && <div className="opacity-20 italic">Waiting for system events...</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
