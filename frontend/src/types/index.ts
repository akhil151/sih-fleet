export type RobotStatus = 'IDLE' | 'MOVING' | 'WAITING' | 'REROUTING' | 'CHARGING' | 'ERROR' | 'DEADLOCKED';
export type NetworkStatus = 'GOOD' | 'DEGRADED' | 'OFFLINE';
export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type CoordinationMode = 'DECENTRALIZED' | 'STOP_AND_WAIT';
export type TaskPriority = 'NORMAL' | 'HIGH' | 'CRITICAL';
export type TaskStatus = 'QUEUED' | 'ASSIGNED' | 'IN_TRANSIT' | 'REROUTING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface Position {
  x: number;
  y: number;
}

export interface GridNode {
  id: string;
  x: number;
  y: number;
  type: 'aisle' | 'shelf' | 'dock' | 'charge' | 'intersection' | 'staging';
  label: string;
  blocked: boolean;
}

export interface GridEdge {
  source: string;
  target: string;
  distance: number;
  bidirectional: boolean;
  blocked: boolean;
}

export interface ShelfBay {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  zone: string;
}

export interface ZoneDefinition {
  id: string;
  name: string;
  color: string;
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  transmitter_id: string;
}

export interface TransmitterNode {
  id: string;
  zone_id: string;
  position: Position;
  coverage_radius: number;
  channel: string;
  status: 'ACTIVE' | 'DEGRADED';
}

export interface CandidateBid {
  robot_id: string;
  bid_score: number;
  distance: number;
  battery_penalty: number;
  load_factor: number;
  is_winner: boolean;
}

export interface Task {
  id: string;
  title: string;
  source_node: string;
  target_node: string;
  assigned_robot_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: number;
  started_at: number | null;
  completed_at: number | null;
  eta_seconds: number;
  payload_kg: number;
  description: string;
}

export interface MovementIntent {
  robot_id: string;
  current_node: string;
  destination_node: string;
  next_waypoint: string;
  planned_path_nodes: string[];
  time_reservations: Record<string, number>;
  priority_level: number;
  timestamp: number;
}

export interface RobotState {
  robot_id: string;
  position: Position;
  heading_deg: number;
  velocity: number;
  battery: number;
  load_kg: number;
  status: RobotStatus;
  current_task_id: string | null;
  planned_path: Position[];
  path_nodes: string[];
  current_waypoint_index: number;
  intent: MovementIntent | null;
  network_state: NetworkStatus;
  risk_score: RiskLevel;
  packets_tx: number;
  packets_rx: number;
  odometer_m: number;
  wait_time_total: number;
  last_action: string;
  color: string;
  zone_id?: string;
  current_edge?: string | null;
  transmitter_id?: string;
  is_hardware?: boolean;
}

export interface Incident {
  id: string;
  timestamp: number;
  type: 'PREDICTED_COLLISION' | 'INTERSECTION_CONFLICT' | 'DEADLOCK' | 'BLOCKED_AISLE' | 'ROBOT_FAULT' | 'NETWORK_DEGRADATION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  affected_robots: string[];
  location: string;
  detected_cause: string;
  action_taken: string;
  status: 'ACTIVE' | 'RESOLVED';
}

export interface CoordinationEvent {
  id: string;
  timestamp: number;
  robot_id: string;
  peer_robot_id: string | null;
  event_type: 'INTENT_BROADCAST' | 'OVERLAP_DETECTED' | 'NEGOTIATION_INITIATED' | 'PRIORITY_GRANTED' | 'YIELD_DECELERATE' | 'REROUTE_COMPUTED' | 'DEADLOCK_RESOLVED' | 'TASK_AUCTION_WON' | 'HEARTBEAT_TIMEOUT' | 'ZONE_TRANSITION';
  message: string;
  node_id: string | null;
  zone_id?: string | null;
  candidate_bids?: CandidateBid[];
}

export interface FleetMetrics {
  total_amrs: number;
  active_amrs: number;
  tasks_in_progress: number;
  tasks_completed: number;
  tasks_queued: number;
  active_conflicts: number;
  conflicts_resolved_total: number;
  deadlocks_detected: number;
  deadlocks_resolved: number;
  collisions_prevented: number;
  actual_collisions: number;
  fleet_efficiency_pct: number;
  avg_task_time_s: number;
  avg_wait_time_s: number;
  total_distance_m: number;
  p2p_messages_sec: number;
  throughput_tasks_per_hr: number;
  coordination_mode: CoordinationMode;
  baseline_comparison: Record<string, number>;
}

export interface WarehouseLayout {
  width: number;
  height: number;
  nodes: GridNode[];
  edges: GridEdge[];
  shelves: ShelfBay[];
  docks: string[];
  charging_stations: string[];
  blocked_nodes: string[];
  zones?: ZoneDefinition[];
  transmitters?: TransmitterNode[];
}

export interface SimulationState {
  is_running: boolean;
  sim_speed: number;
  sim_time_s: number;
  tick: number;
  mode: CoordinationMode;
  network_health: NetworkStatus;
  robots: RobotState[];
  tasks: Task[];
  incidents: Incident[];
  recent_events: CoordinationEvent[];
  metrics: FleetMetrics;
  layout: WarehouseLayout;
}
