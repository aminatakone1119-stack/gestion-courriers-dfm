'use client';

import React from 'react';

interface FullPageSpinnerProps {
  message?: string;
  submessage?: string;
}

export const FullPageSpinner: React.FC<FullPageSpinnerProps> = ({
  message = "Chargement sécurisé des données DFM...",
  submessage = "Direction des Finances et du Matériel — MTFPDS",
}) => {
  return (
    <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in font-sans">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-200 text-center space-y-5">
        {/* Animated Double Ring Spinner */}
        <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-100 animate-ping opacity-30" />
          <div className="w-16 h-16 border-4 border-slate-200 border-t-[rgb(79,70,229)] rounded-full animate-spin" />
        </div>

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900 leading-tight">{message}</h3>
          <p className="text-[11px] text-slate-500 font-medium">{submessage}</p>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <span className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-100 text-[rgb(79,70,229)] font-mono font-bold text-[10px] rounded-full">
            DFM SYSTEM ACTIVE
          </span>
        </div>
      </div>
    </div>
  );
};
