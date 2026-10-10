import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Volume2, VolumeX, Bike, Radio, KeyRound, Sparkles, Check } from 'lucide-react';

export const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, soundEnabled, setSoundEnabled } = useNotifications();
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'UNREAD'
  const popoverRef = useRef(null);
  const navigate = useNavigate();

  const isTa = language === 'ta';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const displayedList = filter === 'UNREAD' ? notifications.filter((n) => !n.read) : notifications;

  const handleNotificationClick = (notif) => {
    markAsRead(notif.id);
    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'agent':
        return <Bike className="w-4 h-4 text-cyan-500" />;
      case 'gps':
        return <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />;
      case 'otp':
        return <KeyRound className="w-4 h-4 text-amber-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-cyan-500" />;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Trigger Button with Badge */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-xs group"
        title={isTa ? 'அறிவிப்புகள்' : 'Notifications'}
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4 group-hover:rotate-12 transition-transform" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-md animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#1A1D24] rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 bg-slate-50 dark:bg-[#15171D] border-b border-slate-100 dark:border-[#2E3340] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-cyan-500" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                {isTa ? 'அறிவிப்புகள்' : 'Notifications'}
              </h3>
              {unreadCount > 0 && (
                <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-500/20">
                  {unreadCount} {isTa ? 'புதியவை' : 'New'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {/* Sound Toggle */}
              <button
                onClick={() => setSoundEnabled((prev) => !prev)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-[#282C37] transition-colors"
                title={soundEnabled ? 'Chime sound: ON' : 'Chime sound: OFF'}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-500" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              </button>

              {/* Mark all read */}
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#282C37] transition-colors"
                  title={isTa ? 'அனைத்தும் படித்ததாகக் குறி' : 'Mark all as read'}
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Clear all */}
              {notifications.length > 0 && (
                <button
                  onClick={clearAll}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-200 dark:hover:bg-[#282C37] transition-colors"
                  title={isTa ? 'அனைத்தையும் நீக்கு' : 'Clear all'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#1A1D24] border-b border-slate-100 dark:border-[#2E3340] text-xs">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                filter === 'ALL'
                  ? 'bg-cyan-500 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#232731]'
              }`}
            >
              {isTa ? 'அனைத்தும்' : 'All'} ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('UNREAD')}
              className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer ${
                filter === 'UNREAD'
                  ? 'bg-cyan-500 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#232731]'
              }`}
            >
              {isTa ? 'படிக்காதவை' : 'Unread'} ({unreadCount})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#2E3340]/50">
            {displayedList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                {isTa ? 'அறிவிப்புகள் ஏதுமில்லை' : 'No notifications right now'}
              </div>
            ) : (
              displayedList.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-[#232731] ${
                    !n.read ? 'bg-cyan-500/5 dark:bg-cyan-950/20' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#232731] flex items-center justify-center shrink-0 shadow-xs border border-slate-200/50 dark:border-[#2E3340]">
                    {getIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {n.title}
                      </h4>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 inline-block">
                      {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
