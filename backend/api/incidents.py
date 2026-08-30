from fastapi import APIRouter
from typing import List
from backend.models.schemas import Incident


router = APIRouter(prefix="/api/incidents", tags=["incidents"])


def get_engine():
    from backend.main import engine
    return engine


@router.get("", response_model=List[Incident])
def get_incidents():
    eng = get_engine()
    return eng.incidents


@router.post("/clear")
def clear_resolved_incidents():
    eng = get_engine()
    eng.incidents = [i for i in eng.incidents if i.status == "ACTIVE"]
    return {"status": "ok", "message": "Cleared resolved incidents"}
