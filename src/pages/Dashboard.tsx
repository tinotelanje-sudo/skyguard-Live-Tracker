import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import { RadarObject, RadarConfig } from '../types';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { MapPin, Navigation, Crosshair, Search, Globe, Wind } from 'lucide-react';
import axios from 'axios';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Custom Marker Icons
const createRadarIcon = (type: string, status: string) => {
  const color = status === 'critical_threat' ? '#ef4444' : status === 'suspicious' ? '#f59e0b' : '#10b981';
  return L.divIcon({
    className: 'radar-marker',
    html: `<div class="radar-marker-inner ${status === 'critical_threat' ? 'radar-marker-threat' : ''}" style="border-color: ${color}; background-color: ${color}33;"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
};

const userIcon = L.divIcon({
  className: 'user-marker',
  html: `<div class="w-6 h-6 bg-blue-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center"><div class="w-2 h-2 bg-white rounded-full"></div></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function Dashboard({ objects, config }: { objects: RadarObject[], config: RadarConfig }) {
  const [mapCenter, setMapCenter] = useState<[number, number]>([6.1254, 102.2386]); // Kota Bharu
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [weather, setWeather] = useState<any>(null);
  const [chartData, setChartData] = useState<any>({
    labels: Array(30).fill(''),
    datasets: [{
      label: 'Radar Signal (dB)',
      data: Array(30).fill(0),
      borderColor: '#10b981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      borderWidth: 2,
      tension: 0.3,
      pointRadius: 0,
      fill: true,
    }, {
      label: 'Noise Floor',
      data: Array(30).fill(20),
      borderColor: 'rgba(16, 185, 129, 0.2)',
      borderDash: [5, 5],
      borderWidth: 1,
      pointRadius: 0,
      fill: false,
    }]
  });

  // Fetch weather data
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await axios.get(`https://api.open-meteo.com/v1/forecast?latitude=${mapCenter[0]}&longitude=${mapCenter[1]}&current_weather=true`);
        setWeather(res.data.current_weather);
      } catch (error) {
        console.error("Weather Error:", error);
      }
    };
    fetchWeather();
    const interval = setInterval(fetchWeather, 300000); // 5 mins
    return () => clearInterval(interval);
  }, [mapCenter]);

  // Update chart data with more realistic radar-like fluctuations
  useEffect(() => {
    const interval = setInterval(() => {
      setChartData((prev: any) => {
        const baseSignal = 70 + Math.sin(Date.now() / 1000) * 10;
        const noise = (Math.random() - 0.5) * 15;
        const newSignal = Math.max(40, Math.min(110, baseSignal + noise));
        
        const newData = [...prev.datasets[0].data.slice(1), newSignal];
        const newNoiseData = [...prev.datasets[1].data.slice(1), 20 + (Math.random() * 5)];
        
        return {
          ...prev,
          datasets: [
            { ...prev.datasets[0], data: newData },
            { ...prev.datasets[1], data: newNoiseData }
          ]
        };
      });
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        setMapCenter(coords);
      }, (err) => {
        console.error("Geolocation error:", err);
        alert("Could not detect location. Please check permissions.");
      });
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;
    try {
      const response = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      if (response.data && response.data.length > 0) {
        const { lat, lon } = response.data[0];
        setMapCenter([parseFloat(lat), parseFloat(lon)]);
      } else {
        alert("Location not found.");
      }
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  return (
    <div className="p-6 h-full flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
            <Navigation className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white uppercase tracking-tight">Tactical Radar Dashboard</h2>
            <p className="text-sm opacity-50 font-mono">COORD: {mapCenter[0].toFixed(4)}°N, {mapCenter[1].toFixed(4)}°E</p>
          </div>
        </div>
        
        <div className="flex gap-4 items-center">
          <form onSubmit={handleSearch} className="relative">
            <input 
              type="text" 
              placeholder="Search Location..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-black/40 border border-emerald-900/30 rounded-lg px-4 py-2 pl-10 text-sm text-emerald-400 focus:outline-none focus:border-emerald-500 w-64 transition-all"
            />
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700" />
          </form>

          <button 
            onClick={detectLocation}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all font-bold text-sm shadow-lg shadow-blue-900/20"
          >
            <MapPin className="w-4 h-4" />
            LOCATE ME
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Map Section */}
        <div className="col-span-8 bg-[#0d0d0f] rounded-2xl border border-emerald-900/20 overflow-hidden relative shadow-2xl">
          <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
             <div className="bg-black/80 backdrop-blur-md p-3 rounded-xl border border-emerald-500/20 text-[10px] space-y-2 font-bold uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Commercial</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Suspicious</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span>Threat</span>
                </div>
             </div>
          </div>

          <MapContainer center={mapCenter} zoom={11} className="h-full w-full grayscale contrast-125 brightness-75">
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            />
            <MapUpdater center={mapCenter} />
            
            {userLocation && (
              <Marker position={userLocation} icon={userIcon}>
                <Popup>Current User Location</Popup>
              </Marker>
            )}

            {objects.filter(obj => obj && typeof obj.lat === 'number' && typeof obj.lng === 'number').map(obj => (
              <Marker 
                key={obj.id} 
                position={[obj.lat, obj.lng]} 
                icon={createRadarIcon(obj.type, obj.status)}
              >
                <Popup>
                  <div className="p-2 text-emerald-900 font-mono text-xs">
                    <h3 className="font-bold border-b border-emerald-100 mb-1 uppercase">{obj.name}</h3>
                    <p>TYPE: {obj.type}</p>
                    <p>ALT: {obj.altitude} FT</p>
                    <p>SPD: {obj.speed} KTS</p>
                    <p>HDG: {obj.heading}°</p>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Radar Sweep Visual Overlay */}
            <div className="absolute inset-0 pointer-events-none z-[500] radar-sweep rounded-full opacity-5 border border-emerald-500/10" />
          </MapContainer>
        </div>

        {/* Sidebar Stats Section */}
        <div className="col-span-4 flex flex-col gap-6">
          <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-emerald-900/20 flex-1 flex flex-col gap-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold opacity-50 flex items-center gap-2 uppercase tracking-widest">
                <Globe className="w-4 h-4" />
                Signal Analysis
              </h3>
              <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">LIVE</span>
            </div>
            <div className="flex-1 min-h-0 bg-black/20 rounded-xl p-2 border border-emerald-900/10">
              <Line 
                data={chartData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { 
                      display: true, 
                      min: 0, 
                      max: 120,
                      grid: { color: 'rgba(16, 185, 129, 0.05)' },
                      ticks: { color: 'rgba(16, 185, 129, 0.3)', font: { size: 8 } }
                    },
                    x: { 
                      display: false 
                    }
                  },
                  plugins: { 
                    legend: { display: false },
                    tooltip: { enabled: false }
                  },
                  animation: { duration: 0 }
                }} 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-black/40 p-3 rounded-xl border border-emerald-900/20">
                <p className="text-[10px] opacity-40 uppercase font-bold">Frequency</p>
                <p className="text-lg font-bold text-emerald-400 font-mono">{config.frequency} <span className="text-xs font-normal opacity-50">MHz</span></p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-emerald-900/20">
                <p className="text-[10px] opacity-40 uppercase font-bold">Sensitivity</p>
                <p className="text-lg font-bold text-emerald-400 font-mono">{config.sensitivity}<span className="text-xs font-normal opacity-50">%</span></p>
              </div>
            </div>

            {weather && (
              <div className="bg-emerald-900/10 p-4 rounded-xl border border-emerald-500/20">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-[10px] font-bold opacity-50 uppercase tracking-widest">Local Weather</h4>
                  <Wind className="w-3 h-3 text-emerald-500" />
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-2xl font-black text-white">{weather.temperature}°C</p>
                    <p className="text-[10px] opacity-60">WIND: {weather.windspeed} km/h</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-emerald-400">CLEAR SKIES</p>
                    <p className="text-[8px] opacity-40">VISIBILITY: 10KM</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#0d0d0f] p-6 rounded-2xl border border-emerald-900/20 h-48 shadow-xl">
            <h3 className="text-xs font-bold opacity-50 mb-4 flex items-center gap-2 uppercase tracking-widest">
              <Crosshair className="w-4 h-4" />
              Targeting Status
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs bg-black/20 p-2.5 rounded-lg border border-emerald-900/10">
                <span className="opacity-60">Active Entities</span>
                <span className="text-emerald-400 font-bold font-mono">{objects.length}</span>
              </div>
              <div className="flex items-center justify-between text-xs bg-black/20 p-2.5 rounded-lg border border-emerald-900/10">
                <span className="opacity-60">Threat Level</span>
                <span className="text-amber-500 font-bold uppercase tracking-tighter">MODERATE</span>
              </div>
              <button className="w-full mt-2 bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-600/20 transition-all uppercase tracking-widest">
                Initiate Deep Scan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
