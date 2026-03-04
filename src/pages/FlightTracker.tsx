import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Plane, Radio, Wind, Navigation, MessageSquare, Volume2, Wifi, Zap, ShieldAlert, Terminal } from 'lucide-react';
import { fetchLiveFlights } from '../services/radarApi';
import { speakRadioMessage } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';

const planeIcon = L.divIcon({
  className: 'plane-marker',
  html: `<div class="w-6 h-6 text-emerald-400 flex items-center justify-center"><svg viewBox="0 0 24 24" fill="currentColor" class="w-full h-full"><path d="M21,16V14L13,9V3.5A1.5,1.5 0 0,0 11.5,2A1.5,1.5 0 0,0 10,3.5V9L2,14V16L10,13.5V19L8,20.5V22L11.5,21L15,22V20.5L13,19V13.5L21,16Z" /></svg></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export default function FlightTracker() {
  const [flights, setFlights] = useState<any[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<any>(null);
  const [comms, setComms] = useState<string[]>(["[SYS] ADS-B RECEIVER ACTIVE", "[SYS] SCANNING 1090 MHz"]);
  const [isControlling, setIsControlling] = useState(false);
  const [controlLog, setControlLog] = useState<string[]>([]);

  useEffect(() => {
    const loadFlights = async () => {
      const data = await fetchLiveFlights();
      setFlights(data);
    };
    loadFlights();
    const interval = setInterval(loadFlights, 15000);
    return () => clearInterval(interval);
  }, []);

  const sendRadioMsg = (msg: string) => {
    setComms(prev => [`[ATC] ${msg}`, ...prev].slice(0, 20));
    speakRadioMessage(msg);
  };

  const takeControl = () => {
    setIsControlling(true);
    setControlLog(["[REMOTE] OVERRIDING AUTOPILOT...", "[REMOTE] ESTABLISHING ENCRYPTED LINK...", "[REMOTE] CONTROL GRANTED."]);
    setTimeout(() => {
      setControlLog(prev => [...prev, "[REMOTE] ADJUSTING HEADING BY 5 DEGREES..."]);
    }, 2000);
  };

  return (
    <div className="p-6 h-full flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
            <Plane className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white uppercase tracking-tight">FlightRadar24 Live Feed</h2>
            <p className="text-sm opacity-50 font-mono text-emerald-400">ADS-B 1090 MHz // OPEN SKY NETWORK</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-black/40 border border-emerald-900/30 px-4 py-2 rounded-lg flex items-center gap-3">
            <Wifi className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-bold text-emerald-400">LIVE FEED ACTIVE</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        <div className="col-span-8 bg-[#0d0d0f] rounded-2xl border border-emerald-900/20 overflow-hidden relative shadow-2xl">
          <MapContainer center={[20, 0]} zoom={2} className="h-full w-full grayscale contrast-125 brightness-75">
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            {flights.filter(f => f && typeof f.lat === 'number' && typeof f.lng === 'number').map(f => (
              <Marker 
                key={f.id} 
                position={[f.lat, f.lng]} 
                icon={planeIcon}
                eventHandlers={{ click: () => setSelectedFlight(f) }}
              >
                <Popup>
                  <div className="p-2 text-emerald-900 font-mono text-xs">
                    <h3 className="font-bold border-b border-emerald-100 mb-1 uppercase">{f.name}</h3>
                    <p>ICAO: {f.id}</p>
                    <p>ALT: {f.altitude.toFixed(0)} FT</p>
                    <p>SPD: {f.speed.toFixed(0)} KTS</p>
                    <p>ORIGIN: {f.origin}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="col-span-4 flex flex-col gap-6">
          <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-emerald-900/20 flex-1 flex flex-col gap-4 shadow-xl">
            <h3 className="text-xs font-bold opacity-50 flex items-center gap-2 uppercase tracking-widest text-emerald-400">
              <MessageSquare className="w-4 h-4" />
              ATC Radio Comms
            </h3>
            
            <div className="flex-1 bg-black/40 rounded-xl p-4 font-mono text-[10px] overflow-y-auto space-y-1 border border-emerald-900/10">
              {comms.map((c, i) => (
                <div key={i} className={c.includes('ATC') ? 'text-emerald-400' : 'text-emerald-700'}>{c}</div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => sendRadioMsg("SQUAWK 7700 - EMERGENCY")}
                className="bg-red-600/10 border border-red-500/20 text-red-400 py-2 rounded-lg text-[10px] font-bold hover:bg-red-600/20"
              >
                EMERGENCY
              </button>
              <button 
                onClick={() => sendRadioMsg("DESCEND TO FL300")}
                className="bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 py-2 rounded-lg text-[10px] font-bold hover:bg-emerald-600/20"
              >
                DESCEND
              </button>
            </div>
          </div>

          {selectedFlight && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-emerald-900/10 p-6 rounded-2xl border border-emerald-500/30 shadow-xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-lg font-black text-emerald-400">{selectedFlight.name}</h4>
                  <p className="text-[10px] opacity-60">ICAO: {selectedFlight.id}</p>
                </div>
                <div className="bg-emerald-500/20 px-2 py-1 rounded text-[8px] font-bold text-emerald-400">TRACKING</div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-[10px] font-mono mb-6">
                <div>
                  <p className="opacity-40 uppercase">Altitude</p>
                  <p className="text-white">{selectedFlight.altitude.toFixed(0)} FT</p>
                </div>
                <div>
                  <p className="opacity-40 uppercase">Speed</p>
                  <p className="text-white">{selectedFlight.speed.toFixed(0)} KTS</p>
                </div>
              </div>

              {!isControlling ? (
                <button 
                  onClick={takeControl}
                  className="w-full bg-red-600 text-white py-3 rounded-xl text-xs font-black hover:bg-red-500 transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-900/20"
                >
                  <ShieldAlert className="w-4 h-4" />
                  REMOTE TAKE CONTROL
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="bg-black/60 p-3 rounded-lg border border-red-500/30 font-mono text-[8px] text-red-400 h-24 overflow-y-auto">
                    {controlLog.map((l, i) => <div key={i}>{l}</div>)}
                  </div>
                  <button 
                    onClick={() => setIsControlling(false)}
                    className="w-full bg-gray-800 text-white py-2 rounded-lg text-[10px] font-bold"
                  >
                    RELEASE CONTROL
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
