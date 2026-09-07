/**
 * Edge Integration Type Definitions
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Strictly mirrors the Edge Integration Layer (C:\projects\sih-gitpush\edge_integration\schemas)
 */

export type LivenessStatus = 'LIVE' | 'STALE' | 'OFFLINE';

export type EventSeverity = 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';

export type StimulationType =
  | 'TASK_OFFER'
  | 'INTERSECTION_CONFLICT'
  | 'OBSTACLE_INJECT'
  | 'OBSTACLE_CLEAR'
  | 'NETWORK_DISABLE'
  | 'NETWORK_RESTORE'
  | 'PAYLOAD_CLASS'
  | 'SELECT_AMR';

export type StimulationStatus = 'ACCEPTED' | 'FORWARDED' | 'REJECTED' | 'FAILED';

export interface Pose2D {
  x: number;
  y: number;
  heading_deg: number;
  speed_mps: number;
}

export interface PayloadInfo {
  payload_class: number; // 0 = EMPTY, 1 = STANDARD, 2 = WIDE
  label: string;
  weight_kg: number;
  envelope: string;
}

export interface PerceptionInfo {
  lidar_range_m: number;
  fov_degrees: number;
  obstacle_detected: boolean;
  obstacle_distance_m: number;
  costmap_inflated: boolean;
  active_costmap_nodes: string[];
}

export interface P2PCommsInfo {
  mesh_status: string;
  peer_count: number;
  peer_nodes: string[];
  rssi_dbm: number;
  packet_loss_pct: number;
  latency_ms: number;
  network_disabled: boolean;
  silence_by_compliance?: boolean;
}

export interface ReservationInfo {
  current_node: string;
  current_segment?: any;
  reserved_nodes: string[];
  released_nodes: string[];
  peer_reservations: Record<string, any>;
  wait_time_sec: number;
  hold_lock?: string | null;
}

export interface DecisionInfo {
  decision_id: string;
  timestamp: number;
  category: string;
  trigger: string;
  factors: Record<string, any>;
  outcome: string;
  rationale: string;
}

export interface HealthInfo {
  cpu_pct: number;
  ram_pct: number;
  temp_c: number;
  loop_latency_ms: number;
  ws_connections: number;
}

export interface NormalizedEdgeNodeState {
  robot_id: string;
  liveness: LivenessStatus;
  timestamp: number;
  last_seen_epoch: number;
  is_local_perspective: boolean;
  pose: Pose2D;
  odometer_m: number;
  state: string; // 'IDLE' | 'MOVING' | 'WAITING' | 'CHARGING' | 'FAULT' | 'REROUTING'
  motion_policy: string; // 'NORMAL' | 'STOP_AND_CREEP'
  battery_pct: number;
  payload: PayloadInfo;
  current_node: string;
  target_node: string;
  current_zone: string;
  current_task_id?: string | null;
  route: string[];
  route_coordinates: number[][];
  breadcrumbs: number[][];
  perception: PerceptionInfo;
  comms: P2PCommsInfo;
  reservation: ReservationInfo;
  recent_decision?: DecisionInfo | null;
  health: HealthInfo;
}

export interface NormalizedEdgeEvent {
  event_id: string;
  timestamp: number;
  source_amr: string;
  target_amr?: string | null;
  event_type: string;
  severity: EventSeverity;
  description: string;
  relevant_node?: string | null;
  relevant_zone?: string | null;
  relevant_task?: string | null;
  metadata: Record<string, any>;
}

export interface NormalizedP2PMessage {
  msg_id: string;
  timestamp: number;
  sender_id: string;
  receiver_id: string; // e.g., 'AMR-05' or 'BROADCAST'
  msg_type: string;
  payload: Record<string, any>;
}

export interface NormalizedReservationLifecycle {
  robot_id: string;
  current_node: string;
  current_segment?: any;
  reserved_nodes: string[];
  released_nodes: string[];
  peer_reservations: Record<string, any>;
  wait_time_sec: number;
  hold_lock?: string | null;
  timestamp: number;
}

export interface StimulationRequest {
  request_id?: string;
  stimulation_type: StimulationType;
  target_amr: string;
  parameters?: Record<string, any>;
  timestamp?: number;
}

export interface StimulationResponse {
  request_id: string;
  status: StimulationStatus;
  target_amr: string;
  message: string;
  pi_response?: Record<string, any> | null;
  timestamp: number;
}

export interface BridgeStatus {
  bridge_status: string; // 'ONLINE' | 'DISCONNECTED'
  is_connected_to_pi: boolean;
  active_local_amr_id: string;
  total_monitored_nodes: number;
  live_nodes_count: number;
  stale_nodes_count: number;
  offline_nodes_count: number;
  last_successful_sync: number;
  subscriber_clients_count: number;
  total_events_captured: number;
  total_p2p_messages_captured: number;
  health: HealthInfo;
}

export interface BridgeInitialStateFrame {
  type: 'INITIAL_STATE';
  active_local_amr_id: string;
  is_connected: boolean;
  nodes: Record<string, NormalizedEdgeNodeState>;
  recent_events: NormalizedEdgeEvent[];
  recent_p2p: NormalizedP2PMessage[];
  health: HealthInfo;
}

export interface BridgeTickFrame {
  type: 'NORMALIZED_TICK';
  timestamp: number;
  active_local_amr_id: string;
  is_connected: boolean;
  nodes: Record<string, NormalizedEdgeNodeState>;
  recent_events: NormalizedEdgeEvent[];
  recent_p2p: NormalizedP2PMessage[];
  health: HealthInfo;
}

export type BridgeWebSocketFrame = BridgeInitialStateFrame | BridgeTickFrame;
