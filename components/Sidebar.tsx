"use client";

import React, { useState } from "react";
import { 
  FolderKanban, Plus, MessageSquare, Trash2, LogOut, 
  Upload, Database, FileText, BarChart3, ChevronRight, User, Loader2 
} from "lucide-react";
import { KB, Document } from "@/lib/api";

interface SidebarProps {
  kbs: KB[];
  selectedKB: KB | null;
  onSelectKB: (kb: KB) => void;
  onCreateKB: (name: string, description: string) => Promise<void>;
  onDeleteKB: (id: string) => Promise<void>;
  kbPage: number;
  kbTotalPages: number;
  onKbPageChange: (page: number) => void;
  
  documents: Document[];
  onUploadClick: () => void;
  onDeleteDoc: (id: string) => Promise<void>;
  docPage: number;
  docTotalPages: number;
  onDocPageChange: (page: number) => void;
  
  sessions: any[];
  selectedSession: any | null;
  onSelectSession: (session: any) => void;
  onCreateSession: () => void;
  sessionPage: number;
  sessionTotalPages: number;
  onSessionPageChange: (page: number) => void;
  
  activeTab: "chat" | "analytics";
  setActiveTab: (tab: "chat" | "analytics") => void;
  
  user: any;
  onLogout: () => void;
}

