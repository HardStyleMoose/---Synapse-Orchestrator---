import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Agent, Point, Seat } from '../types';
import { User, Cat, Monitor, Coffee, Layout, Trophy, Armchair, Plus, Palette, Box, Settings, Sliders, ChevronRight, ChevronLeft, Terminal, Activity } from 'lucide-react';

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

interface Furniture {
  id: string;
  type: 'desk' | 'chair' | 'plant' | 'coffee' | 'server' | 'vending' | 'table' | 'shelf' | 'cooler' | 'box' | 'trash' | 'fridge' | 'microwave' | 'sink' | 'printer' | 'sofa' | 'tree' | 'bush' | 'sign' | 'lamp' | 'flower';
  pos: Point;
  size?: { w: number, h: number };
}

const TILE_SIZE = 32;
const GRID_WIDTH = 28;
const GRID_HEIGHT = 18;

interface Room {
    id: string;
    name: string;
    rects: { x: number; y: number; w: number; h: number }[];
    floorColor: string;
    hasWalls?: boolean;
}

interface PixelSimulationProps {
  hardware: HardwareSpecs | null;
  downloads: DownloadRequest[];
  selectedAgentId: string | null;
  onSelectAgent: (id: string) => void;
  agents: Agent[];
  setAgents: React.Dispatch<React.SetStateAction<Agent[]>>;
}

interface PixelTextProps {
    text: string;
    pos: Point;
    color?: string;
    scale?: number;
}

function PixelText({ text, pos, color = '#ffffff', scale = 1 }: PixelTextProps) {
    return (
        <div 
            className="absolute z-0 select-none pointer-events-none"
            style={{
                left: pos.x * TILE_SIZE,
                top: pos.y * TILE_SIZE,
                color: color,
                fontFamily: 'monospace',
                fontSize: 10 * scale,
                fontWeight: 'bold',
                textTransform: 'uppercase',
                letterSpacing: 2,
                opacity: 0.2
            }}
        >
            {text}
        </div>
    );
}

