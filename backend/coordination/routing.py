from typing import List, Dict, Optional, Set
from backend.simulation.warehouse import WarehouseMap
from backend.simulation.robot import AMRRobot
from backend.models.schemas import TaskPriority


class DynamicRouter:
    def __init__(self, warehouse: WarehouseMap):
        self.warehouse = warehouse

    def calculate_optimal_path(
        self,
        start_node: str,
        target_node: str,
        reserved_nodes: Optional[Dict[str, float]] = None,
        avoid_nodes: Optional[Set[str]] = None,
        current_time: float = 0.0
    ) -> List[str]:
        return self.warehouse.a_star_search(
            start_node=start_node,
            goal_node=target_node,
            reserved_nodes=reserved_nodes,
            avoid_nodes=avoid_nodes,
            current_time=current_time
        )

    def handle_blockage_reroutes(
        self,
        robots: Dict[str, AMRRobot],
        blocked_nodes: Set[str],
        sim_time: float
    ) -> List[str]:
        """
        Reroutes any active robots whose current path intersects blocked nodes.
        Returns list of rerouted robot IDs.
        """
        rerouted_ids = []
        for r_id, robot in robots.items():
            if not robot.path_nodes:
                continue

            remaining_nodes = robot.path_nodes[robot.current_waypoint_index:]
            has_blocked_node = any(n in blocked_nodes for n in remaining_nodes)

            if has_blocked_node:
                new_path = self.calculate_optimal_path(
                    start_node=robot.current_node,
                    target_node=robot.target_node,
                    avoid_nodes=blocked_nodes,
                    current_time=sim_time
                )

                if new_path and len(new_path) > 1:
                    robot.set_route(new_path, sim_time, robot.current_task_priority)
                    robot.last_action = f"Rerouted around blocked node via {new_path[1]}"
                    rerouted_ids.append(r_id)
                else:
                    # Trapped by blockage
                    robot.cancel_route("No alternative path found around blockage")
                    rerouted_ids.append(r_id)

        return rerouted_ids
