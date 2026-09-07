/**
 * Edge Integration Context & Real-Time Provider
 * SIH26123 Distributed AMR Fleet Intelligence Platform
 *
 * Connects exclusively to the Phase 2 Edge Integration Service (/ws/bridge and /api/bridge).
 * Completely isolated from SimulationContext.
 */

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import type { ReactNode } from 'react';
import type {
  NormalizedEdgeNodeState,
  NormalizedEdgeEvent,
  NormalizedP2PMessage,
  HealthInfo,
  StimulationRequest,
  StimulationResponse,
  BridgeWebSocketFrame,
} from '../types/edge';
import * as edgeApi from '../services/edgeApi';

export type BridgeConnectionStatus = 'ONLINE' | 'DISCONNECTED' | 'CONNECTING';

interface EdgeContextType {
  bridgeStatus: BridgeConnectionStatus;
  isPiConnected: boolean;
  activeLocalAmrId: string;
  nodes: Record<string, NormalizedEdgeNodeState>;
  selectedAmrId: string;
  setSelectedAmrId: (id: string) => void;
  selectedNode: NormalizedEdgeNodeState | null;
  events: NormalizedEdgeEvent[];
  p2pMessages: NormalizedP2PMessage[];
  health: HealthInfo | null;
  sendStimulation: (req: StimulationRequest) => Promise<StimulationResponse>;
  refreshState: () => Promise<void>;
}

const EdgeContext = createContext<EdgeContextType | undefined>(undefined);

// Initial fallback offline nodes
const DEFAULT_AMR_IDS = [
  'AMR-01', 'AMR-02', 'AMR-03', 'AMR-04',
  'AMR-05', 'AMR-06', 'AMR-07', 'AMR-08'
];

const createDefaultNodes = (): Record<string, NormalizedEdgeNodeState> => {
  const map: Record<string, NormalizedEdgeNodeState> = {};
  const now = Date.now() / 1000;
  for (const id of DEFAULT_AMR_IDS) {
    map[id] = {
      robot_id: id,
      liveness: 'OFFLINE',
      timestamp: now,
      last_seen_epoch: 0,
      is_local_perspective: id === 'AMR-01',
      pose: { x: 0, y: 0, heading_deg: 0, speed_mps: 0 },
      odometer_m: 0,
      state: 'IDLE',
      motion_policy: 'NORMAL',
      battery_pct: 100,
      payload: { payload_class: 1, label: 'Standard Tote (Class 1)', weight_kg: 0, envelope: 'STANDARD_1X' },
      current_node: '',
      target_node: '',
      current_zone: 'ZONE-A',
      current_task_id: null,
      route: [],
      route_coordinates: [],
      breadcrumbs: [],
      perception: {
        lidar_range_m: 6.5,
        fov_degrees: 120,
        obstacle_detected: false,
        obstacle_distance_m: 999,
        costmap_inflated: false,
        active_costmap_nodes: [],
      },
      comms: {
        mesh_status: 'OFFLINE',
        peer_count: 0,
        peer_nodes: [],
        rssi_dbm: -100,
        packet_loss_pct: 100,
        latency_ms: 0,
        network_disabled: false,
      },
      reservation: {
        current_node: '',
        reserved_nodes: [],
        released_nodes: [],
        peer_reservations: {},
        wait_time_sec: 0,
      },
      recent_decision: null,
      health: { cpu_pct: 0, ram_pct: 0, temp_c: 0, loop_latency_ms: 0, ws_connections: 0 },
    };
  }
  return map;
};

