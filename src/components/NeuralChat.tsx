import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User as UserIcon, MessageSquare, Shield, Code, Brain, Zap, SendHorizonal, Trash } from 'lucide-react';
import { Agent } from '../types';
import { getAgentResponse, ChatMessage } from '../services/geminiService';

interface NeuralChatProps {
  selectedAgentId: string | null;
  onSelectAgent: (id: string) => void;
  agents: Agent[];
}

export default function NeuralChat({ selectedAgentId, onSelectAgent, agents }: NeuralChatProps) {
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>(() => {
    try {
        const saved = localStorage.getItem('synapse_chats');
        return saved ? JSON.parse(saved) : {};
    } catch (e) {
        return {};
    }
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('synapse_chats', JSON.stringify(messages));
  }, [messages]);

  const currentAgent = selectedAgentId === 'global' ? {
    id: 'global',
    name: 'SYNAPSE_GLOBAL',
    role: 'broadcast',
    color: '#6366f1'
  } : (agents.find(a => a.id === selectedAgentId) || null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, selectedAgentId, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !selectedAgentId || isTyping) return;
    if (!currentAgent) return;

    const userMsg: ChatMessage = { role: 'user', text: input };
    const agentMsgs = messages[selectedAgentId] || [];
    
    const newMessages = {
      ...messages,
      [selectedAgentId]: [...agentMsgs, userMsg]
    };
    
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    try {
      const response = await getAgentResponse(
        currentAgent.name,
        currentAgent.role,
        input,
        agentMsgs
      );

      const modelMsg: ChatMessage = { role: 'model', text: response || "Neural link dropped." };
      
      setMessages(prev => ({
        ...prev,
        [selectedAgentId]: [...(prev[selectedAgentId] || []), modelMsg]
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleClearChat = () => {
    if (!selectedAgentId) return;
    setMessages(prev => {
      const next = { ...prev };
      delete next[selectedAgentId];
      return next;
    });
    setShowClearConfirm(false);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'core': return <Zap className="w-4 h-4 text-cyan-400" />;
      case 'coder': return <Code className="w-4 h-4 text-emerald-400" />;
      case 'reasoner': return <Brain className="w-4 h-4 text-orange-400" />;
      case 'security': return <Shield className="w-4 h-4 text-indigo-400" />;
      default: return <MessageSquare className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#111114] border border-slate-800 rounded-xl overflow-hidden min-h-0 max-h-full shadow-2xl relative">
      <div className="flex flex-1 min-h-0">
        {/* Agents Sidebar */}
        <div className="w-64 border-r border-slate-800 flex flex-col bg-[#0d0d10]">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Neural Nodes</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <button
                onClick={() => onSelectAgent('global')}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all ${
                    selectedAgentId === 'global' 
                    ? 'bg-indigo-500/10 border border-indigo-500/30' 
                    : 'hover:bg-white/5 border border-transparent'
                }`}
            >
                <div className="w-8 h-8 rounded border border-indigo-500/40 bg-indigo-500/10 flex items-center justify-center shrink-0">
                    <Zap className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="flex flex-col items-start overflow-hidden">
                    <span className={`text-xs font-bold ${selectedAgentId === 'global' ? 'text-indigo-400' : 'text-slate-300'}`}>
                        GLOBAL CHANNEL
                    </span>
                    <span className="text-[9px] uppercase tracking-tighter text-slate-500 truncate w-full text-left">
                        Broadcast Sync
                    </span>
                </div>
            </button>

            {agents.filter(a => a.role !== 'pet').map(agent => (
              <button
                key={agent.id}
                onClick={() => onSelectAgent(agent.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all ${
                  selectedAgentId === agent.id 
                    ? 'bg-cyan-500/10 border border-cyan-500/30' 
                    : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <div 
                    className="w-8 h-8 rounded border flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${agent.color}20`, borderColor: `${agent.color}40` }}
                >
                    {getRoleIcon(agent.role)}
                </div>
                <div className="flex flex-col items-start overflow-hidden">
                  <span className={`text-xs font-bold ${selectedAgentId === agent.id ? 'text-cyan-400' : 'text-slate-300'}`}>
                    {agent.name}
                  </span>
                  <span className="text-[9px] uppercase tracking-tighter text-slate-500 truncate w-full text-left">
                    {agent.role}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col relative bg-[#111114] min-h-0 overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.02] pointer-events-none" />
          
          <AnimatePresence>
            {showClearConfirm && (
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
                >
                    <motion.div 
                        initial={{ scale: 0.9, y: 10 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.9, y: 10 }}
                        className="bg-[#0d0d10] border border-red-500/30 p-8 rounded-2xl max-w-sm w-full shadow-2xl"
                    >
                        <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center mb-6 mx-auto">
                            <Trash className="w-6 h-6 text-red-500" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-100 text-center mb-2">Flush Neural Buffer?</h3>
                        <p className="text-slate-400 text-sm text-center mb-8">
                            This will irreversibly wipe all local synaptic history for <span className="text-red-400 font-mono">{currentAgent?.name}</span>.
                        </p>
                        <div className="flex flex-col gap-3">
                            <button 
                                onClick={handleClearChat}
                                className="w-full py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-sm transition-colors shadow-lg shadow-red-500/20"
                            >
                                CONFIRM PURGE
                            </button>
                            <button 
                                onClick={() => setShowClearConfirm(false)}
                                className="w-full py-3 bg-white/5 hover:bg-white/10 text-slate-400 rounded-xl font-bold text-sm transition-colors"
                            >
                                CANCEL
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
          </AnimatePresence>

          {currentAgent ? (
            <>
              {/* Chat Header */}
              <div className="h-20 border-b border-slate-800 flex items-center justify-between px-8 bg-[#09090b]/80 backdrop-blur-xl z-20 shrink-0">
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <div 
                      className="w-11 h-11 rounded-xl border-2 flex items-center justify-center relative z-10 bg-[#0d0d12]"
                      style={{ 
                        borderColor: currentAgent.color,
                        boxShadow: `0 0 20px ${currentAgent.color}40`,
                        backgroundColor: `${currentAgent.color}15`
                      }}
                    >
                      {getRoleIcon(currentAgent.role)}
                    </div>
                    <div className="absolute -inset-2 bg-white/5 blur-md rounded-xl" />
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-white uppercase tracking-[0.15em]">{currentAgent.name}</h3>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.25em]">{currentAgent.role} // ESTABLISHED_LINK</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-6">
                    <button 
                        onClick={() => setShowClearConfirm(true)}
                        className="p-2 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-400 transition-colors group"
                        title="Clear Neural Buffer"
                    >
                        <Trash className="w-4 h-4" />
                    </button>
                    <div className="flex flex-col items-end">
                        <span className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">Signal Strength</span>
                        <div className="flex gap-0.5 mt-1">
                            <div className="w-1 h-2 bg-emerald-500/30" />
                            <div className="w-1 h-3 bg-emerald-500/60" />
                            <div className="w-1 h-4 bg-emerald-500" />
                        </div>
                    </div>
                    <div className="bg-black/60 px-4 py-2 rounded-xl border border-slate-800/80 shadow-inner group">
                        <span className="text-[10px] font-mono text-cyan-500/80 uppercase tracking-tighter group-hover:text-cyan-400 transition-colors">Latency: 242ms</span>
                    </div>
                </div>
              </div>

              {/* Messages Container */}
              <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-8 pt-4 space-y-10 scroll-smooth relative custom-scrollbar min-h-0 scrollbar-thin scrollbar-thumb-cyan-500/20 scrollbar-track-transparent"
              >
                <div className="max-w-xl mx-auto space-y-10 pb-12">
                  {(messages[currentAgent.id] || []).map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`
                          px-6 py-4.5 rounded-3xl text-[13px] leading-relaxed relative shadow-2xl transition-all hover:scale-[1.01]
                          ${msg.role === 'user' 
                            ? 'bg-gradient-to-br from-cyan-600 to-cyan-700 text-white rounded-tr-none border border-cyan-400/30' 
                            : 'bg-[#18181f] text-slate-200 border border-slate-700/50 rounded-tl-none active:border-cyan-500/30'}
                        `}>
                          {msg.text}
                          {msg.role === 'model' && (
                            <div className="absolute -left-3 top-0 text-[11px] text-slate-800 opacity-20 font-black tracking-widest -rotate-90 origin-top-left">AI_CMD</div>
                          )}
                        </div>
                        <span className={`text-[10px] mt-2.5 text-slate-600 font-mono tracking-widest flex items-center gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                          {msg.role === 'user' ? (
                            <><span>USER_ID_74</span> <div className="w-1.5 h-1.5 rounded-full bg-slate-800" /></>
                          ) : (
                            <><div className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_#06b6d4]" /> <span>{currentAgent.name.toUpperCase()}</span></>
                          )}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  {isTyping && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex justify-start"
                    >
                        <div className="bg-[#18181f] border border-cyan-500/20 p-5 rounded-3xl rounded-tl-none flex gap-2 items-center shadow-xl">
                            <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-cyan-500 rounded-full shadow-[0_0_8px_#06b6d4]"></motion.span>
                            <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-2 h-2 bg-cyan-500 rounded-full shadow-[0_0_8px_#06b6d4]"></motion.span>
                            <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-2 h-2 bg-cyan-500 rounded-full shadow-[0_0_8px_#06b6d4]"></motion.span>
                        </div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Input Area */}
              <div className="px-8 pb-8 pt-4 border-t border-slate-800/60 bg-[#09090b]/90 backdrop-blur-xl z-20 shrink-0">
                <div className="max-w-xl mx-auto relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition-all duration-500" />
                  <div className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder={`Transmit encrypted command to ${currentAgent.name.split('_')[0]}...`}
                      className="w-full bg-black/80 border border-slate-800/80 rounded-2xl py-5 pl-7 pr-16 text-sm text-slate-200 placeholder:text-slate-700 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-all shadow-2xl"
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isTyping}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-900 disabled:text-slate-800 text-white rounded-xl flex items-center justify-center transition-all active:scale-90 shadow-[0_0_20px_rgba(6,182,212,0.4)] disabled:shadow-none font-black"
                    >
                      <SendHorizonal className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                <div className="max-w-xl mx-auto mt-4 flex justify-between px-2">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                            <div className="w-1 h-3 bg-emerald-500/20" />
                            <div className="w-1 h-3 bg-emerald-500/50" />
                        </div>
                        <span className="text-[9px] text-slate-700 font-mono uppercase tracking-[0.2em] font-bold">Secure: TLS_1.3_CHACHA20</span>
                    </div>
                    <span className="text-[9px] text-slate-700 font-mono uppercase tracking-[0.3em] font-bold">Buffer: {input.length}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-6">
              <div className="w-16 h-16 bg-slate-800/30 rounded-full flex items-center justify-center border border-slate-700/50 border-dashed">
                <MessageSquare className="w-8 h-8 text-slate-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-400 uppercase tracking-tighter">No Active Neural Link</h3>
                <p className="text-xs text-slate-600 max-w-xs leading-relaxed">Select a neural node from the simulation or sidebar to establish a high-bandwidth communication channel.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
