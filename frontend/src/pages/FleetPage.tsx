import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  Bot, Battery, Gauge, Package, ShieldCheck, 
  AlertTriangle, Zap, RotateCcw, OctagonX, CheckCircle, Search, Filter
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const FleetPage: React.FC = () => {
  const { state, setSelectedRobotId, sendRobotCmd } = useSimulation();
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  if (!state) return null;
  const { robots, metrics } = state;

  const filteredRobots = robots.filter((r) => {
    const matchesStatus = filterStatus === 'ALL' || r.status === filterStatus;
    const matchesSearch = r.robot_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.last_action.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'MOVING':
        return <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-400 font-mono text-[10px] font-bold">MOVING</span>;
      case 'WAITING':
        return <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-400 font-mono text-[10px] font-bold">WAITING</span>;
      case 'REROUTING':
        return <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800 text-cyan-400 font-mono text-[10px] font-bold">REROUTING</span>;
      case 'CHARGING':
        return <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800 text-purple-400 font-mono text-[10px] font-bold">CHARGING</span>;
      case 'ERROR':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold animate-pulse">FAULT</span>;
      case 'DEADLOCKED':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold">DEADLOCK</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold">IDLE</span>;
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto bg-slate-950 select-none text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wide text-slate-100 flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-400" />
            AMR FLEET TELEMETRY & CONTROLS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time decentralized agent monitoring, subsystem diagnostics, and manual operator overrides.
          </p>
        </div>

        {/* Quick Fleet Stats */}
        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-center">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Total AMRs</div>
            <div className="text-base font-bold font-mono text-slate-100">{metrics.total_amrs}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-center">
            <div className="text-[10px] font-mono text-emerald-400 uppercase">Active In-Transit</div>
            <div className="text-base font-bold font-mono text-emerald-400">{metrics.active_amrs}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-center">
            <div className="text-[10px] font-mono text-purple-400 uppercase">Charging</div>
            <div className="text-base font-bold font-mono text-purple-400">
              {robots.filter(r => r.status === 'CHARGING').length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 rounded-lg p-3">
        <div className="flex items-center gap-2 w-full sm:w-72 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs font-mono">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search AMR ID or activity..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-0 outline-none text-slate-200 placeholder-slate-500 w-full"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs font-mono">
          <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
          {['ALL', 'MOVING', 'WAITING', 'CHARGING', 'IDLE', 'ERROR'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded transition-colors text-[11px] font-medium ${
                filterStatus === st
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Fleet Roster Table */}
      <div className="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-900 border-b border-slate-800 text-[11px] uppercase text-slate-400 font-semibold">
            <tr>
              <th className="py-3 px-4">AMR Unit</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Zone / AP</th>
              <th className="py-3 px-4">Active Edge</th>
              <th className="py-3 px-4">Battery</th>
              <th className="py-3 px-4">Speed</th>
              <th className="py-3 px-4">Load</th>
              <th className="py-3 px-4">Current Activity</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredRobots.map((robot) => (
              <tr key={robot.robot_id} className="hover:bg-slate-900/60 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: robot.color }}
                    />
                    <span className="font-bold text-slate-200">{robot.robot_id}</span>
                    {robot.is_hardware && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-600 text-amber-300 font-mono text-[9px] font-bold">
                        ★ PI
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4">{getStatusBadge(robot.status)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-blue-400">{robot.zone_id || 'ZONE-A'}</span>
                    <span className="text-[10px] text-slate-500 font-mono">({robot.transmitter_id || 'TX-A'})</span>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-300 font-mono text-[11px] max-w-[130px] truncate" title={robot.current_edge || 'Stationary'}>
                  {robot.current_edge || <span className="text-slate-500 italic">Stationary</span>}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-14 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          robot.battery < 25 ? 'bg-rose-500' : robot.battery < 50 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${robot.battery}%` }}
                      />
                    </div>
                    <span className={`font-semibold ${robot.battery < 25 ? 'text-rose-400' : 'text-slate-300'}`}>
                      {robot.battery.toFixed(0)}%
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 font-semibold text-slate-300">{robot.velocity.toFixed(2)} m/s</td>
                <td className="py-3 px-4 text-slate-300">{robot.load_kg.toFixed(0)} kg</td>
                <td className="py-3 px-4 max-w-xs truncate text-slate-300" title={robot.last_action}>
                  {robot.last_action}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedRobotId(robot.robot_id);
                        navigate('/');
                      }}
                      className="px-2 py-1 rounded bg-blue-900/50 hover:bg-blue-800 text-blue-200 border border-blue-700/50 text-[10px] transition-colors"
                      title="Inspect on floor map"
                    >
                      Inspect
                    </button>
                    <button
                      onClick={() => {
                        navigate(`/edge?amr=${robot.robot_id}`);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 text-[10px] transition-colors"
                      title="View onboard edge telemetry"
                    >
                      Edge
                    </button>
                    {robot.status === 'ERROR' ? (
                      <button
                        onClick={() => sendRobotCmd(robot.robot_id, 'recover')}
                        className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] transition-colors font-bold"
                      >
                        Recover
                      </button>
                    ) : (
                      <button
                        onClick={() => sendRobotCmd(robot.robot_id, 'e_stop')}
                        className="px-2 py-1 rounded bg-rose-900/50 hover:bg-rose-800 text-rose-200 border border-rose-700/50 text-[10px] transition-colors"
                        title="Emergency E-Stop"
                      >
                        E-Stop
                      </button>
                    )}
                    <button
                      onClick={() => sendRobotCmd(robot.robot_id, 'send_charge')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-colors"
                      title="Dispatch to charging station"
                    >
                      Charge
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
