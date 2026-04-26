import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Shield, Code, Brain, Zap, Users, Monitor, ChevronRight, HardDrive } from 'lucide-react';
import { Agent, TokenUsage } from '../types';

interface TaskPanelProps {
  agents: Agent[];
  totalTokens: TokenUsage;
  onSelectAgent: (id: string) => void;
}

export default function TaskPanel({ agents, totalTokens, onSelectAgent }: TaskPanelProps) {
  const activeAgents = agents.filter(a => a.role !== 'pet');
  
  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'core': return <Zap className="w-4 h-4 text-cyan-400" />;
      case 'coder': return <Code className="w-4 h-4 text-emerald-400" />;
      case 'reasoner': return <Brain className="w-4 h-4 text-orange-400" />;
      case 'security': return <Shield className="w-4 h-4 text-indigo-400" />;
      case 'sub': return <Monitor className="w-3 h-3 text-slate-400" />;
      default: return null;
    }
  };

  return (
    <div className="w-80 flex flex-col bg-[#0d0d10] border-l border-slate-800 overflow-hidden h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-[#111114]">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Live Orchestration</h2>
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
        </div>
        <p className="text-[9px] text-slate-600 font-mono">NODES_ONLINE: {activeAgents.length}</p>
      </div>

      {/* Agents List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeAgents.map(agent => (
          <div key={agent.id} className="space-y-2">
            <button 
              onClick={() => onSelectAgent(agent.id)}
              className="w-full group bg-black/40 border border-slate-800/50 hover:border-cyan-500/30 p-3 rounded-lg transition-all text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-6 h-6 rounded border flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${agent.color}15`, borderColor: `${agent.color}30` }}
                  >
                    {getRoleIcon(agent.role)}
                  </div>
                  <span className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors uppercase tracking-tight">{agent.name}</span>
                </div>
                <div className="text-[8px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 uppercase font-mono">
                  {agent.state}
                </div>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    animate={{ width: `${agent.energy}%` }}
                  />
                </div>
                <span className="text-[8px] font-mono text-slate-500">{agent.energy}%</span>
              </div>

              <div className="flex items-center justify-between text-[9px] text-slate-500 uppercase tracking-tighter">
                <span className="flex items-center gap-1">
                  <Activity className="w-2.5 h-2.5" /> {agent.activity}
                </span>
                <span>{agent.tasksCompleted} Tasks</span>
              </div>
            </button>

            {/* Sub Agents Indented */}
            {agents.filter(a => a.parentId === agent.id).map(sub => (
               <div key={sub.id} className="ml-6 border-l border-slate-800 pl-4 py-1">
                 <div className="bg-slate-800/30 p-2 rounded border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Monitor className="w-3 h-3 text-cyan-500/50" />
                        <span className="text-[10px] font-bold text-slate-400">{sub.name}</span>
                    </div>
                    <span className="text-[8px] text-emerald-500 animate-pulse font-mono tracking-widest">EXECUTING...</span>
                 </div>
               </div>
            ))}
          </div>
        ))}
      </div>

      {/* Token Usage Stats */}
      <div className="p-4 border-t border-slate-800 bg-[#0d0d10] space-y-4">
        <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">Neural Telemetry</h3>
        
        <div className="space-y-3">
          <TokenMetric label="Inbound Context" value={activeAgents.reduce((acc, a) => acc + (a.tokens?.input || 0), 0)} color="bg-cyan-500" />
          <TokenMetric label="Outbound Generation" value={activeAgents.reduce((acc, a) => acc + (a.tokens?.output || 0), 0)} color="bg-emerald-500" />
          <TokenMetric label="Cache Efficiency" value={activeAgents.reduce((acc, a) => acc + (a.tokens?.cacheRead || 0), 0)} color="bg-indigo-500" />
        </div>

        <div className="pt-2 border-t border-slate-800/50 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[8px] text-slate-600 uppercase font-bold">Total Transmitted</span>
            <span className="text-xs font-mono text-cyan-400">{activeAgents.reduce((acc, a) => acc + (a.tokens?.input || 0) + (a.tokens?.output || 0), 0).toLocaleString()} <span className="text-[9px] text-slate-500">TOKENS</span></span>
          </div>
          <button className="p-2 border border-slate-800 rounded-lg hover:bg-white/5 transition-all">
            <HardDrive className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TokenMetric({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[9px] font-mono">
        <span className="text-slate-500 uppercase tracking-tighter">{label}</span>
        <span className="text-slate-300">{value.toLocaleString()}</span>
      </div>
      <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
        <motion.div 
          className={`h-full ${color}`}
          animate={{ width: `${Math.min(100, (value / 5000) * 100)}%` }} // Scaling for visual representation
        />
      </div>
    </div>
  );
}
