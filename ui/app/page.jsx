'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Menu, Video, X, PanelLeftOpen, Sparkles, SquarePen, FileText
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
  const [sidebarWidth, setSidebarWidth] = useState(280);
  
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
        "What is the leave policy?",
        "How to deploy to production?",
        "What forms does Care Partners fill?",
        "Who is on the engineering team?"
      ];

  return (
    <div className="flex h-screen bg-[#212121] text-[#ececec] overflow-hidden font-sans">
      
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

      {/* 2. Main ChatGPT-style Workspace */}
      <main className="flex-1 flex flex-col justify-between bg-[#212121] relative min-w-0">
        
        {/* Minimal Top Header */}
        <header className="h-14 flex items-center justify-between px-4 bg-[#212121] z-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              title="Open sidebar"
              className="md:hidden p-2 rounded-lg text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#2f2f2f] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!desktopSidebarOpen && (
              <>
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  title="Show sidebar"
                  className="hidden md:flex p-2 rounded-lg text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#2f2f2f] transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New chat"
                  className="hidden md:flex p-2 rounded-lg text-[#b4b4b4] hover:text-[#ececec] hover:bg-[#2f2f2f] transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              </>
            )}

            {activeSource ? (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${
                activeSource.type === 'youtube'
                  ? 'bg-rose-500/15 border-rose-500/30'
                  : 'bg-blue-500/15 border-blue-500/30'
              }`}>
                {activeSource.type === 'youtube' ? (
                  <Video className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                )}
                <span className={`text-xs font-medium max-w-[240px] truncate ${
                  activeSource.type === 'youtube' ? 'text-rose-200' : 'text-blue-200'
                }`} title={activeSource.label}>
                  {activeSource.type === 'youtube' ? `YouTube: ${activeSource.label}` : `Doc: ${activeSource.label}`}
                </span>
                <button
                  type="button"
                  onClick={handleClearSource}
                  title="Switch back to all documents"
                  className="text-[#d4d4d4] hover:text-white ml-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#ececec] px-2">
                Knowledge Assistant
              </span>
            )}
          </div>
        </header>

        {/* Message Space */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
          {messages.length === 0 ? (
            
            /* ChatGPT-style Welcome Hub */
            <div className="h-full flex flex-col justify-center items-center max-w-2xl mx-auto space-y-6 animate-fade-in">
              <div className="text-center space-y-2">
                <div className="w-11 h-11 rounded-full bg-[#2f2f2f] border border-white/10 flex items-center justify-center mx-auto">
                  <Sparkles className="w-5 h-5 text-[#ececec]" />
                </div>
                <h1 className="text-2xl font-semibold text-[#ececec] tracking-tight mt-3">
                  {activeSource
                    ? `Chat with ${activeSource.label}`
                    : 'What can I help with?'}
                </h1>
                <p className="text-[#9b9b9b] text-xs max-w-md mx-auto">
                  {activeSource
                    ? 'Answers will be generated strictly from this selected source. Click × in the header to switch back to all documents.'
                    : 'Ask anything from your uploaded documents or paste a YouTube video link in the sidebar to chat with its transcript.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {sampleQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInputVal(q);
                    }}
                    className="px-4 py-3 rounded-2xl border border-white/10 bg-[#2a2a2a]/60 hover:bg-[#2f2f2f] text-left transition-all text-xs text-[#d4d4d4] hover:text-white"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

          ) : (
            
            /* Real message log */
            <div className="max-w-3xl mx-auto space-y-6 pb-4">
              {messages.map(msg => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onEditQuestion={handleEditQuestion}
                  isLoading={isLoading}
                />
              ))}
              
              {/* Skeletons when assistant is thinking */}
              {isLoading && (
                <div className="flex gap-3.5 w-full justify-start animate-pulse">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#2f2f2f] border border-white/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-[#8e8e8e]" />
                  </div>
                  <div className="flex-1 flex flex-col gap-2 pt-1.5">
                    <div className="h-3.5 w-60 bg-[#2f2f2f] rounded-md" />
                    <div className="h-3.5 w-40 bg-[#2f2f2f] rounded-md" />
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

          )}
        </div>

        {/* Sticky Input container */}
        <footer className="px-4 pb-4 pt-2 bg-[#212121]">
          <div className="max-w-3xl mx-auto space-y-2">
            <ChatInput
              value={inputVal}
              onChange={setInputVal}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
            <p className="text-[11px] text-[#8e8e8e] text-center">
              Knowledge Assistant can make mistakes. Verify important details from cited sources.
            </p>
          </div>
        </footer>

      </main>

    </div>
  );
}
