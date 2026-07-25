import React, { useState } from 'react';
import { Navbar, TabType } from './components/Navbar';
import { AuditPlayground } from './components/AuditPlayground';
import { ApiDocs } from './components/ApiDocs';
import { TestSuiteViewer } from './components/TestSuiteViewer';
import { TaskBArchitecture } from './components/TaskBArchitecture';
import { MetricsAndLogs } from './components/MetricsAndLogs';
import { Footer } from './components/Footer';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('playground');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {activeTab === 'playground' && <AuditPlayground />}
        {activeTab === 'apidocs' && <ApiDocs />}
        {activeTab === 'tests' && <TestSuiteViewer />}
        {activeTab === 'architecture' && <TaskBArchitecture />}
        {activeTab === 'logs' && <MetricsAndLogs />}
      </main>

      <Footer />
    </div>
  );
}
