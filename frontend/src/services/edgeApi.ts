/**
 * Edge Integration REST API Client
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Exclusively handles REST calls to the Phase 2 Edge Integration Service (via /api/bridge)
 */

import type {
  BridgeStatus,
  NormalizedEdgeNodeState,
  PerceptionInfo,
  ReservationInfo,
  P2PCommsInfo,
  NormalizedEdgeEvent,
  NormalizedP2PMessage,
  NormalizedReservationLifecycle,
  StimulationRequest,
  StimulationResponse,
} from '../types/edge';

const BRIDGE_API_BASE = '/api/bridge';

export async function fetchBridgeStatus(): Promise<BridgeStatus> {
  const res = await fetch(`${BRIDGE_API_BASE}/status`);
  if (!res.ok) {
    throw new Error(`Failed to fetch bridge status: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchAllNodes(): Promise<Record<string, NormalizedEdgeNodeState>> {
  const res = await fetch(`${BRIDGE_API_BASE}/nodes`);
  if (!res.ok) {
    throw new Error(`Failed to fetch edge nodes: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchNode(amrId: string): Promise<NormalizedEdgeNodeState> {
  const res = await fetch(`${BRIDGE_API_BASE}/nodes/${amrId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch node ${amrId}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchNodePerception(amrId: string): Promise<PerceptionInfo> {
  const res = await fetch(`${BRIDGE_API_BASE}/nodes/${amrId}/perception`);
  if (!res.ok) {
    throw new Error(`Failed to fetch perception for ${amrId}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchNodeReservation(amrId: string): Promise<ReservationInfo> {
  const res = await fetch(`${BRIDGE_API_BASE}/nodes/${amrId}/reservation`);
  if (!res.ok) {
    throw new Error(`Failed to fetch reservation for ${amrId}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchNodeComms(amrId: string): Promise<P2PCommsInfo> {
  const res = await fetch(`${BRIDGE_API_BASE}/nodes/${amrId}/comms`);
  if (!res.ok) {
    throw new Error(`Failed to fetch comms for ${amrId}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchBridgeEvents(limit: number = 50): Promise<NormalizedEdgeEvent[]> {
  const res = await fetch(`${BRIDGE_API_BASE}/events?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch bridge events: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchBridgeP2P(limit: number = 50): Promise<NormalizedP2PMessage[]> {
  const res = await fetch(`${BRIDGE_API_BASE}/p2p?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch bridge P2P messages: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchReservations(): Promise<Record<string, NormalizedReservationLifecycle>> {
  const res = await fetch(`${BRIDGE_API_BASE}/reservations`);
  if (!res.ok) {
    throw new Error(`Failed to fetch reservations: ${res.statusText}`);
  }
  return res.json();
}

export async function stimulateEdge(req: StimulationRequest): Promise<StimulationResponse> {
  const res = await fetch(`${BRIDGE_API_BASE}/stimulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  const data = await res.json();
  if (!res.ok) {
    // If backend returned HTTPException with detail, construct structured failure response
    return {
      request_id: req.request_id || `STIM-${Date.now() % 100000}`,
      status: res.status === 400 ? 'REJECTED' : 'FAILED',
      target_amr: req.target_amr,
      message: data.detail || `Server returned ${res.status}: ${res.statusText}`,
      pi_response: data,
      timestamp: Date.now() / 1000,
    };
  }
  return data;
}
