import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import type { ReactNode } from 'react';
import type { SimulationState, RobotState } from '../types';
import * as api from '../services/api';

interface SimulationContextType {
  state: SimulationState | null;
  isConnected: boolean;
  selectedRobotId: string | null;
  setSelectedRobotId: (id: string | null) => void;
  selectedRobot: RobotState | null;
  togglePlayPause: () => Promise<void>;
  setSimSpeed: (speed: number) => Promise<void>;
  setCoordinationMode: (mode: 'DECENTRALIZED' | 'STOP_AND_WAIT') => Promise<void>;
  resetSim: () => Promise<void>;
  injectScenario: (action: string, params?: Record<string, any>) => Promise<any>;
  sendRobotCmd: (robotId: string, cmd: string, targetNode?: string) => Promise<any>;
  createNewTask: (data: any) => Promise<any>;
  cancelTaskById: (id: string) => Promise<any>;
  reassignTaskById: (id: string) => Promise<any>;
  clearIncidents: () => Promise<any>;
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export const SimulationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SimulationState | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>("AMR-01");
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);

  useEffect(() => {
    // Initial fetch to get state even before WS handshake completes
    api.fetchSimulationState()
      .then((data) => setState(data))
      .catch((err) => console.warn('Initial REST fetch failed:', err));

    const connectWebSocket = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.hostname}:8000/ws/fleet`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to AMR Fleet Intelligence Platform');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const simState: SimulationState = JSON.parse(event.data);
          setState(simState);
        } catch (e) {
          console.error('[WS] Parse error:', e);
        }
      };

      ws.onclose = () => {
        console.warn('[WS] Disconnected. Attempting reconnect in 1.5s...');
        setIsConnected(false);
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, 1500);
      };

      ws.onerror = (err) => {
        console.error('[WS] Error:', err);
        ws.close();
      };
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, []);

  const selectedRobot = state?.robots.find((r) => r.robot_id === selectedRobotId) || null;

  const togglePlayPause = async () => {
    if (!state) return;
    await api.controlSimulation({ is_running: !state.is_running });
  };

  const setSimSpeed = async (speed: number) => {
    await api.controlSimulation({ sim_speed: speed });
  };

  const setCoordinationMode = async (mode: 'DECENTRALIZED' | 'STOP_AND_WAIT') => {
    await api.controlSimulation({ mode });
  };

  const resetSim = async () => {
    await api.resetSimulation();
  };

  const injectScenario = async (action: string, params?: Record<string, any>) => {
    return await api.injectScenarioEvent(action, params);
  };

  const sendRobotCmd = async (robotId: string, cmd: string, targetNode?: string) => {
    return await api.sendRobotCommand(robotId, cmd, targetNode);
  };

  const createNewTask = async (data: any) => {
    return await api.createTask(data);
  };

  const cancelTaskById = async (id: string) => {
    return await api.cancelTask(id);
  };

  const reassignTaskById = async (id: string) => {
    return await api.reassignTask(id);
  };

  const clearIncidents = async () => {
    return await api.clearResolvedIncidents();
  };

  return (
    <SimulationContext.Provider
      value={{
        state,
        isConnected,
        selectedRobotId,
        setSelectedRobotId,
        selectedRobot,
        togglePlayPause,
        setSimSpeed,
        setCoordinationMode,
        resetSim,
        injectScenario,
        sendRobotCmd,
        createNewTask,
        cancelTaskById,
        reassignTaskById,
        clearIncidents,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
};
