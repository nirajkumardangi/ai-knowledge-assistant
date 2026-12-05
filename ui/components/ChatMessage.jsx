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
    <div className={`flex gap-4 w-full ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in group`}>
      {/* Gemini-style Assistant Sparkle */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#1e1f20] flex items-center justify-center mt-0.5">
          <Sparkles className="w-4 h-4 text-[#a8c7fa]" />
        </div>
      )}

      {/* Message Content */}
      <div className={`${isUser ? 'max-w-[78%] items-end' : 'flex-1 min-w-0 items-start'} flex flex-col gap-1.5`}>
        <div
          className={`text-[15px] ${
            isUser
              ? 'px-5 py-3 rounded-3xl bg-[#282a2c] text-[#e3e3e3]'
              : 'w-full text-[#e3e3e3] pt-0.5 leading-7'
          }`}
        >
          {isUser ? (
            isEditing ? (
              <div className="flex flex-col gap-2.5 min-w-[260px] sm:min-w-[380px]">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={3}
                  className="w-full p-3 rounded-2xl bg-[#131314] text-[#e3e3e3] text-sm outline-none resize-y ring-1 ring-white/15 focus:ring-[#a8c7fa]/50"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditText(message.text || '');
                      setIsEditing(false);
                    }}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-full hover:bg-[#333537] text-[#c4c7c5] text-xs font-medium"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={!editText.trim() || isLoading}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#a8c7fa] hover:bg-[#c2d8fc] text-[#062e6f] text-xs font-semibold disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    Update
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

              {/* Gemini-style clean borderless action bar */}
              <div className="flex flex-wrap items-center gap-1 mt-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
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
                  <span className="flex items-center gap-1 ml-auto text-[11px] text-[#8e918f]">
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
          <div className="flex items-center gap-1 px-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy question"
              className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] text-[#8e918f] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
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
                className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] text-[#8e918f] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors disabled:opacity-40"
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
