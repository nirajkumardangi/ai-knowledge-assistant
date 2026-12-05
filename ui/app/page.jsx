'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Menu, Video, X, PanelLeftOpen, Layers, SquarePen, FileText, ArrowUpRight, Database, Crosshair
} from 'lucide-react';
import { askQuestion, reindexDocuments, uploadFile, getDocuments, deleteDocument, ingestYoutubeVideo } from '@/lib/api';
import { ChatInput } from '@/components/ChatInput';
import { ChatMessage } from '@/components/ChatMessage';
import { Sidebar } from '@/components/Sidebar';

export default function Home() {
  const [savedChats, setSavedChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(268);
  
  // Reindexing state
  const [indexStatus, setIndexStatus] = useState('idle');
  const [indexCount, setIndexCount] = useState(null);
  
  // Upload states
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState(null);

  // Active single-source chat filter (YouTube video or specific document)
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeStatus, setYoutubeStatus] = useState('idle');
  const [youtubeError, setYoutubeError] = useState('');
  const [activeSource, setActiveSource] = useState(null);

  const fetchDocuments = async () => {
    setDocumentsLoading(true);
    try {
      const data = await getDocuments();
      setDocuments(data.documents || []);
    } catch (e) {
      console.error('Failed to fetch documents:', e);
    } finally {
      setDocumentsLoading(false);
    }
  };
  
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load chats from local storage and fetch documents on mount
  useEffect(() => {
    fetchDocuments();
    const saved = localStorage.getItem('knowledge_assistant_chats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedChats(parsed);
        if (parsed.length > 0) {
          setActiveChatId(parsed[0].id);
          setMessages(parsed[0].messages);
        }
      } catch (e) {
        console.error('Failed to parse saved chats:', e);
      }
    }
    const savedWidth = localStorage.getItem('knowledge_assistant_sidebar_width');
    if (savedWidth) {
      const w = parseInt(savedWidth, 10);
      if (!Number.isNaN(w)) setSidebarWidth(Math.min(480, Math.max(220, w)));
    }
  }, []);

  const handleSetSidebarWidth = (w) => {
    setSidebarWidth(w);
    localStorage.setItem('knowledge_assistant_sidebar_width', String(w));
  };

  // Save chats to local storage whenever they change
  const saveChatsToStorage = (updatedChats) => {
    setSavedChats(updatedChats);
    localStorage.setItem('knowledge_assistant_chats', JSON.stringify(updatedChats));
  };

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleNewChat = () => {
    setActiveChatId(null);
    setMessages([]);
    setInputVal('');
  };

  const handleSelectChat = (id) => {
    const chat = savedChats.find(c => c.id === id);
    if (chat) {
      setActiveChatId(id);
      setMessages(chat.messages);
    }
  };

  const handleDeleteChat = (id, e) => {
    e.stopPropagation();
    const updated = savedChats.filter(c => c.id !== id);
    saveChatsToStorage(updated);
    if (activeChatId === id) {
      if (updated.length > 0) {
        setActiveChatId(updated[0].id);
        setMessages(updated[0].messages);
      } else {
        handleNewChat();
      }
    }
  };

  const handleSubmit = async (overrideText = null, replaceFromMessageId = null) => {
    const rawText = typeof overrideText === 'string' ? overrideText : inputVal;
    const trimmedInput = rawText.trim();
    if (!trimmedInput || isLoading) return;

    let baseMessages = messages;
    if (replaceFromMessageId) {
      const idx = messages.findIndex(m => m.id === replaceFromMessageId);
      if (idx !== -1) {
        baseMessages = messages.slice(0, idx);
      }
    }

    const userMsgId = replaceFromMessageId || `user_${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: trimmedInput
    };

    const newMessages = [...baseMessages, userMsg];
    setMessages(newMessages);
    if (!overrideText) setInputVal('');
    setIsLoading(true);

    // Update active chat title or save new chat
    let chatId = activeChatId;
    let updatedChats = [...savedChats];

    if (!chatId) {
      chatId = `chat_${Date.now()}`;
      setActiveChatId(chatId);
      const newChat = {
        id: chatId,
        title: trimmedInput.length > 30 ? trimmedInput.substring(0, 30) + '...' : trimmedInput,
        messages: newMessages
      };
      updatedChats = [newChat, ...updatedChats];
    } else {
      updatedChats = updatedChats.map(c => {
        if (c.id === chatId) {
          return { ...c, messages: newMessages };
        }
        return c;
      });
    }
    saveChatsToStorage(updatedChats);

    // Call API
    try {
      const result = await askQuestion(trimmedInput, activeSource?.source || null);
      
      const assistantMsg = {
        id: `assistant_${Date.now()}`,
        sender: 'assistant',
        text: result.answer,
        queryId: result.query_id,
        latencyMs: result.latency_ms,
        citations: result.citations
      };

      const finalMessages = [...newMessages, assistantMsg];
      setMessages(finalMessages);

      // Save assistant message to chat history
      const finalChats = updatedChats.map(c => {
        if (c.id === chatId) {
          return { ...c, messages: finalMessages };
        }
        return c;
      });
      saveChatsToStorage(finalChats);
    } catch (error) {
      console.error('Error fetching RAG response:', error);
      const errorMsg = {
        id: `assistant_err_${Date.now()}`,
        sender: 'assistant',
        text: 'An error occurred while connecting to the backend. Please ensure the FastAPI backend is running locally on port 8000.'
      };
      const finalMessages = [...newMessages, errorMsg];
      setMessages(finalMessages);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReindex = async () => {
    setIndexStatus('running');
    try {
      const res = await reindexDocuments();
      if (res.status === 'success') {
        setIndexStatus('success');
        setIndexCount(res.total_chunks);
        fetchDocuments();
        setTimeout(() => setIndexStatus('idle'), 4000);
      } else {
        setIndexStatus('error');
      }
    } catch (e) {
      console.error('Failed to rebuild database index:', e);
      setIndexStatus('error');
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadStatus('running');
    setUploadedFile(file.name);
    try {
      await uploadFile(file);
      setUploadStatus('success');
      fetchDocuments();
    } catch (err) {
      console.error('File upload failed:', err);
      setUploadStatus('error');
    } finally {
      e.target.value = ''; // Reset input to allow duplicate selection
    }
  };

  const handleLoadYoutube = async () => {
    const url = youtubeUrl.trim();
    if (!url || youtubeStatus === 'running') return;

    setYoutubeStatus('running');
    setYoutubeError('');
    try {
      const res = await ingestYoutubeVideo(url);
      setActiveSource({
        type: 'youtube',
        label: res.title || res.video_id,
        source: res.source,
        chunksAdded: res.chunks_added,
      });
      setActiveChatId(null);
      setMessages([]);
      setInputVal('');
      setYoutubeStatus('success');
      setYoutubeUrl('');
      fetchDocuments();
    } catch (err) {
      console.error('YouTube transcript load failed:', err);
      const msg = err?.response?.data?.detail || 'Failed to load YouTube transcript.';
      setYoutubeError(msg);
      setYoutubeStatus('error');
    }
  };

  const handleClearSource = () => {
    setActiveSource(null);
    setYoutubeStatus('idle');
    setYoutubeError('');
  };

  const handleSelectDocument = (doc) => {
    const docName = typeof doc === 'string' ? doc : doc.name;
    const ytMatch = docName.match(/^youtube_([A-Za-z0-9_-]{11})\.txt$/);
    setActiveSource({
      type: ytMatch ? 'youtube' : 'document',
      label: (typeof doc === 'object' && doc.display_name) ? doc.display_name : (ytMatch ? ytMatch[1] : docName),
      source: docName,
      chunksAdded: null,
    });
    setActiveChatId(null);
    setMessages([]);
    setInputVal('');
    setYoutubeError('');
  };

  const handleDeleteDocument = async (filename) => {
    if (!filename || deletingDoc) return;
    setDeletingDoc(filename);
    try {
      await deleteDocument(filename);
      if (activeSource?.source === filename) {
        handleClearSource();
      }
      await fetchDocuments();
    } catch (err) {
      console.error('Failed to delete document:', err);
    } finally {
      setDeletingDoc(null);
    }
  };

  const handleEditQuestion = (messageId, newText) => {
    handleSubmit(newText, messageId);
  };

  const sampleQuestions = activeSource
    ? activeSource.type === 'youtube'
      ? [
          "Summarize this video in bullet points",
          "What are the key takeaways?",
          "List the main topics with timestamps",
          "Explain the core concept simply"
        ]
      : [
          "Summarize this document in bullet points",
          "What are the key topics in this document?",
          "List all important points and details",
          "Explain the main concepts simply"
        ]
    : [
        "Summarize the uploaded documents",
        "What are the main topics covered?",
        "List important key points and details",
        "Explain the core concepts in simple words"
      ];

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 overflow-hidden font-sans">
      
      <Sidebar 
        savedChats={savedChats}
        activeChatId={activeChatId}
        handleNewChat={handleNewChat}
        handleSelectChat={handleSelectChat}
        handleDeleteChat={handleDeleteChat}
        uploadStatus={uploadStatus}
        uploadedFile={uploadedFile}
        fileInputRef={fileInputRef}
        handleUpload={handleUpload}
        indexStatus={indexStatus}
        indexCount={indexCount}
        handleReindex={handleReindex}
        documents={documents}
        documentsLoading={documentsLoading}
        deletingDoc={deletingDoc}
        handleDeleteDocument={handleDeleteDocument}
        refreshDocuments={fetchDocuments}
        youtubeUrl={youtubeUrl}
        setYoutubeUrl={setYoutubeUrl}
        youtubeStatus={youtubeStatus}
        youtubeError={youtubeError}
        activeSource={activeSource}
        handleLoadYoutube={handleLoadYoutube}
        handleClearSource={handleClearSource}
        handleSelectDocument={handleSelectDocument}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
        desktopOpen={desktopSidebarOpen}
        setDesktopOpen={setDesktopSidebarOpen}
        sidebarWidth={sidebarWidth}
        setSidebarWidth={handleSetSidebarWidth}
      />

      {/* Main Workspace with subtle ambient top gradient */}
      <main className="flex-1 flex flex-col justify-between bg-[#09090b] bg-[radial-gradient(ellipse_80%_45%_at_50%_-15%,rgba(99,102,241,0.14),transparent)] relative min-w-0">
        
        {/* Clean Minimal Top Bar */}
        <header className="h-12 border-b border-white/[0.06] flex items-center justify-between px-4 md:px-6 bg-[#09090b]/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              title="Open sidebar"
              className="md:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>

            {!desktopSidebarOpen && (
              <>
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  title="Show sidebar"
                  className="hidden md:flex p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New conversation"
                  className="hidden md:flex p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              </>
            )}

            {activeSource ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-500/15 to-violet-500/10 border border-indigo-500/25 text-zinc-100 min-w-0">
                {activeSource.type === 'youtube' ? (
                  <Video className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                )}
                <span className="text-xs font-medium max-w-[260px] truncate" title={activeSource.label}>
                  {activeSource.label}
                </span>
                <button
                  type="button"
                  onClick={handleClearSource}
                  title="Clear filter and search all documents"
                  className="text-zinc-400 hover:text-white ml-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-xs font-semibold tracking-tight bg-gradient-to-r from-zinc-100 via-zinc-200 to-indigo-300 bg-clip-text text-transparent px-1">
                Knowledge Assistant
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/80 border border-white/[0.07] text-[11px] font-medium text-zinc-400 tabular-nums">
            {activeSource ? (
              <>
                <Crosshair className="w-3 h-3 text-indigo-400" />
                <span>Scoped</span>
              </>
            ) : (
              <>
                <Database className="w-3 h-3 text-cyan-400" />
                <span>{documents.length} source{documents.length === 1 ? '' : 's'}</span>
              </>
            )}
          </div>
        </header>

        {/* Message Space */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
          {messages.length === 0 ? (
            
            /* Clean Executive Welcome Screen */
            <div className="h-full flex flex-col justify-center max-w-2xl mx-auto space-y-8 animate-fade-in px-2">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 flex items-center justify-center mb-3 shadow-lg shadow-indigo-500/25">
                  <Layers className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight bg-gradient-to-r from-white via-zinc-100 to-indigo-200 bg-clip-text text-transparent">
                  {activeSource
                    ? activeSource.label
                    : 'Ask your knowledge base'}
                </h1>
                <p className="text-sm text-zinc-400">
                  {activeSource
                    ? 'Responses are scoped strictly to this source. Click × above to search across all documents.'
                    : 'Query uploaded documents, scanned PDFs, or imported YouTube transcripts with cited answers.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {sampleQuestions.map((q, idx) => {
                  const accentColors = [
                    'text-indigo-400 group-hover:text-indigo-300',
                    'text-cyan-400 group-hover:text-cyan-300',
                    'text-emerald-400 group-hover:text-emerald-300',
                    'text-amber-400 group-hover:text-amber-300',
                  ];
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setInputVal(q);
                      }}
                      className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-white/[0.08] bg-gradient-to-br from-zinc-900/70 to-zinc-900/30 hover:from-zinc-900 hover:to-indigo-950/30 hover:border-indigo-500/30 text-left transition-all text-xs text-zinc-300 hover:text-white"
                    >
                      <span className="leading-snug">{q}</span>
                      <ArrowUpRight className={`w-3.5 h-3.5 flex-shrink-0 transition-colors ${accentColors[idx % accentColors.length]}`} />
                    </button>
                  );
                })}
              </div>
            </div>

          ) : (
            
            /* Message Log */
            <div className="max-w-3xl mx-auto space-y-6 pb-6">
              {messages.map(msg => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onEditQuestion={handleEditQuestion}
                  isLoading={isLoading}
                />
              ))}
              
              {/* Minimal Thinking Shimmer */}
              {isLoading && (
                <div className="flex gap-3.5 w-full justify-start animate-pulse">
                  <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-zinc-900 border border-white/[0.08] flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5 text-zinc-500" />
                  </div>
                  <div className="flex-1 flex flex-col gap-2 pt-1.5 max-w-md">
                    <div className="h-3 w-full bg-zinc-900 rounded-md" />
                    <div className="h-3 w-3/4 bg-zinc-900 rounded-md" />
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

          )}
        </div>

        {/* Sticky Input Composer */}
        <footer className="px-4 pb-4 pt-2 bg-[#09090b]">
          <div className="max-w-3xl mx-auto space-y-2">
            <ChatInput
              value={inputVal}
              onChange={setInputVal}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
            <p className="text-[11px] text-zinc-600 text-center">
              Answers are grounded in your indexed sources. Verify critical details from citations.
            </p>
          </div>
        </footer>

      </main>

    </div>
  );
}
