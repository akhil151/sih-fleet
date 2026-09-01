import math
import uuid
from typing import Dict, List, Optional, Tuple
from backend.models.schemas import Task, TaskStatus, TaskPriority, RobotStatus, CoordinationEvent, CandidateBid
from backend.simulation.robot import AMRRobot
from backend.simulation.warehouse import WarehouseMap


class TaskAllocator:
    """
    Decentralized task market / auction protocol for fleet dispatch.
    Robots calculate local cost bids based on distance, battery, and load capacity.
    """
    def __init__(self, warehouse: WarehouseMap):
        self.warehouse = warehouse

    def evaluate_auction(
        self,
        task: Task,
        robots: Dict[str, AMRRobot],
        sim_time: float
    ) -> Optional[Tuple[str, List[CoordinationEvent]]]:
        """
        Runs auction among available robots. Returns (winning_robot_id, coordination_events) or None.
        """
        events: List[CoordinationEvent] = []
        best_bid = float('inf')
        winner_id = None
        candidate_bids: List[CandidateBid] = []

        task_src_pos = self.warehouse.get_node_position(task.source_node)

        for r_id, robot in robots.items():
            # Ineligible if stalled, charging, error, or already executing an active route
            if robot.is_stalled or robot.status in [RobotStatus.ERROR, RobotStatus.CHARGING]:
                continue
            if robot.status == RobotStatus.MOVING and robot.current_task_id is not None:
                continue
            if robot.battery < 18.0:
                continue

            # Calculate bidding cost
            dist = math.hypot(robot.x - task_src_pos.x, robot.y - task_src_pos.y)
            battery_penalty = (100.0 - robot.battery) * 0.15
            load_factor = (robot.load_kg / 500.0) * 3.0

            bid = dist + battery_penalty + load_factor

            candidate_bids.append(CandidateBid(
                robot_id=r_id,
                bid_score=round(bid, 1),
                distance=round(dist, 1),
                battery_penalty=round(battery_penalty, 1),
                load_factor=round(load_factor, 1),
                is_winner=False
            ))

            if bid < best_bid:
                best_bid = bid
                winner_id = r_id

        if winner_id:
            for cb in candidate_bids:
                if cb.robot_id == winner_id:
                    cb.is_winner = True

            winning_robot = robots[winner_id]
            events.append(CoordinationEvent(
                id=str(uuid.uuid4()),
                timestamp=sim_time,
                robot_id=winner_id,
                event_type="TASK_AUCTION_WON",
                message=f"Won bid for {task.id} (score: {best_bid:.1f}) to pick at {task.source_node}",
                node_id=task.source_node,
                zone_id=winning_robot.zone_id,
                candidate_bids=candidate_bids
            ))
            return winner_id, events

        return None
