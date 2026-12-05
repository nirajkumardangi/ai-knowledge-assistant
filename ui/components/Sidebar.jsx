'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, RefreshCw, AlertCircle, Trash2, Upload, X,
  Video, PanelLeftClose, SquarePen, FolderOpen, Layers, CheckCircle2, Clock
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
  deletingDoc = null,
  handleDeleteDocument,
  refreshDocuments,
  youtubeUrl = '',
  setYoutubeUrl,
  youtubeStatus = 'idle',
  youtubeError = '',
  activeSource = null,
  handleLoadYoutube,
  handleClearSource,
  handleSelectDocument,
  mobileOpen,
  setMobileOpen,
  desktopOpen,
  setDesktopOpen,
  sidebarWidth,
  setSidebarWidth,
}) => {
  const [activeTab, setActiveTab] = useState('docs'); // 'docs' | 'youtube'
  const isResizingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const clamped = Math.min(440, Math.max(230, e.clientX));
      setSidebarWidth(clamped);
    };

    const handleMouseUp = () => {
      if (!isResizingRef.current) return;
      isResizingRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [setSidebarWidth]);

  const startResize = (e) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="md:hidden fixed inset-0 bg-black/70 backdrop-blur-xs z-40"
        />
      )}

      <aside
        style={{ '--sidebar-w': `${sidebarWidth}px` }}
        className={`
          fixed inset-y-0 left-0 z-50 w-[268px] bg-[#111113] border-r border-white/[0.06]
          flex flex-col justify-between flex-shrink-0 transition-transform duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0
          ${desktopOpen ? 'md:w-[var(--sidebar-w)]' : 'md:w-0 md:overflow-hidden md:border-r-0'}
        `}
      >
        {/* Top Brand & New Chat */}
        <div className="p-3 space-y-2.5 border-b border-white/[0.06]">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-indigo-500/25">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-semibold tracking-tight bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent truncate">
                Knowledge Base
              </span>
            </div>

            <button
              type="button"
              onClick={() => setDesktopOpen(false)}
              title="Hide sidebar"
              className="hidden md:flex p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              title="Close sidebar"
              className="md:hidden p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              handleNewChat();
              setMobileOpen(false);
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-gradient-to-r from-indigo-500/15 via-violet-500/10 to-transparent hover:from-indigo-500/25 hover:via-violet-500/15 border border-indigo-500/25 text-xs font-medium text-zinc-100 transition-all"
          >
            <span>New conversation</span>
            <SquarePen className="w-3.5 h-3.5 text-indigo-400" />
          </button>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-0.5">
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            History
          </div>
          {savedChats.length === 0 ? (
            <p className="text-xs text-zinc-600 px-2.5 py-2">
              No conversations yet
            </p>
          ) : (
            savedChats.map((chat) => (
              <div
                key={chat.id}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors group ${
                  activeChatId === chat.id
                    ? 'bg-zinc-800/90 text-zinc-100'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    handleSelectChat(chat.id);
                    setMobileOpen(false);
                  }}
                  className="flex-1 flex items-center gap-2 text-left truncate min-w-0"
                >
                  <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 ${activeChatId === chat.id ? 'text-indigo-400' : 'text-zinc-500'}`} />
                  <span className="truncate">{chat.title}</span>
                </button>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="p-1 text-zinc-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity flex-shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Bottom Sources Workspace */}
        <div className="p-3 border-t border-white/[0.06] bg-[#111113]">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-900 border border-white/[0.06] mb-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('docs');
                if (refreshDocuments) refreshDocuments();
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                activeTab === 'docs'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <FolderOpen className="w-3 h-3 text-amber-400" />
              <span>Sources ({documents.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('youtube')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                activeTab === 'youtube'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Video className="w-3 h-3 text-rose-400" />
              <span>YouTube</span>
            </button>
          </div>

          {activeTab === 'youtube' ? (
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && youtubeUrl.trim() && youtubeStatus !== 'running') {
                      handleLoadYoutube();
                    }
                  }}
                  placeholder="Paste YouTube URL..."
                  disabled={youtubeStatus === 'running'}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg bg-zinc-900 border border-white/[0.08] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/[0.2]"
                />
                <button
                  type="button"
                  onClick={handleLoadYoutube}
                  disabled={youtubeStatus === 'running' || !youtubeUrl.trim()}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-400 hover:to-pink-400 text-white shadow-sm shadow-rose-500/20 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:shadow-none transition-all flex-shrink-0"
                >
                  {youtubeStatus === 'running' ? '...' : 'Import'}
                </button>
              </div>

              {activeSource && (
                <div className="flex items-center justify-between gap-2 text-[11px] px-0.5">
                  <span className="text-emerald-400 truncate" title={activeSource.label}>
                    Scoped: {activeSource.label}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearSource}
                    className="text-zinc-400 hover:text-zinc-100 underline flex-shrink-0"
                  >
                    All
                  </button>
                </div>
              )}

              {youtubeStatus === 'error' && youtubeError && (
                <p className="text-[11px] text-rose-400 truncate" title={youtubeError}>
                  {youtubeError}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleUpload}
                accept=".pdf,.docx,.md,.txt,.csv"
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadStatus === 'running'}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium rounded-lg bg-zinc-900 hover:bg-sky-500/10 border border-white/[0.07] hover:border-sky-500/30 disabled:opacity-50 text-zinc-200 transition-all"
                >
                  <Upload className="w-3 h-3 text-sky-400" />
                  <span>{uploadStatus === 'running' ? 'Uploading...' : 'Upload'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReindex}
                  disabled={indexStatus === 'running'}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium rounded-lg bg-zinc-900 hover:bg-emerald-500/10 border border-white/[0.07] hover:border-emerald-500/30 disabled:opacity-50 text-zinc-200 transition-all"
                >
                  <RefreshCw className={`w-3 h-3 text-emerald-400 ${indexStatus === 'running' ? 'animate-spin' : ''}`} />
                  <span>{indexStatus === 'running' ? 'Syncing...' : 'Sync'}</span>
                </button>
              </div>

              {uploadStatus === 'success' && (
                <p className="text-[10px] text-emerald-400 truncate">
                  Uploaded {uploadedFile} — click Sync
                </p>
              )}
              {uploadStatus === 'error' && (
                <p className="text-[10px] text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Upload failed
                </p>
              )}
              {indexStatus === 'success' && (
                <p className="text-[10px] text-emerald-400">
                  Indexed ({indexCount} chunks)
                </p>
              )}
              {indexStatus === 'error' && (
                <p className="text-[10px] text-rose-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Sync failed
                </p>
              )}

              <div className="max-h-36 overflow-y-auto space-y-0.5 pr-0.5">
                {documentsLoading && documents.length === 0 ? (
                  <p className="text-[11px] text-zinc-500 px-1.5 py-1">Loading...</p>
                ) : documents.length === 0 ? (
                  <p className="text-[11px] text-zinc-600 px-1.5 py-1">No documents uploaded.</p>
                ) : (
                  documents.map((doc) => {
                    const isActive = activeSource?.source === doc.name;
                    return (
                      <div
                        key={`${doc.type}/${doc.name}`}
                        className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[11px] transition-colors group ${
                          isActive
                            ? 'bg-zinc-800 text-zinc-100 border border-white/[0.1]'
                            : 'hover:bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (handleSelectDocument) {
                              handleSelectDocument(doc);
                              setMobileOpen(false);
                            }
                          }}
                          title={`Click to scope chat to ${doc.display_name || doc.name}`}
                          className="min-w-0 flex-1 flex items-center gap-2 text-left"
                        >
                          <span className="flex-shrink-0">
                            {doc.indexed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-zinc-200">
                              {doc.display_name || doc.name}
                            </span>
                            <span className="block text-zinc-500 uppercase text-[9px] tabular-nums">
                              {doc.type} · {formatFileSize(doc.size_bytes)}
                            </span>
                          </span>
                        </button>
                        {handleDeleteDocument && (
                          <button
                            type="button"
                            aria-label={`Delete ${doc.name}`}
                            title="Delete document"
                            disabled={deletingDoc === doc.name}
                            onClick={() => handleDeleteDocument(doc.name)}
                            className="p-1 text-zinc-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 disabled:opacity-40 transition-opacity flex-shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Resize Handle */}
        {desktopOpen && (
          <div
            onMouseDown={startResize}
            onDoubleClick={() => setSidebarWidth(268)}
            title="Drag to resize sidebar (double-click to reset)"
            className="hidden md:block absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-white/20 active:bg-white/30 transition-colors z-50"
          />
        )}
      </aside>
    </>
  );
};
