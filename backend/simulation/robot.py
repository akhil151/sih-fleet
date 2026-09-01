import math
import time
from typing import List, Dict, Optional
from backend.models.schemas import (
    RobotState, RobotStatus, NetworkStatus, RiskLevel,
    Position, MovementIntent, TaskPriority
)
from backend.simulation.warehouse import WarehouseMap


ROBOT_PALETTE = [
    "#3b82f6",  # Blue
    "#10b981",  # Emerald
    "#8b5cf6",  # Violet
    "#f59e0b",  # Amber
    "#06b6d4",  # Cyan
    "#ec4899",  # Pink
    "#6366f1",  # Indigo
    "#14b8a6",  # Teal
]


class AMRRobot:
    def __init__(
        self,
        robot_id: str,
        initial_node: str,
        warehouse: WarehouseMap,
        color_idx: int = 0
    ):
        self.robot_id = robot_id
        self.warehouse = warehouse
        self.color = ROBOT_PALETTE[color_idx % len(ROBOT_PALETTE)]

        # Positional & Kinematics
        init_pos = self.warehouse.get_node_position(initial_node)
        self.x = init_pos.x
        self.y = init_pos.y
        self.heading_deg = 0.0
        self.max_speed = 1.2  # grid units / second
        self.velocity = 0.0
        self.current_node = initial_node
        self.target_node = initial_node

        # Route & Navigation
        self.path_nodes: List[str] = []
        self.current_waypoint_index: int = 0
        self.planned_path_coords: List[Position] = []

        # Operations
        self.status = RobotStatus.IDLE
        self.current_task_id: Optional[str] = None
        self.current_task_priority = TaskPriority.NORMAL
        self.battery = 92.0 - (color_idx * 4.5)  # Realistic distributed initial levels
        self.load_kg = 0.0
        self.network_state = NetworkStatus.GOOD
        self.risk_score = RiskLevel.LOW

        # Yield & Coordination State
        self.yield_until_time = 0.0
        self.yield_reason = ""
        self.is_stalled = False
        self.deadlock_timer = 0.0
        self.last_progress_pos = (self.x, self.y)

        # Spatial Zone & Transmitter Association
        self.is_hardware: bool = (robot_id == "AMR-01")
        self.zone_id: str = "ZONE-A"
        self.transmitter_id: str = "TX-A"
        self._update_spatial_state()

        # Telemetry
        self.odometer_m = 0.0
        self.wait_time_total = 0.0
        self.packets_tx = 120 + color_idx * 15
        self.packets_rx = 240 + color_idx * 30
        self.last_action = "Standing by at " + initial_node

        # Intent
        self.intent: Optional[MovementIntent] = None
        self._update_intent(sim_time=0.0)

    def _update_spatial_state(self):
        if self.x <= 7.5:
            self.zone_id = "ZONE-A"
            self.transmitter_id = "TX-A"
        elif self.x <= 13.5:
            self.zone_id = "ZONE-B"
            self.transmitter_id = "TX-B"
        elif self.x <= 19.5:
            self.zone_id = "ZONE-C"
            self.transmitter_id = "TX-C"
        else:
            self.zone_id = "ZONE-D"
            self.transmitter_id = "TX-D"

    def set_route(self, path_nodes: List[str], sim_time: float, task_priority: TaskPriority = TaskPriority.NORMAL):
        if not path_nodes:
            return
        self.path_nodes = path_nodes
        self.current_waypoint_index = 0
        self.target_node = path_nodes[-1]
        self.current_task_priority = task_priority
        self.status = RobotStatus.MOVING
        self.planned_path_coords = [self.warehouse.get_node_position(nid) for nid in path_nodes]
        self.last_action = f"En route to {self.target_node}"
        self._update_intent(sim_time)

    def _update_intent(self, sim_time: float):
        time_reservations: Dict[str, float] = {}
        t_est = sim_time
        remaining_nodes = self.path_nodes[self.current_waypoint_index:]

        for i, nid in enumerate(remaining_nodes):
            if i > 0:
                prev_nid = remaining_nodes[i - 1]
                p1 = self.warehouse.get_node_position(prev_nid)
                p2 = self.warehouse.get_node_position(nid)
                dist = math.hypot(p2.x - p1.x, p2.y - p1.y)
                t_est += dist / max(self.max_speed, 0.1)
            time_reservations[nid] = round(t_est, 2)

        priority_val = 3 if self.current_task_priority == TaskPriority.CRITICAL else (2 if self.current_task_priority == TaskPriority.HIGH else 1)
        next_wp = self.path_nodes[self.current_waypoint_index] if self.current_waypoint_index < len(self.path_nodes) else self.current_node

        self.intent = MovementIntent(
            robot_id=self.robot_id,
            current_node=self.current_node,
            destination_node=self.target_node,
            next_waypoint=next_wp,
            planned_path_nodes=self.path_nodes[self.current_waypoint_index:],
            time_reservations=time_reservations,
            priority_level=priority_val,
            timestamp=sim_time
        )
        self.packets_tx += 1

    def yield_to_peer(self, peer_id: str, duration_sec: float, sim_time: float, reason: str = "Yielding right-of-way"):
        self.yield_until_time = sim_time + duration_sec
        self.yield_reason = f"Yielding to {peer_id}: {reason}"
        self.status = RobotStatus.WAITING
        self.velocity = 0.0
        self.last_action = self.yield_reason
        self.risk_score = RiskLevel.MODERATE

    def cancel_route(self, reason: str = "Route cancelled"):
        self.path_nodes = []
        self.planned_path_coords = []
        self.status = RobotStatus.IDLE
        self.velocity = 0.0
        self.last_action = reason
        self.risk_score = RiskLevel.LOW

    def step(self, dt: float, sim_time: float):
        if self.is_stalled:
            self.status = RobotStatus.ERROR
            self.velocity = 0.0
            self.risk_score = RiskLevel.CRITICAL
            self.last_action = "HARDWARE FAULT: Drive motor stall"
            return

        # Handle Battery Charging
        if self.status == RobotStatus.CHARGING:
            self.battery = min(100.0, self.battery + (0.5 * dt))
            self.velocity = 0.0
            self.last_action = f"Recharging battery ({self.battery:.1f}%)"
            if self.battery >= 98.0:
                self.status = RobotStatus.IDLE
                self.last_action = "Charge complete. Ready."
            return

        # Check Yield Timeout
        if self.yield_until_time > sim_time:
            self.status = RobotStatus.WAITING
            self.velocity = 0.0
            self.wait_time_total += dt
            return
        elif self.status == RobotStatus.WAITING and self.path_nodes:
            self.status = RobotStatus.MOVING
            self.risk_score = RiskLevel.LOW
            self.last_action = f"Resumed transit to {self.target_node}"

        # If no active route
        if not self.path_nodes or self.current_waypoint_index >= len(self.path_nodes):
            if self.status == RobotStatus.MOVING:
                self.status = RobotStatus.IDLE
                self.velocity = 0.0
                self.last_action = f"Arrived at {self.target_node}"
            # Battery trickle drain while idle
            self.battery = max(0.0, self.battery - (0.005 * dt))
            return

        # Active movement towards current waypoint
        target_nid = self.path_nodes[self.current_waypoint_index]
        target_pos = self.warehouse.get_node_position(target_nid)

        dx = target_pos.x - self.x
        dy = target_pos.y - self.y
        dist = math.hypot(dx, dy)

        # Arrived at waypoint
        if dist < 0.06:
            self.x = target_pos.x
            self.y = target_pos.y
            self.current_node = target_nid
            self.current_waypoint_index += 1

            if self.current_waypoint_index >= len(self.path_nodes):
                self.status = RobotStatus.IDLE
                self.velocity = 0.0
                self.path_nodes = []
                self.planned_path_coords = []
                self.last_action = f"Completed route at {target_nid}"
                self._update_intent(sim_time)
                return
            else:
                self._update_intent(sim_time)
                target_nid = self.path_nodes[self.current_waypoint_index]
                target_pos = self.warehouse.get_node_position(target_nid)
                dx = target_pos.x - self.x
                dy = target_pos.y - self.y
                dist = math.hypot(dx, dy)

        # Move towards target waypoint
        if dist > 0.001:
            # Target heading
            target_heading = math.degrees(math.atan2(dy, dx))
            # Smooth heading adjustment
            diff_heading = (target_heading - self.heading_deg + 180) % 360 - 180
            self.heading_deg = (self.heading_deg + diff_heading * min(1.0, 10.0 * dt)) % 360

            # Kinematics speed
            target_spd = self.max_speed
            if self.network_state == NetworkStatus.DEGRADED:
                target_spd *= 0.6  # Safety speed reduction under degraded communication
            self.velocity = target_spd

            step_dist = min(dist, self.velocity * dt)
            self.x += (dx / dist) * step_dist
            self.y += (dy / dist) * step_dist
            self.odometer_m += step_dist * 1.5  # 1 grid unit ~ 1.5m
            self.battery = max(0.0, self.battery - (0.02 * dt * (1.0 + self.load_kg / 500.0)))

        # Update dynamic spatial zone and transmitter association
        self._update_spatial_state()

    def to_state_model(self) -> RobotState:
        curr_edge = None
        if self.status in [RobotStatus.MOVING, RobotStatus.WAITING, RobotStatus.REROUTING] and self.path_nodes and self.current_waypoint_index < len(self.path_nodes):
            tgt_nid = self.path_nodes[self.current_waypoint_index]
            from_nid = self.current_node if self.current_node != tgt_nid else (self.path_nodes[self.current_waypoint_index - 1] if self.current_waypoint_index > 0 else self.current_node)
            curr_edge = f"{from_nid} -> {tgt_nid}" if from_nid != tgt_nid else f"Approaching {tgt_nid}"

        return RobotState(
            robot_id=self.robot_id,
            position=Position(x=round(self.x, 2), y=round(self.y, 2)),
            heading_deg=round(self.heading_deg, 1),
            velocity=round(self.velocity, 2),
            battery=round(self.battery, 1),
            load_kg=round(self.load_kg, 1),
            status=self.status,
            current_task_id=self.current_task_id,
            planned_path=[Position(x=round(p.x, 2), y=round(p.y, 2)) for p in self.planned_path_coords],
            path_nodes=self.path_nodes[self.current_waypoint_index:],
            current_waypoint_index=self.current_waypoint_index,
            intent=self.intent,
            network_state=self.network_state,
            risk_score=self.risk_score,
            packets_tx=self.packets_tx,
            packets_rx=self.packets_rx,
            odometer_m=round(self.odometer_m, 1),
            wait_time_total=round(self.wait_time_total, 1),
            last_action=self.last_action,
            color=self.color,
            zone_id=self.zone_id,
            current_edge=curr_edge,
            transmitter_id=self.transmitter_id,
            is_hardware=self.is_hardware
        )
