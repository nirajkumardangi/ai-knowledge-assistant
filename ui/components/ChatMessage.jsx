'use client';

import React from 'react';
import { User, Cpu, Clock } from 'lucide-react';
import { CitationPanel } from './CitationPanel';
import { ExportButtons } from './ExportButtons';
import { MarkdownRenderer } from './MarkdownRenderer';

export const ChatMessage = ({ message }) => {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex gap-4 w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
      {/* Icon for Assistant */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-900/40 border border-blue-500/30 flex items-center justify-center">
          <Cpu className="w-4 h-4 text-blue-400" />
        </div>
      )}

      {/* Bubble Content */}
      <div className="max-w-[80%] flex flex-col gap-1">
        <div
          className={`px-4 py-3 rounded-2xl text-sm ${
            isUser
               ? 'bg-blue-600 text-white rounded-tr-none'
               : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
          }`}
        >
          {isUser ? (
            <p className="leading-relaxed">{message.text}</p>
          ) : (
            <div>
              <MarkdownRenderer content={message.text} />
              
              {/* Citations panel — only show when a real answer was generated */}
              {message.citations && message.citations.length > 0 && 
               !message.text?.includes("I don't have enough information") && (
                <CitationPanel citations={message.citations} />
              )}

              {/* Action buttons (Word / Excel exports) — hide for fallback answers */}
              {message.queryId && 
               !message.text?.includes("I don't have enough information") && (
                <ExportButtons queryId={message.queryId} />
              )}
            </div>
          )}
        </div>

        {/* Timestamp and Latency indicator */}
        {!isUser && message.latencyMs !== undefined && (
          <div className="flex items-center gap-1.5 px-1 text-[10px] text-slate-500">
            <Clock className="w-3 h-3" />
            <span>Response generated in {message.latencyMs} ms</span>
          </div>
        )}
      </div>

      {/* Icon for User */}
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
          <User className="w-4 h-4 text-slate-400" />
        </div>
      )}
    </div>
  );
};
