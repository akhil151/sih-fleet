from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from backend.models.schemas import SimulationState, CoordinationMode, NetworkStatus, TaskPriority
from backend.simulation.scenarios import generate_random_task


router = APIRouter(prefix="/api/simulation", tags=["simulation"])


class SimControlRequest(BaseModel):
    is_running: Optional[bool] = None
    sim_speed: Optional[float] = None
    mode: Optional[CoordinationMode] = None


class InjectEventRequest(BaseModel):
    action: str  # 'block_aisle', 'clear_blockages', 'intersection_conflict', 'deadlock', 'robot_fault', 'recover_robot', 'degrade_network', 'restore_network', 'batch_tasks'
    params: Optional[Dict[str, Any]] = None


def get_engine():
    from backend.main import engine
    return engine


@router.get("/state", response_model=SimulationState)
def get_simulation_state():
    eng = get_engine()
    return eng.get_state()


@router.post("/control")
def control_simulation(req: SimControlRequest):
    eng = get_engine()
    if req.is_running is not None:
        eng.is_running = req.is_running
    if req.sim_speed is not None:
        eng.sim_speed = max(0.1, min(5.0, req.sim_speed))
    if req.mode is not None:
        eng.mode = req.mode
        eng.log_event("SYSTEM", f"Coordination mode switched to {req.mode.value}", "INTENT_BROADCAST")

    return {"status": "ok", "state": eng.get_state()}


@router.post("/reset")
def reset_simulation():
    eng = get_engine()
    eng.reset_simulation()
    return {"status": "ok", "message": "Simulation reset successfully"}


@router.post("/inject")
def inject_event(req: InjectEventRequest):
    eng = get_engine()
    action = req.action
    params = req.params or {}

    if action == "block_aisle":
        aisle_x = params.get("aisle_x", 8)
        msg = eng.inject_block_aisle(aisle_x)
        return {"status": "ok", "message": msg}
    elif action == "clear_blockages":
        msg = eng.inject_clear_blockages()
        return {"status": "ok", "message": msg}
    elif action == "intersection_conflict":
        msg = eng.inject_intersection_conflict()
        return {"status": "ok", "message": msg}
    elif action == "deadlock":
        msg = eng.inject_deadlock_scenario()
        return {"status": "ok", "message": msg}
    elif action == "robot_fault":
        r_id = params.get("robot_id", "AMR-03")
        msg = eng.inject_robot_failure(r_id)
        return {"status": "ok", "message": msg}
    elif action == "recover_robot":
        r_id = params.get("robot_id", "AMR-03")
        msg = eng.recover_robot(r_id)
        return {"status": "ok", "message": msg}
    elif action == "degrade_network":
        msg = eng.set_network_health(NetworkStatus.DEGRADED)
        return {"status": "ok", "message": msg}
    elif action == "restore_network":
        msg = eng.set_network_health(NetworkStatus.GOOD)
        return {"status": "ok", "message": msg}
    elif action == "batch_tasks":
        count = params.get("count", 4)
        for _ in range(count):
            eng.tasks.append(generate_random_task(eng.warehouse, eng.sim_time_s, TaskPriority.HIGH))
        eng.log_event("DISPATCH", f"Surged batch of {count} high-priority tasks into queue", "TASK_AUCTION_WON")
        return {"status": "ok", "message": f"Injected {count} tasks"}

    raise HTTPException(status_code=400, detail=f"Unknown injection action '{action}'")


@router.get("/benchmark")
def get_benchmark_comparison():
    eng = get_engine()
    return {
        "current_mode": eng.mode,
        "metrics": eng.get_state().metrics,
        "comparison": eng.baseline_stats
    }
