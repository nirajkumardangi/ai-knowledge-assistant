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
    <div className="relative flex items-end gap-2 px-4 py-3 bg-zinc-900/85 backdrop-blur-md border border-white/[0.1] rounded-2xl focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all shadow-2xl shadow-black/40">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question..."
        disabled={isLoading}
        className="flex-1 max-h-[180px] min-h-[24px] bg-transparent outline-none resize-none text-zinc-100 text-sm placeholder-zinc-500 pr-12 py-0.5 leading-relaxed"
      />
      
      <button
        onClick={onSubmit}
        disabled={isLoading || !value.trim()}
        aria-label="Send message"
        className="absolute right-2.5 bottom-2.5 p-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 hover:from-indigo-400 hover:via-violet-400 hover:to-purple-400 text-white shadow-md shadow-indigo-500/25 transition-all disabled:from-zinc-800 disabled:via-zinc-800 disabled:to-zinc-800 disabled:text-zinc-600 disabled:shadow-none disabled:cursor-not-allowed"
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
