import math
import heapq
from typing import Dict, List, Optional, Tuple, Set
from backend.models.schemas import GridNode, GridEdge, ShelfBay, WarehouseLayout, Position, ZoneDefinition, TransmitterNode


class WarehouseMap:
    def __init__(self, width: int = 26, height: int = 18):
        self.width = width
        self.height = height
        self.nodes: Dict[str, GridNode] = {}
        self.edges: Dict[str, List[str]] = {}
        self.edge_weights: Dict[Tuple[str, str], float] = {}
        self.shelves: List[ShelfBay] = []
        self.zones: List[ZoneDefinition] = []
        self.transmitters: List[TransmitterNode] = []
        self.docks: List[str] = []
        self.charging_stations: List[str] = []
        self.blocked_nodes: Set[str] = set()
        self.blocked_edges: Set[Tuple[str, str]] = set()
        self._build_layout()

    def _build_layout(self):
        # 1. Define Docks (West wall)
        dock_defs = [
            ("DOCK-1", 1, 3, "Dock 1 (Inbound A)"),
            ("DOCK-2", 1, 7, "Dock 2 (Inbound B)"),
            ("DOCK-3", 1, 11, "Dock 3 (Outbound A)"),
            ("DOCK-4", 1, 15, "Dock 4 (Outbound B)")
        ]
        for node_id, x, y, label in dock_defs:
            self.nodes[node_id] = GridNode(id=node_id, x=x, y=y, type="dock", label=label)
            self.docks.append(node_id)

        # 2. Define Charging Bays (East / Southeast corner)
        charge_defs = [
            ("CHG-1", 23, 15, "Charge Bay 1"),
            ("CHG-2", 24, 15, "Charge Bay 2"),
            ("CHG-3", 23, 16, "Charge Bay 3"),
            ("CHG-4", 24, 16, "Charge Bay 4")
        ]
        for node_id, x, y, label in charge_defs:
            self.nodes[node_id] = GridNode(id=node_id, x=x, y=y, type="charge", label=label)
            self.charging_stations.append(node_id)

        # 3. Define Staging / Sorting Buffer Nodes (North wall)
        staging_defs = [
            ("STG-1", 6, 1, "Staging Bay 1"),
            ("STG-2", 12, 1, "Staging Bay 2"),
            ("STG-3", 18, 1, "Staging Bay 3"),
            ("STG-4", 23, 1, "Staging Bay 4")
        ]
        for node_id, x, y, label in staging_defs:
            self.nodes[node_id] = GridNode(id=node_id, x=x, y=y, type="staging", label=label)

        # 4. Define Storage Shelves (Rack blocks)
        # We have 4 main storage aisles: X = 5..6, 9..10, 13..14, 17..18, 21..22
        # Shelves sit at specific Y ranges (Y=4..6, Y=9..11)
        shelf_blocks = [
            # Zone A (Aisle 1)
            ("SHF-A1", 6, 4, 7, 6, "Rack A1", "Zone A - Fast Pick"),
            ("SHF-A2", 6, 9, 7, 11, "Rack A2", "Zone A - Fast Pick"),
            # Zone B (Aisle 2)
            ("SHF-B1", 10, 4, 11, 6, "Rack B1", "Zone B - Standard"),
            ("SHF-B2", 10, 9, 11, 11, "Rack B2", "Zone B - Standard"),
            # Zone C (Aisle 3)
            ("SHF-C1", 14, 4, 15, 6, "Rack C1", "Zone C - High Density"),
            ("SHF-C2", 14, 9, 15, 11, "Rack C2", "Zone C - High Density"),
            # Zone D (Aisle 4)
            ("SHF-D1", 18, 4, 19, 6, "Rack D1", "Zone D - Palletized"),
            ("SHF-D2", 18, 9, 19, 11, "Rack D2", "Zone D - Palletized"),
        ]
        for s_id, x1, y1, x2, y2, label, zone in shelf_blocks:
            self.shelves.append(ShelfBay(id=s_id, x1=x1, y1=y1, x2=x2, y2=y2, label=label, zone=zone))

        # 4b. Define Spatial Zones (Logical & visual partitioning)
        self.zones = [
            ZoneDefinition(id="ZONE-A", name="Zone A (Fast Pick & Inbound)", color="#3b82f6", x_min=0, x_max=7, y_min=0, y_max=17, transmitter_id="TX-A"),
            ZoneDefinition(id="ZONE-B", name="Zone B (Standard Storage)", color="#10b981", x_min=8, x_max=13, y_min=0, y_max=17, transmitter_id="TX-B"),
            ZoneDefinition(id="ZONE-C", name="Zone C (High Density)", color="#8b5cf6", x_min=14, x_max=19, y_min=0, y_max=17, transmitter_id="TX-C"),
            ZoneDefinition(id="ZONE-D", name="Zone D (Palletized & Charging)", color="#f59e0b", x_min=20, x_max=25, y_min=0, y_max=17, transmitter_id="TX-D"),
        ]

        # 4c. Define Zone Transmitters (Local RF communication access points)
        self.transmitters = [
            TransmitterNode(id="TX-A", zone_id="ZONE-A", position=Position(x=3.5, y=8.0), coverage_radius=6.5, channel="5.8 GHz Mesh Ch 1", status="ACTIVE"),
            TransmitterNode(id="TX-B", zone_id="ZONE-B", position=Position(x=10.5, y=8.0), coverage_radius=6.5, channel="5.8 GHz Mesh Ch 2", status="ACTIVE"),
            TransmitterNode(id="TX-C", zone_id="ZONE-C", position=Position(x=16.5, y=8.0), coverage_radius=6.5, channel="5.8 GHz Mesh Ch 3", status="ACTIVE"),
            TransmitterNode(id="TX-D", zone_id="ZONE-D", position=Position(x=22.5, y=8.0), coverage_radius=6.5, channel="5.8 GHz Mesh Ch 4", status="ACTIVE"),
        ]

        # 5. Define Grid Navigation Nodes (Highways, Cross-Aisles, Intersections)
        # Navigable X columns: 3 (West Highway), 5, 8, 12, 16, 20, 23 (East Highway)
        # Navigable Y rows: 2 (North Cross), 4, 6, 8 (Central Cross), 10, 12, 14 (South Cross), 16 (Charging Access)
        nav_x_cols = [3, 5, 8, 12, 16, 20, 23]
        nav_y_rows = [2, 4, 6, 8, 10, 12, 14, 16]

        for x in nav_x_cols:
            for y in nav_y_rows:
                node_id = f"N_{x}_{y}"
                is_intersection = (x in [3, 8, 16, 23]) and (y in [2, 8, 14])
                node_type = "intersection" if is_intersection else "aisle"
                label = f"Int ({x},{y})" if is_intersection else f"Aisle ({x},{y})"
                self.nodes[node_id] = GridNode(id=node_id, x=x, y=y, type=node_type, label=label)

        # Shelf Access Nodes (Pick/Drop facing points on aisles)
        # For each shelf block, add pick/drop nodes
        shelf_access = [
            ("PK-A1", 5, 5, "Pick Point A1"),
            ("PK-A2", 5, 10, "Pick Point A2"),
            ("PK-B1", 8, 5, "Pick Point B1"),
            ("PK-B2", 8, 10, "Pick Point B2"),
            ("PK-C1", 12, 5, "Pick Point C1"),
            ("PK-C2", 12, 10, "Pick Point C2"),
            ("PK-D1", 16, 5, "Pick Point D1"),
            ("PK-D2", 16, 10, "Pick Point D2"),
            ("PK-D3", 20, 5, "Pick Point E1"),
            ("PK-D4", 20, 10, "Pick Point E2"),
        ]
        for node_id, x, y, label in shelf_access:
            self.nodes[node_id] = GridNode(id=node_id, x=x, y=y, type="shelf", label=label)

        # Connect grid edges
        self._build_connections(nav_x_cols, nav_y_rows)

    def _build_connections(self, nav_x_cols: List[int], nav_y_rows: List[int]):
        for node_id in self.nodes:
            self.edges[node_id] = []

        # Connect horizontal grid segments along nav_y_rows
        for y in nav_y_rows:
            for i in range(len(nav_x_cols) - 1):
                u = f"N_{nav_x_cols[i]}_{y}"
                v = f"N_{nav_x_cols[i+1]}_{y}"
                self._add_edge(u, v)

        # Connect vertical grid segments along nav_x_cols
        for x in nav_x_cols:
            for j in range(len(nav_y_rows) - 1):
                u = f"N_{x}_{nav_y_rows[j]}"
                v = f"N_{x}_{nav_y_rows[j+1]}"
                self._add_edge(u, v)

        # Connect Docks to West Highway (x=3)
        self._add_edge("DOCK-1", "N_3_4")
        self._add_edge("DOCK-2", "N_3_8")
        self._add_edge("DOCK-3", "N_3_12")
        self._add_edge("DOCK-4", "N_3_14")

        # Connect Staging to North Cross (y=2)
        self._add_edge("STG-1", "N_5_2")
        self._add_edge("STG-2", "N_12_2")
        self._add_edge("STG-3", "N_16_2")
        self._add_edge("STG-4", "N_23_2")

        # Connect Charging Bays to South/East Highway
        self._add_edge("CHG-1", "N_23_14")
        self._add_edge("CHG-2", "N_23_16")
        self._add_edge("CHG-3", "N_23_16")
        self._add_edge("CHG-4", "N_23_16")

        # Connect Pick/Drop Shelf points to corresponding adjacent aisle nodes
        self._add_edge("PK-A1", "N_5_4")
        self._add_edge("PK-A1", "N_5_6")
        self._add_edge("PK-A2", "N_5_10")
        self._add_edge("PK-A2", "N_5_12")

        self._add_edge("PK-B1", "N_8_4")
        self._add_edge("PK-B1", "N_8_6")
        self._add_edge("PK-B2", "N_8_10")
        self._add_edge("PK-B2", "N_8_12")

        self._add_edge("PK-C1", "N_12_4")
        self._add_edge("PK-C1", "N_12_6")
        self._add_edge("PK-C2", "N_12_10")
        self._add_edge("PK-C2", "N_12_12")

        self._add_edge("PK-D1", "N_16_4")
        self._add_edge("PK-D1", "N_16_6")
        self._add_edge("PK-D2", "N_16_10")
        self._add_edge("PK-D2", "N_16_12")

        self._add_edge("PK-D3", "N_20_4")
        self._add_edge("PK-D3", "N_20_6")
        self._add_edge("PK-D4", "N_20_10")
        self._add_edge("PK-D4", "N_20_12")

    def _add_edge(self, u: str, v: str):
        if u in self.nodes and v in self.nodes:
            n1 = self.nodes[u]
            n2 = self.nodes[v]
            dist = math.hypot(n1.x - n2.x, n1.y - n2.y)
            if v not in self.edges[u]:
                self.edges[u].append(v)
            if u not in self.edges[v]:
                self.edges[v].append(u)
            self.edge_weights[(u, v)] = dist
            self.edge_weights[(v, u)] = dist

    def block_node(self, node_id: str, blocked: bool = True):
        if blocked:
            self.blocked_nodes.add(node_id)
            if node_id in self.nodes:
                self.nodes[node_id].blocked = True
        else:
            self.blocked_nodes.discard(node_id)
            if node_id in self.nodes:
                self.nodes[node_id].blocked = False

    def block_aisle(self, aisle_x: int, blocked: bool = True):
        # Find all nodes with x == aisle_x
        for n_id, node in self.nodes.items():
            if node.x == aisle_x and node.type in ["aisle", "shelf", "intersection"]:
                self.block_node(n_id, blocked)

    def clear_all_blocks(self):
        for n_id in list(self.blocked_nodes):
            self.block_node(n_id, False)
        self.blocked_edges.clear()

    def get_node_position(self, node_id: str) -> Position:
        if node_id in self.nodes:
            n = self.nodes[node_id]
            return Position(x=float(n.x), y=float(n.y))
        return Position(x=0.0, y=0.0)

    def a_star_search(
        self,
        start_node: str,
        goal_node: str,
        reserved_nodes: Optional[Dict[str, float]] = None,
        avoid_nodes: Optional[Set[str]] = None,
        current_time: float = 0.0
    ) -> List[str]:
        if start_node == goal_node:
            return [start_node]
        if start_node not in self.nodes or goal_node not in self.nodes:
            return []

        avoid = set(self.blocked_nodes)
        if avoid_nodes:
            avoid.update(avoid_nodes)
        # Never block the start or goal itself if planning to it
        avoid.discard(start_node)

        open_set: List[Tuple[float, float, str, List[str]]] = []
        g_scores: Dict[str, float] = {start_node: 0.0}

        goal = self.nodes[goal_node]
        h_start = math.hypot(self.nodes[start_node].x - goal.x, self.nodes[start_node].y - goal.y)
        heapq.heappush(open_set, (h_start, 0.0, start_node, [start_node]))

        visited: Set[str] = set()

        while open_set:
            f, g, current, path = heapq.heappop(open_set)

            if current == goal_node:
                return path

            if current in visited and g > g_scores.get(current, float('inf')):
                continue
            visited.add(current)

            for neighbor in self.edges.get(current, []):
                if neighbor in avoid and neighbor != goal_node:
                    continue

                edge_dist = self.edge_weights.get((current, neighbor), 1.0)
                # Reservation penalty: if another robot has reserved this node near our arrival time
                reservation_penalty = 0.0
                if reserved_nodes and neighbor in reserved_nodes:
                    res_time = reserved_nodes[neighbor]
                    arrival_time = current_time + (g + edge_dist)
                    if abs(res_time - arrival_time) < 3.0:
                        reservation_penalty = 15.0  # Encourage finding alternate clear routes

                tentative_g = g + edge_dist + reservation_penalty

                if tentative_g < g_scores.get(neighbor, float('inf')):
                    g_scores[neighbor] = tentative_g
                    n_obj = self.nodes[neighbor]
                    h = math.hypot(n_obj.x - goal.x, n_obj.y - goal.y)
                    heapq.heappush(open_set, (tentative_g + h, tentative_g, neighbor, path + [neighbor]))

        # Fallback: if no path with reserved penalties/avoidance, try without avoid_nodes
        if avoid_nodes and not path_found(open_set):
            return self.a_star_search(start_node, goal_node, reserved_nodes=None, avoid_nodes=None, current_time=current_time)

        return []

    def to_layout_model(self) -> WarehouseLayout:
        edges_list: List[GridEdge] = []
        seen = set()
        for u, neighbors in self.edges.items():
            for v in neighbors:
                pair = tuple(sorted([u, v]))
                if pair not in seen:
                    seen.add(pair)
                    dist = self.edge_weights.get((u, v), 1.0)
                    is_blocked = (u in self.blocked_nodes) or (v in self.blocked_nodes)
                    edges_list.append(GridEdge(source=u, target=v, distance=dist, bidirectional=True, blocked=is_blocked))

        return WarehouseLayout(
            width=self.width,
            height=self.height,
            nodes=list(self.nodes.values()),
            edges=edges_list,
            shelves=self.shelves,
            zones=self.zones,
            transmitters=self.transmitters,
            docks=self.docks,
            charging_stations=self.charging_stations,
            blocked_nodes=list(self.blocked_nodes)
        )


def path_found(open_set) -> bool:
    return len(open_set) > 0
