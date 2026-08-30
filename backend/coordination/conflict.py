import math
import time
import uuid
from typing import List, Dict, Tuple, Optional
from backend.models.schemas import (
    RobotState, RobotStatus, RiskLevel, Incident, CoordinationEvent, TaskPriority
)
from backend.simulation.robot import AMRRobot
from backend.simulation.warehouse import WarehouseMap
from backend.coordination.intent import IntentManager


class ConflictArbitrator:
    def __init__(self, warehouse: WarehouseMap, intent_mgr: IntentManager):
        self.warehouse = warehouse
        self.intent_mgr = intent_mgr
        self.active_conflict_pairs: Dict[Tuple[str, str], float] = {}

    def evaluate_conflicts(
        self,
        robots: Dict[str, AMRRobot],
        sim_time: float
    ) -> Tuple[List[Incident], List[CoordinationEvent], int]:
        """
        Evaluates potential conflicts among active robots.
        Returns: (new_incidents, coordination_events, collisions_prevented)
        """
        new_incidents: List[Incident] = []
        events: List[CoordinationEvent] = []
        prevented_count = 0

        robot_list = list(robots.values())
        n = len(robot_list)

        for i in range(n):
            r1 = robot_list[i]
            if r1.status not in [RobotStatus.MOVING, RobotStatus.WAITING, RobotStatus.REROUTING]:
                continue

            for j in range(i + 1, n):
                r2 = robot_list[j]
                if r2.status not in [RobotStatus.MOVING, RobotStatus.WAITING, RobotStatus.REROUTING]:
                    continue

                # 1. Check current spatial proximity
                dist = math.hypot(r1.x - r2.x, r1.y - r2.y)
                pair_key = tuple(sorted([r1.robot_id, r2.robot_id]))

                # If dangerously close (< 1.6 units) and converging
                if dist < 1.8:
                    # Spatial conflict detected
                    if pair_key not in self.active_conflict_pairs or (sim_time - self.active_conflict_pairs[pair_key] > 4.0):
                        self.active_conflict_pairs[pair_key] = sim_time
                        prevented_count += 1

                        # Determine winner
                        winner, loser = self._arbitrate_priority(r1, r2)
                        
                        # Resolution: Loser yields or reroutes
                        yield_duration = 3.0
                        loser.yield_to_peer(winner.robot_id, yield_duration, sim_time, "Proximity safety clearance")
                        
                        inc_id = f"INC-{uuid.uuid4().hex[:6].upper()}"
                        new_incidents.append(Incident(
                            id=inc_id,
                            timestamp=sim_time,
                            type="PREDICTED_COLLISION",
                            severity="HIGH",
                            affected_robots=[winner.robot_id, loser.robot_id],
                            location=f"Near ({round((r1.x+r2.x)/2, 1)}, {round((r1.y+r2.y)/2, 1)})",
                            detected_cause="Proximity hazard (< 1.8m) on shared pathway",
                            action_taken=f"{winner.robot_id} retained priority. {loser.robot_id} decelerated and yielded {yield_duration}s.",
                            status="RESOLVED"
                        ))

                        events.append(CoordinationEvent(
                            id=str(uuid.uuid4()),
                            timestamp=sim_time,
                            robot_id=r1.robot_id,
                            peer_robot_id=r2.robot_id,
                            event_type="OVERLAP_DETECTED",
                            message=f"Hazard detected with {r2.robot_id} (dist={dist:.2f}m)"
                        ))
                        events.append(CoordinationEvent(
                            id=str(uuid.uuid4()),
                            timestamp=sim_time,
                            robot_id=winner.robot_id,
                            peer_robot_id=loser.robot_id,
                            event_type="PRIORITY_GRANTED",
                            message=f"Granted right-of-way over {loser.robot_id}"
                        ))
                        events.append(CoordinationEvent(
                            id=str(uuid.uuid4()),
                            timestamp=sim_time,
                            robot_id=loser.robot_id,
                            peer_robot_id=winner.robot_id,
                            event_type="YIELD_DECELERATE",
                            message=f"Yielding {yield_duration}s to {winner.robot_id} for clearance"
                        ))

            # 2. Check Space-Time Intent Overlaps (Predictive Coordination)
            overlaps = self.intent_mgr.check_trajectory_overlaps(r1.robot_id, safety_time_window=3.0)
            for peer_id, shared_node, dt in overlaps:
                peer = robots.get(peer_id)
                if not peer:
                    continue
                pair_key = tuple(sorted([r1.robot_id, peer_id]))
                if pair_key not in self.active_conflict_pairs or (sim_time - self.active_conflict_pairs[pair_key] > 5.0):
                    self.active_conflict_pairs[pair_key] = sim_time
                    prevented_count += 1

                    winner, loser = self._arbitrate_priority(r1, peer)

                    # Dynamic resolution: try re-routing loser around reserved node
                    node_pos = self.warehouse.get_node_position(shared_node)
                    alt_path = self.warehouse.a_star_search(
                        loser.current_node,
                        loser.target_node,
                        reserved_nodes={shared_node: sim_time},
                        avoid_nodes={shared_node},
                        current_time=sim_time
                    )

                    if len(alt_path) > 1 and alt_path != loser.path_nodes:
                        loser.set_route(alt_path, sim_time, loser.current_task_priority)
                        loser.status = RobotStatus.REROUTING
                        resolution_msg = f"{loser.robot_id} dynamic reroute via alternate node {alt_path[1]}"
                        action_type = "REROUTE_COMPUTED"
                    else:
                        loser.yield_to_peer(winner.robot_id, 2.5, sim_time, f"Yielding intersection {shared_node}")
                        resolution_msg = f"{loser.robot_id} yielding 2.5s at {shared_node}"
                        action_type = "YIELD_DECELERATE"

                    inc_id = f"INC-{uuid.uuid4().hex[:6].upper()}"
                    new_incidents.append(Incident(
                        id=inc_id,
                        timestamp=sim_time,
                        type="INTERSECTION_CONFLICT",
                        severity="MEDIUM",
                        affected_robots=[winner.robot_id, loser.robot_id],
                        location=f"Intersection {shared_node}",
                        detected_cause=f"Space-time reservation overlap (dt={dt:.1f}s)",
                        action_taken=f"{winner.robot_id} granted reservation. {resolution_msg}.",
                        status="RESOLVED"
                    ))

                    events.append(CoordinationEvent(
                        id=str(uuid.uuid4()),
                        timestamp=sim_time,
                        robot_id=winner.robot_id,
                        peer_robot_id=loser.robot_id,
                        event_type="NEGOTIATION_INITIATED",
                        message=f"P2P negotiation at node {shared_node} (time delta {dt:.1f}s)",
                        node_id=shared_node
                    ))
                    events.append(CoordinationEvent(
                        id=str(uuid.uuid4()),
                        timestamp=sim_time,
                        robot_id=loser.robot_id,
                        peer_robot_id=winner.robot_id,
                        event_type=action_type,
                        message=resolution_msg,
                        node_id=shared_node
                    ))

        return new_incidents, events, prevented_count

    def _arbitrate_priority(self, r1: AMRRobot, r2: AMRRobot) -> Tuple[AMRRobot, AMRRobot]:
        """
        Determines (winner, loser) based on priority rules:
        1. Task Priority (CRITICAL > HIGH > NORMAL)
        2. Higher battery level if one is critically low
        3. Lexicographical ID tie-break
        """
        p_val1 = 3 if r1.current_task_priority == TaskPriority.CRITICAL else (2 if r1.current_task_priority == TaskPriority.HIGH else 1)
        p_val2 = 3 if r2.current_task_priority == TaskPriority.CRITICAL else (2 if r2.current_task_priority == TaskPriority.HIGH else 1)

        if p_val1 > p_val2:
            return r1, r2
        elif p_val2 > p_val1:
            return r2, r1

        # Battery check: if one is critically low (< 20%), let them reach charger first
        if r1.battery < 20.0 and r2.battery >= 20.0:
            return r1, r2
        if r2.battery < 20.0 and r1.battery >= 20.0:
            return r2, r1

        # Distance remaining
        rem1 = len(r1.path_nodes) - r1.current_waypoint_index
        rem2 = len(r2.path_nodes) - r2.current_waypoint_index
        if rem1 < rem2:
            return r1, r2
        elif rem2 < rem1:
            return r2, r1

        # Deterministic ID tie-breaker
        if r1.robot_id < r2.robot_id:
            return r1, r2
        return r2, r1
