import React from 'react';
import { WarehouseMap } from '../components/WarehouseMap';
import { RobotDetailPanel } from '../components/RobotDetailPanel';
import { FleetIntelligenceStream } from '../components/FleetIntelligenceStream';

export const OverviewPage: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 overflow-hidden">
      {/* Upper Workspace: Map + Robot Detail Telemetry Panel */}
      <div className="flex-1 flex min-h-0">
        <WarehouseMap />
        <RobotDetailPanel />
      </div>

      {/* Lower Workspace: Live Fleet Intelligence & Coordination Stream */}
      <FleetIntelligenceStream />
    </div>
  );
};
