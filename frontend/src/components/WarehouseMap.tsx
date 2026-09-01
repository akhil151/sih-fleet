import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { Layers, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

export const WarehouseMap: React.FC = () => {
  const { state, selectedRobotId, setSelectedRobotId } = useSimulation();

  const [showPaths, setShowPaths] = useState(true);
  const [showIntent, setShowIntent] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showTransmitters, setShowTransmitters] = useState(true);
  const [showNodeLabels, setShowNodeLabels] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  if (!state) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950 text-slate-400 font-mono text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Loading warehouse telemetry grid...
        </div>
      </div>
    );
  }

  const { layout, robots, incidents } = state;
  const CELL_SIZE = 40;
  const svgWidth = layout.width * CELL_SIZE;
  const svgHeight = layout.height * CELL_SIZE;

  // Convert grid coords to SVG pixel coords
  const toPx = (x: number, y: number) => ({
    x: (x + 0.5) * CELL_SIZE,
    y: (y + 0.5) * CELL_SIZE,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'MOVING': return '#10b981';    // Emerald
      case 'WAITING': return '#f59e0b';   // Amber
      case 'REROUTING': return '#06b6d4'; // Cyan
      case 'CHARGING': return '#8b5cf6';  // Purple
      case 'ERROR': return '#ef4444';     // Red
      case 'DEADLOCKED': return '#f43f5e';// Rose
      default: return '#64748b';          // Slate
    }
  };

  return (
    <div className="relative flex-1 flex flex-col bg-slate-950 overflow-hidden border border-slate-800/80 rounded-lg select-none">
      {/* Map Control Bar Overlay */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-slate-900/90 backdrop-blur border border-slate-800 rounded px-2.5 py-1.5 text-xs">
        <span className="font-mono text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          LAYERS:
        </span>
        <button
          onClick={() => setShowZones(!showZones)}
          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
            showZones ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Zones
        </button>
        <button
          onClick={() => setShowTransmitters(!showTransmitters)}
          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
            showTransmitters ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Transmitters
        </button>
        <button
          onClick={() => setShowPaths(!showPaths)}
          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
            showPaths ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Paths
        </button>
        <button
          onClick={() => setShowIntent(!showIntent)}
          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
            showIntent ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Intent
        </button>
        <button
          onClick={() => setShowNodeLabels(!showNodeLabels)}
          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
            showNodeLabels ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Node IDs
        </button>
      </div>

      {/* Map Zoom Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-slate-900/90 backdrop-blur border border-slate-800 rounded p-1 text-xs">
        <button
          onClick={() => setZoomLevel(prev => Math.min(prev + 0.15, 1.8))}
          className="p-1 text-slate-300 hover:text-white rounded hover:bg-slate-800"
          title="Zoom In"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoomLevel(prev => Math.max(prev - 0.15, 0.7))}
          className="p-1 text-slate-300 hover:text-white rounded hover:bg-slate-800"
          title="Zoom Out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoomLevel(1)}
          className="p-1 text-slate-300 hover:text-white rounded hover:bg-slate-800"
          title="Reset Zoom"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4">
        <div 
          style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center', transition: 'transform 0.15s ease-out' }}
          className="relative shadow-2xl rounded border border-slate-800 bg-[#090d16]"
        >
          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="block"
          >
            <defs>
              {/* Grid Background Pattern */}
              <pattern id="warehouse-grid" width={CELL_SIZE} height={CELL_SIZE} patternUnits="userSpaceOnUse">
                <path d={`M ${CELL_SIZE} 0 L 0 0 0 ${CELL_SIZE}`} fill="none" stroke="#1e293b" strokeWidth="0.75" strokeOpacity="0.4" />
                <circle cx={CELL_SIZE / 2} cy={CELL_SIZE / 2} r="0.8" fill="#334155" fillOpacity="0.3" />
              </pattern>

              {/* Hazard Blocked Diagonal Pattern */}
              <pattern id="hazard-pattern" width="16" height="16" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                <rect width="8" height="16" fill="#7f1d1d" fillOpacity="0.7" />
                <rect x="8" width="8" height="16" fill="#b91c1c" fillOpacity="0.7" />
              </pattern>

              {/* Shelf Rack Hatch Pattern */}
              <pattern id="shelf-hatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#1e293b" strokeWidth="2" />
              </pattern>

              {/* Marker Arrow for Intent */}
              <marker id="intent-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10b981" fillOpacity="0.8" />
              </marker>
            </defs>

            {/* Grid Floor */}
            <rect width={svgWidth} height={svgHeight} fill="#090d16" />
            <rect width={svgWidth} height={svgHeight} fill="url(#warehouse-grid)" />

            {/* Spatial Zones Layer (Floor Regions & Boundary Labels) */}
            {showZones && layout.zones && layout.zones.length > 0 && (
              <g className="zones-layer">
                {layout.zones.map((zone) => {
                  const x = zone.x_min * CELL_SIZE;
                  const y = zone.y_min * CELL_SIZE;
                  const w = (zone.x_max - zone.x_min + 1) * CELL_SIZE;
                  const h = (zone.y_max - zone.y_min + 1) * CELL_SIZE;
                  return (
                    <g key={zone.id}>
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill={zone.color}
                        fillOpacity="0.035"
                        stroke={zone.color}
                        strokeWidth="1"
                        strokeDasharray="6 4"
                        strokeOpacity="0.25"
                      />
                      <rect
                        x={x + 8}
                        y={y + 6}
                        width={w - 16}
                        height={16}
                        rx="3"
                        fill="#020617"
                        fillOpacity="0.75"
                        stroke={zone.color}
                        strokeWidth="0.5"
                        strokeOpacity="0.4"
                      />
                      <text
                        x={x + w / 2}
                        y={y + 17}
                        fill={zone.color}
                        fontSize="8.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                        textAnchor="middle"
                        letterSpacing="1"
                      >
                        {zone.name.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Zone Transmitters Layer (Local RF Communication Access Points) */}
            {showTransmitters && layout.transmitters && layout.transmitters.length > 0 && (
              <g className="transmitters-layer">
                {layout.transmitters.map((tx) => {
                  const pos = toPx(tx.position.x, tx.position.y);
                  const isDegraded = tx.status === 'DEGRADED';
                  const txColor = isDegraded ? '#ef4444' : '#06b6d4';
                  return (
                    <g key={tx.id} transform={`translate(${pos.x}, ${pos.y})`}>
                      {/* Transmitter Coverage Radius Circle */}
                      <circle
                        r={tx.coverage_radius * CELL_SIZE}
                        fill={txColor}
                        fillOpacity="0.02"
                        stroke={txColor}
                        strokeWidth="1"
                        strokeDasharray="4 4"
                        strokeOpacity="0.2"
                      />
                      {/* Transmitter Mast Icon */}
                      <circle
                        r="14"
                        fill="#090d16"
                        stroke={txColor}
                        strokeWidth="1.5"
                        strokeOpacity="0.8"
                      />
                      <circle
                        r="4"
                        fill={txColor}
                        className={isDegraded ? 'animate-ping' : 'animate-pulse'}
                        fillOpacity="0.8"
                      />
                      {/* ID Badge */}
                      <rect
                        x="-18"
                        y="-26"
                        width="36"
                        height="11"
                        rx="2"
                        fill="#020617"
                        stroke={txColor}
                        strokeWidth="0.75"
                      />
                      <text
                        x="0"
                        y="-18"
                        fill={isDegraded ? '#fca5a5' : '#a5f3fc'}
                        fontSize="7"
                        fontFamily="monospace"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        📡 {tx.id}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Navigable Edges (Corridors / Highways) */}
            <g className="edges-layer">
              {layout.edges.map((edge, idx) => {
                const srcNode = layout.nodes.find(n => n.id === edge.source);
                const tgtNode = layout.nodes.find(n => n.id === edge.target);
                if (!srcNode || !tgtNode) return null;
                const p1 = toPx(srcNode.x, srcNode.y);
                const p2 = toPx(tgtNode.x, tgtNode.y);

                return (
                  <line
                    key={`edge-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={edge.blocked ? '#ef4444' : '#1e293b'}
                    strokeWidth={edge.blocked ? 3 : 1.5}
                    strokeDasharray={edge.blocked ? '4 3' : undefined}
                    strokeOpacity={edge.blocked ? 0.9 : 0.6}
                  />
                );
              })}
            </g>

            {/* Warehouse Facilities: Docks (West Wall) */}
            <g className="docks-layer">
              {layout.docks.map((dockId) => {
                const node = layout.nodes.find(n => n.id === dockId);
                if (!node) return null;
                const pos = toPx(node.x, node.y);
                return (
                  <g key={dockId} transform={`translate(${pos.x - 30}, ${pos.y - 18})`}>
                    <rect
                      width="60"
                      height="36"
                      rx="3"
                      fill="#0f172a"
                      stroke="#3b82f6"
                      strokeWidth="1.5"
                      strokeDasharray="4 2"
                    />
                    <rect x="2" y="2" width="6" height="32" fill="#2563eb" opacity="0.8" />
                    <text x="34" y="21" fill="#93c5fd" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                      {dockId}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Warehouse Facilities: Charging Stations (East Corner) */}
            <g className="charging-layer">
              {layout.charging_stations.map((chgId) => {
                const node = layout.nodes.find(n => n.id === chgId);
                if (!node) return null;
                const pos = toPx(node.x, node.y);
                return (
                  <g key={chgId} transform={`translate(${pos.x - 16}, ${pos.y - 16})`}>
                    <rect
                      width="32"
                      height="32"
                      rx="4"
                      fill="#1e1b4b"
                      stroke="#8b5cf6"
                      strokeWidth="1.5"
                    />
                    <text x="16" y="20" fill="#c4b5fd" fontSize="8" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                      ⚡ {chgId}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Warehouse Shelves / Storage Racks */}
            <g className="shelves-layer">
              {layout.shelves.map((shelf) => {
                const p1 = toPx(shelf.x1, shelf.y1);
                const p2 = toPx(shelf.x2, shelf.y2);
                const width = Math.abs(p2.x - p1.x) + CELL_SIZE * 0.8;
                const height = Math.abs(p2.y - p1.y) + CELL_SIZE * 0.8;
                const minX = Math.min(p1.x, p2.x) - CELL_SIZE * 0.4;
                const minY = Math.min(p1.y, p2.y) - CELL_SIZE * 0.4;

                return (
                  <g key={shelf.id} transform={`translate(${minX}, ${minY})`}>
                    <rect
                      width={width}
                      height={height}
                      rx="3"
                      fill="#0f172a"
                      stroke="#334155"
                      strokeWidth="1.5"
                    />
                    <rect
                      width={width}
                      height={height}
                      rx="3"
                      fill="url(#shelf-hatch)"
                      opacity="0.25"
                    />
                    <text
                      x={width / 2}
                      y={height / 2 + 4}
                      fill="#64748b"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {shelf.label}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Pick Points / Shelf Access Nodes */}
            <g className="pick-points-layer">
              {layout.nodes.filter(n => n.type === 'shelf').map((n) => {
                const pos = toPx(n.x, n.y);
                return (
                  <circle
                    key={n.id}
                    cx={pos.x}
                    cy={pos.y}
                    r="4"
                    fill="#334155"
                    stroke="#475569"
                    strokeWidth="1"
                  />
                );
              })}
            </g>

            {/* Blocked Nodes / Obstacles Overlay */}
            <g className="blocked-layer">
              {layout.nodes.filter(n => n.blocked).map((n) => {
                const pos = toPx(n.x, n.y);
                return (
                  <g key={`blocked-${n.id}`} transform={`translate(${pos.x - 18}, ${pos.y - 18})`}>
                    <rect
                      width="36"
                      height="36"
                      rx="4"
                      fill="url(#hazard-pattern)"
                      stroke="#ef4444"
                      strokeWidth="1.5"
                    />
                    <text x="18" y="22" fill="#ffffff" fontSize="12" textAnchor="middle">
                      ⚠️
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Active Incident Warning Rings */}
            <g className="incidents-layer">
              {incidents.filter(i => i.status === 'ACTIVE').map((inc) => {
                // Find matching robot or location
                const r = robots.find(bot => inc.affected_robots.includes(bot.robot_id));
                if (!r) return null;
                const pos = toPx(r.position.x, r.position.y);
                return (
                  <g key={`inc-ring-${inc.id}`} transform={`translate(${pos.x}, ${pos.y})`}>
                    <circle
                      r="26"
                      fill="none"
                      stroke={inc.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'}
                      strokeWidth="2"
                      strokeDasharray="4 2"
                      className="animate-spin"
                      opacity="0.8"
                    />
                  </g>
                );
              })}
            </g>

            {/* Planned Paths Layer */}
            {showPaths && (
              <g className="planned-paths-layer">
                {robots.map((robot) => {
                  if (!robot.planned_path || robot.planned_path.length < 2) return null;
                  const isSelected = robot.robot_id === selectedRobotId;
                  const pointsStr = robot.planned_path
                    .map(p => {
                      const px = toPx(p.x, p.y);
                      return `${px.x},${px.y}`;
                    })
                    .join(' ');

                  return (
                    <polyline
                      key={`path-${robot.robot_id}`}
                      points={pointsStr}
                      fill="none"
                      stroke={robot.color}
                      strokeWidth={isSelected ? 3 : 1.5}
                      strokeDasharray="4 3"
                      strokeOpacity={isSelected ? 0.9 : 0.4}
                    />
                  );
                })}
              </g>
            )}

            {/* Future Intent Space-Time Layer */}
            {showIntent && (
              <g className="intent-layer">
                {robots.map((robot) => {
                  if (!robot.intent || !robot.intent.planned_path_nodes || robot.intent.planned_path_nodes.length < 2) return null;
                  const coords = robot.intent.planned_path_nodes.map(nid => {
                    const n = layout.nodes.find(node => node.id === nid);
                    return n ? toPx(n.x, n.y) : null;
                  }).filter(Boolean);

                  if (coords.length < 2) return null;
                  const pointsStr = coords.map(c => `${c!.x},${c!.y}`).join(' ');

                  return (
                    <polyline
                      key={`intent-${robot.robot_id}`}
                      points={pointsStr}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth={2}
                      strokeDasharray="2 4"
                      markerEnd="url(#intent-arrow)"
                      opacity="0.7"
                    />
                  );
                })}
              </g>
            )}

            {/* Navigation Nodes & Labels */}
            {showNodeLabels && (
              <g className="node-labels-layer">
                {layout.nodes.map((node) => {
                  const pos = toPx(node.x, node.y);
                  return (
                    <g key={`lbl-${node.id}`} transform={`translate(${pos.x}, ${pos.y})`}>
                      <circle r="2.5" fill="#475569" />
                      <text
                        y="-6"
                        fill="#64748b"
                        fontSize="7"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {node.id}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* AMR Robot Markers */}
            <g className="robots-layer">
              {robots.map((robot) => {
                const pos = toPx(robot.position.x, robot.position.y);
                const isSelected = robot.robot_id === selectedRobotId;
                const statusColor = getStatusColor(robot.status);

                return (
                  <g
                    key={robot.robot_id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedRobotId(robot.robot_id)}
                    className="cursor-pointer transition-transform duration-75"
                  >
                    {/* Selected Ring Pulse */}
                    {isSelected && (
                      <circle
                        r="20"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="2"
                        strokeDasharray="4 2"
                        className="animate-spin"
                        opacity="0.9"
                      />
                    )}

                    {/* Physical Hardware AMR Special Halo */}
                    {robot.is_hardware && (
                      <circle
                        r="23"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                        strokeDasharray="4 2"
                        className="animate-spin"
                        opacity="0.85"
                      />
                    )}

                    {/* Status Halo */}
                    <circle
                      r="15"
                      fill={statusColor}
                      fillOpacity={robot.status === 'ERROR' ? '0.35' : '0.15'}
                      stroke={statusColor}
                      strokeWidth="1.5"
                    />

                    {/* Rotated Robot Body */}
                    <g transform={`rotate(${robot.heading_deg})`}>
                      {/* AMR Chassis */}
                      <rect
                        x="-10"
                        y="-8"
                        width="20"
                        height="16"
                        rx="3"
                        fill="#0f172a"
                        stroke={robot.is_hardware ? '#f59e0b' : robot.color}
                        strokeWidth="2"
                      />
                      {/* Directional Nose Indicator */}
                      <polygon
                        points="10,0 6,-4 6,4"
                        fill={robot.is_hardware ? '#f59e0b' : robot.color}
                      />
                      {/* Carried Cargo Payload */}
                      {robot.load_kg > 0 && (
                        <rect
                          x="-5"
                          y="-4"
                          width="10"
                          height="8"
                          rx="1"
                          fill="#f59e0b"
                          opacity="0.85"
                        />
                      )}
                    </g>

                    {/* Physical Pi Marker Tag */}
                    {robot.is_hardware && (
                      <g>
                        <rect
                          x="-21"
                          y="-28"
                          width="42"
                          height="8.5"
                          rx="2"
                          fill="#451a03"
                          stroke="#f59e0b"
                          strokeWidth="0.75"
                        />
                        <text
                          x="0"
                          y="-21.5"
                          fill="#fef3c7"
                          fontSize="5.5"
                          fontFamily="monospace"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          ★ PHYSICAL PI
                        </text>
                      </g>
                    )}

                    {/* Robot ID Badge */}
                    <rect
                      x="-14"
                      y="-18"
                      width="28"
                      height="9"
                      rx="2"
                      fill="#020617"
                      stroke={robot.is_hardware ? '#f59e0b' : '#1e293b'}
                      strokeWidth="0.75"
                    />
                    <text
                      x="0"
                      y="-11"
                      fill="#f8fafc"
                      fontSize="7"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {robot.robot_id}
                    </text>

                    {/* Mini Battery Level Bar */}
                    <rect x="-10" y="11" width="20" height="3" rx="1" fill="#1e293b" />
                    <rect
                      x="-10"
                      y="11"
                      width={(robot.battery / 100) * 20}
                      height="3"
                      rx="1"
                      fill={robot.battery < 25 ? '#ef4444' : robot.battery < 50 ? '#f59e0b' : '#10b981'}
                    />
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
