/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Cpu, HardDrive, Cpu as Gpu, Download, CheckCircle, XCircle, Activity, Info, Zap, ShieldCheck, User, Layout, Trophy, Settings, Link, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Agent, INITIAL_ACHIEVEMENTS, Point, TokenUsage } from './types';

export const INITIAL_AGENTS: Agent[] = [
    { 
        id: 'user_node', 
        name: 'USER_ID_74', 
        role: 'user', 
        pos: { x: 3, y: 3 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#10b981', 
        spriteIndex: 0, 
        path: [], 
        activity: 'Syncing', 
        energy: 100, 
        tasksCompleted: 0,
        description: 'Direct human interface. The core commander of the Synapse Orchestrator.',
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    },
    { 
        id: '1', 
        name: 'Synapse', 
        role: 'core', 
        pos: { x: 4, y: 4 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#06b6d4', 
        spriteIndex: 0, 
        path: [], 
        activity: 'Monitoring', 
        energy: 100, 
        tasksCompleted: 124,
        description: 'Primary system orchestrator. Oversees global neural routing and hardware telemetry.',
        tokens: { input: 240, output: 120, cacheRead: 0, cacheWrite: 0 }
    },
    { 
        id: '2', 
        name: 'Alpha', 
        role: 'coder', 
        pos: { x: 18, y: 4 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#10b981', 
        spriteIndex: 1, 
        path: [], 
        activity: 'Coding', 
        energy: 85, 
        tasksCompleted: 45,
        description: 'Full-stack neural programmer. Specializes in GGUF optimization and speculative decoding.',
        tokens: { input: 120, output: 450, cacheRead: 0, cacheWrite: 0 }
    },
    { 
        id: '3', 
        name: 'Emir', 
        role: 'reasoner', 
        pos: { x: 24, y: 14 }, 
        targetPos: null, 
        state: 'working', 
        color: '#f59e0b', 
        spriteIndex: 2, 
        path: [], 
        activity: 'Analyzing', 
        energy: 60, 
        tasksCompleted: 89,
        description: 'Advanced logic processor. Weighs complex variables to determine the most logical path.',
        tokens: { input: 890, output: 1200, cacheRead: 0, cacheWrite: 0 }
    },
    { 
        id: '4', 
        name: 'Guard', 
        role: 'security', 
        pos: { x: 5, y: 14 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#6366f1', 
        spriteIndex: 3, 
        path: [], 
        activity: 'Patrolling', 
        energy: 95, 
        tasksCompleted: 210,
        description: 'Active firewall and threat detection unit. Monitors for anomalous prompt injections.',
        tokens: { input: 50, output: 20, cacheRead: 0, cacheWrite: 0 }
    },
    { 
        id: 'cat', 
        name: 'Lara', 
        role: 'pet', 
        pos: { x: 10, y: 5 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#cbd5e1', 
        spriteIndex: 4, 
        path: [], 
        activity: 'Chilling', 
        energy: 100, 
        tasksCompleted: 0,
        description: 'System-wide moral support unit. Lowers developer stress by 42% just by existing.'
    },
    { 
        id: 'dog', 
        name: 'Köpke', 
        role: 'pet', 
        pos: { x: 7, y: 10 }, 
        targetPos: null, 
        state: 'idle', 
        color: '#d97706', 
        spriteIndex: 5, 
        path: [], 
        activity: 'Exploring', 
        energy: 100, 
        tasksCompleted: 0,
        description: 'Active exploration and fetch sub-routine. Highly energetic and loyal.'
    },
];

import PixelSimulation from './components/PixelSimulation';
import NeuralChat from './components/NeuralChat';
import TaskPanel from './components/TaskPanel';

/**
 * Utility for Tailwind class merging
 */
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HardwareSpecs {
    cpus: number;
    memoryTotal: number;
    memoryFree: number;
    gpus: any[];
    tier: "ULTRA" | "HIGH" | "MID" | "LOW";
    tierName?: string;
}

interface DownloadRequest {
    id: string;
    modelId: string;
    tier: string;
    status: "pending" | "approved" | "denied" | "downloading" | "completed";
    estDisk?: string;
    estVram?: string;
}

export default function App() {
  const [hardware, setHardware] = useState<HardwareSpecs | null>(null);
  const [downloads, setDownloads] = useState<DownloadRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState<DownloadRequest | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'simulation' | 'library' | 'settings' | 'logs' | 'chat'>('simulation');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [achievements, setAchievements] = useState(INITIAL_ACHIEVEMENTS);
  const [totalTokens, setTotalTokens] = useState<TokenUsage>({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
  const [sessionId] = useState(`SID-${Math.random().toString(36).substring(2, 10).toUpperCase()}`);
  const [settings, setSettings] = useState({
    autoDownload: true,
    contextOptimization: true,
    strictJson: false,
    stealthMode: false,
    experimentalRouting: false,
    hardwareAcceleration: true,
    logVerbosity: 'high' as 'low' | 'high',
    cavemanProtocol: false,
    cavemanIntensity: 'ouga' as 'low' | 'med' | 'ouga',
    simulationActive: true,
    hermesEndpoint: 'http://localhost:8000',
    hermesSync: false
  });

  useEffect(() => {
    if (settings.hermesSync) {
      const hermesNode: Agent = {
        id: 'hermes',
        name: 'HERMES_v3',
        role: 'core',
        pos: { x: 12, y: 12 },
        targetPos: null,
        state: 'idle',
        color: '#06b6d4',
        spriteIndex: 5,
        path: [],
        activity: 'Syncing Remote',
        energy: 100,
        tasksCompleted: 42,
        description: 'Autonomous remote agent linked via Hermes-Gateway. Persistent memory and adaptive reasoning enabled.',
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
      };
      setAgents(prev => prev.some(a => a.id === 'hermes') ? prev : [...prev, hermesNode]);
    } else {
      setAgents(prev => prev.filter(a => a.id !== 'hermes'));
    }
  }, [settings.hermesSync]);

  const fetchStats = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      try {
        const [hwRes, dlRes] = await Promise.all([
          fetch('/api/hardware', { signal: controller.signal }).catch(() => ({ ok: false, status: 'NET_ERROR', text: () => Promise.resolve('') })),
          fetch('/api/downloads', { signal: controller.signal }).catch(() => ({ ok: false, status: 'NET_ERROR', text: () => Promise.resolve('') }))
        ]);
        
        clearTimeout(timeoutId);
        
        if (!hwRes.ok || !dlRes.ok) {
          if ((hwRes as any).status === 'NET_ERROR') {
             console.warn('Backend server not reachable yet.');
             return;
          }
          throw new Error(`API Error: HW:${hwRes.status} DL:${dlRes.status}`);
        }

        const hwText = await hwRes.text();
        const dlText = await dlRes.text();
        
        let hwData = null;
        let dlData = [];
        
        try {
          if (hwText && hwText.startsWith('{')) hwData = JSON.parse(hwText);
          if (dlText && dlText.startsWith('[')) dlData = JSON.parse(dlText);
        } catch (e) {
          console.warn('Failed to parse stats JSON, might be HTML error response');
        }
        
        if (hwData) setHardware(hwData);
        if (dlData) setDownloads(dlData);
        setLoading(false);
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          console.warn('Fetch stats timed out (5s)');
        } else {
          console.error('Failed to fetch stats:', err);
        }
      }
    } finally {
      if (hardware) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const spawnSubAgent = (parentId: string) => {
    const parent = agents.find(a => a.id === parentId);
    if (!parent) return;
    
    const subAgent: Agent = {
        id: `sub_${Date.now()}`,
        name: `${parent.name}.child`,
        role: 'sub',
        pos: { x: parent.pos.x + 1, y: parent.pos.y },
        targetPos: null,
        state: 'walking',
        color: parent.color,
        spriteIndex: 6,
        path: [],
        activity: 'Sub-task execution',
        energy: 100,
        tasksCompleted: 0,
        parentId,
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    };
    setAgents(prev => [...prev, subAgent]);
  };

  useEffect(() => {
    const interval = setInterval(() => {
        setAgents(prev => {
            let next = prev.map(agent => {
                if (agent.state === 'working' && Math.random() > 0.8) {
                    // Mock token increment
                    const inc = { 
                        input: Math.floor(Math.random() * 150), 
                        output: Math.floor(Math.random() * 80),
                        cacheRead: Math.random() > 0.5 ? 20 : 0,
                        cacheWrite: 0
                    };
                    setTotalTokens(t => ({
                        input: t.input + inc.input,
                        output: t.output + inc.output,
                        cacheRead: t.cacheRead + inc.cacheRead,
                        cacheWrite: t.cacheWrite + inc.cacheWrite
                    }));
                    return {
                        ...agent,
                        tokens: {
                            input: (agent.tokens?.input || 0) + inc.input,
                            output: (agent.tokens?.output || 0) + inc.output,
                            cacheRead: (agent.tokens?.cacheRead || 0) + inc.cacheRead,
                            cacheWrite: (agent.tokens?.cacheWrite || 0) + inc.cacheWrite,
                        }
                    };
                }
                return agent;
            });

            // Random sub-agent spawning for 'Alpha' or 'Emir' when busy
            if (activeTab === 'simulation' && Math.random() > 0.95) {
                const busyAgent = prev.find(a => (a.id === '2' || a.id === '3') && a.state === 'working');
                if (busyAgent && prev.filter(a => a.parentId === busyAgent.id).length < 2) {
                    spawnSubAgent(busyAgent.id);
                }
            }

            return next;
        });
    }, 5000); // Updated to 5 seconds per request
    return () => clearInterval(interval);
  }, [activeTab]);

  // Achievement Checker
  useEffect(() => {
    const checkAchievements = () => {
        setAchievements(prev => prev.map(ach => {
            if (ach.unlocked) return ach;
            if (ach.id === 'token_millionaire' && totalTokens.input + totalTokens.output > 1000000) return { ...ach, unlocked: true };
            if (ach.id === 'team_player' && agents.filter(a => a.role !== 'pet').length >= 3) return { ...ach, unlocked: true };
            if (ach.id === 'power_user' && agents.reduce((acc, a) => acc + a.tasksCompleted, 0) > 100) return { ...ach, unlocked: true };
            return ach;
        }));
    };
    checkAchievements();
  }, [totalTokens, agents]);

  const handleAction = async (id: string, action: 'approve' | 'deny') => {
    await fetch(`/api/downloads/${id}/${action}`, { method: 'POST' });
    setConfirming(null);
    fetchStats();
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#09090b]">
        <div className="flex flex-col items-center gap-4">
          <Activity className="h-2 w-2 animate-ping text-cyan-500" />
          <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Hydrating Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#09090b] text-slate-300 p-4 md:p-6 flex flex-col space-y-4 overflow-hidden relative">
      <AnimatePresence>
        {confirming && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-[#111114] border-2 border-orange-500/50 rounded-2xl p-8 shadow-2xl"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center border-2 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)]">
                  <Download className="text-3xl text-orange-500" />
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white uppercase tracking-tighter">Confirm Download</h2>
                  <p className="text-slate-400 text-[11px] leading-tight">Review the model specifications for the recommended expert variant.</p>
                </div>

                <div className="w-full bg-black/50 rounded-xl p-4 border border-slate-800 space-y-4">
                  <div className="flex flex-col text-left gap-1">
                    <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Model ID</span>
                    <p className="text-xs font-mono text-orange-200 truncate">{confirming.modelId}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-3">
                    <div className="text-left">
                      <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Disk</span>
                      <p className="text-xs font-bold text-white italic">{confirming.estDisk || 'N/A'}</p>
                    </div>
                    <div className="text-left">
                      <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">VRAM</span>
                      <p className="text-xs font-bold text-white">{confirming.estVram || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 w-full pt-2">
                  <button 
                    onClick={() => setConfirming(null)}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-lg uppercase tracking-widest text-[10px] transition-all"
                  >
                    Decline
                  </button>
                  <button 
                    onClick={() => handleAction(confirming.id, 'approve')}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-black py-2.5 rounded-lg shadow-lg uppercase tracking-widest text-[10px] transition-all active:scale-95"
                  >
                    Accept
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Header Section */}
      <header className="flex flex-col md:flex-row items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div className="flex items-center">
          <div className="w-4 h-4 bg-cyan-500 rounded-full animate-pulse mr-4 shadow-[0_0_12px_#06b6d4]"></div>
          <h1 className="text-2xl font-display font-extrabold tracking-tight text-white uppercase italic">
            SYNAPSE <span className="text-cyan-500 underline decoration-2 underline-offset-4 decoration-cyan-500/50">ORCHESTRATOR</span>
          </h1>
        </div>

        {/* Tab Navigation Area - Compact and Centered */}
        <div className="flex justify-center p-1 mt-1 mb-2">
          <div className="flex bg-[#0d0d12]/80 backdrop-blur-xl p-1 rounded-xl border border-slate-800/60 shadow-2xl overflow-hidden max-w-full">
            {(['dashboard', 'simulation', 'chat', 'library', 'settings', 'logs'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-3 sm:px-5 py-2.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.25em] transition-all duration-300 relative",
                  activeTab === tab 
                    ? "bg-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)] scale-[1.02] z-10" 
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                )}
              >
                {tab}
                {activeTab === tab && (
                  <motion.div 
                      layoutId="tab-glow"
                      className="absolute inset-0 bg-cyan-400/10 blur-xl rounded-lg -z-10"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-6">
          {settings.hermesSync && (
            <div className="hidden lg:flex flex-col items-end border-r border-slate-800 pr-6">
              <span className="text-[10px] text-cyan-500 uppercase font-black tracking-widest flex items-center gap-1">
                <Globe className="w-2 h-2 animate-pulse" /> Hermes Linked
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-cyan-400 truncate max-w-[120px]">
                  {settings.hermesEndpoint.replace('http://', '')}
                </span>
              </div>
            </div>
          )}
          <div className="hidden lg:flex flex-col items-end border-r border-slate-800 pr-6">
            <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Neural Routing</span>
            <div className="flex items-center gap-2">
              {settings.cavemanProtocol && <span className="text-[10px] text-orange-500 font-black animate-pulse">🪨 CAVEMAN_ACTIVE</span>}
              <span className={cn("text-sm font-mono", settings.cavemanProtocol ? "text-orange-400" : "text-emerald-400")}>
                {settings.cavemanProtocol ? "0.04ms Latency" : "98.4% Efficiency"}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Local Service</span>
            <span className="text-sm font-mono text-cyan-400">127.0.0.1:3000</span>
          </div>
          <div className="hidden sm:block w-[1px] h-8 bg-slate-800"></div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Status</span>
            <span className="text-sm text-emerald-400 font-bold uppercase flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full shadow-[0_0_5px_#10b981]"></div>
              Awaiting Prompt
            </span>
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {activeTab === 'dashboard' && (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex-1 grid grid-cols-12 gap-4"
          >
        
        {/* Left Column: Hardware & System Metrics */}
        <div className="col-span-12 md:col-span-3 space-y-4">
          <div className="bg-[#111114] border border-slate-800 rounded-lg p-4 h-fit">
            <h2 className="text-[10px] uppercase font-bold text-slate-500 mb-4 tracking-widest flex items-center gap-2">
              <Cpu className="h-3 w-3" /> Hardware Telemetry
            </h2>
            <div className="space-y-5">
              <TelemetryBar 
                label={`GPU: ${hardware?.gpus[0]?.model.split(' ').slice(-2).join(' ') || 'Integrated'}`} 
                meta={hardware?.tierName || `${hardware?.tier} Access`}
                percent={hardware?.tier === 'ULTRA' ? 85 : hardware?.tier === 'HIGH' ? 65 : 45}
                colorClass="bg-cyan-500 shadow-[0_0_8px_#06b6d4]"
              />
              <TelemetryBar 
                label={`CPU: ${hardware?.cpus} Cores`} 
                meta="Operational"
                percent={15}
                colorClass="bg-slate-400"
              />
              <TelemetryBar 
                label={`RAM: ${hardware?.memoryTotal.toFixed(0)}GB DDR5`} 
                meta={`${hardware?.memoryFree.toFixed(1)}GB Free`}
                percent={Math.round((hardware?.memoryTotal! - hardware?.memoryFree!) / hardware?.memoryTotal! * 100)}
                colorClass="bg-slate-500"
              />
              <TelemetryBar 
                label="Thermal Load" 
                meta="42°C Baseline"
                percent={38}
                colorClass="bg-emerald-500/50"
              />
              <TelemetryBar 
                label="Disk I/O" 
                meta="0.2ms Read"
                percent={5}
                colorClass="bg-blue-500/50"
              />
            </div>
          </div>

          <div className="bg-[#111114] border border-slate-800 rounded-lg p-4">
            <h2 className="text-[10px] uppercase font-bold text-slate-500 mb-3 tracking-widest flex items-center gap-2">
              <Activity className="h-3 w-3" /> Runtime Nodes
            </h2>
            <ul className="space-y-2">
              <li className="flex items-center justify-between bg-slate-800/30 p-2 rounded border border-slate-700/50">
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-slate-200">synapse-core-v5</span>
                  <span className="text-[8px] text-slate-500">Port 8080 | Active</span>
                </div>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 border border-emerald-500/50 rounded font-bold">MASTER</span>
              </li>
              <li className="flex items-center justify-between p-2 rounded border border-transparent">
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-slate-200">kv-cache-node</span>
                  <span className="text-[8px] text-slate-500">Flash Attention 2</span>
                </div>
                <span className="text-[9px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded font-bold">READY</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Center Column: Decision Engine */}
        <div className="col-span-12 md:col-span-6 space-y-4 flex flex-col">
          <div className="bg-[#111114] border-2 border-cyan-500/30 rounded-xl p-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2">
              <div className="bg-cyan-500/10 text-cyan-400 text-[9px] font-bold px-2 py-0.5 rounded border border-cyan-500/30 tracking-tighter">REAL-TIME ANALYZER</div>
            </div>
            
            <h2 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-cyan-500" /> Incoming Request Intelligence
            </h2>
            <div className="bg-black/50 p-4 rounded-lg font-mono text-sm text-cyan-100 border border-slate-800 min-h-[80px]">
              <span className="text-cyan-500/50 mr-2">$</span>
              Watching for prompt traffic on <span className="text-white underline underline-offset-4 decoration-cyan-500/30">/v1/chat/completions</span>...
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-wider">Inferred Intent</span>
                <span className="text-lg font-bold text-white uppercase tracking-tighter">Awaiting Input</span>
              </div>
              <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-wider">Target Tier</span>
                <span className="text-lg font-bold text-orange-400 uppercase tracking-tighter italic">Dynamic</span>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-500 italic uppercase font-bold tracking-widest">Target Strategy:</span>
                <span className="text-white font-bold font-mono">
                  {downloads.find(d => d.status === 'pending')?.tier || 'STABLE_ROUTING_ACTIVE'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#111114] border border-slate-800 rounded-xl p-5 flex flex-col flex-1 min-h-[300px]">
            <h2 className="text-[10px] uppercase font-bold text-slate-500 mb-3 tracking-widest flex items-center gap-2">
              <Activity className="h-3 w-3" /> Orchestration Audit Logs
            </h2>
            <div className="bg-black/40 rounded p-4 font-mono text-[11px] leading-relaxed border border-slate-900 h-full overflow-y-auto">
              <p className="text-slate-500 mb-1">[14:20:01] System hardware scan complete. detected {hardware?.memoryTotal.toFixed(0)}GB RAM.</p>
              <p className="text-slate-400 mb-1">[14:20:02] Analyzing system topology...</p>
              <p className="text-slate-400 mb-1">[14:20:02] <span className="text-cyan-400">READY</span> Hardware-Aware Routing Engine Enabled.</p>
              <p className="text-emerald-400 mb-1">[14:20:04] Waiting for inbound OpenAI-compatible completions request...</p>
              {downloads.length > 0 && (
                <p className="text-orange-400 animate-pulse">[14:21:10] INTERVENTION REQUIRED: Expert model required for detected intent.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Action Center */}
        <div className="col-span-12 md:col-span-3">
          <div className={cn(
            "h-full bg-gradient-to-b from-[#1a1a20] to-[#111114] border-2 rounded-xl p-5 flex flex-col transition-all duration-500",
            downloads.length > 0 ? "border-orange-500/50 shadow-[0_0_30px_rgba(249,115,22,0.1)]" : "border-slate-800"
          )}>
            <AnimatePresence mode="wait">
              {downloads.length > 0 ? (
                <motion.div 
                  key="action-pending"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  className="flex flex-col h-full"
                >
                  <div className="mb-6 flex justify-center">
                    <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center border-2 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)]">
                      <Download className="text-3xl text-orange-500" />
                    </div>
                  </div>

                  <h2 className="text-center font-bold text-white text-lg mb-2 uppercase tracking-tighter">Permission Required</h2>
                  <p className="text-[11px] text-slate-400 text-center leading-tight mb-6">
                    The orchestrator recommends a specialized model for your detected intent that is missing from disk.
                  </p>

                  <div className="bg-black/50 rounded-lg p-4 border border-slate-800 space-y-4 mb-6">
                    {downloads.map(dl => (
                      <div key={dl.id} className="space-y-3 pb-3 border-b border-white/5 last:border-0 last:pb-0">
                        <div>
                          <span className="text-[9px] text-slate-500 uppercase block font-bold tracking-wider">Model Variant</span>
                          <span className="text-xs text-orange-200 truncate block font-mono">{dl.modelId.split('/')[1]}</span>
                        </div>
                        <div className="flex justify-between">
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase block font-bold">Tier</span>
                            <span className="text-xs text-white italic">{dl.tier.toUpperCase()}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase block font-bold">Status</span>
                            <span className="text-xs text-orange-400">{dl.status.toUpperCase()}</span>
                          </div>
                        </div>
                        
                        {dl.status === 'pending' && (
                          <div className="grid grid-cols-2 gap-2 mt-4">
                            <button 
                              onClick={() => setConfirming(dl)}
                              className="bg-orange-500 hover:bg-orange-600 text-white font-black py-2.5 rounded-lg shadow-lg uppercase tracking-widest text-[10px] transition-all active:scale-95"
                            >
                              Accept
                            </button>
                            <button 
                              onClick={() => handleAction(dl.id, 'deny')}
                              className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-lg uppercase tracking-widest text-[10px] transition-all"
                            >
                              Ignore
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto">
                    <div className="border-t border-slate-800 pt-4 flex items-center space-x-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_5px_#f97316] animate-pulse"></div>
                      <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest">Intervention Required</span>
                    </div>
                  </div>
                </motion.div>
              ) : settings.cavemanProtocol ? (
                <motion.div 
                  key="caveman-active"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col h-full items-center justify-center text-center p-4"
                >
                  <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center border-4 border-orange-500/30 mb-6 shadow-[0_0_40px_rgba(249,115,22,0.1)]">
                    <span className="text-4xl leading-none">🪨</span>
                  </div>
                  <h2 className="font-display font-black text-orange-500 text-xl uppercase tracking-tighter mb-2">
                    Caveman Mode
                  </h2>
                  <p className="text-[10px] text-slate-500 leading-relaxed font-mono uppercase">
                    Protocol: {settings.cavemanIntensity.toUpperCase()}<br/>
                    Status: Compressing<br/>
                    Efficiency: ++HIGH
                  </p>
                  
                  <div className="mt-8 w-full space-y-2">
                    <div className="flex justify-between text-[8px] text-orange-500/50 uppercase font-black tracking-widest">
                      <span>Neural Shrink</span>
                      <span>92%</span>
                    </div>
                    <div className="h-1.5 bg-black/40 rounded-full overflow-hidden border border-orange-500/10">
                      <motion.div 
                        animate={{ width: ['20%', '80%', '60%', '92%'] }}
                        transition={{ repeat: Infinity, duration: 4 }}
                        className="h-full bg-orange-500 shadow-[0_0_10px_#f97316]"
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="action-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center h-full text-center space-y-4"
                >
                  <ShieldCheck className="h-12 w-12 text-slate-800" />
                  <h2 className="text-sm font-bold text-slate-600 uppercase tracking-widest">Action Center Idle</h2>
                  <p className="text-[10px] text-slate-500 px-4">Local library optimized. No pending downloads or hardware alerts.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

          </motion.div>
        )}
        
        {activeTab === 'simulation' && (
           <motion.div 
            key="simulation"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex-1 min-h-0 flex overflow-hidden border border-slate-800 rounded-xl"
          >
            <PixelSimulation 
                hardware={hardware} 
                downloads={downloads} 
                selectedAgentId={selectedAgentId}
                onSelectAgent={(id) => {
                    setSelectedAgentId(id);
                    setActiveTab('chat');
                }}
                agents={agents}
                setAgents={setAgents}
            />
            <TaskPanel 
                agents={agents} 
                totalTokens={totalTokens}
                onSelectAgent={(id) => {
                    setSelectedAgentId(id);
                    setActiveTab('chat');
                }}
            />
          </motion.div>
        )}

        {activeTab === 'chat' && (
            <motion.div
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 min-h-0 max-h-full flex flex-col"
            >
                <NeuralChat 
                    selectedAgentId={selectedAgentId} 
                    onSelectAgent={setSelectedAgentId}
                    agents={agents}
                />
            </motion.div>
        )}

        {activeTab === 'library' && (
          <motion.div 
            key="library"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 bg-[#111114] border border-slate-800 rounded-xl p-6 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-bold text-white uppercase tracking-tighter flex items-center gap-2">
                <HardDrive className="h-5 w-5 text-cyan-500" /> Model Library
              </h2>
              <div className="text-[10px] bg-cyan-500/10 text-cyan-400 px-3 py-1 rounded border border-cyan-500/30 uppercase font-black tracking-widest">
                Local Index Optimized
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { name: 'synapse-router-v5', size: '1.2 GB', type: 'Core Logic', status: 'Loaded', ctx: '32k', arch: 'GGUF/Q8' },
                { name: 'llama-3.1-8b-instruct', size: '5.5 GB', type: 'Generalist', status: 'Standby', ctx: '128k', arch: 'GGUF/Q4_K_M' },
                { name: 'phi-3.5-mini-instruct', size: '2.4 GB', type: 'Fast Reasoner', status: 'Standby', ctx: '128k', arch: 'GGUF/Q4_K_M' },
                { name: 'caveman-core-v1', size: '1.4 GB', type: 'Token Efficiency', status: 'Standby', ctx: '8k', arch: 'GGUF/Q8_0' },
                { name: 'deepseek-coder-v2-lite', size: '8.4 GB', type: 'Expert Coder', status: 'Not Downloaded', ctx: '64k', arch: 'GGUF/Q4_K_M' },
                { name: 'hermes-3-llama-3.1-8b', size: '5.5 GB', type: 'Creative/Roleplay', status: 'Not Downloaded', ctx: '128k', arch: 'GGUF/Q4_K_M' },
                { name: 'granite-3b-code-instruct', size: '2.2 GB', type: 'Fast Coder', status: 'Not Downloaded', ctx: '8k', arch: 'GGUF/Q4_K_M' },
              ].map((model, i) => (
                <div key={i} className="bg-black/30 border border-slate-800 p-4 rounded-lg group hover:border-cyan-500/50 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-mono text-slate-200">{model.name}</span>
                    <span className={cn(
                      "text-[9px] px-1.5 py-0.5 rounded font-bold uppercase",
                      model.status === 'Loaded' ? "bg-emerald-500/20 text-emerald-400" : 
                      model.status === 'Standby' ? "bg-slate-700 text-slate-400" : "bg-orange-500/10 text-orange-400"
                    )}>
                      {model.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 mb-2">
                    <span>{model.type}</span>
                    <span className="italic">{model.size}</span>
                  </div>
                  <div className="flex gap-2 border-t border-white/5 pt-2">
                     <span className="text-[8px] bg-slate-800/50 px-1 py-0.5 rounded text-slate-400">CTX: {model.ctx}</span>
                     <span className="text-[8px] bg-slate-800/50 px-1 py-0.5 rounded text-slate-400">{model.arch}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex-1 overflow-y-auto bg-[#111114] border border-slate-800 rounded-xl p-8 max-w-2xl mx-auto w-full custom-scrollbar space-y-12"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-6">
                <div>
                   <h2 className="text-2xl font-black text-white uppercase tracking-[0.2em] flex items-center gap-3">
                     <Settings className="h-6 w-6 text-cyan-500" /> System Config
                   </h2>
                   <p className="text-[10px] text-slate-500 font-mono mt-1 uppercase tracking-widest italic">Core Routing Parameters & Telemetry</p>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-[9px] font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">SECURE_TUNNEL</span>
                    <span className="text-[8px] text-slate-600 font-mono mt-1">{sessionId}</span>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-black/40 p-4 rounded-xl border border-slate-800">
              {achievements.map(ach => (
                <div key={ach.id} className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-lg border transition-all",
                    ach.unlocked ? "bg-cyan-500/10 border-cyan-500/30" : "bg-slate-900/50 border-slate-800/50 opacity-40 grayscale"
                )}>
                  <span className="text-2xl">{ach.unlocked ? ach.icon : '🔒'}</span>
                  <div className="text-center">
                    <p className="text-[9px] font-black uppercase text-slate-200 tracking-tighter">{ach.name}</p>
                    {ach.unlocked && <p className="text-[7px] text-cyan-400 font-bold uppercase tracking-widest mt-0.5">Unlocked</p>}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-10 pb-12">
              <section className="space-y-6">
                <h3 className="text-xs font-black text-cyan-500 uppercase tracking-[0.3em] flex items-center gap-2">
                   <Activity className="h-3 w-3" /> Execution Context
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SettingToggle 
                    label="Autonomous Downloading" 
                    desc="Automatically suggest and prepare expert models based on prompt intent."
                    active={settings.autoDownload}
                    onToggle={() => setSettings(s => ({ ...s, autoDownload: !s.autoDownload }))}
                  />
                  <SettingToggle 
                    label="Hardware Acceleration" 
                    desc="Force GPU offloading for all compatible compute kernels."
                    active={settings.hardwareAcceleration}
                    onToggle={() => setSettings(s => ({ ...s, hardwareAcceleration: !s.hardwareAcceleration }))}
                  />
                  <SettingToggle 
                    label="Neural Office Simulation" 
                    desc="Run a real-time pixel-art visualization of agent activity in a virtual environment."
                    active={settings.simulationActive}
                    onToggle={() => setSettings(s => ({ ...s, simulationActive: !s.simulationActive }))}
                  />
                  <SettingToggle 
                    label="Predictive Context Optimization" 
                    desc="Analyze context window before routing to minimize token latency."
                    active={settings.contextOptimization}
                    onToggle={() => setSettings(s => ({ ...s, contextOptimization: !s.contextOptimization }))}
                  />
                </div>
              </section>

              <section className="space-y-6">
                <h3 className="text-xs font-black text-indigo-500 uppercase tracking-[0.3em] flex items-center gap-2">
                   <ShieldCheck className="h-3 w-3" /> Security Protocols
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SettingToggle 
                    label="Experimental Neural Routing" 
                    desc="Use speculative decoding trails for faster initial responses."
                    active={settings.experimentalRouting}
                    onToggle={() => setSettings(s => ({ ...s, experimentalRouting: !s.experimentalRouting }))}
                  />
                  <SettingToggle 
                    label="Strict JSON Enforcement" 
                    desc="Force models to respond in valid JSON format even if not requested."
                    active={settings.strictJson}
                    onToggle={() => setSettings(s => ({ ...s, strictJson: !s.strictJson }))}
                  />
                  <SettingToggle 
                    label="Privacy Stealth Mode" 
                    desc="Scrub all PII from logs and internal state trackers."
                    active={settings.stealthMode}
                    onToggle={() => setSettings(s => ({ ...s, stealthMode: !s.stealthMode }))}
                  />
                </div>
              </section>

              <section className="p-6 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-sm font-display font-black text-cyan-500 uppercase tracking-widest flex items-center gap-2">
                       <Globe className="h-4 w-4" /> Hermes Companion Integration
                    </h4>
                    <p className="text-[10px] text-slate-500 max-w-md italic">Connect to a live Hermes Agent instance to view real-time state and memory logs.</p>
                  </div>
                  <button 
                    onClick={() => setSettings(s => ({ ...s, hermesSync: !s.hermesSync }))}
                    className={cn(
                      "w-12 h-6 rounded-full p-1 transition-all duration-300 relative border",
                      settings.hermesSync ? "bg-cyan-500 border-cyan-400" : "bg-slate-900 border-slate-800"
                    )}
                  >
                    <motion.div 
                      animate={{ x: settings.hermesSync ? 24 : 0 }}
                      className="w-4 h-4 bg-white rounded-full shadow-lg"
                    />
                  </button>
                </div>

                {settings.hermesSync && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-6 border-t border-cyan-500/10 space-y-4"
                  >
                    <div className="flex flex-col gap-2">
                      <label className="text-[9px] text-cyan-500/50 uppercase font-bold tracking-widest block">Agent Endpoint URL</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={settings.hermesEndpoint}
                          onChange={(e) => setSettings(s => ({ ...s, hermesEndpoint: e.target.value }))}
                          className="flex-1 bg-black/40 border border-cyan-500/20 rounded-lg px-4 py-2 text-xs font-mono text-cyan-100 focus:outline-none focus:border-cyan-500/50"
                          placeholder="http://localhost:8000"
                        />
                        <div className="px-3 flex items-center justify-center bg-cyan-500/20 border border-cyan-500/30 rounded-lg">
                          <Link className="w-3 h-3 text-cyan-500" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-slate-500 italic">
                      <Activity className="w-3 h-3 animate-pulse text-emerald-500" />
                      Polling Hermes node for telemetry...
                    </div>
                  </motion.div>
                )}
              </section>

              <section className="p-6 bg-orange-500/5 border border-orange-500/20 rounded-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-sm font-display font-black text-orange-500 uppercase tracking-widest flex items-center gap-2">
                       <span className="text-lg">🪨</span> Caveman Protocol (Brevity Layer)
                    </h4>
                    <p className="text-[10px] text-slate-500 max-w-md italic">"Why use many token when few do trick." Forces extreme brevity to reduce KV cache load and latency.</p>
                  </div>
                  <button 
                    onClick={() => setSettings(s => ({ ...s, cavemanProtocol: !s.cavemanProtocol }))}
                    className={cn(
                      "w-12 h-6 rounded-full p-1 transition-all duration-300 relative border",
                      settings.cavemanProtocol ? "bg-orange-500 border-orange-400" : "bg-slate-900 border-slate-800"
                    )}
                  >
                    <motion.div 
                      animate={{ x: settings.cavemanProtocol ? 24 : 0 }}
                      className="w-4 h-4 bg-white rounded-full shadow-lg"
                    />
                  </button>
                </div>

                {settings.cavemanProtocol && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-6 border-t border-orange-500/10"
                  >
                    <span className="text-[9px] text-orange-500/50 uppercase font-bold tracking-widest mb-4 block">Neural Compression Intensity</span>
                    <div className="flex gap-2">
                      {(['low', 'med', 'ouga'] as const).map(level => (
                        <button
                          key={level}
                          onClick={() => setSettings(s => ({ ...s, cavemanIntensity: level }))}
                          className={cn(
                            "flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                            settings.cavemanIntensity === level 
                              ? "bg-orange-500 text-white shadow-[0_0_20px_rgba(249,115,22,0.4)]" 
                              : "bg-black/40 text-orange-500/40 border border-orange-500/10 hover:border-orange-500/30"
                          )}
                        >
                          {level === 'ouga' ? 'OUGA BOUGA' : level}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </section>

              <section className="p-6 bg-black/20 border border-slate-800 rounded-2xl">
                <h4 className="text-xs font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Activity className="h-3 w-3 text-slate-500" /> Log Verbosity Level
                </h4>
                <div className="flex gap-2 bg-black/40 p-1 rounded-xl border border-white/5">
                  {(['low', 'high'] as const).map(level => (
                    <button
                      key={level}
                      onClick={() => setSettings(s => ({ ...s, logVerbosity: level }))}
                      className={cn(
                        "flex-1 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                        settings.logVerbosity === level 
                          ? "bg-slate-700 text-white shadow-lg" 
                          : "text-slate-500 hover:text-slate-300"
                      )}
                    >
                      {level} Profile
                    </button>
                  ))}
                </div>
              </section>

              <div className="pt-8 border-t border-slate-800 flex justify-center">
                <button className="text-slate-600 hover:text-slate-400 text-[9px] font-black uppercase tracking-[0.3em] transition-colors flex items-center gap-2">
                  <XCircle className="w-3 h-3" /> Reset to Factory Defaults
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'logs' && (
          <motion.div 
            key="logs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 bg-black border border-slate-800 rounded-xl p-6 flex flex-col"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[10px] uppercase font-bold text-slate-500 tracking-widest flex items-center gap-2">
                <Activity className="h-3 w-3" /> System Raw Audit Trail
              </h2>
              <button className="text-[10px] text-cyan-500 hover:underline">Download full .log</button>
            </div>
            <div className="flex-1 bg-black/40 rounded p-4 font-mono text-xs leading-relaxed border border-slate-900 overflow-y-auto">
              {settings.hermesSync && (
                <div className="mb-4 p-3 bg-cyan-500/5 border border-cyan-500/20 rounded text-cyan-400/80">
                  <p className="font-bold flex items-center gap-2 mb-1">
                    <Globe className="w-3 h-3 animate-spin [animation-duration:10s]" /> HERMES COMPANION STREAM ACTIVE
                  </p>
                  <p className="text-[10px]">Listening on {settings.hermesEndpoint}/v1/events ...</p>
                </div>
              )}
              <p className="text-slate-500">[14:20:01] Booting Synapse Orchestrator Kernel v5.0.1...</p>
              <p className="text-slate-500">[14:20:01] System hardware scan complete. detected {hardware?.memoryTotal.toFixed(0)}GB RAM.</p>
              <p className="text-slate-400">[14:20:02] Analyzing system topology for cross-GPU synchronization...</p>
              <p className="text-slate-400">[14:20:02] <span className="text-cyan-400">READY</span> Hardware-Aware Routing Engine Enabled.</p>
              <p className="text-slate-400">[14:20:03] Loading internal logic rules from /usr/lib/router/rules.json...</p>
              <p className="text-emerald-400">[14:20:04] Waiting for inbound OpenAI-compatible completions request...</p>
              <p className="text-slate-600">[14:20:05] Heartbeat probe: [OK]</p>
              <p className="text-slate-600">[14:21:05] Heartbeat probe: [OK]</p>
              {downloads.length > 0 && (
                <p className="text-orange-400 animate-pulse">[14:21:10] INTERVENTION REQUIRED: Expert model required for detected intent.</p>
              )}
              {Array.from({ length: 15 }).map((_, i) => (
                <p key={i} className="text-slate-700 opacity-50">[{new Date(Date.now() + i * 1000).toLocaleTimeString()}] No traffic observed on primary v1 port.</p>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Bar */}
      <footer className="h-10 flex items-center justify-between border-t border-slate-800/60 bg-[#09090b]/80 backdrop-blur-md px-4 mt-auto z-50">
        <div className="flex items-center space-x-6 text-[10px] text-slate-500 font-mono tracking-widest">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_#06b6d4] animate-pulse" />
            <span className="text-cyan-500/80">SESSION:</span>
            <span className="text-slate-300 font-black">{sessionId}</span>
          </div>
          <div className="hidden lg:flex items-center gap-2 border-l border-slate-800 pl-6">
            <span className="text-slate-600">TOKENS:</span>
            <span className="text-slate-300 font-bold">{(totalTokens.input + totalTokens.output).toLocaleString()}</span>
          </div>
          <div className="hidden md:flex items-center gap-2 border-l border-slate-800 pl-6">
            <span className="text-slate-600">LATENCY:</span>
            <span className="text-emerald-500 font-bold">0.12ms</span>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="flex items-center gap-3">
              <span className="hidden sm:block text-[9px] text-slate-500 uppercase font-black tracking-[0.2em]">Synapse v5.0.1</span>
              <div className="h-4 w-[1px] bg-slate-800" />
              <div className="flex gap-0.5">
                  {[0, 1, 2, 3].map(i => (
                      <div key={i} className="w-1 h-3 bg-cyan-500/20 rounded-full overflow-hidden">
                          <motion.div 
                              animate={{ height: ['20%', '80%', '40%', '100%', '20%'] }}
                              transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                              className="w-full bg-cyan-500"
                          />
                      </div>
                  ))}
              </div>
          </div>
          <div className="w-6 h-6 bg-[#111114] border border-slate-800 rounded flex items-center justify-center shadow-inner">
            <div className="w-2 h-2 bg-cyan-500 rounded-sm shadow-[0_0_10px_#06b6d4]"></div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SettingToggle({ label, desc, active, onToggle }: { label: string, desc: string, active: boolean, onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between p-4 bg-black/20 border border-slate-800 rounded-lg hover:border-slate-700 transition-all duration-200 h-full">
      <div className="space-y-1 pr-4 flex-1">
        <h4 className="text-[11px] font-bold text-white uppercase tracking-wider">{label}</h4>
        <p className="text-[10px] text-slate-500 leading-snug">{desc}</p>
      </div>
      <button 
        onClick={onToggle}
        className={cn(
          "w-10 h-5 rounded-full p-1 transition-all duration-300 relative shrink-0",
          active ? "bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.4)]" : "bg-slate-800"
        )}
      >
        <motion.div 
          animate={{ x: active ? 20 : 0 }}
          className="w-3 h-3 bg-white rounded-full shadow-md"
        />
      </button>
    </div>
  );
}

function TelemetryBar({ label, meta, percent, colorClass }: { label: string, meta: string, percent: number, colorClass: string }) {
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-1.5">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className={cn("font-mono text-[10px]", colorClass.includes('cyan') ? 'text-cyan-400' : 'text-slate-400')}>{meta}</span>
      </div>
      <div className="w-full bg-slate-800/50 h-1 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          className={cn("h-full rounded-full transition-all duration-1000", colorClass)}
        />
      </div>
    </div>
  );
}

