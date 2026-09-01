import React from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  Radio, AlertTriangle, ShieldCheck, CornerDownRight, 
  RefreshCw, CheckCircle2, Award, Zap
} from 'lucide-react';

export const FleetIntelligenceStream: React.FC = () => {
  const { state } = useSimulation();

  if (!state) return null;
  const { recent_events } = state;

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'OVERLAP_DETECTED':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'PRIORITY_GRANTED':
        return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'YIELD_DECELERATE':
        return <CornerDownRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'REROUTE_COMPUTED':
        return <RefreshCw className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      case 'DEADLOCK_RESOLVED':
        return <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
      case 'TASK_AUCTION_WON':
        return <Award className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
      case 'ZONE_TRANSITION':
        return <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      default:
        return <Radio className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
  };

  const getBadgeStyle = (type: string) => {
    switch (type) {
      case 'OVERLAP_DETECTED':
        return 'bg-amber-950/40 text-amber-300 border-amber-800/60';
      case 'PRIORITY_GRANTED':
        return 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60';
      case 'YIELD_DECELERATE':
        return 'bg-amber-950/40 text-amber-300 border-amber-800/60';
      case 'REROUTE_COMPUTED':
        return 'bg-cyan-950/40 text-cyan-300 border-cyan-800/60';
      case 'DEADLOCK_RESOLVED':
        return 'bg-purple-950/40 text-purple-300 border-purple-800/60';
      case 'TASK_AUCTION_WON':
        return 'bg-blue-950/40 text-blue-300 border-blue-800/60';
      case 'ZONE_TRANSITION':
        return 'bg-cyan-950/40 text-cyan-300 border-cyan-800/60';
      default:
        return 'bg-slate-900 text-slate-400 border-slate-800';
    }
  };

  return (
    <div className="h-44 bg-slate-950 border-t border-slate-800/80 flex flex-col select-none shrink-0">
      {/* Stream Header */}
      <div className="px-4 py-2 border-b border-slate-800/60 flex items-center justify-between bg-slate-900/40">
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Fleet Intelligence & P2P Coordination Stream
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
          <span>Decentralized Mesh Protocol</span>
          <span>•</span>
          <span className="text-emerald-400 font-semibold">{recent_events.length} Events Logged</span>
        </div>
      </div>

      {/* Stream List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-xs">
        {recent_events.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-[11px]">
            Awaiting decentralized coordination events...
          </div>
        ) : (
          recent_events.map((evt) => (
            <div
              key={evt.id}
              className="px-2.5 py-1.5 rounded bg-slate-900/50 hover:bg-slate-900 border border-slate-800/60 transition-colors space-y-1"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  {getEventIcon(evt.event_type)}
                  <span className="text-[10px] text-slate-400 shrink-0">
                    T+{evt.timestamp.toFixed(1)}s
                  </span>
                  <span className="text-[11px] font-bold text-slate-200 shrink-0">
                    {evt.robot_id}
                  </span>
                  {evt.peer_robot_id && (
                    <span className="text-[10px] text-slate-400 shrink-0">
                      ↔ {evt.peer_robot_id}
                    </span>
                  )}
                  {evt.zone_id && (
                    <span className="text-[9px] px-1 rounded bg-blue-950/60 border border-blue-800/60 text-blue-300 font-bold shrink-0">
                      {evt.zone_id}
                    </span>
                  )}
                  <span className="text-slate-300 truncate text-[11px]">
                    {evt.message}
                  </span>
                </div>

                <div className="shrink-0 ml-2">
                  <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${getBadgeStyle(evt.event_type)}`}>
                    {evt.event_type.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {/* Render Structured Auction Bids if available */}
              {evt.candidate_bids && evt.candidate_bids.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pl-6 pt-0.5">
                  <span className="text-[9px] text-slate-400 uppercase">Fleet Bids:</span>
                  {evt.candidate_bids.map((b) => (
                    <span
                      key={b.robot_id}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                        b.is_winner
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600 font-bold'
                          : 'bg-slate-950 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {b.robot_id}: {b.bid_score.toFixed(1)}{b.is_winner ? ' (WINNER)' : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
