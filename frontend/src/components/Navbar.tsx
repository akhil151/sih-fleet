import React from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  Play, Pause, RotateCcw, Activity, ShieldCheck, 
  Wifi, AlertTriangle, Zap, Clock, FastForward, CheckCircle2
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { state, isConnected, togglePlayPause, setSimSpeed, resetSim, setCoordinationMode } = useSimulation();

  if (!state) return null;

  const { metrics, is_running, sim_speed, sim_time_s, mode, network_health } = state;

  const formatSimTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  return (
    <header className="h-16 bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 flex items-center justify-between z-30 shrink-0 select-none">
      {/* Brand & System Title */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-mono font-bold text-sm">
          AMR
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tracking-wider uppercase text-blue-400 font-semibold">SIH26123</span>
            <span className="text-slate-600">/</span>
            <h1 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
              Distributed Fleet Intelligence
            </h1>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <span className="flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
              {isConnected ? 'LIVE MESH' : 'OFFLINE'}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" />
              T+{formatSimTime(sim_time_s)}
            </span>
          </div>
        </div>
      </div>

      {/* Operational Summary Badges */}
      <div className="hidden lg:flex items-center gap-4 bg-slate-950/60 border border-slate-800/80 rounded-md px-3 py-1.5 text-xs">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-slate-400">AMRs Active:</span>
          <span className="font-mono font-semibold text-slate-200">{metrics.active_amrs}/{metrics.total_amrs}</span>
        </div>
        <div className="w-px h-3 bg-slate-800" />
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-slate-400">In-Flight:</span>
          <span className="font-mono font-semibold text-slate-200">{metrics.tasks_in_progress}</span>
        </div>
        <div className="w-px h-3 bg-slate-800" />
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">Prevented:</span>
          <span className="font-mono font-semibold text-emerald-400">{metrics.collisions_prevented}</span>
        </div>
        <div className="w-px h-3 bg-slate-800" />
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">Efficiency:</span>
          <span className="font-mono font-semibold text-blue-400">{metrics.fleet_efficiency_pct}%</span>
        </div>
      </div>

      {/* Control Tools & Mode Switcher */}
      <div className="flex items-center gap-3">
        {/* Coordination Mode Toggle */}
        <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 text-xs font-mono">
          <button
            onClick={() => setCoordinationMode('DECENTRALIZED')}
            className={`px-2.5 py-1 rounded transition-colors text-[11px] font-medium ${
              mode === 'DECENTRALIZED'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Peer-to-peer space-time intent coordination"
          >
            DECENTRALIZED
          </button>
          <button
            onClick={() => setCoordinationMode('STOP_AND_WAIT')}
            className={`px-2.5 py-1 rounded transition-colors text-[11px] font-medium ${
              mode === 'STOP_AND_WAIT'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Baseline sequential locking (Stop & Wait)"
          >
            STOP & WAIT
          </button>
        </div>

        {/* Network State Badge */}
        <div 
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono border ${
            network_health === 'GOOD'
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-amber-950/40 border-amber-800/60 text-amber-300 animate-pulse'
          }`}
          title={`Mesh Network Status: ${network_health}`}
        >
          <Wifi className="w-3 h-3" />
          <span className="text-[11px]">{network_health === 'GOOD' ? 'RF OPTIMAL' : 'RF DEGRADED'}</span>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center bg-slate-950 border border-slate-800 rounded px-1 text-xs font-mono">
          {[0.5, 1.0, 2.0, 4.0].map((spd) => (
            <button
              key={spd}
              onClick={() => setSimSpeed(spd)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                sim_speed === spd ? 'text-blue-400 bg-slate-800 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        {/* Play/Pause & Reset */}
        <div className="flex items-center gap-1">
          <button
            onClick={togglePlayPause}
            className={`p-1.5 rounded border transition-colors ${
              is_running
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
            }`}
            title={is_running ? 'Pause Simulation' : 'Resume Simulation'}
          >
            {is_running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
          </button>
          <button
            onClick={resetSim}
            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Reset Simulation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
