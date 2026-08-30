import math
from typing import Dict, List, Tuple, Optional
from backend.models.schemas import MovementIntent, Position


class IntentManager:
    """
    Manages peer-to-peer broadcasted movement intents.
    Maintains a decentralized space-time reservation graph for the fleet.
    """
    def __init__(self):
        # robot_id -> MovementIntent
        self.active_intents: Dict[str, MovementIntent] = {}

    def register_intent(self, intent: MovementIntent):
        self.active_intents[intent.robot_id] = intent

    def clear_intent(self, robot_id: str):
        self.active_intents.pop(robot_id, None)

    def check_trajectory_overlaps(
        self,
        robot_id: str,
        safety_time_window: float = 3.5
    ) -> List[Tuple[str, str, float]]:
        """
        Returns list of (peer_robot_id, overlapping_node_id, time_delta)
        where another robot is planning to occupy the same node within safety_time_window.
        """
        overlaps: List[Tuple[str, str, float]] = []
        my_intent = self.active_intents.get(robot_id)
        if not my_intent or not my_intent.time_reservations:
            return overlaps

        for peer_id, peer_intent in self.active_intents.items():
            if peer_id == robot_id or not peer_intent.time_reservations:
                continue

            # Find common nodes in both planned paths
            for node_id, my_time in my_intent.time_reservations.items():
                if node_id in peer_intent.time_reservations:
                    peer_time = peer_intent.time_reservations[node_id]
                    dt = abs(my_time - peer_time)
                    if dt < safety_time_window:
                        overlaps.append((peer_id, node_id, dt))

        return overlaps

    def get_aggregate_node_reservations(self) -> Dict[str, float]:
        """
        Aggregates next reserved arrival times across all AMRs for dynamic path penalty calculation.
        """
        res: Dict[str, float] = {}
        for r_id, intent in self.active_intents.items():
            for node_id, arr_time in intent.time_reservations.items():
                if node_id not in res or arr_time < res[node_id]:
                    res[node_id] = arr_time
        return res
