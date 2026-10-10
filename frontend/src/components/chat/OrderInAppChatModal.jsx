import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import { Send, Bike, X, ShieldCheck, Loader2, MessageCircle, Mail, Phone } from 'lucide-react';

export const OrderInAppChatModal = ({
  isOpen,
  onClose,
  orderId,
  agentName = 'Delivery Partner',
  agentAvatar,
  agentPhone = '9876543210',
  agentEmail = 'rider@nearby.in',
  currentUser
}) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const cleanPhone = (agentPhone || '9876543210').replace(/\D/g, '').slice(-10);
  const contactEmail = agentEmail || 'rider@nearby.in';

  useEffect(() => {
    if (!isOpen || !orderId) return;

    let isMounted = true;
    setLoading(true);

    // 1. Fetch chat history
    api.getOrderChat(orderId)
      .then((res) => {
        if (isMounted && res?.success && Array.isArray(res.data)) {
          setMessages(res.data);
        }
      })
      .catch((err) => console.warn('Order chat fetch notice:', err.message))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, orderId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || sending) return;

    setSending(true);
    setInputText('');

    try {
      const res = await api.sendOrderMessage(orderId, text);
      if (res?.success && res.data) {
        setMessages((prev) => [...prev, res.data]);
      }
    } catch (err) {
      console.error('Failed to send order message:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-[#1F222B] w-full max-w-lg rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl flex flex-col h-[520px] overflow-hidden">
        {/* Chat Header */}
        <div className="p-4 bg-slate-50 dark:bg-[#181B22] border-b border-slate-200 dark:border-[#2E3340] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={agentAvatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'}
                alt={agentName}
                className="w-10 h-10 rounded-2xl object-cover ring-2 ring-cyan-500"
              />
              <span className="w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-[#181B22] rounded-full absolute -bottom-0.5 -right-0.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{agentName}</h3>
                <span className="text-[10px] font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/20 flex items-center gap-1">
                  <Bike className="w-3 h-3" /> Rider
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                <span>Masked Private In-App Relay • Order #{orderId}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#282C37] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Direct WhatsApp, Email & Call Quick Action Bar */}
        <div className="px-4 py-2 bg-slate-100/80 dark:bg-[#15171D] border-b border-slate-200 dark:border-[#2E3340] flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Direct Contact:</span>
          <div className="flex items-center gap-2">
            <a
              href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hello ${agentName}, regarding Nearby Delivery Order #${orderId}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer"
              title={`Open real WhatsApp chat with ${agentName}`}
            >
              <MessageCircle className="w-3 h-3 text-emerald-500" />
              <span>WhatsApp</span>
            </a>
            <a
              href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Nearby Hyperlocal - Order #${orderId}`)}&body=${encodeURIComponent(`Hello ${agentName},\n\nI am contacting you regarding Nearby Delivery Order #${orderId}.\n\nBest regards.`)}`}
              className="px-2.5 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer"
              title={`Open real Email to ${contactEmail}`}
            >
              <Mail className="w-3 h-3 text-purple-500" />
              <span>Email</span>
            </a>
            <a
              href={`tel:+91${cleanPhone}`}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer"
              title={`Direct Phone Call to ${agentName}`}
            >
              <Phone className="w-3 h-3 text-cyan-500" />
              <span>Call</span>
            </a>
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-white dark:bg-[#1F222B]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
              <span className="text-xs">Loading secure order conversation...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-400 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                <Bike className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Start Chat with {agentName}</h4>
              <p className="text-xs max-w-xs text-slate-500 dark:text-slate-400">
                Send instructions like landmark details, door buzzer codes, or gate security clearance. Real phone numbers are hidden for privacy.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMe = msg.user_id === currentUser?.id || msg.sender === 'customer' || msg.sender === 'user';
              return (
                <div
                  key={msg._id || msg.id || idx}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-medium ${
                      isMe
                        ? 'bg-cyan-500 text-white rounded-br-xs shadow-xs'
                        : 'bg-slate-100 dark:bg-[#16181F] text-slate-900 dark:text-slate-100 rounded-bl-xs border border-slate-200 dark:border-[#2E3340]'
                    }`}
                  >
                    {msg.message}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-[#181B22] border-t border-slate-200 dark:border-[#2E3340] flex items-center gap-1.5 overflow-x-auto text-[11px]">
          {[
            'Left parcel at gate',
            'Ring door buzzer',
            'Near blue apartment building',
            'Take elevator to 4th floor'
          ].map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => setInputText(quick)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] text-slate-600 dark:text-slate-300 hover:border-cyan-500 shrink-0 cursor-pointer transition-colors"
            >
              {quick}
            </button>
          ))}
        </div>

        {/* Chat Input */}
        <form onSubmit={handleSendMessage} className="p-3 bg-white dark:bg-[#1F222B] border-t border-slate-200 dark:border-[#2E3340] flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${agentName} (phone numbers are masked)...`}
            className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || sending}
            className="p-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-40 text-white rounded-xl shadow-cyan-glow transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default OrderInAppChatModal;