export default function Sidebar({
  kbs,
  selectedKB,
  onSelectKB,
  onCreateKB,
  onDeleteKB,
  kbPage,
  kbTotalPages,
  onKbPageChange,
  documents,
  onUploadClick,
  onDeleteDoc,
  docPage,
  docTotalPages,
  onDocPageChange,
  sessions,
  selectedSession,
  onSelectSession,
  onCreateSession,
  sessionPage,
  sessionTotalPages,
  onSessionPageChange,
  activeTab,
  setActiveTab,
  user,
  onLogout
}: SidebarProps) {
  const [showKbModal, setShowKbModal] = useState(false);
  const [newKbName, setNewKbName] = useState("");
  const [newKbDesc, setNewKbDesc] = useState("");
  const [creatingKb, setCreatingKb] = useState(false);
  const [deletingKbId, setDeletingKbId] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  const handleCreateKB = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKbName.trim()) return;
    setCreatingKb(true);
    try {
      await onCreateKB(newKbName, newKbDesc);
      setNewKbName("");
      setNewKbDesc("");
      setShowKbModal(false);
    } finally {
      setCreatingKb(false);
    }
  };

  const handleDeleteKBClick = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this knowledge base? This deletes all documents and vectors.")) return;
    setDeletingKbId(id);
    try {
      await onDeleteKB(id);
    } finally {
      setDeletingKbId(null);
    }
  };

  const handleDeleteDocClick = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;
    setDeletingDocId(id);
    try {
      await onDeleteDoc(id);
    } finally {
      setDeletingDocId(null);
    }
  };

  return (
    <aside className="w-80 h-full border-r border-slate-900 bg-slate-950 flex flex-col justify-between shrink-0 overflow-y-auto">
      {/* Top Section */}
      <div className="flex flex-col gap-6 p-4">
        {/* Brand */}
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <FolderKanban className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-sm text-slate-100 block">Self-Healing RAG</span>
            <span className="text-[10px] text-slate-500 tracking-wider uppercase font-semibold">Console v1.0</span>
          </div>
        </div>

        {/* Knowledge Bases Switcher */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" /> Knowledge Bases
            </span>
            <div className="flex items-center gap-2.5">
              {kbTotalPages > 1 && (
                <div className="flex items-center gap-1.5 bg-slate-900/60 px-1.5 py-0.5 rounded text-[10px] text-slate-400">
                  <button
                    disabled={kbPage <= 1}
                    onClick={() => onKbPageChange(kbPage - 1)}
                    className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                  >
                    &larr;
                  </button>
                  <span className="font-mono text-[9px]">{kbPage}/{kbTotalPages}</span>
                  <button
                    disabled={kbPage >= kbTotalPages}
                    onClick={() => onKbPageChange(kbPage + 1)}
                    className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                  >
                    &rarr;
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowKbModal(true)}
                className="text-slate-400 hover:text-indigo-400 p-0.5 rounded transition cursor-pointer"
                title="Create KB"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
            {kbs.length === 0 ? (
              <span className="text-xs text-slate-600 px-2 py-3 text-center border border-dashed border-slate-900 rounded-lg">
                No KBs created yet. Click '+' to start.
              </span>
            ) : (
              kbs.map((kb) => {
                const isSelected = selectedKB?.id === kb.id;
                return (
                  <div
                    key={kb.id}
                    onClick={() => onSelectKB(kb)}
                    className={`flex items-center justify-between group px-3 py-2 rounded-lg text-xs cursor-pointer transition ${
                      isSelected 
                        ? "bg-indigo-600/10 border border-indigo-500/20 text-indigo-200" 
                        : "hover:bg-slate-900/60 border border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <ChevronRight className={`h-3 w-3 transition-transform ${isSelected ? "rotate-90 text-indigo-400" : "text-slate-600"}`} />
                      <span className="font-medium truncate">{kb.name}</span>
                    </div>
                    {deletingKbId === kb.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
                    ) : (
                      <button
                        onClick={(e) => handleDeleteKBClick(e, kb.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition p-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {selectedKB && (
          <>
            {/* View Mode Tabs */}
            <div className="flex bg-slate-900/50 p-0.5 rounded-lg border border-slate-900">
              <button
                onClick={() => setActiveTab("chat")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  activeTab === "chat" 
                    ? "bg-slate-800 text-slate-100 shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" /> Chat
              </button>
              <button
                onClick={() => setActiveTab("analytics")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  activeTab === "analytics" 
                    ? "bg-slate-800 text-slate-100 shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" /> Analytics
              </button>
            </div>

            {/* Chat Sessions List (only shown when ActiveTab is Chat) */}
            {activeTab === "chat" && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" /> Conversations
                  </span>
                  <div className="flex items-center gap-2.5">
                    {sessionTotalPages > 1 && (
                      <div className="flex items-center gap-1.5 bg-slate-900/60 px-1.5 py-0.5 rounded text-[10px] text-slate-400">
                        <button
                          disabled={sessionPage <= 1}
                          onClick={() => onSessionPageChange(sessionPage - 1)}
                          className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                        >
                          &larr;
                        </button>
                        <span className="font-mono text-[9px]">{sessionPage}/{sessionTotalPages}</span>
                        <button
                          disabled={sessionPage >= sessionTotalPages}
                          onClick={() => onSessionPageChange(sessionPage + 1)}
                          className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                        >
                          &rarr;
                        </button>
                      </div>
                    )}
                    <button
                      onClick={onCreateSession}
                      className="text-slate-400 hover:text-indigo-400 p-0.5 rounded transition cursor-pointer"
                      title="New Session"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
                  {sessions.length === 0 ? (
                    <button
                      onClick={onCreateSession}
                      className="text-left text-xs text-slate-500 px-3 py-2 hover:bg-slate-900/30 rounded-lg border border-dashed border-slate-900 flex items-center gap-2 cursor-pointer w-full"
                    >
                      <Plus className="h-3.5 w-3.5 text-slate-500" /> Start a chat...
                    </button>
                  ) : (
                    sessions.map((s) => {
                      const isSelected = selectedSession?.id === s.id;
                      return (
                        <div
                          key={s.id}
                          onClick={() => onSelectSession(s)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs truncate cursor-pointer transition ${
                            isSelected 
                              ? "bg-slate-900 border border-slate-800 text-slate-100 font-medium" 
                              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/30"
                          }`}
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-indigo-400/80" />
                          <span className="truncate">{s.title}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Document Manager */}
            <div className="flex flex-col gap-2 border-t border-slate-900 pt-4">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" /> Documents
                </span>
                <div className="flex items-center gap-2.5">
                  {docTotalPages > 1 && (
                    <div className="flex items-center gap-1.5 bg-slate-900/60 px-1.5 py-0.5 rounded text-[10px] text-slate-400">
                      <button
                        disabled={docPage <= 1}
                        onClick={() => onDocPageChange(docPage - 1)}
                        className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                      >
                        &larr;
                      </button>
                      <span className="font-mono text-[9px]">{docPage}/{docTotalPages}</span>
                      <button
                        disabled={docPage >= docTotalPages}
                        onClick={() => onDocPageChange(docPage + 1)}
                        className="hover:text-indigo-400 disabled:opacity-30 disabled:hover:text-slate-400 cursor-pointer font-bold"
                      >
                        &rarr;
                      </button>
                    </div>
                  )}
                  <button
                    onClick={onUploadClick}
                    className="text-indigo-400 hover:text-indigo-300 text-[10px] font-medium flex items-center gap-1 cursor-pointer bg-indigo-500/10 hover:bg-indigo-500/20 px-2 py-1 rounded border border-indigo-500/10"
                  >
                    <Upload className="h-3 w-3" /> Upload
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 max-h-40 overflow-y-auto pr-1">
                {documents.length === 0 ? (
                  <span className="text-xs text-slate-600 px-2 py-3 text-center border border-dashed border-slate-900 rounded-lg">
                    No files loaded yet. Click 'Upload'.
                  </span>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between group px-3 py-1.5 bg-slate-900/30 rounded-lg text-[11px] border border-slate-900/50 animate-fadeIn"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        <span className="truncate text-slate-300 font-mono" title={doc.name}>
                          {doc.name}
                        </span>
                        {doc.status === "processing" && (
                          <span className="h-2 w-2 rounded-full bg-yellow-500 animate-pulse shrink-0" title="Processing Ingestion..." />
                        )}
                        {doc.status === "failed" && (
                          <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" title="Processing Failed" />
                        )}
                      </div>
                      {deletingDocId === doc.id ? (
                        <Loader2 className="h-3 w-3 animate-spin text-slate-500" />
                      ) : (
                        <button
                          onClick={() => handleDeleteDocClick(doc.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition p-0.5 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer Profile & Logout */}
      <div className="p-4 border-t border-slate-900 bg-slate-950/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 truncate">
          <div className="h-8 w-8 rounded-full bg-slate-900 flex items-center justify-center border border-slate-800 shrink-0">
            <User className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="truncate">
            <span className="text-xs font-semibold text-slate-200 block truncate">
              {user?.email || "User Account"}
            </span>
            <span className="text-[10px] text-slate-500 block truncate">
              Developer Access
            </span>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-900 transition shrink-0 cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="h-4.5 w-4.5" />
        </button>

        {/* KB Creation Modal */}
        {showKbModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-slate-950 border border-slate-900 rounded-xl p-6 shadow-2xl relative">
              <h3 className="text-sm font-semibold text-slate-200 mb-4 uppercase tracking-wider">
                Create Knowledge Base
              </h3>
              <form onSubmit={handleCreateKB} className="space-y-4">
                <div>
                  <label className="block text-slate-400 text-xs mb-1">KB Name</label>
                  <input
                    type="text"
                    required
                    value={newKbName}
                    onChange={(e) => setNewKbName(e.target.value)}
                    placeholder="e.g. Finance Q3 Specs"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1">Description (Optional)</label>
                  <textarea
                    value={newKbDesc}
                    onChange={(e) => setNewKbDesc(e.target.value)}
                    placeholder="Brief description..."
                    rows={3}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowKbModal(false)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs px-3 py-1.5 rounded-lg border border-slate-850 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingKb}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    {creatingKb ? <Loader2 className="h-3 w-3 animate-spin" /> : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
