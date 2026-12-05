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
    <div className="flex h-screen bg-[#131314] text-[#e3e3e3] overflow-hidden font-sans">
      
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

      {/* 2. Google Gemini-style Main Workspace */}
      <main className="flex-1 flex flex-col justify-between bg-[#131314] relative min-w-0">
        
        {/* Clean Minimal Header */}
        <header className="h-14 flex items-center justify-between px-4 md:px-6 bg-[#131314] z-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              title="Open sidebar"
              className="md:hidden p-2 rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!desktopSidebarOpen && (
              <>
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  title="Show sidebar"
                  className="hidden md:flex p-2 rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
                >
                  <PanelLeftOpen className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New chat"
                  className="hidden md:flex p-2 rounded-full text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-[#282a2c] transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              </>
            )}

            {activeSource ? (
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1e1f20] text-[#e3e3e3]">
                {activeSource.type === 'youtube' ? (
                  <Video className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#a8c7fa] flex-shrink-0" />
                )}
                <span className="text-xs font-medium max-w-[260px] truncate" title={activeSource.label}>
                  {activeSource.label}
                </span>
                <button
                  type="button"
                  onClick={handleClearSource}
                  title="Switch back to all documents"
                  className="text-[#8e918f] hover:text-[#e3e3e3] ml-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-2">
                <span className="text-[17px] font-medium text-[#e3e3e3] tracking-tight">
                  Knowledge Assistant
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#1e1f20] text-[10px] font-medium text-[#c4c7c5]">
                  Gemini
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Message Space */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
          {messages.length === 0 ? (
            
            /* Google Gemini-style Welcome Screen */
            <div className="h-full flex flex-col justify-center max-w-3xl mx-auto space-y-10 animate-fade-in px-2">
              <div className="space-y-1.5">
                <h1 className="text-3xl sm:text-4xl font-medium tracking-tight bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570] bg-clip-text text-transparent">
                  {activeSource
                    ? activeSource.label
                    : 'Hello, ready to explore'}
                </h1>
                <p className="text-xl sm:text-2xl font-normal text-[#5e605f]">
                  {activeSource
                    ? 'Ask anything from this selected source'
                    : 'What would you like to know from your knowledge base?'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 w-full">
                {sampleQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInputVal(q);
                    }}
                    className="group flex flex-col justify-between min-h-[112px] p-4 rounded-2xl bg-[#1e1f20] hover:bg-[#282a2c] text-left transition-colors text-[13px] text-[#e3e3e3]"
                  >
                    <span className="leading-snug">{q}</span>
                    <span className="self-end mt-3 p-1.5 rounded-full bg-[#131314] text-[#c4c7c5] group-hover:text-white transition-colors">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

          ) : (
            
            /* Real message log */
            <div className="max-w-3xl mx-auto space-y-7 pb-6">
              {messages.map(msg => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onEditQuestion={handleEditQuestion}
                  isLoading={isLoading}
                />
              ))}
              
              {/* Gemini-style Thinking Shimmer */}
              {isLoading && (
                <div className="flex gap-4 w-full justify-start animate-pulse">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#1e1f20] flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-[#a8c7fa] animate-spin" />
                  </div>
                  <div className="flex-1 flex flex-col gap-2.5 pt-2 max-w-md">
                    <div className="h-3 w-full bg-[#1e1f20] rounded-full" />
                    <div className="h-3 w-4/5 bg-[#1e1f20] rounded-full" />
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

          )}
        </div>

        {/* Sticky Gemini Prompt Composer */}
        <footer className="px-4 pb-4 pt-2 bg-[#131314]">
          <div className="max-w-3xl mx-auto space-y-2">
            <ChatInput
              value={inputVal}
              onChange={setInputVal}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
            <p className="text-[11px] text-[#8e918f] text-center">
              Knowledge Assistant may display inaccurate info. Double-check cited sources.
            </p>
          </div>
        </footer>

      </main>

    </div>
  );
}
