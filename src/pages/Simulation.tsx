import React, { useState, useRef, useEffect } from 'react';
import { RadarObject, Missile } from '../types';
import { Target, Send, ShieldAlert, Flame, Wind, Zap, Crosshair, Camera, Wifi, Battery, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const DroneHUD = ({ targetName, distance }: { targetName: string, distance: number }) => {
  return (
    <div className="absolute inset-0 z-20 pointer-events-none font-mono text-emerald-500 p-6 flex flex-col justify-between overflow-hidden">
      <div className="hud-static" />
      <div className="hud-scanline" />
      
      {/* Top HUD */}
      <div className="flex justify-between items-start">
        <div className="space-y-1 bg-black/40 p-2 border-l-2 border-emerald-500">
          <div className="flex items-center gap-2 text-xs">
            <Wifi className="w-3 h-3 animate-pulse" />
            <span>LINK: STABLE (98%)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Battery className="w-3 h-3" />
            <span>PWR: 84%</span>
          </div>
        </div>
        <div className="text-right bg-black/40 p-2 border-r-2 border-emerald-500">
          <div className="text-[10px] opacity-60">FPV FEED // MISSILE_CAM_01</div>
          <div className="text-xs font-bold">REC ● 00:00:0{Math.floor(Date.now() / 1000) % 9}</div>
        </div>
      </div>

      {/* Center Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border border-emerald-500/20 rounded-full flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-500/40 rounded-full animate-pulse" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-emerald-500" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-emerald-500" />
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-0.5 bg-emerald-500" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-0.5 bg-emerald-500" />
        
        {/* Dynamic Brackets */}
        <div className="absolute -top-4 -left-4 w-8 h-8 border-t-2 border-l-2 border-emerald-500" />
        <div className="absolute -top-4 -right-4 w-8 h-8 border-t-2 border-r-2 border-emerald-500" />
        <div className="absolute -bottom-4 -left-4 w-8 h-8 border-b-2 border-l-2 border-emerald-500" />
        <div className="absolute -bottom-4 -right-4 w-8 h-8 border-b-2 border-r-2 border-emerald-500" />
      </div>

      {/* Bottom HUD */}
      <div className="flex justify-between items-end">
        <div className="bg-black/40 p-2 border-l-2 border-emerald-500">
          <div className="text-[10px] opacity-60 uppercase">Target Lock</div>
          <div className="text-sm font-bold text-red-500 animate-pulse">{targetName}</div>
        </div>
        <div className="bg-black/40 p-2 border-r-2 border-emerald-500 text-right">
          <div className="text-[10px] opacity-60 uppercase">Proximity</div>
          <div className="text-xl font-black">{distance.toFixed(1)}m</div>
        </div>
      </div>

      {/* Warning Overlay */}
      {distance < 50 && (
        <div className="absolute inset-0 bg-red-600/10 flex items-center justify-center">
          <div className="bg-red-600 text-white px-4 py-1 font-black text-xl animate-bounce flex items-center gap-2">
            <AlertCircle className="w-6 h-6" />
            IMPACT IMMINENT
          </div>
        </div>
      )}
    </div>
  );
};

export default function Simulation({ objects, missiles, setMissiles, triggerExplosion, addLog }: {
  objects: RadarObject[],
  missiles: Missile[],
  setMissiles: React.Dispatch<React.SetStateAction<Missile[]>>,
  triggerExplosion: (size: 'small' | 'medium' | 'large') => void,
  addLog: (msg: string) => void
}) {
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [selectedMissile, setSelectedMissile] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [showExplosion, setShowExplosion] = useState<{ x: number, y: number, size: 'small' | 'medium' | 'large' } | null>(null);
  const [droneDistance, setDroneDistance] = useState(1000);

  const launchAudio = useRef<HTMLAudioElement | null>(null);
  const explosionAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let interval: any;
    if (isLaunching) {
      setDroneDistance(1000);
      interval = setInterval(() => {
        setDroneDistance(prev => {
          const next = prev - 25;
          return next < 0 ? 0 : next;
        });
      }, 50);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isLaunching]);

  const handleLaunch = () => {
    if (!selectedTarget || !selectedMissile) return;

    const missile = missiles.find(m => m.id === selectedMissile);
    const target = objects.find(o => o.id === selectedTarget);

    if (!missile || !target) return;
    if (!missile.isArmed) {
      addLog(`ERROR: ${missile.name} IS NOT ARMED`);
      return;
    }

    setIsLaunching(true);
    addLog(`LAUNCH INITIATED: ${missile.name} -> ${target.name}`);
    
    // High-quality launch sound
    if (launchAudio.current) {
      launchAudio.current.volume = 0.8;
      launchAudio.current.play().catch(e => console.warn("Launch audio play failed:", e));
    }

    // Simulate flight time
    setTimeout(() => {
      setIsLaunching(false);
      const explosionSize = target.type === 'jet_fighter' ? 'large' : 'medium';
      
      // Target position
      setShowExplosion({ 
        x: 50, 
        y: 50, 
        size: explosionSize 
      });
      
      triggerExplosion(explosionSize);
      
      // High-quality explosion sound
      if (explosionAudio.current) {
        explosionAudio.current.volume = 1.0;
        explosionAudio.current.play().catch(e => console.warn("Explosion audio play failed:", e));
      }
      
      addLog(`IMPACT CONFIRMED: ${target.name} DESTROYED`);

      // Update missile status
      setMissiles(prev => prev.map(m => m.id === selectedMissile ? { ...m, status: 'destroyed' } : m));
      
      // Cleanup explosion
      setTimeout(() => setShowExplosion(null), 2500);
    }, 2000);
  };

  const toggleArm = (id: string) => {
    setMissiles(prev => prev.map(m => {
      if (m.id === id) {
        const newState = !m.isArmed;
        addLog(`${m.name} ${newState ? 'ARMED' : 'DISARMED'}`);
        return { ...m, isArmed: newState };
      }
      return m;
    }));
  };

  return (
    <div className="p-8 max-w-6xl mx-auto grid grid-cols-12 gap-8 h-full">
      <div className="col-span-12">
        <h2 className="text-3xl font-bold text-white tracking-tight">MISSILE LAUNCHER SIMULATOR</h2>
        <p className="text-emerald-700">Tactical engagement interface for simulated target neutralization.</p>
      </div>

      {/* Target Selection */}
      <div className="col-span-4 space-y-4">
        <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-emerald-900/20">
          <h3 className="text-xs font-bold uppercase opacity-40 mb-4 flex items-center gap-2">
            <Crosshair className="w-4 h-4" />
            SELECT TARGET
          </h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
            {objects.map(obj => (
              <button
                key={obj.id}
                onClick={() => setSelectedTarget(obj.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedTarget === obj.id 
                    ? 'bg-red-500/10 border-red-500/40 text-red-400' 
                    : 'bg-black/40 border-emerald-900/20 text-emerald-700 hover:border-emerald-500/30'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold">{obj.name}</span>
                  <span className="text-[10px] opacity-60">{obj.type}</span>
                </div>
                <div className="mt-2 flex gap-4 text-[10px] font-mono opacity-40">
                  <span>ALT: {obj.altitude}ft</span>
                  <span>SPD: {obj.speed}kts</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Launcher UI */}
      <div className="col-span-8 flex flex-col gap-6">
        <div className="bg-[#0d0d0f] p-8 rounded-2xl border border-emerald-900/20 flex-1 relative overflow-hidden shadow-2xl">
          {/* Visual Simulation Area */}
          <div className="absolute inset-0 bg-black flex items-center justify-center">
            <div className="w-full h-full relative overflow-hidden">
              {/* Background Landscape (Simulated) */}
              <div className={`absolute inset-0 transition-transform duration-[2000ms] ${isLaunching ? 'drone-zoom' : ''}`}>
                <div className="absolute inset-0 opacity-20" 
                  style={{ 
                    backgroundImage: 'radial-gradient(circle, #10b981 1px, transparent 1px)', 
                    backgroundSize: '40px 40px',
                    transform: isLaunching ? 'scale(2)' : 'scale(1)',
                    transition: 'transform 2s ease-in'
                  }} 
                />
                {/* Target Visual Placeholder */}
                {selectedTarget && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className="w-32 h-32 border-2 border-emerald-500/10 rounded-lg flex items-center justify-center">
                       <Target className="w-12 h-12 text-emerald-500/20" />
                    </div>
                  </div>
                )}
              </div>
              
              <AnimatePresence>
                {isLaunching && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20"
                  >
                    <DroneHUD 
                      targetName={objects.find(o => o.id === selectedTarget)?.name || 'UNKNOWN'} 
                      distance={droneDistance} 
                    />
                  </motion.div>
                )}

                {showExplosion && (
                  <motion.div 
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ left: `${showExplosion.x}%`, top: `${showExplosion.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-30"
                  >
                    <div className="w-64 h-64 explosion-realistic" />
                    <div className="shockwave" />
                    {/* Debris Particles */}
                    {[...Array(12)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ x: 0, y: 0, opacity: 1 }}
                        animate={{ 
                          x: (Math.random() - 0.5) * 300, 
                          y: (Math.random() - 0.5) * 300, 
                          opacity: 0,
                          rotate: Math.random() * 360
                        }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="absolute top-1/2 left-1/2 w-2 h-2 bg-gray-400"
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="relative z-10 h-full flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="bg-black/60 backdrop-blur-md p-4 rounded-xl border border-emerald-500/20">
                <p className="text-[10px] opacity-40 uppercase font-bold mb-2">Weapon Status</p>
                <div className="grid grid-cols-3 gap-2">
                  {missiles.map(m => (
                    <div key={m.id} className="flex flex-col gap-1">
                      <button
                        onClick={() => setSelectedMissile(m.id)}
                        disabled={m.status === 'destroyed'}
                        className={`px-3 py-2 rounded border text-[10px] font-bold transition-all ${
                          selectedMissile === m.id 
                            ? 'bg-emerald-500 text-black border-emerald-400' 
                            : m.status === 'destroyed'
                              ? 'bg-red-900/20 text-red-900 border-red-900/30 cursor-not-allowed'
                              : 'bg-black/40 text-emerald-700 border-emerald-900/30 hover:border-emerald-500/40'
                        }`}
                      >
                        {m.name}
                      </button>
                      {m.status !== 'destroyed' && (
                        <button
                          onClick={() => toggleArm(m.id)}
                          className={`text-[8px] font-bold py-1 rounded border transition-all ${
                            m.isArmed 
                              ? 'bg-red-600/20 text-red-500 border-red-500/40' 
                              : 'bg-gray-800/40 text-gray-500 border-gray-700/40 hover:text-gray-400'
                          }`}
                        >
                          {m.isArmed ? 'ARMED' : 'ARM'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-right">
                <div className="bg-red-900/20 border border-red-500/30 px-4 py-2 rounded-lg inline-block">
                  <p className="text-[10px] text-red-500 font-bold uppercase tracking-widest">Engagement Zone</p>
                  <p className="text-xl font-bold text-red-500">HOT</p>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="flex flex-col items-center gap-4">
                {selectedMissile && !missiles.find(m => m.id === selectedMissile)?.isArmed && (
                  <p className="text-red-500 text-xs font-bold animate-pulse">
                    WARNING: SELECTED WEAPON NOT ARMED
                  </p>
                )}
                <button
                  onClick={handleLaunch}
                  disabled={!selectedTarget || !selectedMissile || isLaunching || !missiles.find(m => m.id === selectedMissile)?.isArmed}
                  className={`group relative px-12 py-6 rounded-2xl font-black text-2xl tracking-tighter transition-all ${
                    !selectedTarget || !selectedMissile || isLaunching || !missiles.find(m => m.id === selectedMissile)?.isArmed
                      ? 'bg-gray-800 text-gray-600 cursor-not-allowed opacity-50'
                      : 'bg-red-600 text-white hover:bg-red-500 shadow-[0_0_40px_rgba(220,38,38,0.4)] active:scale-95'
                  }`}
                >
                <div className="flex items-center gap-4">
                  <Send className={`w-8 h-8 ${isLaunching ? 'animate-ping' : 'group-hover:translate-x-1 transition-transform'}`} />
                  FIRE MISSILE
                </div>
                {/* Decorative corners */}
                <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-red-400" />
                <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-right-2 border-red-400" />
                <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-red-400" />
                <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-right-2 border-red-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Hidden Audio */}
      <audio ref={launchAudio} src="https://actions.google.com/sounds/v1/science_fiction/rocket_launch.ogg" preload="auto" />
      <audio ref={explosionAudio} src="https://actions.google.com/sounds/v1/explosions/explosion_large.ogg" preload="auto" />
    </div>
  );
}
