import random
import uuid
from typing import List, Dict, Tuple
from backend.models.schemas import Task, TaskPriority, TaskStatus, NetworkStatus
from backend.simulation.warehouse import WarehouseMap


def generate_random_task(warehouse: WarehouseMap, sim_time: float, priority: TaskPriority = TaskPriority.NORMAL) -> Task:
    # Pick source from docks or staging or pick points
    sources = warehouse.docks + ["STG-1", "STG-2", "STG-3", "STG-4"]
    destinations = [n for n in warehouse.nodes.keys() if n.startswith("PK-") or n.startswith("DOCK-")]

    src = random.choice(sources)
    dst = random.choice(destinations)
    while dst == src:
        dst = random.choice(destinations)

    t_id = f"T-{random.randint(1000, 9999)}"
    titles = [
        f"Pallet Transfer: {src} -> {dst}",
        f"Inventory Restock: {src} -> {dst}",
        f"Order Picking: {src} -> {dst}",
        f"Cross-Dock Cargo: {src} -> {dst}"
    ]

    return Task(
        id=t_id,
        title=random.choice(titles),
        source_node=src,
        target_node=dst,
        priority=priority,
        status=TaskStatus.QUEUED,
        created_at=sim_time,
        payload_kg=round(random.uniform(120.0, 480.0), 1),
        description=f"Automated transport job from {src} to {dst}"
    )


def create_initial_tasks(warehouse: WarehouseMap, count: int = 6) -> List[Task]:
    tasks = []
    priorities = [TaskPriority.NORMAL, TaskPriority.NORMAL, TaskPriority.HIGH, TaskPriority.NORMAL, TaskPriority.CRITICAL, TaskPriority.NORMAL]
    for i in range(count):
        p = priorities[i % len(priorities)]
        tasks.append(generate_random_task(warehouse, sim_time=0.0, priority=p))
    return tasks
