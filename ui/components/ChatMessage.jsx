'use client';

import React, { useState } from 'react';
import { Layers, Clock, Copy, Check, Pencil, X, Send } from 'lucide-react';
import { CitationPanel } from './CitationPanel';
import { ExportButtons } from './ExportButtons';
import { MarkdownRenderer } from './MarkdownRenderer';

export const ChatMessage = ({ message, onEditQuestion, isLoading }) => {
  const isUser = message.sender === 'user';
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text || '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleSaveEdit = () => {
    const trimmed = editText.trim();
    if (!trimmed || isLoading) return;
    setIsEditing(false);
    if (onEditQuestion) {
      onEditQuestion(message.id, trimmed);
    }
  };

  return (
    <div className={`flex gap-3.5 w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in group`}>
      {/* Gradient Assistant Icon */}
      {!isUser && (
        <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500/20 via-violet-500/20 to-cyan-500/20 border border-indigo-400/30 flex items-center justify-center mt-0.5 shadow-sm shadow-indigo-500/10">
          <Layers className="w-3.5 h-3.5 text-indigo-300" />
        </div>
      )}

      {/* Message Content */}
      <div className={`${isUser ? 'max-w-[78%] items-end' : 'flex-1 min-w-0 items-start'} flex flex-col gap-1.5`}>
        <div
          className={`text-sm ${
            isUser
              ? 'px-4 py-2.5 rounded-2xl bg-gradient-to-br from-indigo-600/90 to-violet-600/90 text-white shadow-md shadow-indigo-950/40 border border-indigo-400/20'
              : 'w-full text-zinc-200 pt-0.5 leading-relaxed'
          }`}
        >
          {isUser ? (
            isEditing ? (
              <div className="flex flex-col gap-2 min-w-[260px] sm:min-w-[380px]">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 rounded-xl bg-zinc-950 text-zinc-100 text-sm outline-none resize-y border border-white/[0.12] focus:border-white/[0.25]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditText(message.text || '');
                      setIsEditing(false);
                    }}
                    className="flex items-center gap-1 px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={!editText.trim() || isLoading}
                    className="flex items-center gap-1 px-3 py-1 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    Save & Send
                  </button>
                </div>
              </div>
            ) : (
              <p className="leading-relaxed whitespace-pre-wrap">{message.text}</p>
            )
          ) : (
            <div>
              <MarkdownRenderer content={message.text} />

              {/* Citations panel */}
              {message.citations && message.citations.length > 0 &&
               !message.text?.includes("I don't have enough information") && (
                <CitationPanel citations={message.citations} />
              )}

              {/* Minimal Action Toolbar */}
              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-white/[0.08] bg-zinc-900/70 text-zinc-300 hover:text-white hover:border-sky-500/40 hover:bg-sky-500/10 transition-all"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-sky-400" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {message.queryId &&
                 !message.text?.includes("I don't have enough information") && (
                  <div className="contents">
                    <ExportButtons queryId={message.queryId} />
                  </div>
                )}

                {message.latencyMs !== undefined && (
                  <span className="flex items-center gap-1 ml-auto text-[11px] text-zinc-500 tabular-nums">
                    <Clock className="w-3 h-3 text-emerald-400/80" />
                    {message.latencyMs} ms
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Question Copy & Edit Actions */}
        {isUser && !isEditing && (
          <div className="flex items-center gap-1 px-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy question"
              className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
            {onEditQuestion && (
              <button
                type="button"
                onClick={() => {
                  setEditText(message.text || '');
                  setIsEditing(true);
                }}
                disabled={isLoading}
                title="Edit question"
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors disabled:opacity-40"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
