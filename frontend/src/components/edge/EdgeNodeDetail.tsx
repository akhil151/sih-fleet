/**
 * Edge Node Detail Component (Polished)
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Dense, industrial operational telemetry inspector for the selected AMR edge node:
 * - Pose & Kinematics
 * - LiDAR Perception & Inflated Costmap
 * - Space-Time Reservation Lifecycle (Current, Reserved, Released, Peer Locks)
 * - P2P Mesh Communications & RF Health
 * - Autonomous Local Edge Decisions
 * - Onboard Pi Hardware Health
 */

import React from 'react';
import { useEdge } from '../../context/EdgeContext';
import {
  Compass,
  Gauge,
  Radar,
  Radio,
  Layers,
  Cpu,
  ShieldAlert,
  Wifi,
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Terminal,
  Thermometer,
  ArrowRight,
  Lock,
  Bot,
} from 'lucide-react';

export const EdgeNodeDetail: React.FC = () => {
  const { selectedNode, selectedAmrId, isPiConnected } = useEdge();

  if (!selectedNode) {
    return (
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-lg p-6 text-center text-xs font-mono text-slate-400">
        <Bot className="w-8 h-8 text-slate-600 mx-auto mb-2" />
        Select an AMR edge node from the grid above to view onboard telemetry.
      </div>
    );
  }

  const {
    robot_id,
    liveness,
    pose,
    odometer_m,
    state,
    motion_policy,
    battery_pct,
    payload,
    current_node,
    target_node,
    current_zone,
    current_task_id,
    route,
    perception,
    comms,
    reservation,
    recent_decision,
    health,
    is_local_perspective,
  } = selectedNode;

  // Temp status color
  const getTempColor = (c: number) => {
    if (c >= 70) return 'text-rose-400';
    if (c >= 55) return 'text-amber-400';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-4 font-mono text-xs select-none">
      {/* Node Header Banner */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold text-sm shadow-inner">
            {robot_id.replace('AMR-', '')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">{robot_id}</h3>
              {is_local_perspective && (
                <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-600 text-amber-300 text-[10px] font-bold">
                  ★ ACTIVE PI PERSPECTIVE
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  liveness === 'LIVE'
                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                    : liveness === 'STALE'
                    ? 'bg-amber-950/60 border-amber-700 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {liveness}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
              <span>
                Zone: <strong className="text-blue-400">{current_zone || 'ZONE-A'}</strong>
              </span>
              <span>•</span>
              <span>
                Policy: <strong className="text-slate-200">{motion_policy}</strong>
              </span>
              <span>•</span>
              <span>
                State: <strong className="text-slate-200">{state}</strong>
              </span>
              <span>•</span>
              <span>
                Battery:{' '}
                <strong className={battery_pct < 25 ? 'text-rose-400' : 'text-emerald-400'}>
                  {battery_pct.toFixed(0)}%
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Current Job & Target Node Summary */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-right">
            <div className="text-[10px] text-slate-400 font-semibold">ASSIGNED MISSION</div>
            <div className="text-xs font-bold text-blue-300 truncate max-w-[160px]">
              {current_task_id || 'IDLE / AWAITING AUCTION'}
            </div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-right">
            <div className="text-[10px] text-slate-400 font-semibold">TARGET WAYPOINT</div>
            <div className="text-xs font-bold text-emerald-300">{target_node || 'STANDBY'}</div>
          </div>
        </div>
      </div>

      {/* Grid of Subsystems (6 Dense Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {/* 1. Pose & Kinematics Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Compass className="w-3.5 h-3.5 text-blue-400" />
              Pose & Kinematics
            </span>
            <span className="text-[10px] text-slate-400">ODOM: {odometer_m.toFixed(1)} m</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-slate-950/70 border border-slate-800/60 rounded p-2">
              <span className="text-slate-400 text-[10px] block">Global Pose (X, Y)</span>
              <div className="font-bold text-slate-100 text-sm mt-0.5">
                ({pose.x.toFixed(2)}, {pose.y.toFixed(2)})
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800/60 rounded p-2">
              <span className="text-slate-400 text-[10px] block">Velocity</span>
              <div className="font-bold text-slate-100 text-sm mt-0.5">
                {pose.speed_mps.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">m/s</span>
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800/60 rounded p-2">
              <span className="text-slate-400 text-[10px] block">Orientation</span>
              <div className="font-bold text-slate-100 text-sm mt-0.5">
                {pose.heading_deg.toFixed(1)}° <span className="text-[10px] font-normal text-slate-400">CW</span>
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800/60 rounded p-2">
              <span className="text-slate-400 text-[10px] block">Current Node</span>
              <div className="font-bold text-blue-400 text-sm mt-0.5 truncate" title={current_node}>
                {current_node || 'IN TRANSIT'}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Perception & LiDAR Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Radar className="w-3.5 h-3.5 text-cyan-400" />
              Perception & LiDAR
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                perception.obstacle_detected
                  ? 'bg-rose-950/80 border-rose-700 text-rose-300 animate-pulse'
                  : 'bg-emerald-950/60 border-emerald-800 text-emerald-400'
              }`}
            >
              {perception.obstacle_detected ? 'HAZARD DETECTED' : 'CLEAR'}
            </span>
          </div>

          {perception.obstacle_detected && (
            <div className="p-2 rounded bg-rose-950/50 border border-rose-800/80 flex items-center justify-between text-[11px] text-rose-200">
              <span className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                Obstacle in Path:
              </span>
              <span className="font-bold">{perception.obstacle_distance_m.toFixed(2)} m</span>
            </div>
          )}

          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">LiDAR Sensor Spec:</span>
              <span className="text-slate-200 font-semibold">
                {perception.lidar_range_m.toFixed(1)} m range ({perception.fov_degrees}° FOV)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Nearest Clearance:</span>
              <span
                className={`font-semibold ${
                  perception.obstacle_detected ? 'text-rose-400' : 'text-slate-200'
                }`}
              >
                {perception.obstacle_distance_m < 100
                  ? `${perception.obstacle_distance_m.toFixed(2)} m`
                  : 'Nominal (>6.5m)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Costmap Status:</span>
              <span
                className={`font-bold ${
                  perception.costmap_inflated ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                {perception.costmap_inflated ? 'INFLATED (SAFETY BUFFER)' : 'NOMINAL'}
              </span>
            </div>
            <div className="pt-1">
              <span className="text-slate-400 text-[10px] block mb-1">Active Costmap Nodes:</span>
              <div className="flex flex-wrap gap-1 max-h-12 overflow-y-auto">
                {perception.active_costmap_nodes && perception.active_costmap_nodes.length > 0 ? (
                  perception.active_costmap_nodes.map((n) => (
                    <span
                      key={n}
                      className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300 text-[9px] font-bold"
                    >
                      {n}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 italic text-[10px]">No inflated clearance zones</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Space-Time Reservations Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              Space-Time Reservations
            </span>
            <span className="text-[10px] text-slate-400">
              Wait: <strong className="text-slate-200">{reservation.wait_time_sec.toFixed(1)}s</strong>
            </span>
          </div>

          <div className="space-y-2 text-[11px]">
            <div>
              <span className="text-slate-400 text-[10px] block mb-0.5">Occupied Current Node:</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700 text-emerald-300 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {reservation.current_node || current_node || 'UNASSIGNED'}
              </span>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] block mb-1">Forward Locked Path:</span>
              {reservation.reserved_nodes && reservation.reserved_nodes.length > 0 ? (
                <div className="flex items-center gap-1 overflow-x-auto py-1">
                  {reservation.reserved_nodes.map((nodeId, idx) => (
                    <React.Fragment key={`${nodeId}-${idx}`}>
                      <span className="px-1.5 py-0.5 rounded bg-purple-950/80 border border-purple-700/80 text-purple-300 text-[10px] font-bold whitespace-nowrap">
                        {nodeId}
                      </span>
                      {idx < reservation.reserved_nodes.length - 1 && (
                        <ArrowRight className="w-2.5 h-2.5 text-slate-600 shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500 italic text-[10px]">No forward reservations</span>
              )}
            </div>

            <div>
              <span className="text-slate-400 text-[10px] block mb-1">Recently Released:</span>
              {reservation.released_nodes && reservation.released_nodes.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {reservation.released_nodes.slice(-4).map((nodeId, idx) => (
                    <span
                      key={`${nodeId}-${idx}`}
                      className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 text-[9px]"
                    >
                      {nodeId}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500 italic text-[10px]">None</span>
              )}
            </div>

            <div className="flex justify-between items-center pt-1 border-t border-slate-800/60">
              <span className="text-slate-400">Hold Lock:</span>
              <span className="font-semibold text-slate-300">
                {reservation.hold_lock ? (
                  <span className="text-amber-300 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> {reservation.hold_lock}
                  </span>
                ) : (
                  'UNLOCKED'
                )}
              </span>
            </div>
          </div>
        </div>

        {/* 4. P2P Mesh Communications Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Wifi className="w-3.5 h-3.5 text-blue-400" />
              P2P Mesh Comms
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                comms.mesh_status === 'ONLINE' && !comms.network_disabled
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400'
                  : 'bg-rose-950/80 border-rose-700 text-rose-300 animate-pulse'
              }`}
            >
              {comms.network_disabled ? 'RF SEVERED' : comms.mesh_status}
            </span>
          </div>

          {comms.network_disabled && (
            <div className="p-2 rounded bg-rose-950/50 border border-rose-800/80 text-[10px] text-rose-200">
              ⚠ P2P RF mesh intentionally degraded on this node. Running in autonomous failsafe.
            </div>
          )}

          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Connected Peers:</span>
              <span className="text-slate-200 font-bold">{comms.peer_count} active units</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Signal Strength (RSSI):</span>
              <span className="text-slate-200 font-semibold">{comms.rssi_dbm.toFixed(0)} dBm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Simulated Packet Loss:</span>
              <span
                className={`font-semibold ${
                  comms.packet_loss_pct > 0 ? 'text-amber-400' : 'text-slate-200'
                }`}
              >
                {comms.packet_loss_pct.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">RF Latency:</span>
              <span className="text-slate-200 font-semibold">{comms.latency_ms.toFixed(1)} ms</span>
            </div>
          </div>
        </div>

        {/* 5. Autonomous Edge Decision Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
              Autonomous Edge Decision
            </span>
            <span className="text-[10px] text-slate-400 font-bold">
              {recent_decision ? recent_decision.category || 'P2P_ARBITRATION' : 'STANDBY'}
            </span>
          </div>

          {recent_decision ? (
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-start gap-2">
                <span className="text-slate-400 text-[10px]">Trigger:</span>
                <span className="text-amber-300 font-bold text-right truncate max-w-[170px]" title={recent_decision.trigger}>
                  {recent_decision.trigger}
                </span>
              </div>
              <div className="flex justify-between items-start gap-2">
                <span className="text-slate-400 text-[10px]">Outcome:</span>
                <span className="text-emerald-300 font-bold text-right truncate max-w-[170px]" title={recent_decision.outcome}>
                  {recent_decision.outcome}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block mb-0.5">Rationale:</span>
                <div
                  className="text-[10px] text-slate-300 bg-slate-950/80 p-2 rounded border border-slate-800/80 leading-relaxed max-h-16 overflow-y-auto"
                  title={recent_decision.rationale}
                >
                  {recent_decision.rationale || 'Autonomous arbitration resolved via space-time intent priority rules.'}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 italic text-[11px] py-4 text-center">
              Awaiting autonomous conflict resolution or priority arbitration...
            </div>
          )}
        </div>

        {/* 6. Onboard Pi Hardware Health & Cargo Card */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <span className="flex items-center gap-1.5 font-bold text-slate-300 uppercase text-[11px]">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Pi Hardware Health
            </span>
            <span className={`text-[10px] font-bold ${getTempColor(health.temp_c)}`}>
              {health.temp_c.toFixed(1)}°C
            </span>
          </div>

          <div className="space-y-2 text-[11px]">
            {/* CPU Bar */}
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>SoC CPU Usage:</span>
                <span className="font-bold text-slate-200">{health.cpu_pct.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, health.cpu_pct))}%` }}
                />
              </div>
            </div>

            {/* RAM Bar */}
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>System RAM:</span>
                <span className="font-bold text-slate-200">{health.ram_pct.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-purple-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, health.ram_pct))}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between pt-1 border-t border-slate-800/60">
              <span className="text-slate-400">Loop Latency:</span>
              <span className="text-slate-200 font-semibold">{health.loop_latency_ms.toFixed(2)} ms</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-400">Cargo Envelope:</span>
              <span className="text-blue-300 font-bold">
                Class {payload.payload_class} ({payload.envelope})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
