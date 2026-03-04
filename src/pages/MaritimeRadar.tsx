import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Ship, Radio, Anchor, Navigation, MessageSquare, Volume2, Wifi } from 'lucide-react';
import { fetchLiveShips } from '../services/radarApi';
import { speakRadioMessage } from '../services/geminiService';
import { motion } from 'motion/react';

const shipIcon = L.divIcon({
  className: 'ship-marker',
  html: `<div class="w-6 h-6 text-blue-400 flex items-center justify-center"><svg viewBox="0 0 24 24" fill="currentColor" class="w-full h-full"><path d="M20,21V19L17,17V11H18V9H17V7H18V5H17V3H15V5H14V7H15V9H14V11H15V17L12,19L9,17V11H10V9H9V7H10V5H9V3H7V5H6V7H7V9H6V11H7V17L4,19V21H20Z" /></svg></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export default function MaritimeRadar() {
  const [ships, setShips] = useState<any[]>([]);
  const [selectedShip, setSelectedShip] = useState<any>(null);
  const [comms, setComms] = useState<string[]>(["[SYS] AIS RECEIVER ACTIVE", "[SYS] TUNING TO CHANNEL 16 (156.8 MHz)"]);
  const [frequency, setFrequency] = useState(156.8);

  useEffect(() => {
    const loadShips = async () => {
      const data = await fetchLiveShips();
      setShips(data);
    };
    loadShips();
    const interval = setInterval(loadShips, 10000);
    return () => clearInterval(interval);
  }, []);

  const sendRadioMsg = (msg: string) => {
    setComms(prev => [`[RADIO] ${msg}`, ...prev].slice(0, 20));
    speakRadioMessage(msg);
  };

  return (
    <div className="p-6 h-full flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="bg-blue-500/10 p-3 rounded-xl border border-blue-500/20">
            <Anchor className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white uppercase tracking-tight">Maritime AIS Radar</h2>
            <p className="text-sm opacity-50 font-mono text-blue-400">VHF MARINE BAND // GLOBAL AIS FEED</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-black/40 border border-blue-900/30 px-4 py-2 rounded-lg flex items-center gap-3">
            <Radio className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold text-blue-400">{frequency.toFixed(1)} MHz</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        <div className="col-span-8 bg-[#0d0d0f] rounded-2xl border border-blue-900/20 overflow-hidden relative shadow-2xl">
          <MapContainer center={[2.5, 102.5]} zoom={7} className="h-full w-full grayscale contrast-125 brightness-75">
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            {ships.filter(ship => ship && typeof ship.lat === 'number' && typeof ship.lng === 'number').map(ship => (
              <Marker 
                key={ship.id} 
                position={[ship.lat, ship.lng]} 
                icon={shipIcon}
                eventHandlers={{ click: () => setSelectedShip(ship) }}
              >
                <Popup>
                  <div className="p-2 text-blue-900 font-mono text-xs">
                    <h3 className="font-bold border-b border-blue-100 mb-1 uppercase">{ship.name}</h3>
                    <p>MMSI: {ship.id}</p>
                    <p>SPD: {ship.speed} KTS</p>
                    <p>HDG: {ship.heading}°</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="col-span-4 flex flex-col gap-6">
          <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-blue-900/20 flex-1 flex flex-col gap-4 shadow-xl">
            <h3 className="text-xs font-bold opacity-50 flex items-center gap-2 uppercase tracking-widest text-blue-400">
              <MessageSquare className="w-4 h-4" />
              Radio Navigation Comms
            </h3>
            
            <div className="flex-1 bg-black/40 rounded-xl p-4 font-mono text-[10px] overflow-y-auto space-y-1 border border-blue-900/10">
              {comms.map((c, i) => (
                <div key={i} className={c.includes('RADIO') ? 'text-blue-400' : 'text-blue-700'}>{c}</div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => sendRadioMsg("REQUESTING POSITION UPDATE")}
                className="bg-blue-600/10 border border-blue-500/20 text-blue-400 py-2 rounded-lg text-[10px] font-bold hover:bg-blue-600/20"
              >
                REQ POS
              </button>
              <button 
                onClick={() => sendRadioMsg("WEATHER ADVISORY ISSUED")}
                className="bg-blue-600/10 border border-blue-500/20 text-blue-400 py-2 rounded-lg text-[10px] font-bold hover:bg-blue-600/20"
              >
                WX ADV
              </button>
            </div>
          </div>

          {selectedShip && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-blue-900/10 p-6 rounded-2xl border border-blue-500/30 shadow-xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-lg font-black text-blue-400">{selectedShip.name}</h4>
                  <p className="text-[10px] opacity-60">STATUS: UNDERWAY</p>
                </div>
                <Wifi className="w-5 h-5 text-blue-400 animate-pulse" />
              </div>
              <div className="grid grid-cols-2 gap-4 text-[10px] font-mono">
                <div>
                  <p className="opacity-40 uppercase">Latitude</p>
                  <p className="text-white">{selectedShip.lat.toFixed(4)}</p>
                </div>
                <div>
                  <p className="opacity-40 uppercase">Longitude</p>
                  <p className="text-white">{selectedShip.lng.toFixed(4)}</p>
                </div>
              </div>
              <button className="w-full mt-4 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-blue-500 transition-all">
                ESTABLISH DIRECT COMMS
              </button>
            </motion.div>
          )}

          <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-blue-900/20 h-48 shadow-xl">
            <h3 className="text-xs font-bold opacity-50 mb-4 flex items-center gap-2 uppercase tracking-widest text-blue-400">
              <Navigation className="w-4 h-4" />
              Navigation Computer
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs bg-black/20 p-2.5 rounded-lg border border-blue-900/10">
                <span className="opacity-60">Nearest Port</span>
                <span className="text-blue-400 font-bold">Port Klang</span>
              </div>
              <div className="flex items-center justify-between text-xs bg-black/20 p-2.5 rounded-lg border border-blue-900/10">
                <span className="opacity-60">ETA to Port</span>
                <span className="text-blue-400 font-bold">04:20:15</span>
              </div>
              <button className="w-full mt-2 bg-blue-600/10 border border-blue-500/20 text-blue-400 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-600/20 transition-all uppercase tracking-widest">
                Calculate Route
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
