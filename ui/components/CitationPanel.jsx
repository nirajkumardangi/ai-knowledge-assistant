'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';

export const CitationPanel = ({ citations }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!citations || citations.length === 0) {
    return null;
  }

  // Get score color
  const getScoreColorClass = (score) => {
    if (score >= 0.75) return 'bg-emerald-500';
    if (score >= 0.50) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getScoreTextClass = (score) => {
    if (score >= 0.75) return 'text-emerald-400';
    if (score >= 0.50) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="mt-3 border border-white/10 rounded-xl bg-[#2a2a2a]/70 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-[#b4b4b4] hover:text-[#ececec] transition-all bg-[#2f2f2f]/60"
      >
        <span className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span>Sources cited ({citations.length})</span>
        </span>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="p-3 space-y-2.5 max-h-60 overflow-y-auto border-t border-white/10 divide-y divide-white/10">
          {citations.map((citation, index) => {
            const percentage = Math.round(citation.score * 100);
            return (
              <div
                key={citation.chunk_id || index}
                className={`text-xs flex flex-col gap-1.5 ${index > 0 ? 'pt-2.5' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#ececec] truncate max-w-[70%]" title={citation.source}>
                    {citation.source}
                  </span>
                  <span className={`font-mono text-[10px] ${getScoreTextClass(citation.score)} flex items-center`}>
                    {percentage}% match
                  </span>
                </div>
                
                {/* Score Progress Bar */}
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getScoreColorClass(citation.score)} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                
                <span className="text-[10px] text-[#8e8e8e] font-mono">
                  Chunk: {citation.chunk_id}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
