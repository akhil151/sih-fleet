import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { 
  ListOrdered, Plus, Play, CheckCircle2, 
  Clock, AlertTriangle, ArrowRight, RotateCcw, XCircle, Package
} from 'lucide-react';

export const TasksPage: React.FC = () => {
  const { state, createNewTask, cancelTaskById, reassignTaskById } = useSimulation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sourceNode, setSourceNode] = useState('DOCK-1');
  const [targetNode, setTargetNode] = useState('PK-A1');
  const [priority, setPriority] = useState('NORMAL');
  const [payloadKg, setPayloadKg] = useState(250);
  const [taskTitle, setTaskTitle] = useState('');
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'QUEUED' | 'COMPLETED'>('ACTIVE');

  if (!state) return null;
  const { tasks, layout, metrics } = state;

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await createNewTask({
      title: taskTitle || `Transport: ${sourceNode} -> ${targetNode}`,
      source_node: sourceNode,
      target_node: targetNode,
      priority,
      payload_kg: payloadKg,
    });
    setIsModalOpen(false);
    setTaskTitle('');
  };

  const activeTasks = tasks.filter(t => t.status === 'IN_TRANSIT' || t.status === 'ASSIGNED');
  const queuedTasks = tasks.filter(t => t.status === 'QUEUED');
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED');

  const displayedTasks = activeTab === 'ACTIVE' ? activeTasks : activeTab === 'QUEUED' ? queuedTasks : completedTasks;

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800 text-rose-400 font-mono text-[10px] font-bold">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-400 font-mono text-[10px] font-bold">HIGH</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">NORMAL</span>;
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 overflow-y-auto bg-slate-950 select-none text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wide text-slate-100 flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-blue-400" />
            TASK MANAGEMENT & DISPATCH QUEUE
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Decentralized task bidding, auction-based assignment, and live mission tracking.
          </p>
        </div>

        {/* Create Task Button & Stats */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 transition-colors shadow-lg"
          >
            <Plus className="w-4 h-4" />
            DISPATCH NEW JOB
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('ACTIVE')}
          className={`px-3 py-1.5 rounded font-mono text-xs font-medium transition-colors ${
            activeTab === 'ACTIVE'
              ? 'bg-blue-600/20 border border-blue-500/40 text-blue-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          In Transit ({activeTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('QUEUED')}
          className={`px-3 py-1.5 rounded font-mono text-xs font-medium transition-colors ${
            activeTab === 'QUEUED'
              ? 'bg-blue-600/20 border border-blue-500/40 text-blue-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Queued Auction ({queuedTasks.length})
        </button>
        <button
          onClick={() => setActiveTab('COMPLETED')}
          className={`px-3 py-1.5 rounded font-mono text-xs font-medium transition-colors ${
            activeTab === 'COMPLETED'
              ? 'bg-blue-600/20 border border-blue-500/40 text-blue-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Delivered Log ({completedTasks.length})
        </button>
      </div>

      {/* Tasks Table */}
      <div className="border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900/40">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-900 border-b border-slate-800 text-[11px] uppercase text-slate-400 font-semibold">
            <tr>
              <th className="py-3 px-4">Task ID</th>
              <th className="py-3 px-4">Mission Routing</th>
              <th className="py-3 px-4">Priority</th>
              <th className="py-3 px-4">Assigned AMR</th>
              <th className="py-3 px-4">Payload</th>
              <th className="py-3 px-4">ETA / Duration</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {displayedTasks.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-slate-500 font-mono text-xs">
                  No tasks in this category.
                </td>
              </tr>
            ) : (
              displayedTasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-900/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-200">{t.id}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <span className="font-semibold text-blue-400">{t.source_node}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-semibold text-emerald-400">{t.target_node}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">{getPriorityBadge(t.priority)}</td>
                  <td className="py-3 px-4">
                    {t.assigned_robot_id ? (
                      <span className="font-bold text-slate-200 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                        {t.assigned_robot_id}
                      </span>
                    ) : (
                      <span className="text-slate-500 italic">Bidding...</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{t.payload_kg} kg</td>
                  <td className="py-3 px-4 font-semibold text-slate-300">
                    {t.status === 'COMPLETED' ? (
                      <span className="text-slate-400">
                        {t.completed_at && t.started_at ? `${(t.completed_at - t.started_at).toFixed(1)}s` : 'Completed'}
                      </span>
                    ) : (
                      <span className="text-emerald-400">
                        {t.eta_seconds > 0 ? `~${t.eta_seconds.toFixed(0)}s ETA` : 'Recalculating'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {t.status !== 'COMPLETED' && (
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => reassignTaskById(t.id)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-colors"
                          title="Reassign to auction queue"
                        >
                          Reassign
                        </button>
                        <button
                          onClick={() => cancelTaskById(t.id)}
                          className="px-2 py-1 rounded bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 text-[10px] transition-colors"
                          title="Cancel Task"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Dispatch Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 max-w-md w-full space-y-4 font-mono shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-400" />
                DISPATCH NEW TRANSPORT JOB
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Job Title (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Pallet Transfer Bay 2"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Source Node</label>
                  <select
                    value={sourceNode}
                    onChange={(e) => setSourceNode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200 outline-none"
                  >
                    {layout.docks.map(d => <option key={d} value={d}>{d}</option>)}
                    <option value="STG-1">STG-1 (Staging)</option>
                    <option value="STG-2">STG-2 (Staging)</option>
                    <option value="STG-3">STG-3 (Staging)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Destination Node</label>
                  <select
                    value={targetNode}
                    onChange={(e) => setTargetNode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200 outline-none"
                  >
                    {layout.nodes.filter(n => n.type === 'shelf').map(n => (
                      <option key={n.id} value={n.id}>{n.id} ({n.label})</option>
                    ))}
                    {layout.docks.map(d => <option key={`dst-${d}`} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-200 outline-none"
                  >
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Payload (kg)</label>
                  <input
                    type="number"
                    min="50"
                    max="500"
                    value={payloadKg}
                    onChange={(e) => setPayloadKg(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  Submit & Auction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
