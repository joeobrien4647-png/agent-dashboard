'use client';

import { useState, useEffect } from 'react';

interface Agent {
  id: string;
  name: string;
  emoji: string;
  description: string;
  model: string;
  modelTier: string;
  status?: 'idle' | 'working' | 'error';
  currentTask?: string;
  lastActive?: string;
}

interface RoleCard {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  domain: string;
  inputs: string[];
  outputs: string[];
  boundaries: string[];
  escalation: string[];
}

interface Session {
  sessionKey: string;
  label?: string;
  agentId?: string;
  status: string;
  lastMessage?: string;
}

const MODEL_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  opus: { bg: 'bg-purple-500/20', text: 'text-purple-400', label: 'Opus' },
  sonnet: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'Sonnet' },
  haiku: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Haiku' },
};

const STATUS_COLORS: Record<string, string> = {
  idle: 'bg-zinc-500',
  working: 'bg-green-500 animate-pulse',
  error: 'bg-red-500',
};

export default function AgentDashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [roles, setRoles] = useState<RoleCard[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [selectedRole, setSelectedRole] = useState<RoleCard | null>(null);
  const [taskInput, setTaskInput] = useState('');
  const [spawning, setSpawning] = useState(false);
  const [view, setView] = useState<'grid' | 'roles'>('grid');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [agentsRes, rolesRes] = await Promise.all([
        fetch('/api/agents'),
        fetch('/api/roles'),
      ]);
      const agentsData = await agentsRes.json();
      const rolesData = await rolesRes.json();
      
      const agentsWithStatus = (agentsData.agents || []).map((agent: Agent) => ({
        ...agent,
        status: 'idle' as const,
        currentTask: null,
        lastActive: null,
      }));
      
      setAgents(agentsWithStatus);
      setRoles(rolesData.roles || []);
      setSessions([]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const spawnTask = async () => {
    if (!selectedAgent || !taskInput.trim()) return;
    
    setSpawning(true);
    try {
      const res = await fetch('/api/spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: selectedAgent.id,
          task: taskInput,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTaskInput('');
        setSelectedAgent(null);
        fetchData();
      }
    } catch (error) {
      console.error('Error spawning task:', error);
    } finally {
      setSpawning(false);
    }
  };

  const getRoleForAgent = (agentId: string): RoleCard | undefined => {
    return roles.find(r => r.id === agentId || r.name.toLowerCase() === agentId.toLowerCase());
  };

  const workingCount = agents.filter(a => a.status === 'working').length;
  const modelCounts = {
    opus: agents.filter(a => a.modelTier === 'opus').length,
    sonnet: agents.filter(a => a.modelTier === 'sonnet').length,
    haiku: agents.filter(a => a.modelTier === 'haiku').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-400">Loading agents...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="bg-zinc-900 border-b border-zinc-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              🏢 Mini HQ
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              {agents.length} agents • {workingCount} working
            </p>
          </div>
          <div className="flex items-center gap-6">
            {/* View Toggle */}
            <div className="flex bg-zinc-800 rounded-lg p-1">
              <button
                onClick={() => setView('grid')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  view === 'grid' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Grid
              </button>
              <button
                onClick={() => setView('roles')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  view === 'roles' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Role Cards
              </button>
            </div>
            {/* Model counts */}
            <div className="flex gap-4 text-sm">
              <div className={`px-3 py-1 rounded-full ${MODEL_COLORS.opus.bg} ${MODEL_COLORS.opus.text}`}>
                🧠 {modelCounts.opus} Opus
              </div>
              <div className={`px-3 py-1 rounded-full ${MODEL_COLORS.sonnet.bg} ${MODEL_COLORS.sonnet.text}`}>
                ⚡ {modelCounts.sonnet} Sonnet
              </div>
              <div className={`px-3 py-1 rounded-full ${MODEL_COLORS.haiku.bg} ${MODEL_COLORS.haiku.text}`}>
                🏃 {modelCounts.haiku} Haiku
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6">
        {view === 'grid' ? (
          /* Agent Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {agents.map(agent => {
              const role = getRoleForAgent(agent.id);
              return (
                <div
                  key={agent.id}
                  className={`bg-zinc-900 rounded-xl p-4 border border-zinc-800 transition-all hover:border-zinc-700 hover:bg-zinc-800/50 ${
                    selectedAgent?.id === agent.id ? 'ring-2 ring-purple-500' : ''
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{agent.emoji}</span>
                      <div>
                        <h3 className="font-semibold">{agent.name}</h3>
                        <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${MODEL_COLORS[agent.modelTier]?.bg} ${MODEL_COLORS[agent.modelTier]?.text}`}>
                          {MODEL_COLORS[agent.modelTier]?.label}
                        </div>
                      </div>
                    </div>
                    <div className={`w-3 h-3 rounded-full ${STATUS_COLORS[agent.status || 'idle']}`} />
                  </div>

                  {/* Description */}
                  <p className="text-zinc-500 text-sm mb-3 line-clamp-2">
                    {agent.description}
                  </p>

                  {/* Current Task */}
                  {agent.status === 'working' && agent.currentTask && (
                    <div className="bg-zinc-800 rounded-lg p-2 text-xs text-zinc-400 mb-3">
                      <span className="text-green-400">▶</span> {agent.currentTask}...
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 mt-auto">
                    <button
                      onClick={() => setSelectedAgent(agent)}
                      className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-1.5 rounded-lg text-xs transition-colors"
                    >
                      Assign Task
                    </button>
                    {role && (
                      <button
                        onClick={() => setSelectedRole(role)}
                        className="px-3 py-1.5 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded-lg text-xs transition-colors"
                      >
                        Role Card
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Role Cards View */
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold mb-2">Meet the Team</h2>
              <p className="text-zinc-400">{agents.length} AI agents, each with a real role and real boundaries</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {roles.map(role => {
                const agent = agents.find(a => 
                  a.id === role.id || a.name.toLowerCase() === role.name.toLowerCase()
                );
                return (
                  <div
                    key={role.id}
                    onClick={() => setSelectedRole(role)}
                    className="bg-zinc-900 rounded-xl p-5 border border-zinc-800 cursor-pointer transition-all hover:border-purple-500/50 hover:bg-zinc-800/50"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-4xl">{role.emoji}</span>
                      <div>
                        <h3 className="font-bold text-lg">{role.name}</h3>
                        {agent && (
                          <div className={`text-xs px-2 py-0.5 rounded-full inline-block ${MODEL_COLORS[agent.modelTier]?.bg} ${MODEL_COLORS[agent.modelTier]?.text}`}>
                            {MODEL_COLORS[agent.modelTier]?.label}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-zinc-400 text-sm italic mb-4">"{role.tagline}"</p>
                    
                    <div className="text-xs text-zinc-500 mb-3">
                      <span className="text-zinc-400 font-medium">Domain:</span> {role.domain.slice(0, 60)}...
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5">
                      {role.outputs.slice(0, 3).map((output, i) => (
                        <span key={i} className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">
                          {output.slice(0, 20)}
                        </span>
                      ))}
                    </div>
                    
                    <div className="mt-4 text-center">
                      <span className="text-purple-400 text-xs uppercase tracking-wide">View Role Card →</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Sessions */}
        {sessions.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Active Sessions ({sessions.filter(s => s.status === 'active').length})
            </h2>
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 divide-y divide-zinc-800">
              {sessions.filter(s => s.status === 'active').slice(0, 5).map(session => (
                <div key={session.sessionKey} className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-medium">{session.label || session.sessionKey.slice(0, 8)}</span>
                    <span className="text-zinc-500 ml-2 text-sm">{session.agentId}</span>
                  </div>
                  <span className="text-xs text-green-400">Active</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Spawn Task Modal */}
      {selectedAgent && !selectedRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedAgent(null)}>
          <div className="bg-zinc-900 rounded-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">{selectedAgent.emoji}</span>
              <div>
                <h2 className="text-xl font-semibold">{selectedAgent.name}</h2>
                <p className="text-zinc-500 text-sm">{selectedAgent.description}</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-zinc-400 mb-2">Assign a task</label>
              <textarea
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="What should this agent do?"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 resize-none"
                rows={4}
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedAgent(null)}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={spawnTask}
                disabled={spawning || !taskInput.trim()}
                className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-zinc-700 disabled:cursor-not-allowed py-2 rounded-lg font-medium transition-colors"
              >
                {spawning ? 'Spawning...' : '🚀 Spawn Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Card Modal */}
      {selectedRole && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelectedRole(null)}>
          <div className="bg-zinc-900 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 p-6 border-b border-zinc-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-purple-400 uppercase tracking-wide font-medium">Role Card</span>
                <button 
                  onClick={() => setSelectedRole(null)}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-5xl">{selectedRole.emoji}</span>
                <div>
                  <h2 className="text-2xl font-bold">{selectedRole.name}</h2>
                  <p className="text-zinc-400 italic">"{selectedRole.tagline}"</p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Domain */}
              <div>
                <h3 className="text-xs text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                  Domain
                </h3>
                <p className="text-white bg-zinc-800 rounded-lg p-3">
                  {selectedRole.domain}
                </p>
              </div>

              {/* Inputs */}
              <div>
                <h3 className="text-xs text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  Inputs
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRole.inputs.map((input, i) => (
                    <span key={i} className="px-3 py-1.5 bg-blue-500/20 text-blue-300 rounded-lg text-sm">
                      {input}
                    </span>
                  ))}
                </div>
              </div>

              {/* Outputs */}
              <div>
                <h3 className="text-xs text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Outputs
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRole.outputs.map((output, i) => (
                    <span key={i} className="px-3 py-1.5 bg-green-500/20 text-green-300 rounded-lg text-sm">
                      {output}
                    </span>
                  ))}
                </div>
              </div>

              {/* Boundaries */}
              <div>
                <h3 className="text-xs text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  Boundaries (Can't Touch)
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRole.boundaries.map((boundary, i) => (
                    <span key={i} className="px-3 py-1.5 bg-red-500/20 text-red-300 rounded-lg text-sm">
                      ❌ {boundary}
                    </span>
                  ))}
                </div>
              </div>

              {/* Escalation */}
              <div>
                <h3 className="text-xs text-zinc-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                  Escalation Triggers
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRole.escalation.map((trigger, i) => (
                    <span key={i} className="px-3 py-1.5 bg-yellow-500/20 text-yellow-300 rounded-lg text-sm">
                      ⚠️ {trigger}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Refresh Indicator */}
      <div className="fixed bottom-6 right-6 text-zinc-600 text-xs">
        Auto-refreshes every 10s
      </div>
    </div>
  );
}
