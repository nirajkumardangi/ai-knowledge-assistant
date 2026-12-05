'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, Database, RefreshCw, AlertCircle,
  Trash2, Upload, X, FileText, ChevronDown, ChevronUp,
  Video, PanelLeftClose, SquarePen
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
  const [docsOpen, setDocsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(true);
  const isResizingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const clamped = Math.min(480, Math.max(220, e.clientX));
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
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-xs z-40"
        />
      )}

      {/* ChatGPT-style Sidebar */}
      <aside
        style={{ '--sidebar-w': `${sidebarWidth}px` }}
        className={`
          fixed inset-y-0 left-0 z-50 w-[280px] bg-[#171717] border-r border-white/10
          flex flex-col justify-between flex-shrink-0 transition-transform duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0
          ${desktopOpen ? 'md:w-[var(--sidebar-w)]' : 'md:w-0 md:overflow-hidden md:border-r-0'}
        `}
      >
        {/* Top Bar: Hide Sidebar + New Chat */}
        <div className="p-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDesktopOpen(false)}
            title="Hide sidebar"
            className="hidden md:flex p-2 rounded-lg text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#2f2f2f] transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            title="Close sidebar"
            className="md:hidden p-2 rounded-lg text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#2f2f2f]"
          >
            <X className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              handleNewChat();
              setMobileOpen(false);
            }}
            className="flex-1 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#ececec] hover:bg-[#2f2f2f] transition-colors"
          >
            <span>New chat</span>
            <SquarePen className="w-4 h-4 text-[#b4b4b4]" />
          </button>
        </div>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
          <div className="px-3 py-1.5 text-[11px] font-medium text-[#8e8e8e]">
            Chats
          </div>
          {savedChats.length === 0 ? (
            <div className="text-xs text-[#6e6e6e] px-3 py-3 italic">
              No past conversations
            </div>
          ) : (
            savedChats.map((chat) => (
              <div
                key={chat.id}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors group ${
                  activeChatId === chat.id
                    ? 'bg-[#2f2f2f] text-[#ececec]'
                    : 'text-[#b4b4b4] hover:bg-[#212121] hover:text-[#ececec]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    handleSelectChat(chat.id);
                    setMobileOpen(false);
                  }}
                  className="flex-1 flex items-center gap-2.5 text-left truncate min-w-0"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#8e8e8e] flex-shrink-0" />
                  <span className="truncate">{chat.title}</span>
                </button>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="p-0.5 text-[#8e8e8e] hover:text-rose-400 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Bottom Panel: Knowledge Base & YouTube Tools */}
        <div className="border-t border-white/10 bg-[#171717]">
          <button
            type="button"
            onClick={() => setToolsOpen(!toolsOpen)}
            className="w-full flex items-center justify-between px-4 py-2.5 text-[11px] font-medium text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#212121] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>Knowledge & YouTube Tools</span>
            </span>
            {toolsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          {toolsOpen && (
            <div className="px-3 pb-3 space-y-2.5 max-h-[48vh] overflow-y-auto">
              {/* YouTube Video Chat */}
              <div className="rounded-xl bg-[#212121] p-2.5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#ececec] font-medium flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-rose-400" />
                    YouTube Chat
                  </span>
                  {activeSource && (
                    <button
                      type="button"
                      onClick={handleClearSource}
                      className="text-[10px] text-[#b4b4b4] hover:text-white underline"
                    >
                      All Docs
                    </button>
                  )}
                </div>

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
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] rounded-lg bg-[#171717] border border-white/10 text-[#ececec] placeholder-[#8e8e8e] outline-none focus:border-white/30"
                  />
                  <button
                    type="button"
                    onClick={handleLoadYoutube}
                    disabled={youtubeStatus === 'running' || !youtubeUrl.trim()}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-white text-[#171717] hover:bg-[#e5e5e5] disabled:opacity-40 transition-colors flex-shrink-0"
                  >
                    {youtubeStatus === 'running' ? '...' : 'Load'}
                  </button>
                </div>

                {activeSource?.type === 'youtube' && (
                  <p className="text-[10px] text-emerald-400 truncate">
                    ✓ {activeSource.label}{activeSource.chunksAdded ? ` (${activeSource.chunksAdded} chunks)` : ''}
                  </p>
                )}
                {youtubeStatus === 'error' && youtubeError && (
                  <p className="text-[10px] text-rose-400 truncate" title={youtubeError}>
                    {youtubeError}
                  </p>
                )}
              </div>

              {/* Upload & Sync Row */}
              <div className="rounded-xl bg-[#212121] p-2.5 border border-white/10 space-y-2">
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
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium rounded-lg bg-[#2f2f2f] hover:bg-[#3a3a3a] border border-white/10 disabled:opacity-50 text-[#ececec]"
                  >
                    {uploadStatus === 'running' ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>{uploadStatus === 'running' ? 'Uploading' : 'Upload'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReindex}
                    disabled={indexStatus === 'running'}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-medium rounded-lg bg-[#2f2f2f] hover:bg-[#3a3a3a] border border-white/10 disabled:opacity-50 text-[#ececec]"
                  >
                    <RefreshCw className={`w-3 h-3 ${indexStatus === 'running' ? 'animate-spin' : ''}`} />
                    <span>{indexStatus === 'running' ? 'Syncing' : 'Sync'}</span>
                  </button>
                </div>

                {uploadStatus === 'success' && (
                  <p className="text-[10px] text-emerald-400 truncate">
                    ✓ Uploaded {uploadedFile} — click Sync
                  </p>
                )}
                {uploadStatus === 'error' && (
                  <p className="text-[10px] text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Upload failed
                  </p>
                )}
                {indexStatus === 'success' && (
                  <p className="text-[10px] text-emerald-400">
                    ✓ Indexed ({indexCount} chunks)
                  </p>
                )}
                {indexStatus === 'error' && (
                  <p className="text-[10px] text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Sync failed
                  </p>
                )}

                {/* Uploaded Documents Collapsible */}
                <div className="pt-1.5 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !docsOpen;
                      setDocsOpen(next);
                      if (next && refreshDocuments) refreshDocuments();
                    }}
                    className="w-full flex items-center justify-between text-[11px] text-[#b4b4b4] hover:text-[#ececec]"
                  >
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3 h-3" />
                      <span>Documents ({documents.length})</span>
                    </span>
                    {docsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {docsOpen && (
                    <div className="mt-2 max-h-32 overflow-y-auto space-y-1 pr-1">
                      {documentsLoading && documents.length === 0 ? (
                        <p className="text-[10px] text-[#8e8e8e] italic">Loading...</p>
                      ) : documents.length === 0 ? (
                        <p className="text-[10px] text-[#8e8e8e] italic">No documents uploaded.</p>
                      ) : (
                        documents.map((doc) => {
                          const isActive = activeSource?.source === doc.name;
                          return (
                            <div
                              key={`${doc.type}/${doc.name}`}
                              className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded border text-[10px] ${
                                isActive
                                  ? 'bg-[#2f2f2f] border-blue-500/40'
                                  : 'bg-[#171717] border-white/5'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-[#ececec] truncate" title={doc.name}>
                                  {doc.name}
                                </p>
                                <p className="text-[#8e8e8e] uppercase text-[9px]">
                                  {doc.type} · {formatFileSize(doc.size_bytes)}
                                </p>
                              </div>
                              {handleSelectDocument && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectDocument(doc.name);
                                    setMobileOpen(false);
                                  }}
                                  title={`Chat only with ${doc.name}`}
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-medium flex-shrink-0 transition-colors ${
                                    isActive
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-blue-500/20 hover:bg-blue-500/35 text-blue-300'
                                  }`}
                                >
                                  {isActive ? 'Active' : 'Chat'}
                                </button>
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-medium flex-shrink-0 ${
                                  doc.indexed
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'bg-amber-500/15 text-amber-400'
                                }`}
                              >
                                {doc.indexed ? 'Indexed' : 'Pending'}
                              </span>
                              {handleDeleteDocument && (
                                <button
                                  type="button"
                                  aria-label={`Delete ${doc.name}`}
                                  title="Delete document"
                                  disabled={deletingDoc === doc.name}
                                  onClick={() => handleDeleteDocument(doc.name)}
                                  className="p-0.5 text-[#8e8e8e] hover:text-rose-400 disabled:opacity-40 transition-colors flex-shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Resize Handle (drag to make sidebar smaller/larger, double-click to reset) */}
        {desktopOpen && (
          <div
            onMouseDown={startResize}
            onDoubleClick={() => setSidebarWidth(280)}
            title="Drag to resize sidebar (double-click to reset)"
            className="hidden md:block absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-white/20 active:bg-white/30 transition-colors z-50"
          />
        )}
      </aside>
    </>
  );
};
