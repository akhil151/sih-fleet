import random
import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from backend.models.schemas import Task, TaskPriority, TaskStatus


router = APIRouter(prefix="/api/tasks", tags=["tasks"])


class CreateTaskRequest(BaseModel):
    title: Optional[str] = None
    source_node: str
    target_node: str
    priority: TaskPriority = TaskPriority.NORMAL
    payload_kg: float = 250.0
    assigned_robot_id: Optional[str] = None


def get_engine():
    from backend.main import engine
    return engine


@router.get("", response_model=List[Task])
def list_tasks():
    eng = get_engine()
    return eng.tasks


@router.post("", response_model=Task)
def create_task(req: CreateTaskRequest):
    eng = get_engine()
    if req.source_node not in eng.warehouse.nodes:
        raise HTTPException(status_code=400, detail="Invalid source node")
    if req.target_node not in eng.warehouse.nodes:
        raise HTTPException(status_code=400, detail="Invalid target node")

    t_id = f"T-{random.randint(1000, 9999)}"
    title = req.title or f"Transport: {req.source_node} -> {req.target_node}"

    new_task = Task(
        id=t_id,
        title=title,
        source_node=req.source_node,
        target_node=req.target_node,
        priority=req.priority,
        status=TaskStatus.QUEUED,
        created_at=eng.sim_time_s,
        payload_kg=req.payload_kg,
        assigned_robot_id=req.assigned_robot_id
    )

    eng.tasks.insert(0, new_task)
    eng.log_event("DISPATCH", f"New task created: {new_task.id} ({new_task.source_node} -> {new_task.target_node})", "TASK_AUCTION_WON")
    return new_task


@router.post("/{task_id}/cancel")
def cancel_task(task_id: str):
    eng = get_engine()
    for task in eng.tasks:
        if task.id == task_id:
            if task.assigned_robot_id:
                robot = eng.robots.get(task.assigned_robot_id)
                if robot:
                    robot.current_task_id = None
                    robot.cancel_route("Task cancelled")
            task.status = TaskStatus.CANCELLED
            eng.log_event("DISPATCH", f"Task {task_id} cancelled by operator", "INTENT_BROADCAST")
            return {"status": "ok", "message": f"Task {task_id} cancelled"}
    raise HTTPException(status_code=404, detail="Task not found")


@router.post("/{task_id}/reassign")
def reassign_task(task_id: str):
    eng = get_engine()
    for task in eng.tasks:
        if task.id == task_id:
            if task.assigned_robot_id:
                robot = eng.robots.get(task.assigned_robot_id)
                if robot:
                    robot.current_task_id = None
                    robot.cancel_route("Task reassigned")
            task.assigned_robot_id = None
            task.status = TaskStatus.QUEUED
            eng.log_event("DISPATCH", f"Task {task_id} returned to auction queue for re-assignment", "TASK_AUCTION_WON")
            return {"status": "ok", "message": f"Task {task_id} queued for reassignment"}
    raise HTTPException(status_code=404, detail="Task not found")