export default function PixelSimulation({ hardware, downloads, selectedAgentId, onSelectAgent, agents, setAgents }: PixelSimulationProps) {
  const [zoom, setZoom] = useState(1);
  const [seatMode, setSeatMode] = useState(false);
  const [layoutMode, setLayoutMode] = useState(false);
  const [costumePickerId, setCostumePickerId] = useState<string | null>(null);
  const [draggingAgentId, setDraggingAgentId] = useState<string | null>(null);
  const [isTaskPanelOpen, setIsTaskPanelOpen] = useState(true);

  const [simLogs, setSimLogs] = useState<{msg: string, time: string}[]>([]);
  const [showHeatmap, setShowHeatmap] = useState(false);
  
  const rooms: Room[] = [
    { id: 'main', name: 'CENTRAL HUB', rects: [{ x: 6, y: 2, w: 12, h: 14 }], floorColor: '#3d3d4d' },
    { id: 'it', name: 'LAB', rects: [{ x: 1, y: 2, w: 5, h: 8 }], floorColor: '#2e2e3e' },
    { id: 'conf', name: 'WAR ROOM', rects: [{ x: 1, y: 11, w: 6, h: 5 }], floorColor: '#1e293b' },
    { id: 'kitchen', name: 'CAFE', rects: [{ x: 19, y: 8, w: 7, h: 4 }], floorColor: '#4a4a5a' },
    { id: 'server', name: 'MAINFRAME', rects: [{ x: 20, y: 13, w: 6, h: 3 }], floorColor: '#000000' },
    { id: 'water', name: 'COOLING POND', rects: [{ x: 23, y: 3, w: 4, h: 3 }], floorColor: '#1e40af' },
  ];

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setSimLogs(prev => [{ msg, time }, ...prev].slice(0, 15));
  };

  const spawnAgentNode = () => {
    const id = `node_${Date.now()}`;
    const newNode: Agent = {
        id,
        name: `NODE_${Math.floor(Math.random() * 9999)}`,
        role: 'sub',
        pos: { x: 10 + Math.random() * 5, y: 8 + Math.random() * 4 },
        targetPos: null,
        state: 'walking',
        color: ['#06b6d4', '#10b981', '#f59e0b', '#6366f1', '#ec4899'][Math.floor(Math.random() * 5)],
        spriteIndex: 0,
        path: [],
        activity: 'Syncing...',
        energy: 100,
        tasksCompleted: 0,
        tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
    };
    setAgents(prev => [...prev, newNode]);
    addLog(`✨ NODE_DEPLOYED: ${newNode.name}`);
  };

  const updateCostumeHue = (id: string, hue: number) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, costume: { ...a.costume, model: a.costume?.model || 'human', hue } } : a));
  };

  const furniture: Furniture[] = [
    // Main Area Desks
    { id: 'd1', type: 'desk', pos: { x: 8, y: 4 } },
    { id: 'd2', type: 'desk', pos: { x: 11, y: 4 } },
    { id: 'd3', type: 'desk', pos: { x: 8, y: 12 } },
    { id: 'd4', type: 'desk', pos: { x: 12, y: 12 } },
    { id: 'd5', type: 'desk', pos: { x: 10, y: 3 } },
    { id: 'd7', type: 'desk', pos: { x: 14, y: 4 } },
    { id: 'd8', type: 'desk', pos: { x: 14, y: 12 } },
    // IT Room
    { id: 'p1', type: 'printer', pos: { x: 1, y: 3 } },
    { id: 'd6', type: 'desk', pos: { x: 2, y: 6 } },
    { id: 'so1', type: 'sofa', pos: { x: 1, y: 8 } },
    { id: 'sh2', type: 'shelf', pos: { x: 1, y: 2 } },
    // Conference Room
    { id: 't1', type: 'table', pos: { x: 2, y: 13 }, size: { w: 4, h: 2 } },
    { id: 'ch1', type: 'chair', pos: { x: 2, y: 12 } },
    { id: 'ch2', type: 'chair', pos: { x: 4, y: 12 } },
    { id: 'ch3', type: 'chair', pos: { x: 2, y: 15 } },
    { id: 'ch4', type: 'chair', pos: { x: 4, y: 15 } },
    // Kitchen
    { id: 'f1', type: 'fridge', pos: { x: 19, y: 8 } },
    { id: 'kt1', type: 'sink', pos: { x: 21, y: 8 } },
    { id: 'kt2', type: 'microwave', pos: { x: 23, y: 8 } },
    { id: 'wc1', type: 'cooler', pos: { x: 19, y: 10 } },
    { id: 't2', type: 'table', pos: { x: 22, y: 10 }, size: { w: 2, h: 1 } },
    // Restroom
    { id: 'rr1', type: 'sink', pos: { x: 19, y: 2 } },
    { id: 'rr2', type: 'sink', pos: { x: 21, y: 2 } },
    // Server
    { id: 's1', type: 'server', pos: { x: 22, y: 14 } },
    { id: 's2', type: 'server', pos: { x: 23, y: 14 } },
    { id: 's3', type: 'server', pos: { x: 24, y: 14 } },
    // General Decor
    { id: 'pl1', type: 'plant', pos: { x: 1, y: 15 } },
    { id: 'pl2', type: 'plant', pos: { x: 6, y: 2 } },
    { id: 'pl3', type: 'plant', pos: { x: 17, y: 2 } },
    { id: 'pl4', type: 'plant', pos: { x: 19, y: 15 } },
    { id: 'pl5', type: 'plant', pos: { x: 26, y: 2 } },
    { id: 'b1', type: 'box', pos: { x: 15, y: 15 } },
    { id: 'b2', type: 'box', pos: { x: 16, y: 15 } },
    { id: 'sh1', type: 'shelf', pos: { x: 15, y: 2 } },
    { id: 'tr1', type: 'trash', pos: { x: 9, y: 3 } },
    { id: 'tr2', type: 'trash', pos: { x: 20, y: 8 } },
    // Nature (Pokemon style)
    { id: 'tree1', type: 'tree', pos: { x: 2, y: 0 }, size: { w: 2, h: 2 } },
    { id: 'tree2', type: 'tree', pos: { x: 25, y: 0 }, size: { w: 2, h: 2 } },
    { id: 'tree3', type: 'tree', pos: { x: 0, y: 16 }, size: { w: 2, h: 2 } },
    { id: 'tree4', type: 'tree', pos: { x: 26, y: 16 }, size: { w: 2, h: 2 } },
    { id: 'bush1', type: 'bush', pos: { x: 10, y: 1 }, size: { w: 2, h: 1 } },
    { id: 'bush2', type: 'bush', pos: { x: 14, y: 1 }, size: { w: 2, h: 1 } },
    { id: 'bush3', type: 'bush', pos: { x: 3, y: 9 }, size: { w: 2, h: 1 } },
    { id: 'bush4', type: 'bush', pos: { x: 20, y: 6 }, size: { w: 2, h: 1 } },
    { id: 'lamp1', type: 'lamp', pos: { x: 18, y: 5 } },
    { id: 'lamp2', type: 'lamp', pos: { x: 7, y: 16 } },
    { id: 'sign1', type: 'sign', pos: { x: 19, y: 12 } },
    { id: 'sign2', type: 'sign', pos: { x: 5, y: 2 } },
    { id: 'fl1', type: 'flower', pos: { x: 2, y: 14 } },
    { id: 'fl2', type: 'flower', pos: { x: 3, y: 14 } },
    { id: 'fl3', type: 'flower', pos: { x: 25, y: 3 } },
    { id: 'fl4', type: 'flower', pos: { x: 25, y: 4 } },
  ];

  // Auto-generate seats from chairs
  const seats: Seat[] = useMemo(() => furniture.filter(f => f.type === 'chair' || f.type === 'sofa').map(f => ({
    id: `seat_${f.id}`,
    pos: f.pos,
    type: f.type === 'sofa' ? 'sofa' : 'chair'
  })), [furniture]);

  const handleSeatAssignment = (agentId: string, seatId: string) => {
    setAgents(prev => prev.map(a => 
      a.id === agentId ? { ...a, assignedSeatId: seatId } : a
    ));
    setSeatMode(false);
    setDraggingAgentId(null);
  };

  const playChime = () => {
    try {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.volume = 0.2;
        audio.play().catch(() => {});
    } catch(e) {}
  };

  // Simulation Loop
  useEffect(() => {
    const interval = setInterval(() => {
      setAgents(prev => prev.map(agent => {
        // Pets logic
        if (agent.role === 'pet') {
             if (Math.random() < 0.05) {
                const nx = Math.max(1, Math.min(GRID_WIDTH - 2, agent.pos.x + (Math.random() - 0.5) * 1.5));
                const ny = Math.max(1, Math.min(GRID_HEIGHT - 2, agent.pos.y + (Math.random() - 0.5) * 1.5));
                return { ...agent, pos: { x: nx, y: ny }, state: 'walking' };
             }
             return { ...agent, state: 'idle' };
        }

        const newEnergy = Math.max(0, agent.energy - 0.01);
        
        // Handle seat movement
        if (agent.assignedSeatId) {
            const seat = furniture.find(f => `seat_${f.id}` === agent.assignedSeatId);
            if (seat && (Math.abs(agent.pos.x - seat.pos.x) > 0.1 || Math.abs(agent.pos.y - seat.pos.y) > 0.1)) {
                const dx = (seat.pos.x - agent.pos.x) * 0.1;
                const dy = (seat.pos.y - agent.pos.y) * 0.1;
                return { ...agent, pos: { x: agent.pos.x + dx, y: agent.pos.y + dy }, state: 'walking', activity: 'Heading to seat', energy: newEnergy };
            }
        }

        if (agent.state === 'idle' && Math.random() < 0.02) {
          const isTired = agent.energy < 40;
          let target: Point;
          if (isTired) {
              const refs = furniture.filter(f => f.type === 'coffee' || f.type === 'vending' || f.type === 'fridge' || f.type === 'cooler');
              target = refs.length > 0 ? refs[Math.floor(Math.random() * refs.length)].pos : { x: 2, y: 2 };
          } else {
              const desks = furniture.filter(f => f.type === 'desk');
              target = desks[Math.floor(Math.random() * desks.length)].pos;
              if (Math.random() < 0.3) target = { x: Math.floor(Math.random() * GRID_WIDTH), y: Math.floor(Math.random() * GRID_HEIGHT) };
          }
          return { ...agent, targetPos: target, state: 'walking', activity: isTired ? 'Refueling' : 'Wandering', energy: newEnergy };
        }

        if (agent.state === 'walking' && agent.targetPos) {
          const dx = agent.targetPos.x - agent.pos.x;
          const dy = agent.targetPos.y - agent.pos.y;
          if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
            const nextState = Math.random() < 0.7 ? 'working' : 'idle';
            if (nextState === 'working' && Math.random() > 0.8) playChime();
            return { ...agent, pos: agent.targetPos, targetPos: null, state: nextState, activity: nextState === 'working' ? 'Busy' : 'Idle', energy: newEnergy };
          }
          const moveX = dx !== 0 ? (dx / Math.abs(dx)) * 0.15 : 0;
          const moveY = dy !== 0 ? (dy / Math.abs(dy)) * 0.15 : 0;
          return { ...agent, pos: { x: agent.pos.x + moveX, y: agent.pos.y + moveY }, energy: newEnergy };
        }

        if (agent.state === 'working') {
            if (Math.random() < 0.01) {
                return { ...agent, state: 'idle', activity: 'Cooling down', energy: newEnergy, tasksCompleted: agent.tasksCompleted + 1, mood: Math.random() > 0.8 ? 'happy' : null };
            }
            // Cycle through sub-states
            const rnd = Math.random();
            if (rnd < 0.05) return { ...agent, state: 'typing', activity: 'Writing context', energy: newEnergy };
            if (rnd < 0.1) return { ...agent, state: 'reading', activity: 'Indexing files', energy: newEnergy };
            if (rnd < 0.15) return { ...agent, state: 'thinking', activity: 'Reasoning...', energy: newEnergy };
        }

        if (agent.state === 'typing' || agent.state === 'reading' || agent.state === 'thinking') {
             if (Math.random() < 0.05) return { ...agent, state: 'working', energy: newEnergy };
        }

        return { ...agent, energy: newEnergy };
      }));
    }, 100);
    return () => clearInterval(interval);
  }, [furniture]);

  return (
    <div className="flex-1 flex flex-col bg-[#0b0b0e] relative overflow-hidden rounded-xl border border-slate-800 shadow-inner">
      {/* Simulation Header */}
      <div className="h-12 border-b border-slate-800 bg-[#111114] flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-cyan-500/10 rounded border border-cyan-500/30 flex items-center justify-center">
              <Monitor className="h-3 w-3 text-cyan-500" />
            </div>
            <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em] font-mono whitespace-nowrap">Neural Office Simulation</span>
          </div>
          <button 
                onClick={() => setSeatMode(!seatMode)}
                className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded border transition-all text-[9px] font-bold uppercase tracking-widest",
                    seatMode ? "bg-cyan-500 text-white border-cyan-400" : "bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200"
                )}
             >
                <Armchair className="h-3 w-3" /> {seatMode ? "Link Seat" : "Seat Mode"}
          </button>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex bg-black/40 rounded border border-slate-800 p-0.5 mr-2">
            <button onClick={() => setZoom(z => Math.max(0.2, z - 0.05))} className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-white transition-colors bg-white/5 rounded-l-sm border-r border-slate-800">-</button>
            <div className="w-12 h-8 flex items-center justify-center text-[10px] font-mono text-slate-400 select-none">{Math.round(zoom * 32)}px</div>
            <button onClick={() => setZoom(z => Math.min(3, z + 0.05))} className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-white transition-colors bg-white/5 rounded-r-sm border-l border-slate-800">+</button>
          </div>
          
          <div className="flex items-center gap-1.5 bg-black/60 p-0.5 rounded-lg border border-slate-800/80 shadow-inner">
            <button 
                onClick={spawnAgentNode}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-white text-[9px] font-black uppercase tracking-tighter transition-all"
            >
                <Plus className="h-3 w-3" /> <span className="hidden sm:inline">Deploy</span> Agent
            </button>
            <button 
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-black uppercase tracking-tighter transition-all",
                    showHeatmap ? "bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]" : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
            >
                <Activity className="h-3 w-3" /> <span className="hidden sm:inline">Neural</span> Heatmap
            </button>
            <button 
                onClick={() => setLayoutMode(!layoutMode)}
                className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-black uppercase tracking-tighter transition-all",
                    layoutMode ? "bg-orange-500 text-white shadow-[0_0_10px_rgba(249,115,22,0.3)]" : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
            >
                <Box className="h-3 w-3" /> <span className="hidden sm:inline">Edit</span> Layout
            </button>
            <button 
                onClick={() => {
                    if (selectedAgentId) setCostumePickerId(selectedAgentId);
                }}
                disabled={!selectedAgentId}
                className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-black uppercase tracking-tighter transition-all",
                    costumePickerId ? "bg-indigo-500 text-white" : "text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-20"
                )}
            >
                <Palette className="h-3 w-3" /> <span className="hidden sm:inline">Customize</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Map Viewport Area */}
            {/* Lighting & Post-processing Overlays */}
            <div className="absolute inset-0 pointer-events-none z-[60] overflow-hidden">
                {/* CRT Scanline Effect */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%)] z-10 bg-[length:100%_2px] pointer-events-none opacity-40"></div>
                
                {/* Animated Scanning Line */}
                <motion.div 
                    animate={{ y: ['0%', '100%'] }}
                    transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                    className="absolute w-full h-[100px] bg-cyan-500/5 blur-xl z-[15] pointer-events-none"
                />

                {/* Vignette */}
                <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(0,0,0,0.7)] z-20 pointer-events-none"></div>
                {/* Subtle Glow */}
                <div className="absolute inset-0 bg-cyan-500/[0.02] mix-blend-screen pointer-events-none"></div>
            </div>

            <div className="flex-1 relative overflow-hidden bg-[#070709] flex items-center justify-center cursor-crosshair group/map">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none" />
            
            {/* Legend / Overlay info */}
            <div className="absolute bottom-6 left-6 z-10 flex flex-col gap-2">
                <div className="bg-black/60 backdrop-blur-md border border-white/5 rounded-lg p-3 shadow-2xl space-y-3">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5 text-emerald-400">
                            <Activity className="w-3 h-3" />
                            <span className="text-[9px] font-black uppercase tracking-widest">Load: {agents.filter(a => a.state === 'working').length * 15}%</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-cyan-400">
                            <User className="w-3 h-3" />
                            <span className="text-[9px] font-black uppercase tracking-widest">Nodes: {agents.length}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 pt-2 border-t border-white/5">
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-cyan-500 rounded-full shadow-[0_0_5px_#06b6d4]" />
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Transit</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-orange-500 rounded-full shadow-[0_0_5px_#f97316]" />
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Compute</span>
                        </div>
                        {showHeatmap && (
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-red-500 rounded-full shadow-[0_0_5px_#ef4444] animate-pulse" />
                                <span className="text-[9px] font-bold text-red-400 uppercase tracking-widest">Heat</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

         <motion.div 
            style={{ 
                width: GRID_WIDTH * TILE_SIZE, 
                height: GRID_HEIGHT * TILE_SIZE,
                scale: zoom 
            }}
            className={cn(
                "relative bg-[#1a2e1a] shadow-[0_0_100px_rgba(0,0,0,1)] overflow-hidden transition-all duration-500",
                layoutMode ? "ring-2 ring-orange-500 ring-offset-8 ring-offset-[#070709]" : "border-[12px] border-[#0a0a0e] rounded-sm"
            )}
         >
            {/* Outdoor Grass Texture */}
            <div className="absolute inset-0 bg-[#5cb156]" />
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#ffffff 0.5px, transparent 0.5px)', backgroundSize: '16px 16px' }} />
            
            {/* Random Grass Patches */}
            {[...Array(40)].map((_, i) => (
                <motion.div 
                    key={`patch-${i}`}
                    animate={{ 
                        scale: [1, 1.1, 1],
                        rotate: [0, (i % 2 === 0 ? 5 : -5), 0]
                    }}
                    transition={{ 
                        repeat: Infinity, 
                        duration: 3 + (i % 5), 
                        delay: i * 0.1,
                        ease: "easeInOut"
                    }}
                    className="absolute w-2 h-2 bg-[#4a9a44] opacity-40 rounded-full"
                    style={{ 
                        left: (Math.sin(i * 1234) * 0.5 + 0.5) * 100 + '%',
                        top: (Math.cos(i * 5678) * 0.5 + 0.5) * 100 + '%'
                    }}
                >
                    <div className="w-[1px] h-3 bg-white/10 absolute -top-1 left-1" />
                </motion.div>
            ))}
            
            {/* Dirt Paths */}
            <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
                {/* Horizontal main path */}
                <div className="absolute" style={{ left: 1 * TILE_SIZE, top: 9 * TILE_SIZE, width: 26 * TILE_SIZE, height: TILE_SIZE/2, backgroundColor: '#6b583f', opacity: 0.3 }} />
                {/* Vertical main path */}
                <div className="absolute" style={{ left: 18 * TILE_SIZE, top: 2 * TILE_SIZE, width: TILE_SIZE/2, height: 14 * TILE_SIZE, backgroundColor: '#6b583f', opacity: 0.3 }} />
                {/* Path to lab */}
                <div className="absolute" style={{ left: 6 * TILE_SIZE, top: 5 * TILE_SIZE, width: TILE_SIZE/2, height: 4 * TILE_SIZE, backgroundColor: '#6b583f', opacity: 0.3 }} />
            </div>

            {/* Grid Pattern Layer */}
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ 
                backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', 
                backgroundSize: `${TILE_SIZE}px ${TILE_SIZE}px` 
            }}></div>

            {/* Neural Heatmap Overlay */}
            {showHeatmap && (
                <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
                    {agents.map(agent => (
                        (agent.state === 'working' || agent.state === 'thinking' || agent.state === 'typing') && (
                            <motion.div
                                key={`heatmap-${agent.id}`}
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ 
                                    opacity: [0.1, 0.3, 0.1], 
                                    scale: [1, 2.5, 1],
                                    x: agent.pos.x * TILE_SIZE - 24,
                                    y: agent.pos.y * TILE_SIZE - 24
                                }}
                                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                className="absolute w-24 h-24 rounded-full bg-red-500 blur-2xl"
                                style={{
                                    left: TILE_SIZE/2,
                                    top: TILE_SIZE/2,
                                }}
                            />
                        )
                    ))}
                </div>
            )}

            {/* Costume Picker Overlay */}
            <AnimatePresence>
                {costumePickerId && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-auto"
                        onClick={() => setCostumePickerId(null)}
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-[#111114] border border-indigo-500/30 p-6 rounded-2xl shadow-2xl w-80"
                            onClick={e => e.stopPropagation()}
                        >
                            <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                <Palette className="w-4 h-4" /> Costume Customizer
                            </h4>
                            
                            <div className="flex items-center justify-center p-8 bg-black/40 rounded-xl mb-6 border border-white/5">
                                <div className="scale-150 relative">
                                    <AgentSprite 
                                        role="core" 
                                        color={agents.find(a => a.id === costumePickerId)?.color || '#fff'} 
                                        state="idle" 
                                        id={costumePickerId} 
                                        costume={agents.find(a => a.id === costumePickerId)?.costume}
                                    />
                                    <motion.div 
                                        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                        className="absolute -inset-4 border border-indigo-500/30 rounded-full -z-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Aura / Hue Shift</span>
                                        <span className="text-[9px] font-mono text-indigo-400">{agents.find(a => a.id === costumePickerId)?.costume?.hue || 0}°</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max="360" 
                                        value={agents.find(a => a.id === costumePickerId)?.costume?.hue || 0}
                                        onChange={(e) => updateCostumeHue(costumePickerId, parseInt(e.target.value))}
                                        className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-2 cursor-pointer"
                                    />
                                </div>
                            </div>

                            <button 
                                onClick={() => setCostumePickerId(null)}
                                className="w-full mt-6 bg-indigo-500 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-lg active:scale-95 transition-all"
                            >
                                Apply Changes
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Rooms Floor & Walls */}
            {rooms.map(room => (
               room.rects.map((rect, i) => (
                    <React.Fragment key={`${room.id}-${i}`}>
                        {/* Shadow */}
                        <div 
                            className="absolute bg-black/20"
                            style={{
                                left: rect.x * TILE_SIZE + 4,
                                top: rect.y * TILE_SIZE + 4,
                                width: rect.w * TILE_SIZE,
                                height: rect.h * TILE_SIZE,
                            }}
                        />
                        {/* Rooftop */}
                        <div 
                            className="absolute border-b-4 border-black/20"
                            style={{
                                left: rect.x * TILE_SIZE,
                                top: (rect.y - 1) * TILE_SIZE,
                                width: rect.w * TILE_SIZE,
                                height: TILE_SIZE,
                                backgroundColor: '#94a3b8',
                                zIndex: 5
                            }}
                        >
                            <div className="absolute inset-0 bg-white/5" />
                        </div>
                        {/* The Building / Room */}
                        <div 
                            className="absolute border-[2px] border-black/40"
                            style={{
                                left: rect.x * TILE_SIZE,
                                top: rect.y * TILE_SIZE,
                                width: rect.w * TILE_SIZE,
                                height: rect.h * TILE_SIZE,
                                backgroundColor: room.floorColor,
                                backgroundImage: room.id === 'water' 
                                    ? 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)'
                                    : 'linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px)',
                                backgroundSize: '16px 16px'
                            }}
                        >
                            {room.id === 'water' && (
                                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                                    <div className="absolute inset-0 bg-blue-500/20 mix-blend-overlay" />
                                    {[...Array(12)].map((_, i) => (
                                        <motion.div 
                                            key={i}
                                            animate={{ 
                                                scale: [1, 1.5, 1],
                                                opacity: [0.1, 0.4, 0.1],
                                                x: [Math.random() * 10, Math.random() * -10, Math.random() * 10],
                                                y: [Math.random() * 10, Math.random() * -10, Math.random() * 10]
                                            }}
                                            transition={{ 
                                                repeat: Infinity, 
                                                duration: 3 + i % 4, 
                                                delay: i * 0.2,
                                                ease: "easeInOut"
                                            }}
                                            className="absolute bg-white/20 rounded-full blur-[2px]"
                                            style={{ 
                                                left: Math.random() * 100 + '%',
                                                top: Math.random() * 100 + '%',
                                                width: 8 + Math.random() * 16,
                                                height: 4 + Math.random() * 8
                                            }}
                                        />
                                    ))}
                                    {/* Waves */}
                                    <motion.div 
                                        animate={{ x: ['-20%', '0%'] }}
                                        transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                                        className="absolute inset-0 opacity-10"
                                        style={{
                                            backgroundImage: 'repeating-linear-gradient(45deg, #fff, #fff 2px, transparent 2px, transparent 20px)',
                                            backgroundSize: '40px 40px'
                                        }}
                                    />
                                </div>
                            )}
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] mix-blend-multiply" />
                            {/* Building Trim */}
                            <div className="absolute top-0 left-0 right-0 h-[4px] bg-white/10" />
                            <div className="absolute top-0 bottom-0 left-0 w-[4px] bg-white/10" />
                            {/* Entrance / Door */}
                            <div 
                                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[24px] h-[4px] bg-yellow-900/50"
                            />
                        </div>
                    </React.Fragment>
               ))
            ))}

            <PixelText text="ORCHESTRATION LAYER" pos={{ x: 7, y: 3 }} />
            <PixelText text="IT DEPT" pos={{ x: 1.5, y: 3 }} scale={0.8} />

            {/* Furniture */}
            {furniture.map(f => (
                <div 
                    key={f.id}
                    className="absolute z-10"
                    style={{
                        left: f.pos.x * TILE_SIZE,
                        top: f.pos.y * TILE_SIZE,
                        width: (f.size?.w || 1) * TILE_SIZE,
                        height: (f.size?.h || 1) * TILE_SIZE,
                    }}
                >
                    <FurnitureSprite type={f.type} size={f.size} />
                </div>
            ))}

            {/* Seats Overlay */}
            {seatMode && seats.map(s => (
                <button
                    key={s.id}
                    onClick={() => draggingAgentId && handleSeatAssignment(draggingAgentId, s.id)}
                    className={cn(
                        "absolute z-30 flex items-center justify-center rounded-sm transition-all",
                        s.occupiedBy ? "bg-red-500/30 border border-red-500" : "bg-emerald-500/30 border border-emerald-500 hover:bg-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                    )}
                    style={{ left: s.pos.x * TILE_SIZE, top: s.pos.y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                >
                    <Armchair className="w-4 h-4 text-white opacity-40 shrink-0" />
                </button>
            ))}

            {/* Agents */}
            {agents.map(agent => (
                <motion.div
                    key={agent.id}
                    onClick={() => {
                        if (seatMode) setDraggingAgentId(agent.id);
                        else if (agent.role !== 'pet') onSelectAgent(agent.id);
                    }}
                    animate={{ x: agent.pos.x * TILE_SIZE, y: agent.pos.y * TILE_SIZE }}
                    transition={{ type: 'tween', ease: 'linear', duration: 0.1 }}
                    className={cn(
                        "absolute z-20 cursor-pointer group hover:z-30",
                        selectedAgentId === agent.id && "z-40",
                        draggingAgentId === agent.id && "ring-2 ring-cyan-500 ring-offset-2 ring-offset-[#1a1a24] rounded-sm"
                    )}
                    style={{ width: TILE_SIZE, height: TILE_SIZE }}
                >
                    <div className="relative w-full h-full flex flex-col items-center">
                        <div className="absolute bottom-1 w-5 h-1.5 bg-black/40 rounded-full blur-[1.5px] scale-x-110 group-hover:bg-cyan-500/40"></div>
                        
                        <AnimatePresence>
                            {agent.mood && (
                                <motion.div 
                                    initial={{ scale: 0, y: 0 }}
                                    animate={{ scale: 1, y: -16 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    className="absolute -top-8 bg-white rounded-full p-1 shadow-xl z-50 flex items-center justify-center min-w-[20px] min-h-[20px]"
                                >
                                    <span className="text-xs">{agent.mood === 'happy' ? '😊' : '🧐'}</span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AgentSprite role={agent.role} color={agent.color} state={agent.state} id={agent.id} costume={agent.costume} />
                        
                        <div className={cn(
                            "mt-1 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded-sm border border-white/5 whitespace-nowrap shadow-xl",
                            selectedAgentId === agent.id ? "border-cyan-500" : "group-hover:border-white/20"
                        )}>
                            <span className={cn("text-[7px] font-black uppercase tracking-tighter", selectedAgentId === agent.id ? "text-cyan-400" : "text-white")}>{agent.name}</span>
                        </div>
                    </div>
                </motion.div>
            ))}
         </motion.div>
        </div>

        {/* Right Side Status Panel */}
        {isTaskPanelOpen && (
            <motion.div 
                initial={{ width: 0, opacity: 0 }} animate={{ width: 320, opacity: 1 }}
                className="h-full bg-[#111114] border-l border-slate-800 flex flex-col z-40 relative group/side overflow-hidden"
            >
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-cyan-500" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Neural Cluster</span>
                    </div>
                    <button onClick={() => setIsTaskPanelOpen(false)} className="p-1 text-slate-500 hover:text-white"><ChevronRight className="w-4 h-4" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    <div className="space-y-1">
                        {agents.filter(a => a.role !== 'pet').map(agent => (
                            <button 
                                key={agent.id} onClick={() => onSelectAgent(agent.id)}
                                className={cn(
                                    "w-full flex items-center gap-3 p-2 rounded-lg border transition-all text-left",
                                    selectedAgentId === agent.id ? "bg-cyan-500/10 border-cyan-500/30 shadow-lg" : "bg-black/20 border-white/5"
                                )}
                            >
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/5" style={{ backgroundColor: `${agent.color}15` }}>
                                    <AgentSprite role={agent.role} color={agent.color} state={agent.state} id={agent.id} costume={agent.costume} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <span className="text-[10px] font-black text-white truncate">{agent.name}</span>
                                        <span className="text-[8px] font-mono text-slate-500">{agent.energy?.toFixed(0)}%</span>
                                    </div>
                                    <div className="text-[9px] text-slate-500 truncate italic">{agent.activity}</div>
                                </div>
                            </button>
                        ))}
                    </div>

                    <div className="pt-4 border-t border-slate-800">
                        <h5 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Telemetry Feed</h5>
                        <div className="bg-black/40 rounded-xl border border-white/5 p-3 font-mono text-[9px] space-y-1">
                             {simLogs.map((log, i) => (
                                 <div key={i} className="flex gap-2"><span className="text-slate-600">[{log.time}]</span><span className="text-slate-400">{log.msg}</span></div>
                             ))}
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-slate-800">
                     <button 
                        onClick={spawnAgentNode}
                        className="w-full bg-cyan-500 hover:bg-cyan-400 text-white py-2 rounded-lg text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-cyan-500/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                     >
                         <Plus className="w-3 h-3" /> Deploy Node
                     </button>
                </div>
            </motion.div>
        )}
      </div>
      
      {!isTaskPanelOpen && (
          <button 
            onClick={() => setIsTaskPanelOpen(true)}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-16 bg-[#111114] border-l border-y border-slate-800 rounded-l-xl flex items-center justify-center text-slate-500 hover:text-white hover:bg-slate-800 transition-all z-40"
          >
              <ChevronLeft className="w-4 h-4" />
          </button>
      )}
    </div>
  );
}

function furnitureStyles(type: string) {
    switch(type) {
        case 'desk': return { fill: '#cbd5e1', accent: '#64748b' };
        case 'table': return { fill: '#78350f', accent: '#451a03' };
        case 'fridge': return { fill: '#f1f5f9', accent: '#94a3b8' };
        default: return { fill: '#64748b', accent: '#475569' };
    }
}

function FurnitureSprite({ type, size }: { type: string, size?: { w: number, h: number } }) {
    const s = furnitureStyles(type);
    const w = (size?.w || 1) * 16;
    const h = (size?.h || 1) * 16;

    return (
        <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">
            {type === 'desk' && (
                <>
                    <rect x="2" y="10" width="12" height="4" fill="rgba(0,0,0,0.3)" rx="1" />
                    <rect x="1" y="6" width="14" height="8" fill={s.fill} rx="1" />
                    <rect x="2" y="7" width="12" height="1" fill="#fff" opacity="0.3" />
                    <rect x="1" y="6" width="14" height="1" fill="#94a3b8" />
                    <rect x="3" y="1" width="5" height="5" fill="#334155" />
                    <rect x="3.5" y="1.5" width="4" height="3" fill="#000" />
                    <rect x="9" y="8" width="4" height="2" fill="#94a3b8" opacity="0.8" />
                </>
            )}
            {type === 'server' && (
                <>
                    <rect x="2" y="2" width="12" height="12" fill="#1e293b" />
                    <rect x="3" y="3" width="10" height="10" fill="#0f172a" />
                    {/* Blinking Status Lights */}
                    {[...Array(3)].map((_, i) => (
                        <motion.rect 
                            key={i}
                            x="5" y={4 + i * 3} width="1.5" height="1.5" 
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ repeat: Infinity, duration: 1, delay: i * 0.3 }}
                            fill={i === 0 ? "#22c55e" : (i === 1 ? "#3b82f6" : "#f59e0b")} 
                        />
                    ))}
                    <rect x="8" y="4" width="4" height="1" fill="#334155" />
                    <rect x="8" y="7" width="4" height="1" fill="#334155" />
                    <rect x="8" y="10" width="4" height="1" fill="#334155" />
                </>
            )}
            {type === 'vending' && (
                <>
                    <rect x="2" y="2" width="12" height="12" fill="#334155" />
                    <rect x="4" y="4" width="8" height="3" fill="#000" />
                    <rect x="4" y="8" width="8" height="4" fill="#1e293b" />
                    <rect x="5" y="9" width="6" height="0.5" fill="#facc15" opacity="0.5" />
                </>
            )}
            {type === 'plant' && (
                <>
                    <rect x="5" y="12" width="6" height="4" fill="#78350f" />
                    <rect x="4" y="10" width="8" height="2" fill="#92400e" />
                    <rect x="3" y="3" width="10" height="7" fill="#22c55e" rx="4" />
                </>
            )}
            {type === 'server' && (
                <>
                   <rect x="2" y="1" width="12" height="14" fill="#0f172a" rx="1" />
                   <rect x="3" y="2" width="10" height="12" fill="#1e293b" />
                   <motion.circle animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 0.5 }} cx="5" cy="5.5" r="0.5" fill="#22c55e" />
                   <motion.circle animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 0.7 }} cx="11" cy="8.5" r="0.5" fill="#ef4444" />
                </>
            )}
            {type === 'shelf' && <rect x="1" y="1" width="14" height="14" fill="#64748b" />}
            {type === 'cooler' && (
                <>
                    <rect x="4" y="7" width="8" height="8" fill="#f1f5f9" />
                    <rect x="5" y="1" width="6" height="6" fill="#0ea5e9" opacity="0.4" rx="2" />
                </>
            )}
            {type === 'printer' && (
                <>
                    <rect x="2" y="8" width="12" height="7" fill="#cbd5e1" />
                    <rect x="4" y="6" width="8" height="3" fill="#f1f5f9" />
                </>
            )}
            {type === 'fridge' && (
                <>
                    <rect x="2" y="1" width="12" height="14" fill="#f1f5f9" rx="1" />
                    <rect x="2" y="7" width="12" height="1" fill="#94a3b8" />
                    <rect x="11" y="4" width="1" height="4" fill="#94a3b8" />
                </>
            )}
            {type === 'microwave' && (
                <>
                    <rect x="2" y="6" width="12" height="8" fill="#1e293b" rx="1" />
                    <rect x="3" y="7" width="7" height="6" fill="#000" opacity="0.7" />
                </>
            )}
            {type === 'tree' && (
                <>
                    {/* Trunk */}
                    <rect x="12" y="20" width="8" height="12" fill="#78350f" />
                    <rect x="11" y="24" width="10" height="2" fill="#5a2a0b" />
                    {/* Leaves */}
                    <path d="M8 8h16v16H8zM4 12h24v8H4zM12 4h8v4h-8z" fill="#15803d" />
                    <rect x="10" y="2" width="12" height="2" fill="#166534" opacity="0.3" />
                    <rect x="12" y="8" width="4" height="4" fill="#22c55e" opacity="0.2" />
                </>
            )}
            {type === 'bush' && (
                <>
                    <path d="M2 10h28v6H2zM6 6h20v10H6z" fill="#166534" />
                    <rect x="10" y="8" width="2" height="2" fill="#22c55e" opacity="0.3" />
                    <rect x="18" y="10" width="2" height="2" fill="#22c55e" opacity="0.3" />
                </>
            )}
            {type === 'flower' && (
                <motion.g
                    animate={{ rotate: [-2, 2, -2] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                >
                    <rect x="7" y="10" width="2" height="6" fill="#166534" />
                    <rect x="5" y="6" width="6" height="4" fill="#ec4899" />
                    <rect x="6" y="7" width="2" height="2" fill="#facc15" />
                    <circle cx="8" cy="8" r="1" fill="#fff" opacity="0.3" />
                </motion.g>
            )}
            {type === 'sign' && (
                <>
                    <rect x="7" y="10" width="2" height="6" fill="#78350f" />
                    <rect x="3" y="4" width="10" height="6" fill="#d4a373" />
                    <rect x="4" y="5" width="8" height="1" fill="#000" opacity="0.2" />
                </>
            )}
            {type === 'lamp' && (
                <>
                    <rect x="7" y="12" width="2" height="4" fill="#334155" />
                    <rect x="7.5" y="4" width="1" height="8" fill="#475569" />
                    <circle cx="8" cy="4" r="3" fill="#fbbf24" />
                    <circle cx="8" cy="4" r="1.5" fill="#fff" />
                </>
            )}
            {type === 'sink' && (
                <>
                    <rect x="2" y="8" width="12" height="6" fill="#cbd5e1" />
                    <rect x="4" y="9" width="8" height="4" fill="#94a3b8" rx="1" />
                    <rect x="7" y="3" width="2" height="5" fill="#f1f5f9" />
                </>
            )}
            {type === 'chair' && (
                 <rect x="4" y="4" width="8" height="8" fill="#475569" rx="1" />
            )}
            {type === 'sofa' && (
                 <rect x="2" y="4" width="28" height="8" fill="#334155" rx="2" />
            )}
        </svg>
    );
}

function AgentSprite({ role, color, state, id, costume }: { role: string, color: string, state: string, id: string, costume?: any }) {
    const isThinking = state === 'thinking';
    const isReading = state === 'reading';
    const isTyping = state === 'typing';
    const isWalking = state === 'walking';

    const hue = costume?.hue || 0;
    
    // Choose a character style based on ID or role (mapping to reference looks)
    const styleId = (typeof id === 'string' && id.includes('node')) 
        ? (parseInt(id.split('_').pop() || '0') % 6) 
        : id === 'hermes' 
            ? 5 
            : (parseInt(id || '0') % 6);

    const isHermes = id === 'hermes';

    return (
        <div className="relative">
            <motion.div
                animate={isThinking ? { y: [-2, 0, -2], filter: ['drop-shadow(0 0 2px #06b6d4)', 'drop-shadow(0 0 8px #06b6d4)', 'drop-shadow(0 0 2px #06b6d4)'] } : {}}
                transition={{ repeat: Infinity, duration: 2 }}
            >
                <svg width="32" height="32" viewBox="0 0 16 16" style={{ filter: hue ? `hue-rotate(${hue}deg)` : 'none' }} shapeRendering="crispEdges">
                    {/* Shadow */}
                    <motion.ellipse 
                        animate={isWalking ? { rx: [3.5, 4.5, 3.5] } : {}}
                        transition={{ repeat: Infinity, duration: 0.4 }}
                        cx="8" cy="14.5" rx="4" ry="1" fill="black" opacity="0.3" 
                    />
                    
                    <motion.g 
                        animate={isWalking ? { y: [0, -1, 0] } : { y: [0, 0.2, 0] }}
                        transition={{ repeat: Infinity, duration: isWalking ? 0.4 : 2 }}
                    >
                        {/* Status Glow for specific states */}
                        {(isThinking || isReading || isTyping || isHermes) && (
                            <motion.circle 
                                cx="8" cy="8" r="7" 
                                fill={isHermes ? "#06b6d4" : isThinking ? "#06b6d4" : (isReading ? "#10b981" : "#f59e0b")} 
                                opacity="0.1"
                                animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.15, 0.05] }}
                                transition={{ repeat: Infinity, duration: 1.5 }}
                            />
                        )}

                        {isHermes && (
                            <g>
                                {/* Winged Helmet detail */}
                                <motion.path 
                                    animate={{ rotate: [-10, 10, -10] }}
                                    transition={{ repeat: Infinity, duration: 1 }}
                                    d="M3 3l1 1-1 1M13 3l-1 1 1 1" stroke="#fff" strokeWidth="1" fill="none" opacity="0.8" 
                                />
                            </g>
                        )}

                        {/* Head & Hair */}
                        {styleId === 0 && ( /* The suit guy */
                            <>
                                <rect x="4" y="1" width="8" height="6" fill="#604020" /> {/* Hair */}
                                <rect x="5" y="4" width="6" height="5" fill="#ffdbac" /> {/* Skin */}
                                <rect x="4" y="2" width="1" height="2" fill="#452c16" />
                            </>
                        )}
                        {styleId === 1 && ( /* The black dress lady */
                            <>
                                <path d="M4 1h8v8H4z" fill="#3d2b1f" /> {/* Dark Hair */}
                                <rect x="5" y="4" width="6" height="5" fill="#d4a373" />
                                <rect x="11" y="2" width="1" height="4" fill="#2a1d15" />
                            </>
                        )}
                        {styleId === 2 && ( /* Orange shirt guy */
                            <>
                                <rect x="4" y="2" width="8" height="6" fill="#1a1a1a" rx="1" />
                                <rect x="5" y="4" width="6" height="5" fill="#c68642" />
                                <rect x="5" y="2" width="2" height="1" fill="#000" />
                            </>
                        )}
                        {styleId === 3 && ( /* Red shirt girl */
                            <>
                                <rect x="4" y="2" width="8" height="6" fill="#2d2d2d" rx="2" />
                                <rect x="5" y="4" width="6" height="5" fill="#ffdbac" />
                                <rect x="4" y="1" width="3" height="2" fill="#1a1a1a" />
                            </>
                        )}
                        {styleId === 4 && ( /* White hair lady */
                            <>
                                <path d="M5 1h6v7H5z" fill="#eeeeee" />
                                <rect x="5" y="4" width="6" height="5" fill="#8d5524" />
                            </>
                        )}
                        {styleId === 5 && ( /* Spiky hair guy */
                            <>
                                <path d="M3 3l5-2 5 2v5H3z" fill="#5c4033" />
                                <rect x="5" y="4" width="6" height="5" fill="#ffdbac" />
                            </>
                        )}

                        {/* Facial Details */}
                        <g>
                            {/* Eyes */}
                            <motion.rect 
                                x="6" y="6" width="1" height={1} 
                                animate={!isThinking ? { height: [1, 1, 0, 1] } : {}}
                                transition={{ repeat: Infinity, duration: 4, times: [0, 0.9, 0.95, 1] }}
                                fill="#000" 
                            />
                            <motion.rect 
                                x="9" y="6" width="1" height={1} 
                                animate={!isThinking ? { height: [1, 1, 0, 1] } : {}}
                                transition={{ repeat: Infinity, duration: 4, times: [0, 0.9, 0.95, 1] }}
                                fill="#000" 
                            />
                            {/* Eye highlights */}
                            <rect x="6" y="6" width="1" height="0.5" fill="#fff" opacity="0.3" />
                            <rect x="9" y="6" width="1" height="0.5" fill="#fff" opacity="0.3" />
                        </g>

                        {/* Clothing */}
                        <g>
                            {styleId === 0 && ( /* Blue suit */
                                <>
                                    <rect x="4" y="9" width="8" height="5" fill="#1e3a8a" />
                                    <rect x="7" y="9" width="2" height="5" fill="#fff" />
                                    <rect x="7.5" y="10" width="1" height="2" fill="#ef4444" />
                                </>
                            )}
                            {styleId === 1 && ( /* Black dress */
                                <rect x="4" y="9" width="8" height="5" fill="#111" />
                            )}
                            {styleId === 2 && ( /* Orange shirt */
                                <>
                                    <rect x="4" y="9" width="8" height="5" fill="#f97316" />
                                    <rect x="5" y="14" width="6" height="1" fill="#1e40af" />
                                </>
                            )}
                            {styleId === 3 && ( /* Red shirt */
                                <rect x="4" y="9" width="8" height="5" fill="#ef4444" />
                            )}
                            {styleId === 4 && ( /* Purple top */
                                <rect x="4" y="9" width="8" height="5" fill="#6d28d9" />
                            )}
                            {styleId === 5 && ( /* Green hoodie */
                                <>
                                    <rect x="4" y="9" width="8" height="5" fill="#15803d" />
                                    <rect x="6" y="9" width="4" height="3" fill="#16a34a" />
                                </>
                            )}

                            {/* Walking animation for feet */}
                            {isWalking && (
                                <>
                                    <motion.rect 
                                        animate={{ height: [2, 1, 2] }}
                                        transition={{ repeat: Infinity, duration: 0.2 }}
                                        x="5" y="14" width="2" height="2" fill="#000" opacity="0.6" 
                                    />
                                    <motion.rect 
                                        animate={{ height: [1, 2, 1] }}
                                        transition={{ repeat: Infinity, duration: 0.2 }}
                                        x="9" y="14" width="2" height="2" fill="#000" opacity="0.6" 
                                    />
                                </>
                            )}
                        </g>

                        {/* State indicator (Thinking bubble etc) */}
                        <AnimatePresence>
                            {isThinking && (
                                <motion.g
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                >
                                    <circle cx="13" cy="3" r="1.5" fill="#fff" />
                                    <circle cx="13" cy="3" r="0.5" fill="#06b6d4" />
                                </motion.g>
                            )}
                        </AnimatePresence>
                    </motion.g>
                </svg>
            </motion.div>
            
            <AnimatePresence>
                {(isThinking || isReading) && (
                    <motion.div 
                        initial={{ opacity: 0, y: 0, scale: 0 }}
                        animate={{ opacity: 1, y: -24, scale: 1 }}
                        exit={{ opacity: 0, scale: 0 }}
                        className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white px-2 py-1 rounded-sm shadow-xl border border-slate-200 z-50 flex items-center gap-1"
                    >
                        <div className="w-1 h-1 bg-cyan-500 rounded-full animate-bounce" />
                        <div className="w-1 h-1 bg-cyan-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="text-[6px] font-black text-slate-800 uppercase tracking-tighter">
                            {isThinking ? "Thinking" : "Reading"}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
