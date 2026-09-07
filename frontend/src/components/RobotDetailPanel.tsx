import React from 'react';
import { Link } from 'react-router-dom';
import { useSimulation } from '../context/SimulationContext';
import { 
  Bot, Battery, Gauge, Package, Compass, 
  Wifi, ShieldAlert, Navigation, ArrowRight, 
  OctagonX, RotateCcw, Zap, PlaySquare
} from 'lucide-react';

export const RobotDetailPanel: React.FC = () => {
  const { selectedRobot, sendRobotCmd } = useSimulation();

  if (!selectedRobot) {
    return (
      <div className="w-80 bg-slate-950 border-l border-slate-800 p-4 flex flex-col items-center justify-center text-slate-400 font-mono text-xs select-none">
        <Bot className="w-8 h-8 text-slate-600 mb-2" />
        Select an AMR on the map to view telemetry
      </div>
    );
  }

  const {
    robot_id,
    status,
    battery,
    velocity,
    load_kg,
    heading_deg,
    position,
    network_state,
    risk_score,
    current_task_id,
    last_action,
    odometer_m,
    packets_tx,
    packets_rx,
    intent,
    color,
    path_nodes,
    zone_id,
    current_edge,
    transmitter_id,
    is_hardware
  } = selectedRobot;

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'MOVING':
        return <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-400 font-mono text-[10px] font-bold">ACTIVE MOVING</span>;
      case 'WAITING':
        return <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-400 font-mono text-[10px] font-bold">WAITING (YIELD)</span>;
      case 'REROUTING':
        return <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800 text-cyan-400 font-mono text-[10px] font-bold">REROUTING</span>;
      case 'CHARGING':
        return <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-800 text-purple-400 font-mono text-[10px] font-bold">RECHARGING</span>;
      case 'ERROR':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold animate-pulse">HARDWARE STALL</span>;
      case 'DEADLOCKED':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold">DEADLOCKED</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold">IDLE / STANDBY</span>;
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'CRITICAL':
        return <span className="text-rose-400 font-bold font-mono text-[11px]">CRITICAL HAZARD</span>;
      case 'MODERATE':
      case 'HIGH':
        return <span className="text-amber-400 font-semibold font-mono text-[11px]">ELEVATED</span>;
      default:
        return <span className="text-emerald-400 font-semibold font-mono text-[11px]">NOMINAL (LOW)</span>;
    }
  };

  return (
    <div className="w-84 bg-slate-950 border-l border-slate-800 flex flex-col justify-between overflow-y-auto select-none shrink-0 text-xs">
      <div className="p-4 space-y-4">
        {/* Header: Robot ID & Status */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div
              className="w-4 h-4 rounded-full border border-white/30"
              style={{ backgroundColor: color }}
            />
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-mono text-base font-bold text-slate-100">{robot_id}</h2>
                {is_hardware && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-600 text-amber-300 font-mono text-[9px] font-bold">
                    ★ PI
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-slate-400 font-mono">
                  {is_hardware ? 'Physical Edge Robot (Raspberry Pi)' : 'Autonomous Simulated AMR'}
                </span>
                <Link
                  to={`/edge?amr=${robot_id}`}
                  className="text-[9px] font-mono text-blue-400 hover:text-blue-300 underline font-semibold"
                >
                  View Edge Intel →
                </Link>
              </div>
            </div>
          </div>
          <div>{getStatusBadge(status)}</div>
        </div>

        {/* Current Activity Banner */}
        <div className="bg-slate-900/90 border border-slate-800 rounded p-2.5 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
            Operational Activity
          </div>
          <div className="text-xs text-slate-200 font-medium leading-relaxed">
            {last_action}
          </div>
        </div>

        {/* Spatial Zone & Transmitter Context Bar */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-1.5 font-mono text-[11px]">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Spatial Zone:</span>
            <span className="font-bold text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/60">
              {zone_id || 'ZONE-A'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Active Edge:</span>
            <span className="text-slate-200 font-medium truncate max-w-[150px]">
              {current_edge || 'Stationary'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Access Point:</span>
            <span className="text-cyan-300 font-medium">
              📡 {transmitter_id || 'TX-A'} (5.8 GHz)
            </span>
          </div>
        </div>

        {/* Telemetry Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* Battery */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <Battery className="w-3.5 h-3.5 text-emerald-400" />
                BATTERY
              </span>
              <span className={`font-bold ${battery < 25 ? 'text-rose-400' : 'text-slate-200'}`}>
                {battery.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  battery < 25 ? 'bg-rose-500' : battery < 50 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${battery}%` }}
              />
            </div>
          </div>

          {/* Speed */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-blue-400" />
                VELOCITY
              </span>
            </div>
            <div className="font-mono text-sm font-bold text-slate-200">
              {velocity.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">m/s</span>
            </div>
          </div>

          {/* Payload Load */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-amber-400" />
                PAYLOAD
              </span>
            </div>
            <div className="font-mono text-sm font-bold text-slate-200">
              {load_kg.toFixed(0)} <span className="text-[10px] font-normal text-slate-400">kg</span>
            </div>
          </div>

          {/* Heading */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span className="flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-purple-400" />
                HEADING
              </span>
            </div>
            <div className="font-mono text-sm font-bold text-slate-200">
              {heading_deg.toFixed(0)}° <span className="text-[10px] font-normal text-slate-400">CW</span>
            </div>
          </div>
        </div>

        {/* Position & Subsystems */}
        <div className="bg-slate-900/40 border border-slate-800/60 rounded p-2.5 space-y-1.5 font-mono text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Coordinates:</span>
            <span className="text-slate-200 font-semibold">({position.x.toFixed(1)}, {position.y.toFixed(1)})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Odometer:</span>
            <span className="text-slate-200">{odometer_m.toFixed(1)} m</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">RF Network:</span>
            <span className={network_state === 'GOOD' ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
              {network_state} ({packets_tx} Tx / {packets_rx} Rx)
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Collision Risk:</span>
            <span>{getRiskBadge(risk_score)}</span>
          </div>
        </div>

        {/* Active Task Card */}
        {current_task_id && (
          <div className="bg-blue-950/30 border border-blue-900/50 rounded p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-blue-400 font-semibold uppercase">
              <span className="flex items-center gap-1">
                <Navigation className="w-3 h-3" />
                Active Job: {current_task_id}
              </span>
            </div>
            <div className="text-xs text-slate-200 font-mono">
              Transit Route: {path_nodes.length} Waypoints
            </div>
          </div>
        )}

        {/* Space-Time Intent Schedule */}
        {intent && intent.planned_path_nodes.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
              <span>Intent Horizon (P2P Mesh)</span>
              <span className="text-emerald-400 font-semibold">RESERVED</span>
            </div>
            <div className="bg-slate-900/70 border border-slate-800/80 rounded p-2 max-h-28 overflow-y-auto space-y-1 text-[10px] font-mono">
              {intent.planned_path_nodes.map((nodeId, idx) => {
                const estTime = intent.time_reservations[nodeId];
                return (
                  <div key={`${nodeId}-${idx}`} className="flex items-center justify-between py-0.5 border-b border-slate-800/40 last:border-0">
                    <span className="text-slate-300 font-semibold">{nodeId}</span>
                    <span className="text-slate-400">{estTime !== undefined ? `ETA T+${estTime.toFixed(1)}s` : 'Transit'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Direct Operator Override Commands */}
      <div className="p-3 border-t border-slate-900 bg-slate-950/80 space-y-1.5">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
          Operator Override
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {status === 'ERROR' ? (
            <button
              onClick={() => sendRobotCmd(robot_id, 'recover')}
              className="px-2 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              RECOVER MOTOR
            </button>
          ) : (
            <button
              onClick={() => sendRobotCmd(robot_id, 'e_stop')}
              className="px-2 py-1.5 rounded bg-rose-600/80 hover:bg-rose-600 text-white font-mono text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
            >
              <OctagonX className="w-3 h-3" />
              E-STOP
            </button>
          )}

          <button
            onClick={() => sendRobotCmd(robot_id, 'send_charge')}
            className="px-2 py-1.5 rounded bg-purple-900/60 hover:bg-purple-800 text-purple-200 border border-purple-700/50 font-mono text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors"
          >
            <Zap className="w-3 h-3" />
            DISPATCH CHG
          </button>

          <button
            onClick={() => sendRobotCmd(robot_id, 'cancel_route')}
            className="col-span-2 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 font-mono text-[10px] transition-colors"
          >
            Cancel Active Route
          </button>
        </div>
      </div>
    </div>
  );
};
