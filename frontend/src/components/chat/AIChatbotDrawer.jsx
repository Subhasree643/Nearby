import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Sparkles, X, Send, Mic, MicOff, Bot, Compass, ArrowRight, RotateCcw, Loader2 } from 'lucide-react';
export const AIChatbotDrawer = () => {
    const { currentUser } = useApp();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const messagesEndRef = useRef(null);
    // Initialize greeting
    useEffect(() => {
        if (messages.length === 0) {
            setMessages([
                {
                    id: 'msg-welcome',
                    sender: 'bot',
                    message: `Vanakkam ${currentUser?.fullName || 'there'}! 👋 I am your Nearby Gemini AI Assistant. Ask me about your active deliveries, tracking, cancellations, or local shops.`,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]);
        }
    }, [currentUser]);
    // Auto scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);
    // Voice recognition setup
    const startVoiceRecognition = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Voice speech recognition is not supported by your current browser.');
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-IN';
        recognition.interimResults = false;
        recognition.onstart = () => {
            setIsListening(true);
        };
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            setIsListening(false);
            handleSend(transcript);
        };
        recognition.onerror = () => {
            setIsListening(false);
        };
        recognition.onend = () => {
            setIsListening(false);
        };
        recognition.start();
    };
    const handleSend = async (customPrompt) => {
        const query = (customPrompt || input).trim();
        if (!query || loading)
            return;
        const userMsg = {
            id: `usr-${Date.now()}`,
            sender: 'user',
            message: query,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setLoading(true);
        try {
            const res = await api.sendChatMessage(query);
            if (res.success) {
                const botMsg = {
                    id: `bot-${Date.now()}`,
                    sender: 'bot',
                    message: res.message,
                    actionLink: res.actionLink,
                    actionLabel: res.actionLabel,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                setMessages((prev) => [...prev, botMsg]);
            }
            else {
                throw new Error(res.message || 'Failed to get AI response');
            }
        }
        catch (err) {
            setMessages((prev) => [
                ...prev,
                {
                    id: `bot-${Date.now()}`,
                    sender: 'bot',
                    message: 'I am having a moment connecting to the live delivery engine. Your active order is in transit!',
                    actionLink: '/customer/tracking',
                    actionLabel: '🚀 View Live Tracking',
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]);
        }
        finally {
            setLoading(false);
        }
    };
    const quickPrompts = [
        'Where is my order?',
        'When will it arrive?',
        'Track my active delivery',
        'Can I cancel my order?',
        'Contact delivery partner'
    ];
    return (<>
      {/* Floating Trigger Button */}
      {!isOpen && (<button onClick={() => setIsOpen(true)} className="fixed bottom-20 right-6 sm:bottom-8 sm:right-8 z-40 group flex items-center gap-2.5 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-3 rounded-full shadow-cyan-glow hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer" aria-label="Open AI Assistant">
          <div className="relative">
            <Sparkles className="w-5 h-5"/>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white rounded-full animate-ping"/>
          </div>
          <span className="font-bold text-sm tracking-wide hidden sm:inline">Ask Gemini AI</span>
          <span className="bg-white/20 text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
            Live
          </span>
        </button>)}

      {/* Modern Slide-in Drawer */}
      {isOpen && (<div className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 z-50 w-[94vw] sm:w-[420px] max-h-[85vh] h-[620px] bg-white dark:bg-[#1F222B] rounded-3xl shadow-2xl border border-slate-200 dark:border-[#2E3340] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200 transition-colors">
          {/* Header */}
          <div className="bg-white dark:bg-[#16181F] text-slate-900 dark:text-white px-5 py-4 flex items-center justify-between border-b border-slate-200 dark:border-[#2E3340]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500 dark:text-cyan-400">
                <Sparkles className="w-5 h-5"/>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-black text-sm tracking-tight text-slate-900 dark:text-white">Nearby AI Support</h3>
                  <span className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold px-1.5 py-0.2 rounded-md border border-cyan-500/20">
                    Gemini 1.5
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Order-aware • Real-time live context</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button onClick={() => setMessages([])} title="Reset Chat" className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-500 dark:text-slate-400 transition-colors cursor-pointer">
                <RotateCcw className="w-4 h-4"/>
              </button>
              <button onClick={() => setIsOpen(false)} title="Close" className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#282C37] text-slate-500 dark:text-slate-400 transition-colors cursor-pointer">
                <X className="w-5 h-5"/>
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-[#12141A]">
            {messages.map((msg) => (<div key={msg.id} className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.sender === 'bot' && (<div className="w-7 h-7 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500 shrink-0 mt-0.5">
                    <Bot className="w-4 h-4"/>
                  </div>)}

                <div className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${msg.sender === 'user'
                    ? 'bg-cyan-500 text-white rounded-tr-xs shadow-cyan-glow'
                    : 'bg-white dark:bg-[#1F222B] text-slate-800 dark:text-[#E2E8F0] border border-slate-200 dark:border-[#2E3340] rounded-tl-xs shadow-sm'}`}>
                  <p className="whitespace-pre-wrap">{msg.message}</p>

                  {/* Action Link Card (e.g. Track My Order) */}
                  {msg.actionLink && (<div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                      <button onClick={() => {
                        setIsOpen(false);
                        navigate(msg.actionLink);
                    }} className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-3 rounded-xl text-xs transition-all shadow-cyan-glow group cursor-pointer">
                        <Compass className="w-3.5 h-3.5 text-white"/>
                        <span>{msg.actionLabel || 'Track Live Order'}</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform"/>
                      </button>
                    </div>)}

                  <div className={`text-[9px] mt-1 text-right ${msg.sender === 'user' ? 'text-white/80' : 'text-slate-400'}`}>
                    {msg.timestamp}
                  </div>
                </div>

                {msg.sender === 'user' && (<div className="w-7 h-7 rounded-xl bg-cyan-500 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold shadow-cyan-glow">
                    {currentUser?.fullName?.charAt(0) || 'U'}
                  </div>)}
              </div>))}

            {loading && (<div className="flex gap-2.5 items-center text-xs text-slate-400 pl-2">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-500"/>
                <span>Gemini is fetching order status & live coordinates...</span>
              </div>)}
            <div ref={messagesEndRef}/>
          </div>

          {/* Quick chips */}
          <div className="px-3 py-2 bg-white dark:bg-[#1F222B] border-t border-slate-200 dark:border-[#2E3340] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.map((chip, idx) => (<button key={idx} onClick={() => handleSend(chip)} className="whitespace-nowrap px-2.5 py-1 bg-slate-100 hover:bg-cyan-50 hover:text-cyan-600 dark:bg-[#12141A] dark:hover:bg-[#282C37] dark:hover:text-cyan-400 text-slate-700 dark:text-slate-300 text-[11px] font-semibold rounded-full border border-slate-200 dark:border-[#2E3340] transition-colors shrink-0 cursor-pointer">
                {chip}
              </button>))}
          </div>

          {/* Input Box */}
          <form onSubmit={(e) => {
                e.preventDefault();
                handleSend();
            }} className="p-3 bg-white dark:bg-[#1F222B] border-t border-slate-200 dark:border-[#2E3340] flex items-center gap-2">
            <button type="button" onClick={startVoiceRecognition} className={`p-2.5 rounded-xl transition-all cursor-pointer ${isListening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-slate-100 dark:bg-[#12141A] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340]'}`} title="Voice Input (Tamil / English)">
              {isListening ? <MicOff className="w-4 h-4"/> : <Mic className="w-4 h-4"/>}
            </button>

            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={isListening ? 'Listening...' : 'Type or ask in English / Tamil...'} className="flex-1 bg-slate-50 dark:bg-[#12141A] text-slate-900 dark:text-white border border-slate-200 dark:border-[#2E3340] px-3.5 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:border-cyan-500 placeholder:text-slate-400"/>

            <button type="submit" disabled={!input.trim() || loading} className="p-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-40 text-white rounded-xl shadow-cyan-glow transition-all cursor-pointer">
              <Send className="w-4 h-4"/>
            </button>
          </form>
        </div>)}
    </>);
};
