'use client';

import React, { useState } from 'react';
import { 
  Plus, MessageSquare, Database, RefreshCw, Server, AlertCircle, 
  Trash2, Sparkles, Upload, X, FileText, ChevronDown, ChevronUp
} from 'lucide-react';

export const Sidebar = ({
  savedChats,
  activeChatId,
  handleNewChat,
  handleSelectChat,
  handleDeleteChat,
  uploadStatus,
  uploadedFile,
  fileInputRef,
  handleUpload,
  indexStatus,
  indexCount,
  handleReindex,
  documents = [],
  documentsLoading = false,
  refreshDocuments,
  sidebarOpen,
  setSidebarOpen
}) => {
  const [docsOpen, setDocsOpen] = useState(false);

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-slate-950/65 backdrop-blur-sm z-40 transition-opacity duration-300"
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-900 bg-slate-900/95 md:bg-slate-900/35 backdrop-blur-md flex flex-col justify-between flex-shrink-0 transition-transform duration-300 transform
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 md:w-80
      `}>
        
        {/* Top Header & New Chat button */}
        <div className="p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-600">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-sm tracking-wide bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
                KNOWLEDGE ASSISTANT
              </span>
            </div>
            
            {/* Mobile Close Button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => {
              handleNewChat();
              setSidebarOpen(false); // Close drawer after starting new chat
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-lg bg-slate-800 hover:bg-slate-700 transition-all border border-slate-800 hover:border-slate-700"
          >
            <Plus className="w-4 h-4 text-slate-400" />
            New Conversation
          </button>
        </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <div className="px-3 py-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          History
        </div>
        {savedChats.length === 0 ? (
          <div className="text-xs text-slate-600 px-3 py-4 italic">
            No past conversations
          </div>
        ) : (
          savedChats.map(chat => (
            <div
              key={chat.id}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs transition-all group ${
                activeChatId === chat.id 
                  ? 'bg-slate-800 text-slate-100 border border-slate-700/50' 
                  : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  handleSelectChat(chat.id);
                  setSidebarOpen(false);
                }}
                className="flex-1 flex items-center gap-2.5 text-left truncate min-w-0"
              >
                <MessageSquare className="w-3.5 h-3.5 text-blue-500/80 flex-shrink-0" />
                <span className="truncate">{chat.title}</span>
              </button>
              <button
                type="button"
                aria-label="Delete conversation"
                onClick={(e) => handleDeleteChat(chat.id, e)}
                className="p-0.5 text-slate-500 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 flex-shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Bottom Panel: Indexing status & Connection status */}
      <div className="p-4 border-t border-slate-900 bg-slate-900/60 space-y-3.5">
        
        {/* File Upload Section */}
        <div className="rounded-lg bg-slate-950/60 p-3 border border-slate-900/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              Add Document
            </span>
          </div>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUpload}
            accept=".pdf,.docx,.md,.txt,.csv"
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadStatus === 'running'}
            className="w-full flex items-center justify-center gap-2 py-1.5 text-[11px] font-medium rounded bg-slate-800 hover:bg-slate-700 border border-slate-700/60 disabled:opacity-50 text-slate-300"
          >
            {uploadStatus === 'running' ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                Uploading...
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" />
                Upload Document
              </>
            )}
          </button>

          {/* Upload feedback info */}
          {uploadStatus === 'success' && (
            <div className="flex flex-col gap-0.5 text-[10px] text-emerald-400">
              <div className="flex items-center gap-1">
                <span>✓</span>
                <span className="truncate max-w-[180px] font-medium">{uploadedFile}</span>
              </div>
              <span className="text-slate-500 font-mono">Click 'Sync Documents' to re-index!</span>
            </div>
          )}
          {uploadStatus === 'error' && (
            <div className="flex items-center gap-1.5 text-[10px] text-rose-400">
              <AlertCircle className="w-3 h-3" />
              <span>Upload failed. Check logs.</span>
            </div>
          )}
        </div>
        
        {/* Indexing Section */}
        <div className="rounded-lg bg-slate-950/60 p-3 border border-slate-900/80">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              Knowledge Base
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              ChromaDB
            </span>
          </div>
          
          <button
            onClick={handleReindex}
            disabled={indexStatus === 'running'}
            className="w-full flex items-center justify-center gap-2 py-1.5 text-[11px] font-medium rounded bg-slate-800 hover:bg-slate-700 border border-slate-700/60 disabled:opacity-50 text-slate-300"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${indexStatus === 'running' ? 'animate-spin text-blue-400' : ''}`} />
            {indexStatus === 'running' ? 'Reindexing...' : 'Sync Documents'}
          </button>

          {/* Subtext info */}
          {indexStatus === 'success' && (
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-emerald-400">
              <Plus className="w-3 h-3" />
              <span>Indexed successfully! ({indexCount} chunks)</span>
            </div>
          )}
          {indexStatus === 'error' && (
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-rose-400">
              <AlertCircle className="w-3 h-3" />
              <span>Sync failed. Check terminal logs.</span>
            </div>
          )}

          {/* Uploaded Documents Collapsible List */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-900/80">
            <button
              type="button"
              onClick={() => {
                const next = !docsOpen;
                setDocsOpen(next);
                if (next && refreshDocuments) refreshDocuments();
              }}
              className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <FileText className="w-3 h-3 text-blue-400" />
                <span>Uploaded Documents ({documents.length})</span>
              </span>
              {docsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {docsOpen && (
              <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {documentsLoading && documents.length === 0 ? (
                  <p className="text-[10px] text-slate-500 italic">Loading documents...</p>
                ) : documents.length === 0 ? (
                  <p className="text-[10px] text-slate-500 italic">No documents uploaded yet.</p>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={`${doc.type}/${doc.name}`}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-slate-900/70 border border-slate-800/60 text-[10px]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-slate-200 truncate font-medium" title={doc.name}>
                          {doc.name}
                        </p>
                        <p className="text-slate-500 uppercase">
                          {doc.type} · {formatFileSize(doc.size_bytes)}
                        </p>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-medium flex-shrink-0 ${
                          doc.indexed
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {doc.indexed ? 'Indexed' : 'Pending'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Connection Status indicator */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
          <span className="flex items-center gap-1.5">
            <Server className="w-3 h-3 text-emerald-500" />
            API Server: <span className="text-slate-300 font-mono">http://127.0.0.1:8000</span>
          </span>
        </div>

      </div>

    </aside>
    </>
  );
};
