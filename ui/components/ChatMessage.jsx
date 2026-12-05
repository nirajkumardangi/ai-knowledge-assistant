'use client';

import React, { useState } from 'react';
import { Sparkles, Clock, Copy, Check, Pencil, X, Send } from 'lucide-react';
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
      {/* ChatGPT-style Assistant Avatar */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#2f2f2f] border border-white/10 flex items-center justify-center mt-0.5">
          <Sparkles className="w-4 h-4 text-[#ececec]" />
        </div>
      )}

      {/* Message Content */}
      <div className={`${isUser ? 'max-w-[78%] items-end' : 'flex-1 min-w-0 items-start'} flex flex-col gap-1.5`}>
        <div
          className={`text-sm ${
            isUser
              ? 'px-4 py-2.5 rounded-3xl bg-[#2f2f2f] text-[#ececec] border border-white/5'
              : 'w-full text-[#ececec] pt-0.5'
          }`}
        >
          {isUser ? (
            isEditing ? (
              <div className="flex flex-col gap-2 min-w-[260px] sm:min-w-[360px]">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 rounded-xl bg-[#212121] border border-white/15 text-[#ececec] text-sm outline-none resize-y"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditText(message.text || '');
                      setIsEditing(false);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#3a3a3a] hover:bg-[#4a4a4a] text-[#ececec] text-xs"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={!editText.trim() || isLoading}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-[#e5e5e5] text-[#171717] text-xs font-medium disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    Send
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

              {/* Action bar: Copy + Export + Latency */}
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-white/10 bg-[#2f2f2f]/80 text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#3a3a3a] transition-all"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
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
                  <span className="flex items-center gap-1 ml-auto text-[11px] text-[#8e8e8e]">
                    <Clock className="w-3 h-3" />
                    {message.latencyMs} ms
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Question Copy & Edit Actions */}
        {isUser && !isEditing && (
          <div className="flex items-center gap-2.5 px-2 opacity-60 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy question"
              className="flex items-center gap-1 text-[11px] text-[#b4b4b4] hover:text-[#ececec] transition-colors"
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
                className="flex items-center gap-1 text-[11px] text-[#b4b4b4] hover:text-[#ececec] transition-colors disabled:opacity-40"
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
