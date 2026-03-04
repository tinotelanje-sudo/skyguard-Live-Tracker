import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  List, 
  Settings, 
  Target, 
  ShieldAlert, 
  Radio, 
  Wind, 
  Navigation,
  MapPin,
  AlertTriangle,
  Volume2,
  Zap,
  Anchor,
  Plane
} from 'lucide-react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { RadarObject, RadarConfig, Missile } from './types';

// --- Components ---
import Dashboard from './pages/Dashboard';
import ObjectList from './pages/ObjectList';
import Configuration from './pages/Configuration';
import Simulation from './pages/Simulation';
import MaritimeRadar from './pages/MaritimeRadar';
import FlightTracker from './pages/FlightTracker';
import { fetchLiveFlights, fetchLiveShips } from './services/radarApi';
import { analyzeThreat, speakDefenseAlert } from './services/geminiService';

const Sidebar = () => {
  const location = useLocation();
  
  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/maritime', icon: Anchor, label: 'Maritime AIS' },
    { path: '/flights', icon: Plane, label: 'Flight Tracker' },
    { path: '/objects', icon: List, label: 'Detected Objects' },
    { path: '/config', icon: Settings, label: 'Radar Config' },
    { path: '/simulation', icon: Target, label: 'Simulation' },
  ];

  return (
    <div className="w-64 bg-[#0d0d0f] border-r border-emerald-900/30 flex flex-col h-full">
      <div className="p-6 border-b border-emerald-900/30">
        <div className="flex items-center gap-3 text-emerald-400">
          <Radio className="w-8 h-8 animate-pulse" />
          <h1 className="text-xl font-bold tracking-tighter">SKYGUARD <span className="text-xs block font-normal opacity-50">V2.4 RADAR SYS</span></h1>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
              location.pathname === item.path 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'text-emerald-700 hover:bg-emerald-500/5 hover:text-emerald-500'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-emerald-900/30 bg-black/20">
        <div className="flex items-center gap-3 text-xs opacity-50">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          SYSTEM ONLINE: 102.4 MHz
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [objects, setObjects] = useState<RadarObject[]>([]);
  const [config, setConfig] = useState<RadarConfig>({
    frequency: 102.4,
    sensitivity: 85,
    mode: 'active',
    module: 'UHF'
  });
  const [missiles, setMissiles] = useState<Missile[]>([
    { id: 'm1', name: 'PATRIOT-X', type: 'surface-to-air', status: 'ready' },
    { id: 'm2', name: 'TOMAHAWK-S', type: 'cruise', status: 'ready' },
    { id: 'm3', name: 'AEGIS-V', type: 'interceptor', status: 'ready' },
  ]);
  const [logs, setLogs] = useState<string[]>([]);
  const [isShaking, setIsShaking] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [isAutoDefenseActive, setIsAutoDefenseActive] = useState(true);

  // Audio Refs
  const alertAudio = useRef<HTMLAudioElement | null>(null);
  const sirenAudio = useRef<HTMLAudioElement | null>(null);
  const launchAudio = useRef<HTMLAudioElement | null>(null);

  const addLog = (msg: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 50));
  };

  // Real-time Data Fetching
  useEffect(() => {
    const updateLiveData = async () => {
      try {
        const [flights, ships] = await Promise.all([
          fetchLiveFlights(),
          fetchLiveShips()
        ]);
        
        // Merge live data with simulated objects
        setObjects(prev => {
          const simulated = prev.filter(o => !o.id.startsWith('icao-') && !o.id.startsWith('ship-'));
          const liveFlights = flights.map(f => ({
            ...f,
            id: `icao-${f.id}`,
            status: f.status || 'normal'
          }));
          return [...simulated, ...liveFlights, ...ships];
        });
        
        addLog("LIVE RADAR DATA UPDATED FROM OPENSKY & AIS FEED");
      } catch (error) {
        console.error("Live Data Error:", error);
      }
    };

    updateLiveData();
    const interval = setInterval(updateLiveData, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, []);

  // AI Monitoring & Auto-Defense
  useEffect(() => {
    if (!isAutoDefenseActive) return;

    const monitorThreats = async () => {
      // Check for any suspicious or unknown objects
      const unknownObjects = objects.filter(o => o.status === 'suspicious' || o.status === 'unknown');
      
      for (const obj of unknownObjects) {
        addLog(`AI MONITORING: ANALYZING ${obj.name}...`);
        const analysis = await analyzeThreat(obj);
        
        if (analysis && analysis.threatLevel === 'critical') {
          addLog(`CRITICAL THREAT CONFIRMED: ${obj.name}. REASON: ${analysis.reason}`);
          
          // Trigger Voice Alert
          speakDefenseAlert(`CRITICAL THREAT DETECTED. TARGET ${obj.name} IDENTIFIED AS ${analysis.reason}. INITIATING AUTO-DEFENSE PROTOCOL.`);
          
          // Update object status
          setObjects(prev => prev.map(o => o.id === obj.id ? { ...o, status: 'critical_threat' } : o));
          
          // Auto-Arm and Launch (Simulated)
          const availableMissile = missiles.find(m => m.status === 'ready');
          if (availableMissile) {
            addLog(`AUTO-DEFENSE: ARMING ${availableMissile.name}...`);
            setMissiles(prev => prev.map(m => m.id === availableMissile.id ? { ...m, isArmed: true } : m));
            
            // Short delay for "arming"
            setTimeout(() => {
              addLog(`AUTO-DEFENSE: LAUNCHING ${availableMissile.name} AT ${obj.name}`);
              // In a real app, we'd trigger the launch function here
              // For now, we'll just log it and update status
              setObjects(prev => prev.map(o => o.id === obj.id ? { ...o, status: 'under_attack' } : o));
            }, 2000);
          }
        }
      }
    };

    const interval = setInterval(monitorThreats, 15000);
    return () => clearInterval(interval);
  }, [objects, isAutoDefenseActive, missiles]);

  // Simulation Logic: Generate random objects
  useEffect(() => {
    const initialObjects: RadarObject[] = [
      { id: 'p1', type: 'commercial_plane', name: 'MH370 (SIM)', lat: 6.1254, lng: 102.2386, speed: 450, altitude: 32000, heading: 45, status: 'normal', signalStrength: 92 },
      { id: 's1', type: 'ship', name: 'EVERGREEN (SIM)', lat: 6.1500, lng: 102.3000, speed: 15, altitude: 0, heading: 180, status: 'normal', signalStrength: 78 },
      { id: 'j1', type: 'jet_fighter', name: 'F-35 STEALTH', lat: 6.0800, lng: 102.2000, speed: 1200, altitude: 45000, heading: 270, status: 'suspicious', signalStrength: 45 },
    ];
    setObjects(initialObjects);

    const interval = setInterval(() => {
      setObjects(prev => prev.map(obj => {
        if (!obj || typeof obj.lat !== 'number') return obj;
        const rad = (obj.heading * Math.PI) / 180;
        const speedFactor = obj.speed / 36000; // rough conversion
        return {
          ...obj,
          lat: obj.lat + Math.sin(rad) * speedFactor,
          lng: obj.lng + Math.cos(rad) * speedFactor,
          signalStrength: Math.max(0, Math.min(100, obj.signalStrength + (Math.random() - 0.5) * 5))
        };
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // AI Logic: Check for threats
  useEffect(() => {
    const critical = objects.find(o => o.status === 'critical_threat' || o.status === 'under_attack');
    if (critical) {
      if (critical.status === 'under_attack') {
        setAlertMessage('!!! UNDER ATTACK !!!');
        sirenAudio.current?.play().catch(e => console.warn("Siren audio play failed:", e));
      } else {
        setAlertMessage('CRITICAL THREAT DETECTED');
        alertAudio.current?.play().catch(e => console.warn("Alert audio play failed:", e));
      }
    } else {
      setAlertMessage(null);
      sirenAudio.current?.pause();
      if (sirenAudio.current) sirenAudio.current.currentTime = 0;
    }
  }, [objects]);

  const triggerExplosion = (size: 'small' | 'medium' | 'large') => {
    setIsShaking(true);
    setIsFlashing(true);
    setTimeout(() => setIsShaking(false), 1000);
    setTimeout(() => setIsFlashing(false), 500);
    addLog(`Explosion triggered: ${size.toUpperCase()}`);
  };

  return (
    <BrowserRouter>
      <div className={`flex h-screen w-full overflow-hidden ${isShaking ? 'screen-shake' : ''}`}>
        {isFlashing && <div className="fixed inset-0 z-[9999] screen-flash pointer-events-none" />}
        
        <Sidebar />
        
        <main className="flex-1 relative bg-[#0a0a0c] overflow-auto flex flex-col">
          <header className="h-16 border-b border-emerald-900/20 bg-[#0d0d0f]/80 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-50">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 bg-black/40 border border-emerald-900/30 px-4 py-2 rounded-xl">
                <div className={`w-2 h-2 rounded-full ${isAutoDefenseActive ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`} />
                <span className="text-[10px] font-bold tracking-widest uppercase text-emerald-400">
                  AI Auto-Defense: {isAutoDefenseActive ? 'ACTIVE' : 'STANDBY'}
                </span>
                <button 
                  onClick={() => setIsAutoDefenseActive(!isAutoDefenseActive)}
                  className={`ml-2 px-2 py-1 rounded text-[8px] font-bold border transition-all ${isAutoDefenseActive ? 'border-red-500/50 text-red-400 hover:bg-red-500/10' : 'border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10'}`}
                >
                  {isAutoDefenseActive ? 'DEACTIVATE' : 'ACTIVATE'}
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[10px] font-bold text-emerald-400 font-mono">SYSTEM TIME</p>
                <p className="text-xs text-white font-mono">{new Date().toLocaleTimeString()}</p>
              </div>
            </div>
          </header>

          <AnimatePresence>
            {alertMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -50 }}
                className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-red-600 text-white px-8 py-4 rounded-full font-bold text-2xl animate-pulse shadow-[0_0_30px_rgba(220,38,38,0.5)] flex items-center gap-4"
              >
                <AlertTriangle className="w-8 h-8" />
                {alertMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <Routes>
            <Route path="/" element={<Dashboard objects={objects} config={config} />} />
            <Route path="/maritime" element={<MaritimeRadar />} />
            <Route path="/flights" element={<FlightTracker />} />
            <Route path="/objects" element={<ObjectList objects={objects} setObjects={setObjects} />} />
            <Route path="/config" element={<Configuration config={config} setConfig={setConfig} logs={logs} objectsCount={objects.length} />} />
            <Route path="/simulation" element={<Simulation objects={objects} missiles={missiles} setMissiles={setMissiles} triggerExplosion={triggerExplosion} addLog={addLog} />} />
          </Routes>
        </main>

        {/* Hidden Audio Elements */}
        <audio ref={alertAudio} src="https://actions.google.com/sounds/v1/alerts/beep_short.ogg" preload="auto" />
        <audio ref={sirenAudio} src="https://actions.google.com/sounds/v1/emergency/emergency_siren.ogg" loop preload="auto" />
        <audio ref={launchAudio} src="https://actions.google.com/sounds/v1/science_fiction/rocket_launch.ogg" preload="auto" />
      </div>
    </BrowserRouter>
  );
}
