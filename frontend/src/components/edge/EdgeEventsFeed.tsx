/**
 * Edge Events Feed Component
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Displays normalized edge events and local onboard occurrences.
 */

import React from 'react';
import { useEdge } from '../../context/EdgeContext';
import { Activity, AlertTriangle, ShieldCheck, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { NormalizedEdgeEvent, EventSeverity } from '../../types/edge';

export const EdgeEventsFeed: React.FC = () => {
  const { events } = useEdge();

  const getSeverityBadge = (sev: EventSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-950/80 border-rose-700 text-rose-300 font-bold animate-pulse';
      case 'ERROR':
        return 'bg-rose-950/60 border-rose-800 text-rose-400 font-bold';
      case 'WARN':
        return 'bg-amber-950/60 border-amber-800 text-amber-400 font-bold';
      case 'INFO':
      default:
        return 'bg-blue-950/60 border-blue-800 text-blue-300';
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg flex flex-col h-72 font-mono text-xs select-none">
      {/* Header */}
      <div className="p-3 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">
            Normalized Edge Events
          </span>
        </div>
        <span className="text-[10px] text-slate-400">{events.length} events logged</span>
      </div>

      {/* Events List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {events.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-[11px] italic">
            Awaiting normalized edge telemetry events...
          </div>
        ) : (
          events.map((evt) => (
            <div
              key={evt.event_id}
              className="bg-slate-950/70 border border-slate-800/60 rounded p-2 hover:bg-slate-900/80 transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-slate-400">
                    T+{evt.timestamp ? (evt.timestamp % 10000).toFixed(1) : '0.0'}s
                  </span>
                  <span className="font-bold text-slate-200">{evt.source_amr}</span>
                  {evt.target_amr && (
                    <span className="text-slate-400">→ {evt.target_amr}</span>
                  )}
                  {evt.relevant_node && (
                    <span className="text-blue-400 font-semibold">@{evt.relevant_node}</span>
                  )}
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded border text-[9px] uppercase ${getSeverityBadge(
                    evt.severity
                  )}`}
                >
                  {evt.event_type || evt.severity}
                </span>
              </div>

              <div className="text-[11px] text-slate-300 leading-snug">
                {evt.description}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
