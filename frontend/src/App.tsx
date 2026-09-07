import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SimulationProvider } from './context/SimulationContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { OverviewPage } from './pages/OverviewPage';
import { FleetPage } from './pages/FleetPage';
import { TasksPage } from './pages/TasksPage';
import { SimulationPage } from './pages/SimulationPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { EdgeIntelligencePage } from './pages/EdgeIntelligencePage';
import { EdgeProvider } from './context/EdgeContext';

export function App() {
  return (
    <SimulationProvider>
      <EdgeProvider>
        <Router>
          <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
            {/* Top Persistent Operations Header */}
            <Navbar />

            {/* Body: Sidebar + Main Dynamic Workspace */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <Sidebar />
              <main className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-950">
                <Routes>
                  <Route path="/" element={<OverviewPage />} />
                  <Route path="/fleet" element={<FleetPage />} />
                  <Route path="/tasks" element={<TasksPage />} />
                  <Route path="/simulation" element={<SimulationPage />} />
                  <Route path="/incidents" element={<IncidentsPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/edge" element={<EdgeIntelligencePage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </div>
        </Router>
      </EdgeProvider>
    </SimulationProvider>
  );
}

export default App;