export const EdgeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [bridgeStatus, setBridgeStatus] = useState<BridgeConnectionStatus>('CONNECTING');
  const [isPiConnected, setIsPiConnected] = useState<boolean>(false);
  const [activeLocalAmrId, setActiveLocalAmrId] = useState<string>('AMR-01');
  const [nodes, setNodes] = useState<Record<string, NormalizedEdgeNodeState>>(createDefaultNodes);
  const [selectedAmrId, setSelectedAmrId] = useState<string>('AMR-01');
  const [events, setEvents] = useState<NormalizedEdgeEvent[]>([]);
  const [p2pMessages, setP2pMessages] = useState<NormalizedP2PMessage[]>([]);
  const [health, setHealth] = useState<HealthInfo | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelayRef = useRef<number>(1000);
  const reconnectTimeoutRef = useRef<any>(null);
  const isMountedRef = useRef<boolean>(true);

  // REST initial bootstrap & refresh helper
  const refreshState = useCallback(async () => {
    try {
      const [statusData, nodesData] = await Promise.all([
        edgeApi.fetchBridgeStatus().catch(() => null),
        edgeApi.fetchAllNodes().catch(() => null),
      ]);

      if (statusData && isMountedRef.current) {
        setIsPiConnected(statusData.is_connected_to_pi);
        setActiveLocalAmrId(statusData.active_local_amr_id);
        if (statusData.health) setHealth(statusData.health);
      }

      if (nodesData && isMountedRef.current) {
        setNodes((prev) => ({ ...prev, ...nodesData }));
      }
    } catch {
      // Quietly handle offline state; bridgeStatus indicator handles UI feedback
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    refreshState();

    const connectWebSocket = () => {
      if (!isMountedRef.current) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      // Connects via Vite dev proxy (/ws/bridge) or direct bridge port
      const wsUrl = `${protocol}//${window.location.host}/ws/bridge`;

      setBridgeStatus((prev) => (prev === 'ONLINE' ? 'ONLINE' : 'CONNECTING'));

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMountedRef.current) return;
          console.log('[EDGE-WS] Connected to /ws/bridge');
          setBridgeStatus('ONLINE');
          reconnectDelayRef.current = 1000; // reset backoff
        };

        ws.onmessage = (event) => {
          if (!isMountedRef.current) return;
          try {
            const frame: BridgeWebSocketFrame = JSON.parse(event.data);
            if (frame.type === 'INITIAL_STATE' || frame.type === 'NORMALIZED_TICK') {
              setIsPiConnected(frame.is_connected);
              setActiveLocalAmrId(frame.active_local_amr_id);
              if (frame.nodes) {
                setNodes((prev) => ({ ...prev, ...frame.nodes }));
              }
              if (frame.health) {
                setHealth(frame.health);
              }
              if (frame.recent_events && frame.recent_events.length > 0) {
                setEvents((prev) => {
                  const existingIds = new Set(prev.map((e) => e.event_id));
                  const newOnes = frame.recent_events.filter((e) => !existingIds.has(e.event_id));
                  return [...newOnes, ...prev].slice(0, 100);
                });
              }
              if (frame.recent_p2p && frame.recent_p2p.length > 0) {
                setP2pMessages((prev) => {
                  const existingIds = new Set(prev.map((p) => p.msg_id));
                  const newOnes = frame.recent_p2p.filter((p) => !existingIds.has(p.msg_id));
                  return [...newOnes, ...prev].slice(0, 100);
                });
              }
            }
          } catch (e) {
            console.warn('[EDGE-WS] Failed to parse frame:', e);
          }
        };

        ws.onclose = () => {
          if (!isMountedRef.current) return;
          setBridgeStatus('DISCONNECTED');

          // Exponential backoff: 1s -> 2s -> 4s -> max 8s
          const delay = reconnectDelayRef.current;
          reconnectDelayRef.current = Math.min(delay * 2, 8000);
          reconnectTimeoutRef.current = setTimeout(connectWebSocket, delay);
        };

        ws.onerror = () => {
          if (wsRef.current) {
            wsRef.current.close();
          }
        };
      } catch (err) {
        setBridgeStatus('DISCONNECTED');
        const delay = reconnectDelayRef.current;
        reconnectDelayRef.current = Math.min(delay * 2, 8000);
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, delay);
      }
    };

    connectWebSocket();

    return () => {
      isMountedRef.current = false;
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [refreshState]);

  // Send validated stimulation to Pi Edge through Edge Integration
  const sendStimulation = async (req: StimulationRequest): Promise<StimulationResponse> => {
    const res = await edgeApi.stimulateEdge(req);
    // Trigger quick refresh so local cache immediately syncs
    setTimeout(refreshState, 200);
    return res;
  };

  const selectedNode = nodes[selectedAmrId] || null;

  return (
    <EdgeContext.Provider
      value={{
        bridgeStatus,
        isPiConnected,
        activeLocalAmrId,
        nodes,
        selectedAmrId,
        setSelectedAmrId,
        selectedNode,
        events,
        p2pMessages,
        health,
        sendStimulation,
        refreshState,
      }}
    >
      {children}
    </EdgeContext.Provider>
  );
};

export const useEdge = () => {
  const ctx = useContext(EdgeContext);
  if (!ctx) {
    throw new Error('useEdge must be used within an EdgeProvider');
  }
  return ctx;
};
