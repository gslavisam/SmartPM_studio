import { AlertTriangle, Trash2, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmText = 'Potvrdi',
  cancelText = 'Otkaži',
  isDestructive = true,
  onConfirm,
  onCancel
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-55 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.15 }}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden"
      >
        {/* Top accent color bar */}
        <div className={`h-1.5 w-full ${isDestructive ? 'bg-rose-500' : 'bg-amber-500'}`} />

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className={`p-2.5 rounded-xl shrink-0 ${
              isDestructive 
                ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400' 
                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400'
            }`}>
              {isDestructive ? <Trash2 size={20} /> : <AlertTriangle size={20} />}
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display tracking-tight">
                {title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          <div className="flex gap-2.5 justify-end pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-semibold px-4 py-2.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`text-xs font-bold px-5 py-2.5 text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5 ${
                isDestructive
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-100 dark:shadow-none'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 dark:shadow-none'
              }`}
            >
              {isDestructive && <Trash2 size={13} />}
              {confirmText}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
