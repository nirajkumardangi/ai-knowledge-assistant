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
    <div className="relative flex items-end gap-2 px-5 py-3.5 bg-[#1e1f20] rounded-[28px] ring-1 ring-white/8 focus-within:ring-white/20 transition-all">
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask Knowledge Assistant"
        disabled={isLoading}
        className="flex-1 max-h-[180px] min-h-[24px] bg-transparent outline-none resize-none text-[#e3e3e3] text-[15px] placeholder-[#8e918f] pr-12 py-0.5 leading-relaxed"
      />
      
      <button
        onClick={onSubmit}
        disabled={isLoading || !value.trim()}
        aria-label="Send message"
        className="absolute right-3 bottom-2.5 p-2.5 rounded-full bg-[#e3e3e3] hover:bg-white text-[#131314] transition-all disabled:bg-[#282a2c] disabled:text-[#5e605f] disabled:cursor-not-allowed"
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
