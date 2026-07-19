import { useState, useEffect } from 'react';
import { AppNotification } from '../types.js';
import { Bell, Trash2, X, Sparkles, RefreshCw, Trash, UserCheck, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationPanelProps {
  boardId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationPanel({ boardId, isOpen, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, boardId]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const url = boardId ? `/api/notifications?boardId=${boardId}` : '/api/notifications';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    try {
      const url = boardId ? `/api/notifications/clear?boardId=${boardId}` : '/api/notifications/clear';
      const res = await fetch(url, { method: 'POST' });
      if (res.ok) {
        setNotifications([]);
      }
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };

  function getIcon(type: AppNotification['type']) {
    switch (type) {
      case 'create':
        return (
          <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
            <Sparkles size={14} />
          </div>
        );
      case 'update':
        return (
          <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0">
            <RefreshCw size={14} className="animate-spin-slow" />
          </div>
        );
      case 'delete':
        return (
          <div className="p-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-lg shrink-0">
            <Trash size={14} />
          </div>
        );
      case 'raci':
        return (
          <div className="p-1.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
            <UserCheck size={14} />
          </div>
        );
      default:
        return (
          <div className="p-1.5 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 rounded-lg shrink-0">
            <Bell size={14} />
          </div>
        );
    }
  }

  function formatTimeAgo(dateStr: string) {
    try {
      const now = new Date();
      const past = new Date(dateStr);
      const diffMs = now.getTime() - past.getTime();
      if (diffMs < 0) return 'Upravo sada';
      
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Upravo sada';
      if (diffMins < 60) return `${diffMins}m ranije`;
      
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ranije`;
      
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return 'Juče';
      if (diffDays < 7) return `${diffDays}d ranije`;
      
      return past.toLocaleDateString('sr-RS', { day: 'numeric', month: 'short' });
    } catch (e) {
      return 'Ranije';
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
      {/* Background backdrop */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 220 }}
          className="w-screen max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col h-full"
        >
          {/* Panel Header */}
          <div className="px-6 py-5 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <Bell size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white font-display">Log Obaveštenja</h3>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Nedavne akcije na ovoj tabli</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5">
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                  title="Obriši sva obaveštenja"
                >
                  <Trash2 size={11} />
                  Očisti sve
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Panel Body (Notifications list) */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 scrollbar-thin">
            {loading && notifications.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-slate-400 gap-2">
                <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-medium font-display">Učitavam log...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-full text-slate-300 dark:text-slate-600">
                  <Bell size={28} />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Sve je ažurno!</span>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-relaxed max-w-xs mx-auto">
                    Nema zabeleženih promena na tabli. Bilo koji CRUD rad nad karticama, kolonama ili RACI ulogama će generisati obaveštenja ovde u realnom vremenu.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="p-3 bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 rounded-xl hover:border-slate-200 dark:hover:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/60 transition-all flex items-start gap-3"
                  >
                    {getIcon(notif.type)}
                    <div className="space-y-1 flex-1">
                      <p className="text-xs text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                        {notif.message}
                      </p>
                      <div className="flex items-center justify-between text-[9px] text-slate-400 dark:text-slate-500 font-medium">
                        <span className="bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded uppercase font-semibold font-mono tracking-wider">
                          {notif.type}
                        </span>
                        <span>{formatTimeAgo(notif.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
