/**
 * Edge Node Grid Component
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Displays all 8 AMR edge nodes (AMR-01 .. AMR-08) with real-time onboard liveness,
 * motion state, battery, and perception summary.
 */

import React from 'react';
import { useEdge } from '../../context/EdgeContext';
import { Bot, Battery, Gauge, Wifi, ShieldAlert, Package, Radio } from 'lucide-react';
import type { NormalizedEdgeNodeState, LivenessStatus } from '../../types/edge';

const AMR_COLORS: Record<string, string> = {
  'AMR-01': '#3b82f6',
  'AMR-02': '#10b981',
  'AMR-03': '#f59e0b',
  'AMR-04': '#8b5cf6',
  'AMR-05': '#ec4899',
  'AMR-06': '#06b6d4',
  'AMR-07': '#14b8a6',
  'AMR-08': '#f97316',
};

export const EdgeNodeGrid: React.FC = () => {
  const { nodes, selectedAmrId, setSelectedAmrId, activeLocalAmrId } = useEdge();

  const amrIds = [
    'AMR-01', 'AMR-02', 'AMR-03', 'AMR-04',
    'AMR-05', 'AMR-06', 'AMR-07', 'AMR-08'
  ];

  const getLivenessBadge = (liveness: LivenessStatus) => {
    switch (liveness) {
      case 'LIVE':
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/80 text-emerald-400 font-mono text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            LIVE
          </span>
        );
      case 'STALE':
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/70 border border-amber-700/80 text-amber-400 font-mono text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            STALE
          </span>
        );
      case 'OFFLINE':
      default:
        return (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[10px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            OFFLINE
          </span>
        );
    }
  };

  const getStateBadge = (st: string) => {
    switch (st) {
      case 'MOVING':
        return <span className="text-emerald-400 font-bold">MOVING</span>;
      case 'WAITING':
        return <span className="text-amber-400 font-bold">WAITING</span>;
      case 'REROUTING':
        return <span className="text-cyan-400 font-bold">REROUTE</span>;
      case 'FAULT':
        return <span className="text-rose-400 font-bold animate-pulse">FAULT</span>;
      case 'CHARGING':
        return <span className="text-purple-400 font-bold">CHARGING</span>;
      default:
        return <span className="text-slate-400 font-semibold">IDLE</span>;
    }
  };

  return (
    <div className="space-y-3 select-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-blue-400" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
            AMR Edge Nodes (8 Units)
          </h2>
        </div>
        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
          <span>Active Pi Perspective:</span>
          <span className="font-bold text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded">
            ★ {activeLocalAmrId}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {amrIds.map((id) => {
          const node: NormalizedEdgeNodeState | undefined = nodes[id];
          const isSelected = selectedAmrId === id;
          const isLocal = activeLocalAmrId === id || node?.is_local_perspective;
          const color = AMR_COLORS[id] || '#3b82f6';

          if (!node) return null;

          return (
            <div
              key={id}
              onClick={() => setSelectedAmrId(id)}
              className={`cursor-pointer rounded-lg p-3 transition-all border text-xs font-mono relative overflow-hidden ${
                isSelected
                  ? 'bg-slate-900/90 border-blue-500/80 shadow-lg shadow-blue-950/50 ring-1 ring-blue-500/40'
                  : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              {/* Header: ID + Badges */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full border border-white/20"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-bold text-slate-100 text-sm">{id}</span>
                  {isLocal && (
                    <span
                      title="Direct local hardware simulation perspective"
                      className="px-1 py-0.2 rounded bg-amber-950/80 border border-amber-600/70 text-amber-300 font-mono text-[9px] font-bold"
                    >
                      ★ PI
                    </span>
                  )}
                </div>
                <div>{getLivenessBadge(node.liveness)}</div>
              </div>

              {/* Status & Zone */}
              <div className="py-2 space-y-1.5 text-[11px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Operating State:</span>
                  <div>{getStateBadge(node.state)}</div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Node / Zone:</span>
                  <span className="text-slate-200 font-semibold truncate max-w-[120px]">
                    {node.current_node || `(${node.pose.x.toFixed(1)}, ${node.pose.y.toFixed(1)})`}{' '}
                    <span className="text-blue-400 font-normal">[{node.current_zone || 'ZONE-A'}]</span>
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Speed:</span>
                  <span className="text-slate-200">{node.pose.speed_mps.toFixed(2)} m/s</span>
                </div>
              </div>

              {/* Battery Bar */}
              <div className="pt-1 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Battery className="w-3 h-3 text-emerald-400" />
                    Battery
                  </span>
                  <span
                    className={`font-bold ${
                      node.battery_pct < 25 ? 'text-rose-400' : 'text-slate-200'
                    }`}
                  >
                    {node.battery_pct.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      node.battery_pct < 25
                        ? 'bg-rose-500'
                        : node.battery_pct < 50
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, node.battery_pct))}%` }}
                  />
                </div>
              </div>

              {/* Footer tags */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300 text-[9px]">
                    Class {node.payload.payload_class}
                  </span>
                  <span className={`px-1 py-0.5 rounded text-[9px] font-mono ${node.motion_policy === 'STOP_AND_CREEP' ? 'bg-amber-950/80 border border-amber-800 text-amber-300 font-bold' : 'text-slate-400'}`}>
                    {node.motion_policy}
                  </span>
                </div>
                <span className="flex items-center gap-1 text-slate-400">
                  <Wifi className="w-3 h-3 text-blue-400" />
                  {node.comms.mesh_status === 'ONLINE' ? `${node.comms.peer_count} peers` : 'CUT'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
