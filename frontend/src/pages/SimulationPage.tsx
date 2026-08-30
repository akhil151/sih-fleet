import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  SlidersHorizontal, Play, Pause, RotateCcw, 
  AlertTriangle, ShieldAlert, Wifi, Zap, Bot, 
  Flame, CheckCircle, Split, Radio, Layers
} from 'lucide-react';

export const SimulationPage: React.FC = () => {
  const { 
    state, togglePlayPause, setSimSpeed, setCoordinationMode, 
    resetSim, injectScenario 
  } = useSimulation();

  const [notification, setNotification] = useState<string | null>(null);

  if (!state) return null;
  const { is_running, sim_speed, mode, network_health } = state;

  const handleInject = async (action: string, params?: Record<string, any>) => {
    try {
      const res = await injectScenario(action, params);
      setNotification(res.message || 'Scenario injected successfully');
      setTimeout(() => setNotification(null), 4000);
    } catch (e) {
      setNotification('Failed to inject scenario');
      setTimeout(() => setNotification(null), 4000);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto bg-slate-950 select-none text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wide text-slate-100 flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-blue-400" />
            SIMULATION ENGINE & SCENARIO INJECTION
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time simulation controls, fault injection matrix, and coordination framework stress testing.
          </p>
        </div>

        {notification && (
          <div className="px-3.5 py-1.5 rounded bg-blue-950/80 border border-blue-600 text-blue-300 font-mono text-xs animate-bounce">
            ⚡ {notification}
          </div>
        )}
      </div>

      {/* Master Simulation Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Core Controls */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-3 font-mono">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Engine State & Time Warp
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlayPause}
              className={`flex-1 py-2 rounded font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                is_running
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {is_running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {is_running ? 'PAUSE SIMULATION' : 'RESUME SIMULATION'}
            </button>
            <button
              onClick={resetSim}
              className="px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Reset Simulation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <label className="block text-[11px] text-slate-400 mb-1.5">Simulation Speed Multiplier</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[0.5, 1.0, 2.0, 4.0].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setSimSpeed(spd)}
                  className={`py-1.5 rounded text-xs font-semibold transition-colors ${
                    sim_speed === spd
                      ? 'bg-blue-600 text-white font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coordination Framework Selector */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-3 font-mono">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Coordination Framework
          </div>
          <div className="space-y-2 text-xs">
            <button
              onClick={() => setCoordinationMode('DECENTRALIZED')}
              className={`w-full p-2.5 rounded border text-left transition-all ${
                mode === 'DECENTRALIZED'
                  ? 'bg-blue-950/60 border-blue-500 text-blue-200'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-bold flex items-center justify-between">
                <span>DECENTRALIZED P2P MESH</span>
                {mode === 'DECENTRALIZED' && <span className="text-[10px] text-blue-400 font-bold">ACTIVE</span>}
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-sans">
                Continuous space-time intent sharing, local priority arbitration, zero static deadlocks.
              </div>
            </button>

            <button
              onClick={() => setCoordinationMode('STOP_AND_WAIT')}
              className={`w-full p-2.5 rounded border text-left transition-all ${
                mode === 'STOP_AND_WAIT'
                  ? 'bg-amber-950/60 border-amber-500 text-amber-200'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-bold flex items-center justify-between">
                <span>STOP-AND-WAIT BASELINE</span>
                {mode === 'STOP_AND_WAIT' && <span className="text-[10px] text-amber-400 font-bold">ACTIVE</span>}
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-sans">
                Sequential corridor locking. AMRs wait until entire zones clear, causing bottlenecks.
              </div>
            </button>
          </div>
        </div>

        {/* Network Environment Simulator */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-3 font-mono">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            RF Mesh Environment
          </div>
          <div className="space-y-2 text-xs">
            <button
              onClick={() => handleInject(network_health === 'GOOD' ? 'degrade_network' : 'restore_network')}
              className={`w-full p-2.5 rounded border text-left transition-all ${
                network_health === 'DEGRADED'
                  ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                  : 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
              }`}
            >
              <div className="font-bold flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5" />
                  {network_health === 'GOOD' ? 'RF MESH HEALTHY' : 'RF MESH DEGRADED'}
                </span>
                <span className="text-[10px]">{network_health === 'GOOD' ? '0% LOSS' : '40% LOSS'}</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-sans">
                {network_health === 'GOOD'
                  ? 'Click to inject packet jitter and test degraded mesh fallback.'
                  : 'Click to restore full high-speed RF communication.'}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Live Demonstration Scenario Injectors */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase font-mono tracking-wider text-slate-300">
          Live Operational Scenario Injectors
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
          {/* Scenario 1: Aisle Blockage */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <AlertTriangle className="w-4 h-4" />
              <span>Aisle Blockage & Dynamic Reroute</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Simulates a physical cargo spill blocking Aisle 2 (X=8). AMRs detect the hazard and immediately recompute dynamic A* bypass paths.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => handleInject('block_aisle', { aisle_x: 8 })}
                className="flex-1 py-1.5 rounded bg-amber-900/60 hover:bg-amber-800 text-amber-200 border border-amber-700/60 font-bold transition-colors"
              >
                Block Aisle 2
              </button>
              <button
                onClick={() => handleInject('clear_blockages')}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Scenario 2: Intersection Conflict */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-blue-400 font-bold">
              <Split className="w-4 h-4" />
              <span>Intersection Priority Negotiation</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Dispatches two robots on converging paths to Node (12, 8). Demonstrates space-time reservation arbitration, priority granting, and safe deceleration.
            </p>
            <div className="pt-1">
              <button
                onClick={() => handleInject('intersection_conflict')}
                className="w-full py-1.5 rounded bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/60 font-bold transition-colors"
              >
                Inject Intersection Conflict
              </button>
            </div>
          </div>

          {/* Scenario 3: Corridor Deadlock */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-rose-400 font-bold">
              <ShieldAlert className="w-4 h-4" />
              <span>Head-on Deadlock Standoff</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Forces two AMRs face-to-face in a narrow corridor. Demonstrates zero-progress deadlock detection and automated back-off maneuver into side bay.
            </p>
            <div className="pt-1">
              <button
                onClick={() => handleInject('deadlock')}
                className="w-full py-1.5 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-200 border border-rose-700/60 font-bold transition-colors"
              >
                Trigger Head-on Deadlock
              </button>
            </div>
          </div>

          {/* Scenario 4: Hardware Fault */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <Bot className="w-4 h-4" />
              <span>AMR Motor Stall & Task Reassignment</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Simulates drive motor failure on AMR-03. The system isolates the faulted unit and automatically re-auctions its active transport task to the fleet.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => handleInject('robot_fault', { robot_id: 'AMR-03' })}
                className="flex-1 py-1.5 rounded bg-purple-900/60 hover:bg-purple-800 text-purple-200 border border-purple-700/60 font-bold transition-colors"
              >
                Stall AMR-03
              </button>
              <button
                onClick={() => handleInject('recover_robot', { robot_id: 'AMR-03' })}
                className="px-3 py-1.5 rounded bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-700/60 transition-colors"
              >
                Recover
              </button>
            </div>
          </div>

          {/* Scenario 5: High Density Surge */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Zap className="w-4 h-4" />
              <span>Traffic Surge (Batch 4 Rush Jobs)</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Surges 4 high-priority transport orders simultaneously to demonstrate decentralized load balancing, auction speed, and congestion management.
            </p>
            <div className="pt-1">
              <button
                onClick={() => handleInject('batch_tasks', { count: 4 })}
                className="w-full py-1.5 rounded bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-700/60 font-bold transition-colors"
              >
                Dispatch 4 Surge Tasks
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
