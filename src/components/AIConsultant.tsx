import React, { useState, useEffect, useRef } from 'react';
import { useWorkflow } from '../store/WorkflowContext';
import { GoogleGenAI } from '@google/genai';
import { Send, Sparkles, X, Bot, User, Loader2, Quote } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AIConsultant({ onClose }: { onClose: () => void }) {
  const { currentPhase, supplyPoints, stores, dcCandidates, assumptions } = useWorkflow();
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { 
      role: 'assistant', 
      content: `Hello. I am the DistNet AI Consultant. I'm currently monitoring Phase 0${currentPhase}. How can I assist with your distribution network design?` 
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    try {
      const prompt = `
        You are DistNet, an expert AI consultant for logistics network design.
        Current Context:
        - Workflow Phase: ${currentPhase}
        - Supply Points Loaded: ${supplyPoints.length}
        - Stores Loaded: ${stores.length}
        - DC Candidates: ${dcCandidates.length}
        - Approved Assumptions: ${assumptions.length}

        User Request: ${userMsg}

        Provide professional, data-driven advice. Keep responses concise and formatted for a technical dashboard. 
        Focus on Convenience Store retail logistics context (MVPs v1.0).
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      setMessages(prev => [...prev, { role: 'assistant', content: response.text || "I apologize, I couldn't process that request." }]);
    } catch (error) {
       console.error(error);
       setMessages(prev => [...prev, { role: 'assistant', content: "Error connecting to AI engine. Please check API key." }]);
    } finally {
       setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full font-sans bg-brand-bg">
      <div className="p-6 bg-brand-sidebar text-white flex items-center justify-between shadow-lg z-10">
         <div className="flex items-center gap-3 uppercase tracking-[0.1em] font-bold text-[11px] text-white">
            <div className="w-4 h-4 bg-brand-accent rounded-[3px]" />
            DistNet AI Consultant
         </div>
         <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
            <X size={18} />
         </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 scroll-smooth">
         {messages.map((m, i) => (
           <div key={i} className={cn(
             "flex flex-col max-w-[85%]",
             m.role === 'user' ? "ml-auto items-end" : "items-start"
           )}>
              <div className={cn(
                "p-4 text-[13px] leading-relaxed shadow-sm",
                m.role === 'user' 
                  ? "bg-brand-sidebar text-white rounded-l-[12px] rounded-tr-[12px]" 
                  : "bg-white text-brand-text-main border border-brand-border rounded-r-[12px] rounded-tl-[12px]"
              )}>
                {m.content}
              </div>
              <span className="text-[9px] mt-2 font-semibold uppercase tracking-wider text-brand-text-muted px-1">
                {m.role === 'user' ? 'Human Analyst' : 'Nexus AI Core'}
              </span>
           </div>
         ))}
         {isTyping && (
           <div className="flex items-center gap-3 text-[11px] text-brand-text-muted px-2 font-medium italic">
              <Loader2 size={14} className="animate-spin text-brand-accent" /> Analyzing network variables...
           </div>
         )}
      </div>

      <div className="p-6 bg-white border-t border-brand-border shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
         <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask for strategy advice..."
              className="w-full bg-brand-bg border border-brand-border rounded-[12px] p-4 pr-14 text-[13px] text-brand-text-main placeholder:text-brand-text-muted placeholder:opacity-50 focus:outline-none focus:border-brand-accent transition-all resize-none h-24 shadow-inner"
            />
            <button 
              onClick={handleSend}
              disabled={isTyping || !input.trim()}
              className="absolute right-4 bottom-4 p-2.5 bg-brand-accent text-white rounded-[8px] hover:shadow-lg hover:scale-105 active:scale-95 disabled:opacity-30 disabled:grayscale transition-all"
            >
              <Send size={16} />
            </button>
         </div>
         <div className="flex items-center gap-2 mt-4 opacity-40 justify-center">
            <Sparkles size={12} className="text-brand-accent" />
            <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-brand-text-main">Neural Compute Engine Enabled</span>
         </div>
      </div>
    </div>
  );
}
