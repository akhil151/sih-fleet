import type { SimulationState, Task } from '../types';

const API_BASE = '/api';

export async function fetchSimulationState(): Promise<SimulationState> {
  const res = await fetch(`${API_BASE}/simulation/state`);
  if (!res.ok) throw new Error('Failed to fetch simulation state');
  return res.json();
}

export async function controlSimulation(params: {
  is_running?: boolean;
  sim_speed?: number;
  mode?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

export async function resetSimulation(): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/reset`, {
    method: 'POST',
  });
  return res.json();
}

export async function injectScenarioEvent(action: string, params?: Record<string, any>): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/inject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  return res.json();
}

export async function sendRobotCommand(robotId: string, command: string, targetNode?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/fleet/${robotId}/command`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command, target_node: targetNode }),
  });
  return res.json();
}

export async function createTask(taskData: {
  title?: string;
  source_node: string;
  target_node: string;
  priority: string;
  payload_kg: number;
}): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData),
  });
  return res.json();
}

export async function cancelTask(taskId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/tasks/${taskId}/cancel`, {
    method: 'POST',
  });
  return res.json();
}

export async function reassignTask(taskId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/tasks/${taskId}/reassign`, {
    method: 'POST',
  });
  return res.json();
}

export async function clearResolvedIncidents(): Promise<any> {
  const res = await fetch(`${API_BASE}/incidents/clear`, {
    method: 'POST',
  });
  return res.json();
}
