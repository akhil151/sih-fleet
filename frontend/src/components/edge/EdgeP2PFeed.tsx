/**
 * Edge P2P Message Feed Component
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Streams live decentralized P2P communication packets observed across the mesh.
 */

import React from 'react';
import { useEdge } from '../../context/EdgeContext';
import { Radio, ArrowRight, ShieldCheck, CornerDownRight, Award, Zap } from 'lucide-react';
import type { NormalizedP2PMessage } from '../../types/edge';

export const EdgeP2PFeed: React.FC = () => {
  const { p2pMessages } = useEdge();

  const getMsgBadgeStyle = (msgType: string) => {
    switch (msgType) {
      case 'INTENT_BROADCAST':
      case 'INTENT_UPDATE':
        return 'bg-blue-950/60 text-blue-300 border-blue-800/60';
      case 'TASK_OFFER':
      case 'TASK_BID':
      case 'TASK_ACCEPT':
        return 'bg-amber-950/60 text-amber-300 border-amber-800/60';
      case 'CONFLICT_RESOLVE':
        return 'bg-purple-950/60 text-purple-300 border-purple-800/60';
      case 'RESERVATION_RELEASE':
        return 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60';
      default:
        return 'bg-slate-900 text-slate-300 border-slate-800';
    }
  };

  const formatPayload = (payload: Record<string, any>) => {
    if (!payload || Object.keys(payload).length === 0) return null;
    const items = Object.entries(payload).slice(0, 4);
    return items.map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' • ');
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg flex flex-col h-72 font-mono text-xs select-none">
      {/* Header */}
      <div className="p-3 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-blue-400 animate-pulse" />
          <span className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">
            Observed P2P Mesh Packets
          </span>
        </div>
        <span className="text-[10px] text-slate-400">
          {p2pMessages.length} packets logged
        </span>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {p2pMessages.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-[11px] italic">
            Awaiting decentralized P2P packet exchange...
          </div>
        ) : (
          p2pMessages.map((msg) => {
            const payloadSummary = formatPayload(msg.payload);
            return (
              <div
                key={msg.msg_id}
                className="bg-slate-950/70 border border-slate-800/60 rounded p-2 hover:bg-slate-900/80 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">
                      T+{msg.timestamp ? (msg.timestamp % 10000).toFixed(1) : '0.0'}s
                    </span>
                    <span className="font-bold text-slate-200">{msg.sender_id}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                    <span
                      className={`font-semibold ${
                        msg.receiver_id === 'BROADCAST' ? 'text-cyan-400' : 'text-slate-300'
                      }`}
                    >
                      {msg.receiver_id}
                    </span>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${getMsgBadgeStyle(
                      msg.msg_type
                    )}`}
                  >
                    {msg.msg_type}
                  </span>
                </div>

                {payloadSummary && (
                  <div className="text-[10px] text-slate-400 truncate bg-slate-900/50 px-1.5 py-0.5 rounded">
                    {payloadSummary}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
