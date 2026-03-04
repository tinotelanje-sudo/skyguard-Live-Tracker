import React from 'react';
import { RadarObject } from '../types';
import { Plane, Ship, ShieldAlert, Activity, ExternalLink, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function ObjectList({ objects, setObjects }: { objects: RadarObject[], setObjects: React.Dispatch<React.SetStateAction<RadarObject[]>> }) {
  
  const removeObject = (id: string) => {
    setObjects(prev => prev.filter(o => o.id !== id));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical_threat': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'suspicious': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'under_attack': return 'text-red-600 bg-red-600/20 border-red-600/40 animate-pulse';
      default: return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">DETECTED OBJECTS</h2>
          <p className="text-emerald-700">Real-time inventory of all tracked entities in the sector.</p>
        </div>
        <div className="text-right">
          <p className="text-xs opacity-40 uppercase font-bold">Total Entities</p>
          <p className="text-2xl font-bold text-emerald-400">{objects.length}</p>
        </div>
      </div>

      <div className="bg-[#0d0d0f] rounded-2xl border border-emerald-900/20 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-black/40 border-b border-emerald-900/30">
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40">Entity</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40">Type</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40">Location</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40">Status</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40">Signal</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest opacity-40 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-900/10">
            {objects.filter(obj => obj && typeof obj.lat === 'number' && typeof obj.lng === 'number').map((obj) => (
              <motion.tr 
                key={obj.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="hover:bg-emerald-500/5 transition-colors group"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-black/40 border border-emerald-900/20 flex items-center justify-center">
                      {obj.type === 'ship' ? <Ship className="w-5 h-5" /> : <Plane className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-bold text-white">{obj.name}</p>
                      <p className="text-[10px] opacity-40 font-mono">{obj.id}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-bold uppercase opacity-60">{obj.type.replace('_', ' ')}</span>
                </td>
                <td className="px-6 py-4">
                  <p className="text-xs font-mono">{obj.lat.toFixed(4)}°N</p>
                  <p className="text-xs font-mono">{obj.lng.toFixed(4)}°E</p>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${getStatusColor(obj.status)}`}>
                    {obj.status.replace('_', ' ').toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="w-24 h-1.5 bg-black/40 rounded-full overflow-hidden border border-emerald-900/20">
                    <div 
                      className="h-full bg-emerald-500" 
                      style={{ width: `${obj.signalStrength}%` }}
                    />
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-2 hover:bg-emerald-500/20 rounded-lg text-emerald-400 transition-colors" title="Direct Connect">
                      <Activity className="w-4 h-4" />
                    </button>
                    <button className="p-2 hover:bg-blue-500/20 rounded-lg text-blue-400 transition-colors" title="Control">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => removeObject(obj.id)}
                      className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors" 
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        
        {objects.length === 0 && (
          <div className="p-20 text-center">
            <ShieldAlert className="w-16 h-16 mx-auto mb-4 opacity-10" />
            <p className="text-emerald-900 font-bold">NO OBJECTS DETECTED IN RANGE</p>
          </div>
        )}
      </div>
    </div>
  );
}
