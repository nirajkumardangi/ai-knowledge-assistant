'use client';

import React, { useRef, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';

export const ChatInput = ({
  value,
  onChange,
  onSubmit,
  isLoading,
}) => {
  const textareaRef = useRef(null);

  // Auto-resize the textarea based on content length
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
    }
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && value.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <div className="relative flex items-end gap-2 p-3 bg-slate-900 border border-slate-800 rounded-xl focus-within:border-blue-500/80 transition-all shadow-lg">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question about the knowledge base..."
        disabled={isLoading}
        className="flex-1 max-h-[180px] min-h-[24px] bg-transparent outline-none resize-none text-slate-100 text-sm placeholder-slate-500 pr-10 py-0.5 leading-relaxed"
      />
      
      <button
        onClick={onSubmit}
        disabled={isLoading || !value.trim()}
        className="absolute right-2 bottom-2 p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
      </button>
    </div>
  );
};
