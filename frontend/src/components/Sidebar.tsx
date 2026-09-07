import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bot, 
  ListOrdered, 
  SlidersHorizontal, 
  AlertOctagon, 
  BarChart3,
  Cpu
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { useEdge } from '../context/EdgeContext';

export const Sidebar: React.FC = () => {
  const { state } = useSimulation();
  const { bridgeStatus } = useEdge();

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, badge: null },
    { to: '/fleet', label: 'Fleet', icon: Bot, badge: state ? `${state.metrics.active_amrs}/${state.metrics.total_amrs}` : null },
    { to: '/tasks', label: 'Tasks', icon: ListOrdered, badge: state?.metrics.tasks_in_progress || null },
    { to: '/simulation', label: 'Simulation', icon: SlidersHorizontal, badge: null },
    { to: '/incidents', label: 'Incidents', icon: AlertOctagon, badge: state?.incidents.filter(i => i.status === 'ACTIVE').length || null, alert: true },
    { to: '/analytics', label: 'Analytics', icon: BarChart3, badge: null },
    { to: '/edge', label: 'Pi Edge Intel', icon: Cpu, badge: bridgeStatus === 'ONLINE' ? 'ONLINE' : 'OFFLINE', alert: bridgeStatus !== 'ONLINE' },
  ];

  return (
    <aside className="w-56 bg-slate-950 border-r border-slate-800 flex flex-col justify-between select-none shrink-0">
      <div className="p-3 space-y-1">
        <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
          Console Navigation
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && item.badge !== 0 && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      item.alert
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Subsystem Heartbeat & Decentralized Node Status */}
      <div className="p-3 border-t border-slate-900 bg-slate-950/60">
        <div className="bg-slate-900/60 border border-slate-800/80 rounded p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              PEER MESH
            </span>
            <span className="text-emerald-400 font-semibold">SYNCED</span>
          </div>
          <div className="space-y-1 text-[10px] font-mono text-slate-400">
            <div className="flex justify-between">
              <span>Arbitration:</span>
              <span className="text-slate-300 font-semibold">P2P Priority</span>
            </div>
            <div className="flex justify-between">
              <span>Deadlock Guard:</span>
              <span className="text-emerald-400">ENABLED</span>
            </div>
            <div className="flex justify-between">
              <span>Broadcast Rate:</span>
              <span className="text-slate-300">{state?.metrics.p2p_messages_sec || 0} msg/s</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
