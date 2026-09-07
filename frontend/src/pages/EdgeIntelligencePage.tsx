/**
 * Edge Intelligence Page
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Dedicated console for monitoring individual Raspberry Pi AMR edge computers,
 * LiDAR perception, space-time reservation lifecycles, and dispatching controlled
 * Pi stimulations via the Phase 2 Edge Integration Layer.
 */

import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useEdge } from '../context/EdgeContext';
import { EdgeNodeGrid } from '../components/edge/EdgeNodeGrid';
import { EdgeNodeDetail } from '../components/edge/EdgeNodeDetail';
import { EdgeP2PFeed } from '../components/edge/EdgeP2PFeed';
import { EdgeEventsFeed } from '../components/edge/EdgeEventsFeed';
import { EdgeStimulationPanel } from '../components/edge/EdgeStimulationPanel';
import {
  Cpu,
  Radio,
  Wifi,
  AlertTriangle,
  RefreshCw,
  Server,
  Activity,
  Layers,
  ShieldCheck,
} from 'lucide-react';

export const EdgeIntelligencePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    bridgeStatus,
    isPiConnected,
    activeLocalAmrId,
    selectedAmrId,
    setSelectedAmrId,
    refreshState,
    nodes,
    health,
  } = useEdge();

  // Read ?amr=AMR-XX query parameter if present
  useEffect(() => {
    const amrQuery = searchParams.get('amr');
    if (amrQuery && nodes[amrQuery] && amrQuery !== selectedAmrId) {
      setSelectedAmrId(amrQuery);
    }
  }, [searchParams, nodes, selectedAmrId, setSelectedAmrId]);

  // When selected AMR changes, keep URL query in sync
  const handleSelectAmr = (id: string) => {
    setSelectedAmrId(id);
    setSearchParams({ amr: id });
  };

  const liveCount = Object.values(nodes).filter((n) => n.liveness === 'LIVE').length;
  const staleCount = Object.values(nodes).filter((n) => n.liveness === 'STALE').length;
  const offlineCount = Object.values(nodes).filter((n) => n.liveness === 'OFFLINE').length;

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto bg-slate-950 select-none text-slate-100">
      {/* Top Header & System Indicators */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-6 h-6 text-blue-400" />
            <h1 className="text-xl font-bold font-mono tracking-wide text-slate-100">
              PI EDGE INTELLIGENCE CONSOLE
            </h1>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Onboard edge-computing telemetry, LiDAR perception, space-time reservations, and Pi stimulation bridge.
          </p>
        </div>

        {/* Integration Status Badges */}
        <div className="flex items-center gap-3">
          {/* Bridge Service Status */}
          <div className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-right font-mono">
            <div className="text-[10px] text-slate-400 uppercase">Bridge (Port 8080)</div>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  bridgeStatus === 'ONLINE'
                    ? 'bg-emerald-400 animate-pulse'
                    : bridgeStatus === 'CONNECTING'
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
                }`}
              />
              <span
                className={`text-xs font-bold ${
                  bridgeStatus === 'ONLINE'
                    ? 'text-emerald-400'
                    : bridgeStatus === 'CONNECTING'
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {bridgeStatus}
              </span>
            </div>
          </div>

          {/* Pi Edge Simulation Status */}
          <div className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-right font-mono">
            <div className="text-[10px] text-slate-400 uppercase">Pi Edge Sim</div>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPiConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                }`}
              />
              <span
                className={`text-xs font-bold ${
                  isPiConnected ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {isPiConnected ? 'LINKED' : 'OFFLINE'}
              </span>
            </div>
          </div>

          {/* Manual Refresh Button */}
          <button
            onClick={() => refreshState()}
            className="p-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
            title="Force REST Sync"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Disconnection / Degraded Notice (Failure Isolation UX) */}
      {bridgeStatus !== 'ONLINE' && (
        <div className="bg-amber-950/40 border border-amber-800/80 rounded-lg p-3.5 flex items-center justify-between font-mono text-xs text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold">Edge Integration Service Disconnected (Port 8080).</span>
              <span className="text-amber-300/80 ml-2 font-sans text-[11px]">
                Showing last cached edge telemetry. Global fleet simulation and software web remain 100% operational.
              </span>
            </div>
          </div>
          <button
            onClick={() => refreshState()}
            className="px-3 py-1 rounded bg-amber-900/60 hover:bg-amber-800 text-amber-100 border border-amber-700/60 text-[11px] font-bold"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Roster KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3">
          <div className="text-[10px] text-slate-400 uppercase">Live Edge Nodes</div>
          <div className="text-lg font-bold text-emerald-400 mt-0.5">{liveCount} / 8</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3">
          <div className="text-[10px] text-slate-400 uppercase">Stale Nodes (&gt;1.5s)</div>
          <div className="text-lg font-bold text-amber-400 mt-0.5">{staleCount}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3">
          <div className="text-[10px] text-slate-400 uppercase">Offline Nodes</div>
          <div className="text-lg font-bold text-slate-400 mt-0.5">{offlineCount}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3">
          <div className="text-[10px] text-slate-400 uppercase">Pi Host Temp / CPU</div>
          <div className="text-lg font-bold text-blue-400 mt-0.5">
            {health ? `${health.temp_c.toFixed(1)}°C • ${health.cpu_pct.toFixed(0)}%` : 'N/A'}
          </div>
        </div>
      </div>

      {/* 1. All 8 AMR Edge Nodes Grid */}
      <EdgeNodeGrid />

      {/* 2. Selected AMR Subsystem Telemetry Deep-Dive */}
      <EdgeNodeDetail />

      {/* 3. Live Decentralized P2P Message Stream & Edge Events Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EdgeP2PFeed />
        <EdgeEventsFeed />
      </div>

      {/* 4. Controlled Pi Stimulation Console */}
      <EdgeStimulationPanel />
    </div>
  );
};
