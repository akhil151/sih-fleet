from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from backend.models.schemas import RobotState, TaskPriority


router = APIRouter(prefix="/api/fleet", tags=["fleet"])


class RobotCommandRequest(BaseModel):
    command: str  # 'e_stop', 'recover', 'send_charge', 'send_to_node', 'cancel_route'
    target_node: Optional[str] = None


def get_engine():
    from backend.main import engine
    return engine


@router.get("", response_model=List[RobotState])
def get_fleet():
    eng = get_engine()
    return [r.to_state_model() for r in eng.robots.values()]


@router.get("/{robot_id}", response_model=RobotState)
def get_robot(robot_id: str):
    eng = get_engine()
    robot = eng.robots.get(robot_id)
    if not robot:
        raise HTTPException(status_code=404, detail="Robot not found")
    return robot.to_state_model()


@router.post("/{robot_id}/command")
def send_robot_command(robot_id: str, cmd: RobotCommandRequest):
    eng = get_engine()
    robot = eng.robots.get(robot_id)
    if not robot:
        raise HTTPException(status_code=404, detail="Robot not found")

    if cmd.command == "e_stop":
        res = eng.inject_robot_failure(robot_id)
        return {"status": "ok", "message": res}
    elif cmd.command == "recover":
        res = eng.recover_robot(robot_id)
        return {"status": "ok", "message": res}
    elif cmd.command == "send_charge":
        chg = eng.warehouse.charging_stations[0]
        path = eng.router.calculate_optimal_path(robot.current_node, chg, current_time=eng.sim_time_s)
        if path:
            robot.set_route(path, eng.sim_time_s, TaskPriority.HIGH)
            eng.log_event(robot_id, f"Manual operator override: dispatched to {chg}", "INTENT_BROADCAST")
            return {"status": "ok", "message": f"Dispatched {robot_id} to charge station {chg}"}
        raise HTTPException(status_code=400, detail="No route found to charger")
    elif cmd.command == "send_to_node" and cmd.target_node:
        if cmd.target_node not in eng.warehouse.nodes:
            raise HTTPException(status_code=400, detail="Invalid target node")
        path = eng.router.calculate_optimal_path(robot.current_node, cmd.target_node, current_time=eng.sim_time_s)
        if path:
            robot.set_route(path, eng.sim_time_s, TaskPriority.NORMAL)
            eng.log_event(robot_id, f"Manual dispatch to node {cmd.target_node}", "INTENT_BROADCAST")
            return {"status": "ok", "message": f"Routed {robot_id} to {cmd.target_node}"}
        raise HTTPException(status_code=400, detail="No route available to target node")
    elif cmd.command == "cancel_route":
        robot.cancel_route("Operator canceled route")
        eng.log_event(robot_id, "Route manually cancelled by operator", "INTENT_BROADCAST")
        return {"status": "ok", "message": "Route canceled"}

    raise HTTPException(status_code=400, detail="Unknown command")
