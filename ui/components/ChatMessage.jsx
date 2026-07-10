'use client';

import React from 'react';
import { User, Cpu, Clock } from 'lucide-react';
import { CitationPanel } from './CitationPanel';
import { ExportButtons } from './ExportButtons';

// Custom simple formatter to support bold text (**text**), lists, and newlines
const formatMessageText = (text) => {
  if (!text) return null;

  // Split by newlines
  const lines = text.split('\n');

  return lines.map((line, lineIdx) => {
    // Check if line is a bullet point
    const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ') || line.trim().startsWith('o ');
    const bulletContent = isBullet ? line.replace(/^[-*o]\s+/, '') : line;

    // Helper to replace **bold** with React tags
    const renderBoldText = (txt) => {
      const parts = txt.split(/\*\*([^*]+)\*\*/g);
      return parts.map((part, idx) => {
        if (idx % 2 === 1) {
          return <strong key={idx} className="font-bold text-slate-105">{part}</strong>;
        }
        return part;
      });
    };

    if (isBullet) {
      return (
        <ul key={lineIdx} className="list-disc pl-5 mb-1 text-slate-300">
          <li className="leading-relaxed text-sm">
            {renderBoldText(bulletContent)}
          </li>
        </ul>
      );
    }

    return (
      <p key={lineIdx} className="mb-2 leading-relaxed text-sm text-slate-300 min-h-[1rem]">
        {renderBoldText(line)}
      </p>
    );
  });
};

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
              {formatMessageText(message.text)}
              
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
