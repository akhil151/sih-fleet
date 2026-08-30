import asyncio
import json
import logging
from contextlib import asynccontextmanager
from typing import Set

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from backend.simulation.engine import FleetSimulationEngine
from backend.api.fleet import router as fleet_router
from backend.api.tasks import router as tasks_router
from backend.api.incidents import router as incidents_router
from backend.api.simulation import router as sim_router

# Setup Logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("sih_backend")

# Initialize global Fleet Engine
engine = FleetSimulationEngine(num_robots=8)

# Active WebSocket clients
connected_clients: Set[WebSocket] = set()


async def simulation_worker():
    logger.info("Starting simulation worker background loop (10 Hz)...")
    try:
        while True:
            # 1. Step simulation (100ms real delta-time)
            engine.step(real_dt=0.1)

            # 2. Broadcast live state to WebSocket clients if any
            if connected_clients:
                state_data = engine.get_state().model_dump_json()
                disconnected = set()
                for client in connected_clients:
                    try:
                        await client.send_text(state_data)
                    except Exception:
                        disconnected.add(client)

                for dead_client in disconnected:
                    connected_clients.discard(dead_client)

            await asyncio.sleep(0.1)
    except asyncio.CancelledError:
        logger.info("Simulation worker loop stopped.")
    except Exception as e:
        logger.error(f"Error in simulation loop: {e}", exc_info=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    sim_task = asyncio.create_task(simulation_worker())
    logger.info("SIH26123 AMR Fleet Intelligence Platform Backend initialized.")
    yield
    # Shutdown
    sim_task.cancel()
    try:
        await sim_task
    except asyncio.CancelledError:
        pass
    logger.info("Backend shut down cleanly.")


app = FastAPI(
    title="SIH26123 Distributed AMR Fleet Intelligence Platform",
    description="Decentralized coordination and collision avoidance framework for Autonomous Mobile Robots",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register REST Routers
app.include_router(fleet_router)
app.include_router(tasks_router)
app.include_router(incidents_router)
app.include_router(sim_router)


@app.get("/")
def read_root():
    return {
        "system": "SIH26123 Distributed AMR Fleet Intelligence Platform",
        "status": "ONLINE",
        "version": "1.0.0",
        "coordination_mode": engine.mode.value,
        "active_amrs": len(engine.robots),
        "docs_url": "/docs"
    }


@app.websocket("/ws/fleet")
async def websocket_fleet_endpoint(websocket: WebSocket):
    await websocket.accept()
    connected_clients.add(websocket)
    logger.info(f"New WebSocket client connected. Total clients: {len(connected_clients)}")

    # Send initial state immediately
    try:
        initial_state = engine.get_state().model_dump_json()
        await websocket.send_text(initial_state)

        # Keep connection open and receive any incoming commands
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                cmd = msg.get("command")
                if cmd == "ping":
                    await websocket.send_text(json.dumps({"type": "pong", "time": engine.sim_time_s}))
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected.")
    except Exception as e:
        logger.warning(f"WebSocket error: {e}")
    finally:
        connected_clients.discard(websocket)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=False)
