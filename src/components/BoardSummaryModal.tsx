import { AIReport } from '../types.js';
import { X, Sparkles, AlertTriangle, Play, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface BoardSummaryModalProps {
  report: AIReport;
  onClose: () => void;
}

export default function BoardSummaryModal({ report, onClose }: BoardSummaryModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.15 }}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center gap-2 text-blue-800">
            <Sparkles size={20} className="text-blue-600 animate-pulse" />
            <span className="font-display font-bold text-lg">Pametni PM Izveštaj Table</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Rezime statusa */}
          <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-1">
            <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wider font-display">Status Projekta</h4>
            <p className="text-sm text-slate-700 leading-relaxed font-medium">{report.status}</p>
          </div>

          {/* Uska grla (Bottlenecks) i Sledeći koraci */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Uska grla */}
            <div className="space-y-3 p-4 bg-rose-50/30 border border-rose-100 rounded-xl">
              <div className="flex items-center gap-1.5 text-rose-800">
                <AlertTriangle size={16} className="text-rose-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider font-display">Identifikovana Uska Grla</h4>
              </div>
              <ul className="space-y-2">
                {report.bottlenecks.map((b, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5 leading-relaxed">
                    <span className="text-rose-500 font-bold mt-0.5">•</span>
                    <span>{b}</span>
                  </li>
                ))}
                {report.bottlenecks.length === 0 && (
                  <li className="text-xs text-emerald-600 italic">Sjajno! Nema pronađenih uskih grla na tabli.</li>
                )}
              </ul>
            </div>

            {/* Sledeći koraci */}
            <div className="space-y-3 p-4 bg-emerald-50/30 border border-emerald-100 rounded-xl">
              <div className="flex items-center gap-1.5 text-emerald-800">
                <Play size={15} className="text-emerald-600 fill-emerald-600/30" />
                <h4 className="text-xs font-bold uppercase tracking-wider font-display font-semibold">Predloženi Koraci</h4>
              </div>
              <ul className="space-y-2">
                {report.nextSteps.map((step, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5 leading-relaxed">
                    <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                    <span>{step}</span>
                  </li>
                ))}
                {report.nextSteps.length === 0 && (
                  <li className="text-xs text-slate-400 italic">Nema definisanih koraka.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Kompletan PM Izveštaj */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-display flex items-center gap-1.5">
              <HelpCircle size={14} /> Detaljna Analiza i Saveti PM-a
            </h4>
            <div className="p-5 border border-slate-100 bg-slate-50 rounded-xl">
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-serif italic text-justify">
                "{report.summaryText}"
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="text-xs bg-slate-800 hover:bg-slate-900 text-white font-medium py-2 px-5 rounded-lg shadow-sm transition-all"
          >
            Zatvori
          </button>
        </div>
      </motion.div>
    </div>
  );
}
