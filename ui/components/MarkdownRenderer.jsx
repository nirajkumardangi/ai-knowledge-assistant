'use client';

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

const CodeBlock = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  return (
    <div className="my-3.5 rounded-lg overflow-hidden border border-slate-800 bg-slate-950 font-mono text-xs">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-900/80 border-b border-slate-800/85 text-slate-400 select-none">
        <span className="text-[10px] uppercase font-bold tracking-wider">{language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-slate-200 transition-all active:scale-95"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-emerald-400 font-semibold">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span className="text-[10px]">Copy code</span>
            </>
          )}
        </button>
      </div>
      {/* Code Area */}
      <pre className="p-4 overflow-x-auto text-slate-300 leading-relaxed font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const formatInlineText = (text) => {
  if (!text) return '';
  
  // Parse **bold** and `inline code`
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800/80 text-blue-400 font-mono text-xs font-medium">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
};

export const MarkdownRenderer = ({ content }) => {
  if (!content) return null;

  // Split by code blocks: ```lang\ncode\n```
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-slate-300 leading-relaxed text-sm">
      {parts.map((part, partIdx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).trim().split('\n');
          const firstLine = lines[0].trim();
          
          const hasLanguage = /^[a-zA-Z0-9_-]+$/.test(firstLine);
          const language = hasLanguage ? firstLine : '';
          const code = hasLanguage ? lines.slice(1).join('\n') : lines.join('\n');
          
          return <CodeBlock key={partIdx} language={language} code={code} />;
        }

        const lines = part.split('\n');
        let listItems = [];
        const renderedBlocks = [];

        const flushList = (key) => {
          if (listItems.length > 0) {
            renderedBlocks.push(
              <ul key={`list-${key}`} className="list-disc pl-5 my-2 space-y-1 text-slate-300">
                {listItems}
              </ul>
            );
            listItems = [];
          }
        };

        lines.forEach((line, lineIdx) => {
          const trimmed = line.trim();
          
          // Headings
          if (trimmed.startsWith('# ')) {
            flushList(lineIdx);
            renderedBlocks.push(
              <h1 key={lineIdx} className="text-base font-bold text-slate-50 mt-4 mb-2 tracking-tight">
                {formatInlineText(trimmed.slice(2))}
              </h1>
            );
          } else if (trimmed.startsWith('## ')) {
            flushList(lineIdx);
            renderedBlocks.push(
              <h2 key={lineIdx} className="text-sm font-bold text-slate-50 mt-3 mb-1.5 tracking-tight">
                {formatInlineText(trimmed.slice(3))}
              </h2>
            );
          } else if (trimmed.startsWith('### ')) {
            flushList(lineIdx);
            renderedBlocks.push(
              <h3 key={lineIdx} className="text-xs font-bold text-slate-100 mt-2.5 mb-1">
                {formatInlineText(trimmed.slice(4))}
              </h3>
            );
          }
          // Bullet list items
          else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            listItems.push(
              <li key={lineIdx} className="leading-relaxed text-sm">
                {formatInlineText(trimmed.slice(2))}
              </li>
            );
          }
          // Numbered list items
          else if (/^\d+\.\s/.test(trimmed)) {
            flushList(lineIdx);
            const textVal = trimmed.replace(/^\d+\.\s/, '');
            renderedBlocks.push(
              <ol key={lineIdx} className="list-decimal pl-5 my-2 space-y-1 text-slate-300">
                <li className="leading-relaxed text-sm">
                  {formatInlineText(textVal)}
                </li>
              </ol>
            );
          }
          // Standard text paragraphs
          else {
            if (trimmed === '') {
              flushList(lineIdx);
            } else {
              flushList(lineIdx);
              renderedBlocks.push(
                <p key={lineIdx} className="mb-2 text-slate-300 text-sm leading-relaxed">
                  {formatInlineText(line)}
                </p>
              );
            }
          }
        });

        flushList('final');

        return <div key={partIdx}>{renderedBlocks}</div>;
      })}
    </div>
  );
};
