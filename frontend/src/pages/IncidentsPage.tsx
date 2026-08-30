import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  AlertOctagon, ShieldCheck, CheckCircle2, 
  AlertTriangle, Filter, Trash2, ShieldAlert, Cpu
} from 'lucide-react';

export const IncidentsPage: React.FC = () => {
  const { state, clearIncidents } = useSimulation();
  const [filterType, setFilterType] = useState<string>('ALL');

  if (!state) return null;
  const { incidents, metrics } = state;

  const filteredIncidents = incidents.filter((inc) => {
    if (filterType === 'ALL') return true;
    return inc.type === filterType;
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded bg-orange-950/60 border border-orange-800 text-orange-400 font-mono text-[10px] font-bold">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-400 font-mono text-[10px] font-bold">MEDIUM</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">LOW</span>;
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto bg-slate-950 select-none text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wide text-slate-100 flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-400" />
            SAFETY & OPERATIONAL INCIDENT LOGS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Real-time audit log of predicted collisions, space-time conflicts, deadlock resolutions, and hardware fault responses.
          </p>
        </div>

        {/* Action button */}
        <button
          onClick={clearIncidents}
          className="px-3.5 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700"
        >
          <Trash2 className="w-4 h-4" />
          CLEAR RESOLVED
        </button>
      </div>

      {/* Incident Metrics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[10px] text-slate-400 uppercase">Collisions Prevented</div>
          <div className="text-xl font-bold text-emerald-400">{metrics.collisions_prevented}</div>
          <div className="text-[10px] text-slate-400">100% Zero-Collision Rate</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[10px] text-slate-400 uppercase">Deadlocks Resolved</div>
          <div className="text-xl font-bold text-purple-400">{metrics.deadlocks_resolved}</div>
          <div className="text-[10px] text-slate-400">Decentralized Back-off Protocol</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[10px] text-slate-400 uppercase">Conflicts Arbitrated</div>
          <div className="text-xl font-bold text-blue-400">{metrics.conflicts_resolved_total}</div>
          <div className="text-[10px] text-slate-400">P2P Priority Arbitration</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[10px] text-slate-400 uppercase">Active Incidents</div>
          <div className="text-xl font-bold text-amber-400">
            {incidents.filter(i => i.status === 'ACTIVE').length}
          </div>
          <div className="text-[10px] text-slate-400">Under Active Resolution</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-mono">
        <Filter className="w-3.5 h-3.5 text-slate-400" />
        {[
          { label: 'ALL', value: 'ALL' },
          { label: 'Collisions', value: 'PREDICTED_COLLISION' },
          { label: 'Intersections', value: 'INTERSECTION_CONFLICT' },
          { label: 'Deadlocks', value: 'DEADLOCK' },
          { label: 'Aisle Blockages', value: 'BLOCKED_AISLE' },
          { label: 'Robot Faults', value: 'ROBOT_FAULT' },
          { label: 'Network', value: 'NETWORK_DEGRADATION' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilterType(f.value)}
            className={`px-2.5 py-1 rounded transition-colors text-[11px] font-medium whitespace-nowrap ${
              filterType === f.value
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Incidents Table */}
      <div className="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-900 border-b border-slate-800 text-[11px] uppercase text-slate-400 font-semibold">
            <tr>
              <th className="py-3 px-4">Incident ID</th>
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Severity</th>
              <th className="py-3 px-4">Affected AMRs</th>
              <th className="py-3 px-4">Detected Cause</th>
              <th className="py-3 px-4">Resolution Action</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredIncidents.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-slate-400 font-mono text-xs">
                  No incidents recorded in this category.
                </td>
              </tr>
            ) : (
              filteredIncidents.map((inc) => (
                <tr key={inc.id} className="hover:bg-slate-900/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-200">{inc.id}</td>
                  <td className="py-3 px-4 text-slate-400">T+{inc.timestamp.toFixed(1)}s</td>
                  <td className="py-3 px-4 font-semibold text-slate-300">
                    {inc.type.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4">{getSeverityBadge(inc.severity)}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      {inc.affected_robots.map((r) => (
                        <span key={r} className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-bold">
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-300 max-w-xs">{inc.detected_cause}</td>
                  <td className="py-3 px-4 text-emerald-400 max-w-sm">{inc.action_taken}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inc.status === 'ACTIVE'
                          ? 'bg-amber-950/60 border border-amber-800 text-amber-400 animate-pulse'
                          : 'bg-emerald-950/60 border border-emerald-800 text-emerald-400'
                      }`}
                    >
                      {inc.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
