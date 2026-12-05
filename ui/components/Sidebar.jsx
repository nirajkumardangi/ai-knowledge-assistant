'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, RefreshCw, AlertCircle, Trash2, Upload, X,
  Video, PanelLeftClose, SquarePen, FolderOpen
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
      const clamped = Math.min(480, Math.max(240, e.clientX));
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
          className="md:hidden fixed inset-0 bg-black/60 z-40"
        />
      )}

      {/* Google Gemini-style Sidebar (#1e1f20, borderless tonal separation) */}
      <aside
        style={{ '--sidebar-w': `${sidebarWidth}px` }}
        className={`
          fixed inset-y-0 left-0 z-50 w-[280px] bg-[#1e1f20]
          flex flex-col justify-between flex-shrink-0 transition-transform duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          md:relative md:translate-x-0
          ${desktopOpen ? 'md:w-[var(--sidebar-w)]' : 'md:w-0 md:overflow-hidden'}
        `}
      >
        {/* Top Controls: Collapse + New Chat Pill */}
        <div className="p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDesktopOpen(false)}
              title="Collapse sidebar"
              className="hidden md:flex p-2 rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
            >
              <PanelLeftClose className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              title="Close sidebar"
              className="md:hidden p-2 rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              handleNewChat();
              setMobileOpen(false);
            }}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#282a2c] hover:bg-[#333537] text-[13px] font-medium text-[#e3e3e3] transition-colors"
          >
            <SquarePen className="w-4 h-4 text-[#c4c7c5]" />
            <span>New chat</span>
          </button>
        </div>

        {/* Recent Chats List */}
        <div className="flex-1 overflow-y-auto px-2.5 space-y-0.5">
          <div className="px-3 py-1.5 text-xs font-medium text-[#8e918f]">
            Recent
          </div>
          {savedChats.length === 0 ? (
            <div className="text-xs text-[#8e918f] px-3 py-2">
              No recent chats
            </div>
          ) : (
            savedChats.map((chat) => (
              <div
                key={chat.id}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-full text-[13px] transition-colors group ${
                  activeChatId === chat.id
                    ? 'bg-[#004a77]/50 text-[#c2e7ff]'
                    : 'text-[#c4c7c5] hover:bg-[#282a2c] hover:text-[#e3e3e3]'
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
                  <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-75" />
                  <span className="truncate">{chat.title}</span>
                </button>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="p-1 text-[#8e918f] hover:text-rose-400 transition-opacity opacity-0 group-hover:opacity-100 focus:opacity-100 flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Clean Bottom Sources Panel (Segmented Tabs, Zero Box-Soup) */}
        <div className="p-3 bg-[#1e1f20]">
          {/* Segmented Switch: Sources vs YouTube */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#131314] mb-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('docs');
                if (refreshDocuments) refreshDocuments();
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                activeTab === 'docs'
                  ? 'bg-[#282a2c] text-[#e3e3e3]'
                  : 'text-[#8e918f] hover:text-[#c4c7c5]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Sources ({documents.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('youtube')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                activeTab === 'youtube'
                  ? 'bg-[#282a2c] text-[#e3e3e3]'
                  : 'text-[#8e918f] hover:text-[#c4c7c5]'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-rose-400" />
              <span>YouTube</span>
            </button>
          </div>

          {activeTab === 'youtube' ? (
            <div className="space-y-2 px-1">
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
                  placeholder="Paste YouTube link..."
                  disabled={youtubeStatus === 'running'}
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-full bg-[#131314] text-[#e3e3e3] placeholder-[#8e918f] outline-none focus:ring-1 focus:ring-[#a8c7fa]/50"
                />
                <button
                  type="button"
                  onClick={handleLoadYoutube}
                  disabled={youtubeStatus === 'running' || !youtubeUrl.trim()}
                  className="px-3.5 py-1.5 text-xs font-medium rounded-full bg-[#a8c7fa] hover:bg-[#c2d8fc] text-[#062e6f] disabled:opacity-40 transition-colors flex-shrink-0"
                >
                  {youtubeStatus === 'running' ? '...' : 'Load'}
                </button>
              </div>

              {activeSource && (
                <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
                  <span className="text-emerald-400 truncate" title={activeSource.label}>
                    Active: {activeSource.label}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearSource}
                    className="text-[#a8c7fa] hover:underline flex-shrink-0"
                  >
                    All
                  </button>
                </div>
              )}

              {youtubeStatus === 'error' && youtubeError && (
                <p className="text-[11px] text-rose-400 px-1 truncate" title={youtubeError}>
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

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadStatus === 'running'}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-full bg-[#282a2c] hover:bg-[#333537] disabled:opacity-50 text-[#e3e3e3] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-[#a8c7fa]" />
                  <span>{uploadStatus === 'running' ? 'Uploading...' : 'Upload'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleReindex}
                  disabled={indexStatus === 'running'}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-full bg-[#282a2c] hover:bg-[#333537] disabled:opacity-50 text-[#e3e3e3] transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${indexStatus === 'running' ? 'animate-spin' : ''}`} />
                  <span>{indexStatus === 'running' ? 'Syncing...' : 'Sync'}</span>
                </button>
              </div>

              {uploadStatus === 'success' && (
                <p className="text-[10px] text-emerald-400 px-1 truncate">
                  Uploaded {uploadedFile} — click Sync
                </p>
              )}
              {uploadStatus === 'error' && (
                <p className="text-[10px] text-rose-400 px-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Upload failed
                </p>
              )}
              {indexStatus === 'success' && (
                <p className="text-[10px] text-emerald-400 px-1">
                  Indexed ({indexCount} chunks)
                </p>
              )}
              {indexStatus === 'error' && (
                <p className="text-[10px] text-rose-400 px-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Sync failed
                </p>
              )}

              {/* Clean Flat Document Rows */}
              <div className="max-h-36 overflow-y-auto space-y-0.5 pr-0.5">
                {documentsLoading && documents.length === 0 ? (
                  <p className="text-[11px] text-[#8e918f] px-2 py-1">Loading...</p>
                ) : documents.length === 0 ? (
                  <p className="text-[11px] text-[#8e918f] px-2 py-1">No documents yet.</p>
                ) : (
                  documents.map((doc) => {
                    const isActive = activeSource?.source === doc.name;
                    return (
                      <div
                        key={`${doc.type}/${doc.name}`}
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] transition-colors group ${
                          isActive
                            ? 'bg-[#004a77]/45 text-[#c2e7ff]'
                            : 'hover:bg-[#282a2c] text-[#c4c7c5]'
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
                          title={`Chat only with ${doc.display_name || doc.name}`}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate font-medium text-[#e3e3e3]">
                            {doc.display_name || doc.name}
                          </p>
                          <p className="text-[#8e918f] uppercase text-[9px]">
                            {doc.type} · {formatFileSize(doc.size_bytes)} · {doc.indexed ? 'Indexed' : 'Pending'}
                          </p>
                        </button>
                        {handleDeleteDocument && (
                          <button
                            type="button"
                            aria-label={`Delete ${doc.name}`}
                            title="Delete document"
                            disabled={deletingDoc === doc.name}
                            onClick={() => handleDeleteDocument(doc.name)}
                            className="p-1 text-[#8e918f] hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 disabled:opacity-40 transition-opacity flex-shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
            onDoubleClick={() => setSidebarWidth(280)}
            title="Drag to resize sidebar (double-click to reset)"
            className="hidden md:block absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-[#a8c7fa]/40 active:bg-[#a8c7fa]/60 transition-colors z-50"
          />
        )}
      </aside>
    </>
  );
};
