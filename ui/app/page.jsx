'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  HelpCircle, BookOpen, LayoutDashboard, Menu
} from 'lucide-react';
import { askQuestion, reindexDocuments, uploadFile, getDocuments } from '@/lib/api';
import { ChatInput } from '@/components/ChatInput';
import { ChatMessage } from '@/components/ChatMessage';
import { Sidebar } from '@/components/Sidebar';

export default function Home() {
  const [savedChats, setSavedChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Reindexing state
  const [indexStatus, setIndexStatus] = useState('idle');
  const [indexCount, setIndexCount] = useState(null);
  
  // Upload states
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);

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
  }, []);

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

  const handleSubmit = async () => {
    const trimmedInput = inputVal.trim();
    if (!trimmedInput || isLoading) return;

    const userMsgId = `user_${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: trimmedInput
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputVal('');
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
      const result = await askQuestion(trimmedInput);
      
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

  const sampleQuestions = [
    "What is the leave policy?",
    "How to deploy to production?",
    "What forms does Care Partners fill?",
    "Who is on the engineering team?"
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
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
        refreshDocuments={fetchDocuments}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* 2. Main Chat Workspace */}
      <main className="flex-1 flex flex-col justify-between bg-slate-950 relative">
        
        {/* Top Header bar */}
        <header className="h-14 border-b border-slate-900 flex items-center px-4 md:px-6 bg-slate-950/80 backdrop-blur-md z-10 gap-3">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-1.5 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-900 text-slate-300 active:scale-95 transition-all"
          >
            <Menu className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-semibold text-slate-300">Grounding Source: data/raw/</span>
          </div>
        </header>

        {/* Message Space */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 ? (
            
            /* Suggestions Hub / Landing page */
            <div className="h-full flex flex-col justify-center items-center max-w-2xl mx-auto space-y-8 animate-fade-in">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center mx-auto shadow-inner">
                  <LayoutDashboard className="w-6 h-6 text-blue-500" />
                </div>
                <h1 className="text-2xl font-bold text-slate-100 tracking-tight mt-4">
                  Internal Knowledge Assistant
                </h1>
                <p className="text-slate-400 text-xs max-w-md mx-auto leading-relaxed">
                  Query HR procedures, engineer wikis, deployment steps, and project specifications. Answers are grounded in document embeddings database.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                {sampleQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInputVal(q);
                    }}
                    className="p-4 rounded-xl border border-slate-900 bg-slate-900/20 hover:bg-slate-900/60 hover:border-slate-800 text-left transition-all text-xs text-slate-400 hover:text-slate-200"
                  >
                    <HelpCircle className="w-4 h-4 text-blue-500/80 mb-2" />
                    {q}
                  </button>
                ))}
              </div>
            </div>

          ) : (
            
            /* Real message log */
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map(msg => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              
              {/* Skeletons when assistant is thinking */}
              {isLoading && (
                <div className="flex gap-4 w-full justify-start animate-pulse">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
                    <div className="w-4 h-4 bg-slate-800 rounded-full" />
                  </div>
                  <div className="max-w-[70%] flex flex-col gap-2">
                    <div className="h-4 w-60 bg-slate-900 rounded-md" />
                    <div className="h-4 w-40 bg-slate-900 rounded-md" />
                    <div className="h-16 w-80 bg-slate-900 rounded-lg mt-2" />
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>

          )}
        </div>

        {/* Sticky Input container */}
        <footer className="p-6 bg-gradient-to-t from-slate-950 via-slate-950 to-transparent border-t border-slate-900/20">
          <div className="max-w-3xl mx-auto space-y-2">
            <ChatInput
              value={inputVal}
              onChange={setInputVal}
              onSubmit={handleSubmit}
              isLoading={isLoading}
            />
            <p className="text-[10px] text-slate-600 text-center">
              Answers are retrieved solely from document sources index and compiled using local LLM synthesis.
            </p>
          </div>
        </footer>

      </main>

    </div>
  );
}
