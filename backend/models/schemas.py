from __future__ import annotations
from enum import Enum
from typing import List, Dict, Optional
from pydantic import BaseModel, Field


class RobotStatus(str, Enum):
    IDLE = "IDLE"
    MOVING = "MOVING"
    WAITING = "WAITING"
    REROUTING = "REROUTING"
    CHARGING = "CHARGING"
    ERROR = "ERROR"
    DEADLOCKED = "DEADLOCKED"


class NetworkStatus(str, Enum):
    GOOD = "GOOD"
    DEGRADED = "DEGRADED"
    OFFLINE = "OFFLINE"


class RiskLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class CoordinationMode(str, Enum):
    DECENTRALIZED = "DECENTRALIZED"
    STOP_AND_WAIT = "STOP_AND_WAIT"


class TaskPriority(str, Enum):
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class TaskStatus(str, Enum):
    QUEUED = "QUEUED"
    ASSIGNED = "ASSIGNED"
    IN_TRANSIT = "IN_TRANSIT"
    REROUTING = "REROUTING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class Position(BaseModel):
    x: float
    y: float


class GridNode(BaseModel):
    id: str
    x: int
    y: int
    type: str  # 'aisle', 'shelf', 'dock', 'charge', 'intersection', 'staging'
    label: str
    blocked: bool = False


class GridEdge(BaseModel):
    source: str
    target: str
    distance: float
    bidirectional: bool = True
    blocked: bool = False


class ShelfBay(BaseModel):
    id: str
    x1: int
    y1: int
    x2: int
    y2: int
    label: str
    zone: str


class ZoneDefinition(BaseModel):
    id: str  # 'ZONE-A', 'ZONE-B', 'ZONE-C', 'ZONE-D'
    name: str  # 'Zone A (Fast Pick)', etc.
    color: str  # hex color
    x_min: int
    x_max: int
    y_min: int = 0
    y_max: int = 17
    transmitter_id: str  # 'TX-A', 'TX-B', 'TX-C', 'TX-D'


class TransmitterNode(BaseModel):
    id: str  # 'TX-A', 'TX-B', 'TX-C', 'TX-D'
    zone_id: str  # 'ZONE-A', 'ZONE-B', 'ZONE-C', 'ZONE-D'
    position: Position
    coverage_radius: float = 6.5
    channel: str = "5.8 GHz RF Mesh"
    status: str = "ACTIVE"  # 'ACTIVE', 'DEGRADED'


class CandidateBid(BaseModel):
    robot_id: str
    bid_score: float
    distance: float
    battery_penalty: float
    load_factor: float
    is_winner: bool = False


class Task(BaseModel):
    id: str
    title: str
    source_node: str
    target_node: str
    assigned_robot_id: Optional[str] = None
    priority: TaskPriority = TaskPriority.NORMAL
    status: TaskStatus = TaskStatus.QUEUED
    created_at: float
    started_at: Optional[float] = None
    completed_at: Optional[float] = None
    eta_seconds: float = 0.0
    payload_kg: float = 250.0
    description: str = ""


class MovementIntent(BaseModel):
    robot_id: str
    current_node: str
    destination_node: str
    next_waypoint: str
    planned_path_nodes: List[str]
    time_reservations: Dict[str, float]  # node_id -> estimated arrival time (sim seconds)
    priority_level: int = 1
    timestamp: float


class RobotState(BaseModel):
    robot_id: str
    position: Position
    heading_deg: float
    velocity: float
    battery: float  # 0.0 to 100.0%
    load_kg: float
    status: RobotStatus
    current_task_id: Optional[str] = None
    planned_path: List[Position] = Field(default_factory=list)
    path_nodes: List[str] = Field(default_factory=list)
    current_waypoint_index: int = 0
    intent: Optional[MovementIntent] = None
    network_state: NetworkStatus = NetworkStatus.GOOD
    risk_score: RiskLevel = RiskLevel.LOW
    packets_tx: int = 0
    packets_rx: int = 0
    odometer_m: float = 0.0
    wait_time_total: float = 0.0
    last_action: str = "Awaiting dispatch"
    color: str = "#3b82f6"
    zone_id: str = "ZONE-A"
    current_edge: Optional[str] = None
    transmitter_id: str = "TX-A"
    is_hardware: bool = False


class Incident(BaseModel):
    id: str
    timestamp: float
    type: str  # 'PREDICTED_COLLISION', 'INTERSECTION_CONFLICT', 'DEADLOCK', 'BLOCKED_AISLE', 'ROBOT_FAULT', 'NETWORK_DEGRADATION'
    severity: str  # 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    affected_robots: List[str]
    location: str
    detected_cause: str
    action_taken: str
    status: str = "ACTIVE"  # 'ACTIVE', 'RESOLVED'


class CoordinationEvent(BaseModel):
    id: str
    timestamp: float
    robot_id: str
    peer_robot_id: Optional[str] = None
    event_type: str  # 'INTENT_BROADCAST', 'OVERLAP_DETECTED', 'NEGOTIATION_INITIATED', 'PRIORITY_GRANTED', 'YIELD_DECELERATE', 'REROUTE_COMPUTED', 'DEADLOCK_RESOLVED', 'TASK_AUCTION_WON', 'HEARTBEAT_TIMEOUT', 'ZONE_TRANSITION'
    message: str
    node_id: Optional[str] = None
    zone_id: Optional[str] = None
    candidate_bids: List[CandidateBid] = Field(default_factory=list)


class FleetMetrics(BaseModel):
    total_amrs: int = 8
    active_amrs: int = 0
    tasks_in_progress: int = 0
    tasks_completed: int = 0
    tasks_queued: int = 0
    active_conflicts: int = 0
    conflicts_resolved_total: int = 0
    deadlocks_detected: int = 0
    deadlocks_resolved: int = 0
    collisions_prevented: int = 0
    actual_collisions: int = 0
    fleet_efficiency_pct: float = 98.4
    avg_task_time_s: float = 0.0
    avg_wait_time_s: float = 0.0
    total_distance_m: float = 0.0
    p2p_messages_sec: float = 0.0
    throughput_tasks_per_hr: float = 0.0
    coordination_mode: CoordinationMode = CoordinationMode.DECENTRALIZED
    baseline_comparison: Dict[str, float] = Field(default_factory=dict)


class WarehouseLayout(BaseModel):
    width: int = 24
    height: int = 16
    nodes: List[GridNode]
    edges: List[GridEdge]
    shelves: List[ShelfBay]
    docks: List[str]
    charging_stations: List[str]
    blocked_nodes: List[str] = Field(default_factory=list)
    zones: List[ZoneDefinition] = Field(default_factory=list)
    transmitters: List[TransmitterNode] = Field(default_factory=list)


class SimulationState(BaseModel):
    is_running: bool = True
    sim_speed: float = 1.0
    sim_time_s: float = 0.0
    tick: int = 0
    mode: CoordinationMode = CoordinationMode.DECENTRALIZED
    network_health: NetworkStatus = NetworkStatus.GOOD
    robots: List[RobotState]
    tasks: List[Task]
    incidents: List[Incident]
    recent_events: List[CoordinationEvent]
    metrics: FleetMetrics
    layout: WarehouseLayout
