/**
 * Edge Stimulation Console Component (Polished)
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Dedicated control deck for dispatching validated scenario stimulations
 * directly to the Raspberry Pi onboard computer simulation via POST /api/bridge/stimulate.
 * Zero duplicate simulation in browser: real edge state produced by Pi simulation.
 */

import React, { useState } from 'react';
import { useEdge } from '../../context/EdgeContext';
import {
  Zap,
  Split,
  AlertTriangle,
  Wifi,
  Package,
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Bot,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import type { StimulationType, StimulationStatus, StimulationResponse } from '../../types/edge';

export const EdgeStimulationPanel: React.FC = () => {
  const { selectedAmrId, sendStimulation, isPiConnected, bridgeStatus } = useEdge();

  const [activeStimType, setActiveStimType] = useState<StimulationType>('OBSTACLE_INJECT');
  const [targetAmr, setTargetAmr] = useState<string>(selectedAmrId);
  const [isPending, setIsPending] = useState<boolean>(false);
  const [lastResponse, setLastResponse] = useState<StimulationResponse | null>(null);

  // Form State
  // 1. Task Offer
  const [taskPickup, setTaskPickup] = useState('PK-B1');
  const [taskDrop, setTaskDrop] = useState('DROP-B4');
  const [taskWeight, setTaskWeight] = useState(250);
  const [taskUrgency, setTaskUrgency] = useState('NORMAL');
  const [taskPayloadClass, setTaskPayloadClass] = useState<number>(1);

  // 2. Intersection Conflict
  const [intersectionNode, setIntersectionNode] = useState('N3-12');
  const [peerAmr, setPeerAmr] = useState('AMR-05');
  const [localUrgency, setLocalUrgency] = useState('NORMAL');
  const [peerUrgency, setPeerUrgency] = useState('NORMAL');

  // 3. Obstacle Inject
  const [obsId, setObsId] = useState('OBS-01');
  const [obsX, setObsX] = useState(37.0);
  const [obsY, setObsY] = useState(14.0);

  // 4. Payload Class
  const [selectedPayloadClass, setSelectedPayloadClass] = useState<number>(1);

  // Keep targetAmr in sync with selectedAmrId if changed in parent grid
  React.useEffect(() => {
    if (selectedAmrId) {
      setTargetAmr(selectedAmrId);
      if (peerAmr === selectedAmrId) {
        setPeerAmr(selectedAmrId === 'AMR-01' ? 'AMR-02' : 'AMR-01');
      }
    }
  }, [selectedAmrId]);

  const isDestructive =
    activeStimType === 'OBSTACLE_INJECT' || activeStimType === 'NETWORK_DISABLE';

  const handleStimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setLastResponse(null);

    let params: Record<string, any> = {};

    switch (activeStimType) {
      case 'TASK_OFFER':
        params = {
          task_id: `TASK-OFFER-${Date.now() % 10000}`,
          source_amr: targetAmr === 'AMR-02' ? 'AMR-03' : 'AMR-02',
          pickup_node: taskPickup,
          drop_node: taskDrop,
          payload_desc: 'Automated Fleet Tote',
          payload_weight_kg: Number(taskWeight),
          urgency: taskUrgency,
          payload_class: Number(taskPayloadClass),
        };
        break;

      case 'INTERSECTION_CONFLICT':
        params = {
          intersection: intersectionNode,
          peer_id: peerAmr,
          local_urgency: localUrgency,
          peer_urgency: peerUrgency,
        };
        break;

      case 'OBSTACLE_INJECT':
        params = {
          obs_id: obsId,
          x: Number(obsX),
          y: Number(obsY),
          corridor: ['N-A2', 'N3-12'],
        };
        break;

      case 'OBSTACLE_CLEAR':
        params = { obs_id: obsId };
        break;

      case 'NETWORK_DISABLE':
      case 'NETWORK_RESTORE':
        params = {};
        break;

      case 'PAYLOAD_CLASS':
        params = { payload_class: Number(selectedPayloadClass) };
        break;

      case 'SELECT_AMR':
        params = {};
        break;
    }

    try {
      const res = await sendStimulation({
        stimulation_type: activeStimType,
        target_amr: targetAmr,
        parameters: params,
      });
      setLastResponse(res);
    } catch (err: any) {
      setLastResponse({
        request_id: 'STIM-ERR',
        status: 'FAILED',
        target_amr: targetAmr,
        message: err.message || 'Failed to dispatch stimulation to Edge Bridge',
        timestamp: Date.now() / 1000,
      });
    } finally {
      setIsPending(false);
    }
  };

  const getStatusBadge = (status: StimulationStatus) => {
    switch (status) {
      case 'FORWARDED':
      case 'ACCEPTED':
        return (
          <span className="px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-600 text-emerald-300 font-bold text-xs flex items-center gap-1.5 shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            {status}
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2.5 py-1 rounded bg-amber-950/90 border border-amber-600 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-sm">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            REJECTED
          </span>
        );
      case 'FAILED':
      default:
        return (
          <span className="px-2.5 py-1 rounded bg-rose-950/90 border border-rose-600 text-rose-300 font-bold text-xs flex items-center gap-1.5 shadow-sm">
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
            FAILED
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-4 font-mono text-xs select-none space-y-4 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
              ⚡
            </div>
            <h3 className="font-bold text-slate-100 uppercase tracking-wider text-xs">
              PI EDGE STIMULATION & ONBOARD FAULT MATRIX
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
            Triggers real-time operational events on the Raspberry Pi edge simulation.
            Consequences stream back via <code className="text-blue-300">/ws/bridge</code>.
          </p>
        </div>

        {/* Target Node Selection */}
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-1.5">
          <span className="text-slate-400 text-[11px]">Stimulate Target:</span>
          <select
            value={targetAmr}
            onChange={(e) => setTargetAmr(e.target.value)}
            className="bg-transparent border-0 outline-none text-blue-400 font-bold cursor-pointer text-xs"
          >
            {['AMR-01', 'AMR-02', 'AMR-03', 'AMR-04', 'AMR-05', 'AMR-06', 'AMR-07', 'AMR-08'].map(
              (id) => (
                <option key={id} value={id} className="bg-slate-900 text-slate-100">
                  {id}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Action Selector Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 text-[10px]">
        {[
          { type: 'OBSTACLE_INJECT', label: 'Inject Obstacle', icon: AlertTriangle, danger: true },
          { type: 'OBSTACLE_CLEAR', label: 'Clear Obstacle', icon: CheckCircle2 },
          { type: 'INTERSECTION_CONFLICT', label: 'Intersection', icon: Split },
          { type: 'TASK_OFFER', label: 'Task Offer', icon: Package },
          { type: 'NETWORK_DISABLE', label: 'Cut Mesh RF', icon: Wifi, danger: true },
          { type: 'NETWORK_RESTORE', label: 'Restore RF', icon: Wifi },
          { type: 'PAYLOAD_CLASS', label: 'Footprint Class', icon: Layers },
          { type: 'SELECT_AMR', label: 'Focus Perspective', icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeStimType === item.type;
          return (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                setActiveStimType(item.type as StimulationType);
                setLastResponse(null);
              }}
              className={`p-2 rounded border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                isActive
                  ? item.danger
                    ? 'bg-rose-950/60 border-rose-500 text-rose-200 font-bold shadow-sm'
                    : 'bg-blue-600/25 border-blue-500 text-blue-300 font-bold shadow-sm'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  isActive ? (item.danger ? 'text-rose-400' : 'text-blue-400') : 'text-slate-500'
                }`}
              />
              <span className="truncate w-full">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Safety / Hazard Warning Ribbon for Destructive Actions */}
      {isDestructive && (
        <div className="p-2.5 rounded bg-amber-950/40 border border-amber-800/80 flex items-center gap-2 text-[11px] text-amber-200">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Simulated Fault Notice:</strong> This action triggers dynamic costmap inflation
            or RF loss on <strong className="text-amber-300">{targetAmr}</strong>'s onboard edge computer.
          </span>
        </div>
      )}

      {/* Dynamic Form per Stimulation Type */}
      <form onSubmit={handleStimulate} className="bg-slate-950/80 border border-slate-800 rounded p-3.5 space-y-3">
        {/* 1. OBSTACLE_INJECT */}
        {activeStimType === 'OBSTACLE_INJECT' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Obstacle ID</label>
              <input
                type="text"
                value={obsId}
                onChange={(e) => setObsId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">X Coordinate (m)</label>
              <input
                type="number"
                step="0.5"
                value={obsX}
                onChange={(e) => setObsX(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Y Coordinate (m)</label>
              <input
                type="number"
                step="0.5"
                value={obsY}
                onChange={(e) => setObsY(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
          </div>
        )}

        {/* 2. OBSTACLE_CLEAR */}
        {activeStimType === 'OBSTACLE_CLEAR' && (
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Obstacle ID to Remove</label>
            <input
              type="text"
              value={obsId}
              onChange={(e) => setObsId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 sm:w-72"
            />
          </div>
        )}

        {/* 3. INTERSECTION_CONFLICT */}
        {activeStimType === 'INTERSECTION_CONFLICT' && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Intersection Node</label>
              <input
                type="text"
                value={intersectionNode}
                onChange={(e) => setIntersectionNode(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Converging Peer AMR</label>
              <select
                value={peerAmr}
                onChange={(e) => setPeerAmr(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 cursor-pointer"
              >
                {['AMR-01', 'AMR-02', 'AMR-03', 'AMR-04', 'AMR-05', 'AMR-06', 'AMR-07', 'AMR-08']
                  .filter((id) => id !== targetAmr)
                  .map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">{targetAmr} Urgency</label>
              <select
                value={localUrgency}
                onChange={(e) => setLocalUrgency(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 cursor-pointer"
              >
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">{peerAmr} Urgency</label>
              <select
                value={peerUrgency}
                onChange={(e) => setPeerUrgency(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 cursor-pointer"
              >
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>
        )}

        {/* 4. TASK_OFFER */}
        {activeStimType === 'TASK_OFFER' && (
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Pickup Node</label>
              <input
                type="text"
                value={taskPickup}
                onChange={(e) => setTaskPickup(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Drop Node</label>
              <input
                type="text"
                value={taskDrop}
                onChange={(e) => setTaskDrop(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Payload Weight (kg)</label>
              <input
                type="number"
                value={taskWeight}
                onChange={(e) => setTaskWeight(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Urgency</label>
              <select
                value={taskUrgency}
                onChange={(e) => setTaskUrgency(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              >
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Envelope Class</label>
              <select
                value={taskPayloadClass}
                onChange={(e) => setTaskPayloadClass(parseInt(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
              >
                <option value={0}>Class 0 (Empty)</option>
                <option value={1}>Class 1 (Standard)</option>
                <option value={2}>Class 2 (Wide)</option>
              </select>
            </div>
          </div>
        )}

        {/* 5. NETWORK_DISABLE / NETWORK_RESTORE */}
        {(activeStimType === 'NETWORK_DISABLE' || activeStimType === 'NETWORK_RESTORE') && (
          <div className="text-[11px] text-slate-300 font-sans p-2 leading-relaxed">
            {activeStimType === 'NETWORK_DISABLE'
              ? `Simulates complete P2P RF mesh failure on ${targetAmr}. Peer robots will observe heartbeat loss and engage conservative yield rules.`
              : `Restores 5.8 GHz RF mesh connectivity on ${targetAmr}. Heartbeats and space-time reservation broadcasts will resume immediately.`}
          </div>
        )}

        {/* 6. PAYLOAD_CLASS */}
        {activeStimType === 'PAYLOAD_CLASS' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { val: 0, label: 'Class 0: Empty Tote', desc: 'Minimal footprint clearance (1.0m radius)' },
              { val: 1, label: 'Class 1: Standard Cargo', desc: 'Standard warehouse clearance (1.5m radius)' },
              { val: 2, label: 'Class 2: Wide Cargo', desc: 'Expanded safety clearance buffer (2.2m radius)' },
            ].map((c) => (
              <button
                key={c.val}
                type="button"
                onClick={() => setSelectedPayloadClass(c.val)}
                className={`p-2.5 rounded border text-left transition-all ${
                  selectedPayloadClass === c.val
                    ? 'bg-blue-600/25 border-blue-500 text-blue-200 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-bold">{c.label}</div>
                <div className="text-[10px] text-slate-400 mt-1 font-sans">{c.desc}</div>
              </button>
            ))}
          </div>
        )}

        {/* 7. SELECT_AMR */}
        {activeStimType === 'SELECT_AMR' && (
          <div className="text-[11px] text-slate-300 font-sans p-2">
            Switches the active onboard simulation perspective on the Pi Edge computer to{' '}
            <strong className="text-amber-300">{targetAmr}</strong>.
          </div>
        )}

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2.5 border-t border-slate-800/80">
          <div className="text-[11px] text-slate-400">
            Target Node: <strong className="text-slate-200">{targetAmr}</strong> • Stimulation:{' '}
            <strong className="text-amber-300">{activeStimType}</strong>
          </div>

          <button
            type="submit"
            disabled={isPending || bridgeStatus !== 'ONLINE'}
            className={`px-4 py-2 rounded font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              bridgeStatus !== 'ONLINE'
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : isPending
                ? 'bg-amber-600 text-white cursor-wait'
                : isDestructive
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-950/50'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-950/50'
            }`}
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Forwarding to Pi Edge...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                Dispatch Stimulation Command
              </>
            )}
          </button>
        </div>
      </form>

      {/* Real-time Response Feedback Banner */}
      {lastResponse && (
        <div
          className={`p-3.5 rounded-lg border flex items-start justify-between gap-3 transition-all ${
            lastResponse.status === 'FORWARDED' || lastResponse.status === 'ACCEPTED'
              ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
              : lastResponse.status === 'REJECTED'
              ? 'bg-amber-950/40 border-amber-800/80 text-amber-200'
              : 'bg-rose-950/40 border-rose-800/80 text-rose-200'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-mono">[{lastResponse.request_id}]</span>
              <span className="font-bold text-xs">{lastResponse.message}</span>
            </div>
            <div className="text-[11px] opacity-80 font-sans">
              Target AMR: <strong>{lastResponse.target_amr}</strong> • Outcome:{' '}
              <strong>{lastResponse.status}</strong> • State consequence produced directly by the Pi Edge simulation.
            </div>
          </div>
          <div>{getStatusBadge(lastResponse.status)}</div>
        </div>
      )}
    </div>
  );
};
