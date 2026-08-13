"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, KB, Document, Message, AnalyticsSummary } from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import ChatWindow from "@/components/ChatWindow";
import MetricsDashboard from "@/components/MetricsDashboard";
import UploadModal from "@/components/UploadModal";
import MemoryTimeline from "@/components/MemoryTimeline";
import SearchDebugPanel from "@/components/SearchDebugPanel";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  
  // App Global States
  const [user, setUser] = useState<any>(null);
  const [kbs, setKbs] = useState<KB[]>([]);
  const [selectedKB, setSelectedKB] = useState<KB | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  
  // Navigation & Modal States
  const [activeTab, setActiveTab] = useState<"chat" | "analytics">("chat");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [appLoading, setAppLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Pagination & Filters States
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasNextMessages, setHasNextMessages] = useState(false);
  const [loadingMoreMessages, setLoadingMoreMessages] = useState(false);
  const [metadataFilters, setMetadataFilters] = useState({
    fileType: "",
    startDate: "",
    endDate: ""
  });

  // Sidebar Paging states (Page size = 5)
  const [kbPage, setKbPage] = useState(1);
  const [kbTotalPages, setKbTotalPages] = useState(1);

  const [sessionPage, setSessionPage] = useState(1);
  const [sessionTotalPages, setSessionTotalPages] = useState(1);

  const [docPage, setDocPage] = useState(1);
  const [docTotalPages, setDocTotalPages] = useState(1);

  // Streaming State
  const [streamingMessage, setStreamingMessage] = useState<{
    content: string;
    node: string;
    retry_count: number;
    current_query: string;
    critic_result?: any;
    chunks?: any[];
  } | null>(null);

  // 1. Check Auth & Load Initial User & KBs
  const loadKBs = useCallback(async (page = 1) => {
    try {
      const res = await api.listKBs(page, 5);
      setKbs(res.data);
      setKbPage(res.pagination.page);
      setKbTotalPages(res.pagination.totalPages);
      if (res.data.length > 0 && !selectedKB) {
        setSelectedKB(res.data[0]);
      }
    } catch (err) {
      console.error("Failed to load KBs", err);
    }
  }, [selectedKB]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const initDashboard = async () => {
      try {
        const userProfile = await api.getMe();
        setUser(userProfile);
        await loadKBs(1);
      } catch (err) {
        console.error("Dashboard init failed", err);
        api.logout();
        router.push("/login");
      } finally {
        setAppLoading(false);
      }
    };

    initDashboard();
  }, [router, loadKBs]);

  // Load documents, sessions and analytics when Selected KB changes
  const loadKbData = useCallback(async (kbId: string, dPage = 1, sPage = 1) => {
    try {
      const docs = await api.listDocuments(kbId, dPage, 5);
      setDocuments(docs.data);
      setDocPage(docs.pagination.page);
      setDocTotalPages(docs.pagination.totalPages);
      
      const sessList = await api.listSessions(kbId, sPage, 5);
      setSessions(sessList.data);
      setSessionPage(sessList.pagination.page);
      setSessionTotalPages(sessList.pagination.totalPages);
      
      if (sessList.data.length > 0) {
        // Only override selectedSession if it is null or belongs to a different KB
        setSelectedSession((prev: any) => {
          if (prev && sessList.data.some(s => s.id === prev.id)) {
            return prev;
          }
          return sessList.data[0];
        });
      } else {
        setSelectedSession(null);
        setMessages([]);
      }
      
      // Load Analytics
      setAnalyticsLoading(true);
      const metrics = await api.getAnalytics(kbId);
      setAnalytics(metrics);
    } catch (err) {
      console.error("Failed to load KB details", err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedKB) {
      loadKbData(selectedKB.id, 1, 1);
    }
  }, [selectedKB, loadKbData]);

  // Poll document processing states if any document is 'processing'
  useEffect(() => {
    if (!selectedKB || documents.length === 0) return;
    
    const hasProcessing = documents.some(doc => doc.status === "processing");
    if (!hasProcessing) return;

    const interval = setInterval(async () => {
      try {
        const docs = await api.listDocuments(selectedKB.id, docPage, 5);
        setDocuments(docs.data);
        setDocPage(docs.pagination.page);
        setDocTotalPages(docs.pagination.totalPages);
      } catch (err) {
        console.error("Error polling documents", err);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [documents, selectedKB, docPage]);

  // Load messages when selected session changes (Cursor pagination initial load)
  useEffect(() => {
    if (selectedSession) {
      setLoadingMoreMessages(true);
      api.getMessages(selectedSession.id, undefined, 20)
        .then((res) => {
          setMessages(res.data);
          setNextCursor(res.pagination.nextCursor);
          setHasNextMessages(res.pagination.hasNext);
        })
        .catch(err => console.error("Error loading messages", err))
        .finally(() => setLoadingMoreMessages(false));
    } else {
      setMessages([]);
      setNextCursor(null);
      setHasNextMessages(false);
    }
  }, [selectedSession]);

  // Load more messages on scroll up
  const handleLoadMoreMessages = async () => {
    if (!selectedSession || !nextCursor || loadingMoreMessages) return;
    setLoadingMoreMessages(true);
    try {
      const res = await api.getMessages(selectedSession.id, nextCursor, 20);
      setMessages((prev) => [...res.data, ...prev]);
      setNextCursor(res.pagination.nextCursor);
      setHasNextMessages(res.pagination.hasNext);
    } catch (err) {
      console.error("Error loading older messages", err);
    } finally {
      setLoadingMoreMessages(false);
    }
  };

  // Action Handlers
  const handleLogout = () => {
    api.logout();
    router.push("/login");
  };

  const handleCreateKB = async (name: string, description: string) => {
    try {
      const newKb = await api.createKB(name, description);
      await loadKBs(1);
      setSelectedKB(newKb);
    } catch (err) {
      alert("Failed to create knowledge base.");
    }
  };

  const handleDeleteKB = async (id: string) => {
    try {
      await api.deleteKB(id);
      await loadKBs(kbPage);
      if (selectedKB?.id === id) {
        setSelectedKB(null);
      }
    } catch (err) {
      alert("Failed to delete Knowledge Base.");
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!selectedKB) return;
    try {
      await api.deleteDocument(id);
      const res = await api.listDocuments(selectedKB.id, docPage, 5);
      setDocuments(res.data);
      setDocPage(res.pagination.page);
      setDocTotalPages(res.pagination.totalPages);
      // Refresh analytics
      api.getAnalytics(selectedKB.id).then(setAnalytics);
    } catch (err) {
      alert("Failed to delete document.");
    }
  };

  const handleCreateSession = async () => {
    if (!selectedKB) return;
    try {
      const title = `Chat: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      const sess = await api.createSession(selectedKB.id, title);
      const res = await api.listSessions(selectedKB.id, 1, 5);
      setSessions(res.data);
      setSessionPage(res.pagination.page);
      setSessionTotalPages(res.pagination.totalPages);
      setSelectedSession(sess);
      setMessages([]);
    } catch (err) {
      alert("Failed to create chat session.");
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedSession || chatLoading) return;
    
    // Add user message locally instantly
    const userMsg: Message = {
      id: Math.random().toString(),
      session_id: selectedSession.id,
      role: "user",
      content: text,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setChatLoading(true);

    // Initialize stream display state
    setStreamingMessage({
      content: "",
      node: "search_memory",
      retry_count: 0,
      current_query: text
    });

    try {
      await api.streamChat(selectedSession.id, text, metadataFilters, (event, data) => {
        if (event === "node_update") {
          setStreamingMessage(prev => {
            const next = { ...prev } as any;
            next.node = data.node;
            next.retry_count = data.retry_count;
            next.current_query = data.current_query;
            
            if (data.chunks) next.chunks = data.chunks;
            if (data.answer) next.content = data.answer;
            if (data.critic_result) next.critic_result = data.critic_result;
            return next;
          });
        } else if (event === "done") {
          // Streaming completed successfully
          const assistantMsg: Message = {
            id: data.message_id,
            session_id: selectedSession.id,
            role: "assistant",
            content: data.content,
            citations: data.citations,
            traces: data.traces,
            created_at: new Date().toISOString()
          };
          setMessages(prev => [...prev, assistantMsg]);
          setStreamingMessage(null);
          setChatLoading(false);
          
          // Refresh analytics summary statistics
          if (selectedKB) {
            api.getAnalytics(selectedKB.id).then(setAnalytics);
          }
        } else if (event === "error") {
          console.error("Stream error event received", data);
          alert(`RAG Stream Error: ${data.detail}`);
          setStreamingMessage(null);
          setChatLoading(false);
        }
      });
    } catch (err: any) {
      console.error("SSE stream connection failed", err);
      alert(`Connection failed: ${err.message}`);
      setStreamingMessage(null);
      setChatLoading(false);
    }
  };

  const handleSubmitFeedback = async (messageId: string, rating: number, comment?: string) => {
    try {
      await api.submitFeedback(messageId, rating, comment);
    } catch (err) {
      alert("Failed to submit feedback.");
    }
  };

  if (appLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-center">
        <Loader2 className="h-10 w-10 text-indigo-500 animate-spin mb-4" />
        <span className="text-sm text-slate-400 font-medium">Booting Self-Healing RAG Console...</span>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950">
      {/* Sidebar Navigation */}
      <Sidebar
        kbs={kbs}
        selectedKB={selectedKB}
        onSelectKB={setSelectedKB}
        onCreateKB={handleCreateKB}
        onDeleteKB={handleDeleteKB}
        kbPage={kbPage}
        kbTotalPages={kbTotalPages}
        onKbPageChange={(page) => loadKBs(page)}
        
        documents={documents}
        onUploadClick={() => setShowUploadModal(true)}
        onDeleteDoc={handleDeleteDoc}
        docPage={docPage}
        docTotalPages={docTotalPages}
        onDocPageChange={(page) => {
          if (selectedKB) loadKbData(selectedKB.id, page, sessionPage);
        }}
        
        sessions={sessions}
        selectedSession={selectedSession}
        onSelectSession={setSelectedSession}
        onCreateSession={handleCreateSession}
        sessionPage={sessionPage}
        sessionTotalPages={sessionTotalPages}
        onSessionPageChange={(page) => {
          if (selectedKB) loadKbData(selectedKB.id, docPage, page);
        }}
        
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Panel Content Area */}
      <main className="flex-1 h-full overflow-hidden flex flex-col">
        <div className="flex-1 flex overflow-hidden h-full">
          {activeTab === "chat" ? (
            <div className="flex-1 flex flex-col overflow-hidden h-full">
              <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                <ChatWindow
                  session={selectedSession}
                  messages={messages}
                  loading={chatLoading}
                  streamingMessage={streamingMessage}
                  onSendMessage={handleSendMessage}
                  onSubmitFeedback={handleSubmitFeedback}
                  onLoadMoreMessages={handleLoadMoreMessages}
                  hasNextMessages={hasNextMessages}
                  loadingMoreMessages={loadingMoreMessages}
                />
              </div>
              <SearchDebugPanel
                filters={metadataFilters}
                onFiltersChange={setMetadataFilters}
                citations={
                  streamingMessage?.chunks
                    ? streamingMessage.chunks.map((c, i) => ({
                        filename: c.filename,
                        page_number: c.page_number,
                        chunk_id: String(i),
                        snippet: c.text
                      }))
                    : messages.length > 0 && messages[messages.length - 1].role === "assistant"
                    ? messages[messages.length - 1].citations || ([] as any[])
                    : ([] as any[])
                }
                traces={
                  streamingMessage?.critic_result
                    ? [
                        {
                          step: "critic",
                          critic_score: streamingMessage.critic_result.confidence,
                          critic_decision: streamingMessage.critic_result.retry ? "fail" : "pass",
                          critic_reason: streamingMessage.critic_result.reason,
                          timestamp: Date.now() / 1000
                        }
                      ]
                    : messages.length > 0 && messages[messages.length - 1].role === "assistant"
                    ? messages[messages.length - 1].traces || ([] as any[])
                    : ([] as any[])
                }
              />
            </div>
          ) : (
            <MetricsDashboard 
              analytics={analytics} 
              loading={analyticsLoading} 
            />
          )}

          {activeTab === "chat" && <MemoryTimeline />}
        </div>
      </main>

      {/* Ingestion Upload Modal */}
      {showUploadModal && selectedKB && (
        <UploadModal
          kbId={selectedKB.id}
          onClose={() => setShowUploadModal(false)}
          onUploadSuccess={async () => {
            if (selectedKB) {
              const res = await api.listDocuments(selectedKB.id, docPage, 5);
              setDocuments(res.data);
              setDocPage(res.pagination.page);
              setDocTotalPages(res.pagination.totalPages);
            }
          }}
        />
      )}
    </div>
  );
}
