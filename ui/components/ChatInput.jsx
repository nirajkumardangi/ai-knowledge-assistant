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
    <div className="relative flex items-end gap-2 px-4 py-3 bg-[#2f2f2f] border border-white/10 rounded-3xl focus-within:border-white/25 transition-all shadow-lg">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message Knowledge Assistant..."
        disabled={isLoading}
        className="flex-1 max-h-[180px] min-h-[24px] bg-transparent outline-none resize-none text-[#ececec] text-sm placeholder-[#9b9b9b] pr-11 py-1 leading-relaxed"
      />
      
      <button
        onClick={onSubmit}
        disabled={isLoading || !value.trim()}
        className="absolute right-2.5 bottom-2.5 p-2 rounded-full bg-white hover:bg-[#e5e5e5] text-[#171717] transition-all disabled:bg-[#676767] disabled:text-[#212121] disabled:cursor-not-allowed"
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
