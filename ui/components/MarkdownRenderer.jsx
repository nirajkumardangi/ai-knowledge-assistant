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

  // Parse **bold**, *italic*, and `inline code`
  const parts = text.split(/(\*\*.*?\*\*|\*[^*]+?\*|`.*?`)/g);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800/80 text-blue-400 font-mono text-xs font-medium">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
};

const parseTableRow = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());

const isTableSeparator = (line) =>
  /^\|?[\s:-]+\|[\s|:-]*$/.test(line.trim());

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
        let listType = null;
        let tableLines = [];
        const renderedBlocks = [];

        const flushList = (key) => {
          if (listItems.length > 0) {
            if (listType === 'ol') {
              renderedBlocks.push(
                <ol key={`list-${key}`} className="list-decimal pl-5 my-2 space-y-1.5 text-slate-300">
                  {listItems}
                </ol>
              );
            } else {
              renderedBlocks.push(
                <ul key={`list-${key}`} className="list-disc pl-5 my-2 space-y-1.5 text-slate-300">
                  {listItems}
                </ul>
              );
            }
            listItems = [];
            listType = null;
          }
        };

        const flushTable = (key) => {
          if (tableLines.length >= 2 && isTableSeparator(tableLines[1])) {
            const headers = parseTableRow(tableLines[0]);
            const rows = tableLines.slice(2).map(parseTableRow);
            renderedBlocks.push(
              <div key={`table-${key}`} className="my-3 overflow-x-auto rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-950/80 text-slate-200 border-b border-slate-800">
                    <tr>
                      {headers.map((h, i) => (
                        <th key={i} className="px-3 py-2 font-semibold whitespace-nowrap">
                          {formatInlineText(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-800/30">
                        {headers.map((_, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-300">
                            {formatInlineText(row[cIdx] || '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          } else {
            tableLines.forEach((tl, idx) => {
              renderedBlocks.push(
                <p key={`tbl-fallback-${key}-${idx}`} className="mb-2 text-slate-300 text-sm leading-relaxed">
                  {formatInlineText(tl)}
                </p>
              );
            });
          }
          tableLines = [];
        };

        lines.forEach((line, lineIdx) => {
          const trimmed = line.trim();
          const leadingSpaces = line.match(/^(\s*)/)[1].length;
          const indentLevel = Math.min(Math.floor(leadingSpaces / 2), 3);

          // Markdown table rows
          if (trimmed.startsWith('|') && trimmed.includes('|', 1)) {
            flushList(lineIdx);
            tableLines.push(line);
            return;
          } else if (tableLines.length > 0) {
            flushTable(lineIdx);
          }

          // Horizontal rule
          if (/^([-*_]){3,}$/.test(trimmed)) {
            flushList(lineIdx);
            renderedBlocks.push(<hr key={lineIdx} className="my-3 border-slate-800" />);
          }
          // Headings
          else if (trimmed.startsWith('# ')) {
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
          // Blockquote
          else if (trimmed.startsWith('> ')) {
            flushList(lineIdx);
            renderedBlocks.push(
              <blockquote key={lineIdx} className="border-l-2 border-blue-500/50 pl-3 my-2 text-slate-400 italic text-sm">
                {formatInlineText(trimmed.slice(2))}
              </blockquote>
            );
          }
          // Bullet list items
          else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            if (listType && listType !== 'ul') {
              flushList(lineIdx);
            }
            listType = 'ul';
            listItems.push(
              <li
                key={lineIdx}
                style={indentLevel > 0 ? { marginLeft: `${indentLevel * 16}px`, listStyleType: 'circle' } : undefined}
                className="leading-relaxed text-sm"
              >
                {formatInlineText(trimmed.slice(2))}
              </li>
            );
          }
          // Numbered list items
          else if (/^\d+\.\s/.test(trimmed)) {
            if (listType && listType !== 'ol') {
              flushList(lineIdx);
            }
            listType = 'ol';
            const textVal = trimmed.replace(/^\d+\.\s/, '');
            listItems.push(
              <li
                key={lineIdx}
                style={indentLevel > 0 ? { marginLeft: `${indentLevel * 16}px` } : undefined}
                className="leading-relaxed text-sm"
              >
                {formatInlineText(textVal)}
              </li>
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
        if (tableLines.length > 0) flushTable('final');

        return <div key={partIdx}>{renderedBlocks}</div>;
      })}
    </div>
  );
};
