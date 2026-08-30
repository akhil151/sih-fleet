import math
import uuid
from typing import Dict, List, Tuple, Optional
from backend.models.schemas import RobotStatus, RiskLevel, Incident, CoordinationEvent
from backend.simulation.robot import AMRRobot
from backend.simulation.warehouse import WarehouseMap


class DeadlockDetector:
    def __init__(self, warehouse: WarehouseMap):
        self.warehouse = warehouse
        self.stall_timers: Dict[str, float] = {}
        self.deadlock_cooldowns: Dict[str, float] = {}

    def check_deadlocks(
        self,
        robots: Dict[str, AMRRobot],
        dt: float,
        sim_time: float
    ) -> Tuple[List[Incident], List[CoordinationEvent], int]:
        new_incidents: List[Incident] = []
        events: List[CoordinationEvent] = []
        deadlocks_resolved = 0

        active_moving_robots = [
            r for r in robots.values()
            if r.status in [RobotStatus.MOVING, RobotStatus.WAITING, RobotStatus.REROUTING]
        ]

        for r in active_moving_robots:
            cur_pos = (round(r.x, 2), round(r.y, 2))
            prev_pos = r.last_progress_pos
            dist_moved = math.hypot(cur_pos[0] - prev_pos[0], cur_pos[1] - prev_pos[1])

            if dist_moved < 0.05 and not r.is_stalled:
                self.stall_timers[r.robot_id] = self.stall_timers.get(r.robot_id, 0.0) + dt
            else:
                self.stall_timers[r.robot_id] = 0.0
                r.last_progress_pos = cur_pos

        # Check pairs for mutual head-on blocking or standoff
        n = len(active_moving_robots)
        for i in range(n):
            r1 = active_moving_robots[i]
            t1 = self.stall_timers.get(r1.robot_id, 0.0)

            for j in range(i + 1, n):
                r2 = active_moving_robots[j]
                t2 = self.stall_timers.get(r2.robot_id, 0.0)
                dist = math.hypot(r1.x - r2.x, r1.y - r2.y)
                pair_key = f"{r1.robot_id}-{r2.robot_id}"

                # If both stalled for > 3.0 seconds and within 3.0m of each other
                if t1 > 2.5 and t2 > 2.5 and dist < 3.2:
                    cooldown = self.deadlock_cooldowns.get(pair_key, 0.0)
                    if sim_time > cooldown:
                        self.deadlock_cooldowns[pair_key] = sim_time + 8.0
                        deadlocks_resolved += 1

                        # Mark both in deadlock state
                        r1.status = RobotStatus.DEADLOCKED
                        r2.status = RobotStatus.DEADLOCKED
                        r1.risk_score = RiskLevel.HIGH
                        r2.risk_score = RiskLevel.HIGH

                        # Resolution: lower priority robot backs off or takes side spur
                        winner = r1 if r1.battery >= r2.battery else r2
                        loser = r2 if winner == r1 else r1

                        # Find side spur or alternative route for loser
                        loser_spur = self._find_evasion_spur(loser, winner)

                        if loser_spur:
                            # Route loser temporarily to spur
                            loser.set_route([loser.current_node, loser_spur, loser.target_node], sim_time)
                            loser.status = RobotStatus.REROUTING
                            loser.last_action = f"Deadlock evasion: backing into spur {loser_spur}"
                        else:
                            # Fallback: reroute with winner's node avoided
                            alt_path = self.warehouse.a_star_search(
                                loser.current_node,
                                loser.target_node,
                                avoid_nodes={winner.current_node},
                                current_time=sim_time
                            )
                            if len(alt_path) > 1:
                                loser.set_route(alt_path, sim_time)
                                loser.status = RobotStatus.REROUTING
                            else:
                                loser.yield_to_peer(winner.robot_id, 4.0, sim_time, "Deadlock backoff pause")

                        winner.status = RobotStatus.MOVING
                        winner.risk_score = RiskLevel.LOW
                        self.stall_timers[r1.robot_id] = 0.0
                        self.stall_timers[r2.robot_id] = 0.0

                        inc_id = f"INC-DLK-{uuid.uuid4().hex[:4].upper()}"
                        new_incidents.append(Incident(
                            id=inc_id,
                            timestamp=sim_time,
                            type="DEADLOCK",
                            severity="HIGH",
                            affected_robots=[r1.robot_id, r2.robot_id],
                            location=f"Aisle node {r1.current_node}",
                            detected_cause="Mutual head-on trajectory deadlock (>3s no progress)",
                            action_taken=f"{winner.robot_id} retained right-of-way. {loser.robot_id} executed back-off maneuver.",
                            status="RESOLVED"
                        ))

                        events.append(CoordinationEvent(
                            id=str(uuid.uuid4()),
                            timestamp=sim_time,
                            robot_id=winner.robot_id,
                            peer_robot_id=loser.robot_id,
                            event_type="DEADLOCK_RESOLVED",
                            message=f"Deadlock broken: {loser.robot_id} yielded path to {winner.robot_id}"
                        ))

        return new_incidents, events, deadlocks_resolved

    def _find_evasion_spur(self, loser: AMRRobot, winner: AMRRobot) -> Optional[str]:
        # Look at neighbor nodes of loser that are not in winner's path
        cur_node = loser.current_node
        winner_path = set(winner.path_nodes)
        neighbors = self.warehouse.edges.get(cur_node, [])

        for n in neighbors:
            if n not in winner_path and n not in self.warehouse.blocked_nodes and n != cur_node:
                return n
        return None
