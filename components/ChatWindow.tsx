"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Send, ShieldAlert, Sparkles, BookOpen, ThumbsUp, ThumbsDown, 
  ChevronDown, ChevronUp, Clock, Target, AlertCircle, MessageSquareQuote, Loader2, CheckCircle2 
} from "lucide-react";
import { Message, api } from "@/lib/api";

interface ChatWindowProps {
  session: any | null;
  messages: Message[];
  loading: boolean;
  streamingMessage: {
    content: string;
    node: string;
    retry_count: number;
    current_query: string;
    critic_result?: any;
    chunks?: any[];
  } | null;
  onSendMessage: (text: string) => Promise<void>;
  onSubmitFeedback: (messageId: string, rating: number, comment?: string) => Promise<void>;
  onLoadMoreMessages?: () => void;
  hasNextMessages?: boolean;
  loadingMoreMessages?: boolean;
}

export default function ChatWindow({
  session,
  messages,
  loading,
  streamingMessage,
  onSendMessage,
  onSubmitFeedback,
  onLoadMoreMessages,
  hasNextMessages = false,
  loadingMoreMessages = false
}: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [expandedTraceMsgId, setExpandedTraceMsgId] = useState<string | null>(null);
  
  // Feedback States
  const [feedbackMsgId, setFeedbackMsgId] = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<number | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [votedMessageIds, setVotedMessageIds] = useState<Record<string, number>>({});

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollHeightRef = useRef<number>(0);

  // Smooth scroll to bottom on new messages
  useEffect(() => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      // If we loaded older messages via infinite scroll, preserve scroll position
      if (lastScrollHeightRef.current > 0) {
        container.scrollTop = container.scrollHeight - lastScrollHeightRef.current;
        lastScrollHeightRef.current = 0;
      } else {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [messages, streamingMessage]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollTop === 0 && hasNextMessages && !loadingMoreMessages && onLoadMoreMessages) {
      lastScrollHeightRef.current = target.scrollHeight;
      onLoadMoreMessages();
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    setSending(true);
    const text = inputText;
    setInputText("");

    try {
      await onSendMessage(text);
    } finally {
      setSending(false);
    }
  };

  const handleVote = (msgId: string, rating: number) => {
    setFeedbackMsgId(msgId);
    setFeedbackRating(rating);
    setFeedbackComment("");
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackMsgId || !feedbackRating) return;
    setSubmittingFeedback(true);
    try {
      await onSubmitFeedback(feedbackMsgId, feedbackRating, feedbackComment);
      setVotedMessageIds(prev => ({ ...prev, [feedbackMsgId]: feedbackRating }));
      setFeedbackMsgId(null);
      setFeedbackRating(null);
      setFeedbackComment("");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const toggleTrace = (msgId: string) => {
    setExpandedTraceMsgId(prev => (prev === msgId ? null : msgId));
  };

  if (!session) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 p-8 text-center relative overflow-hidden">
        {/* Background glow */}
        <div className="mesh-glow-indigo top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10 max-w-md flex flex-col items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center shadow-2xl mb-2">
            <Sparkles className="h-7 w-7 text-indigo-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Select a Conversation</h2>
          <p className="text-slate-400 text-sm">
            Choose an existing session or start a new thread to chat with your knowledge base documents.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950/60 relative overflow-hidden">
      {/* Messages Window */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-6"
      >
        {loadingMoreMessages && (
          <div className="flex justify-center py-2">
            <Loader2 className="h-4.5 w-4.5 animate-spin text-indigo-400" />
          </div>
        )}
        {messages.length === 0 && !streamingMessage ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto gap-4 py-20">
            <div className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400">
              <MessageSquareQuote className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">Empty Conversation</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Ask a question about the loaded files in this knowledge base. The multi-agent critic loop will retrieve context, rerank chunks, and review the answer quality automatically.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const vote = votedMessageIds[msg.id];
            
            return (
              <div
                key={msg.id}
                className={`flex gap-4 ${isUser ? "justify-end" : "justify-start animate-fade-in"}`}
              >
                {/* Avatar */}
                {!isUser && (
                  <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow shadow-indigo-500/20">
                    AI
                  </div>
                )}

                <div className="flex flex-col gap-2 max-w-2xl">
                  {/* Message Bubble */}
                  <div
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed border ${
                      isUser
                        ? "bg-indigo-600 border-indigo-500/30 text-white rounded-br-none shadow shadow-indigo-600/10"
                        : "bg-slate-900/60 border-slate-850 text-slate-100 rounded-bl-none shadow-sm"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>

                  {/* Message Metadata, Citations & Traces */}
                  {!isUser && (
                    <div className="flex flex-col gap-3 px-1 mt-1">
                      {/* Citations List */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 items-center">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1">
                            <BookOpen className="h-3 w-3" /> Sources:
                          </span>
                          {msg.citations.map((cite, cIdx) => (
                            <div
                              key={cite.chunk_id || cIdx}
                              className="group relative cursor-help inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-400 hover:text-slate-200"
                            >
                              <span className="font-semibold text-indigo-400">[{cIdx + 1}]</span>
                              <span className="max-w-[120px] truncate">{cite.filename}</span>
                              <span className="text-slate-600">p.{cite.page_number}</span>

                              {/* Hover citation tooltip */}
                              <div className="absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 text-[11px] leading-relaxed shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition duration-200 z-30">
                                <div className="font-semibold text-indigo-400 mb-1">
                                  {cite.filename} (Page {cite.page_number})
                                </div>
                                <div className="italic line-clamp-4">"{cite.snippet}"</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Trace Report Toggle */}
                      {msg.traces && msg.traces.length > 0 && (
                        <div className="flex items-center justify-between border-t border-slate-900/50 pt-2 text-[10px]">
                          <button
                            onClick={() => toggleTrace(msg.id)}
                            className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer font-medium"
                          >
                            {expandedTraceMsgId === msg.id ? (
                              <>Hide agent trace logs <ChevronUp className="h-3 w-3" /></>
                            ) : (
                              <>Show self-healing trace report <ChevronDown className="h-3 w-3" /></>
                            )}
                          </button>

                          {/* Quick Score Metrics */}
                          <div className="flex gap-3 text-slate-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-slate-600" /> 
                              {msg.traces.reduce((acc, t) => acc + (t.llm_latency_sec || 0) + (t.retrieval_latency_sec || 0), 0).toFixed(2)}s
                            </span>
                            <span className="flex items-center gap-1">
                              <Target className="h-3 w-3 text-slate-600" />
                              Retry Count: {msg.traces.filter(t => t.step.startsWith("query_rewriter")).length}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Trace Report Details */}
                      {expandedTraceMsgId === msg.id && msg.traces && (
                        <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 mt-1 space-y-3">
                          <h4 className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                            Multi-Agent Execution Timeline
                          </h4>
                          <div className="space-y-3.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-900">
                            {msg.traces.map((trace, idx) => {
                              const isCritic = trace.step.startsWith("critic");
                              const isRewriter = trace.step.startsWith("query_rewriter");
                              const isRetrieval = trace.step.startsWith("retrieval");
                              const isGen = trace.step.startsWith("generation");

                              let iconColor = "bg-slate-900 text-slate-400";
                              let label = trace.step;
                              let details = "";

                              if (isRetrieval) {
                                iconColor = "bg-blue-500/10 text-blue-400 border border-blue-500/20";
                                label = `Step ${idx + 1}: Retrieval`;
                                details = `Vector search: ${trace.vector_search_time_sec?.toFixed(3)}s, Embeddings: ${trace.embed_latency_sec?.toFixed(3)}s, Rerank: ${(trace.retrieval_latency_sec! - trace.vector_search_time_sec! - trace.embed_latency_sec!).toFixed(3)}s`;
                              } else if (isGen) {
                                iconColor = "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20";
                                label = `Step ${idx + 1}: Answer Generation`;
                                details = `LLM inference completed in ${trace.llm_latency_sec?.toFixed(3)}s`;
                              } else if (isCritic) {
                                const pass = trace.critic_decision === "pass";
                                iconColor = pass 
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                  : "bg-red-500/10 text-red-400 border border-red-500/20";
                                label = `Step ${idx + 1}: Critic Agent Evaluation`;
                                details = `Confidence Score: ${(trace.critic_score! * 100).toFixed(0)}% | Decision: ${trace.critic_decision?.toUpperCase()}\nFeedback: ${trace.critic_reason}`;
                              } else if (isRewriter) {
                                iconColor = "bg-purple-500/10 text-purple-400 border border-purple-500/20";
                                label = `Step ${idx + 1}: Query Reformulation`;
                                details = `Rewriter generated search query in ${trace.rewriter_latency_sec?.toFixed(3)}s:\n"${trace.rewritten_query}"`;
                              }

                              return (
                                <div key={idx} className="flex gap-4 relative">
                                  <div className={`h-4.5 w-4.5 rounded-full ${iconColor} flex items-center justify-center text-[9px] font-bold z-10 shrink-0`}>
                                    {idx + 1}
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-[11px] font-semibold text-slate-300">{label}</span>
                                    <span className="text-[10px] text-slate-500 whitespace-pre-wrap leading-relaxed">
                                      {details}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Feedback Submission Bar */}
                      <div className="flex items-center justify-between border-t border-slate-900/50 pt-2">
                        {vote ? (
                          <span className="text-[10px] text-slate-500 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            Feedback recorded ({vote === 1 ? "Upvoted" : "Downvoted"})
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleVote(msg.id, 1)}
                              className="p-1 rounded hover:bg-slate-900 text-slate-500 hover:text-emerald-400 transition cursor-pointer"
                              title="Helpful Answer"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleVote(msg.id, -1)}
                              className="p-1 rounded hover:bg-slate-900 text-slate-500 hover:text-red-400 transition cursor-pointer"
                              title="Unhelpful / Hallucination"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Inline feedback comment box */}
                      {feedbackMsgId === msg.id && (
                        <div className="bg-slate-950 border border-slate-900 rounded-xl p-3 space-y-2 mt-1">
                          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">
                            Submit comment for answer review
                          </span>
                          <textarea
                            value={feedbackComment}
                            onChange={(e) => setFeedbackComment(e.target.value)}
                            placeholder="Why did you grade the answer this way? (e.g. hallucinated page 3, incorrect numbers)"
                            rows={2}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => setFeedbackMsgId(null)}
                              className="bg-slate-900 hover:bg-slate-800 text-slate-400 text-[10px] px-2.5 py-1 rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleFeedbackSubmit}
                              disabled={submittingFeedback}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] px-2.5 py-1 rounded flex items-center gap-1.5 cursor-pointer"
                            >
                              {submittingFeedback ? <Loader2 className="h-3 w-3 animate-spin" /> : "Submit"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Live Streaming Message Display */}
        {streamingMessage && (
          <div className="flex gap-4 justify-start animate-pulse">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow shadow-indigo-500/20">
              AI
            </div>
            <div className="flex flex-col gap-2 max-w-2xl w-full">
              {/* Draft Answer Bubble */}
              {streamingMessage.content && (
                <div className="px-4 py-3 rounded-2xl text-sm leading-relaxed border bg-slate-900/60 border-slate-850 text-slate-100 rounded-bl-none shadow-sm">
                  <div className="typing-caret whitespace-pre-wrap">{streamingMessage.content}</div>
                </div>
              )}

              {/* Live Loop Status Panel */}
              <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-900/50 pb-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 animate-spin" /> Self-Healing Agent Workflow Active
                  </span>
                  <span className="bg-indigo-600/10 text-indigo-400 border border-indigo-500/10 text-[9px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {streamingMessage.node === "retrieve" && "Retrieving Docs"}
                    {streamingMessage.node === "generate" && "Generating Draft"}
                    {streamingMessage.node === "critic" && "Critic Evaluating"}
                    {streamingMessage.node === "rewrite" && "Critic Rejected - Rewriting"}
                    {streamingMessage.node === "finalize" && "Finalizing answer"}
                  </span>
                </div>

                <div className="space-y-2.5 text-[10.5px]">
                  {/* Step 1: Retrieval */}
                  <div className="flex items-start gap-2.5">
                    <div className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
                      streamingMessage.node === "retrieve" 
                        ? "bg-blue-500/20 text-blue-400 border border-blue-500/20 animate-pulse" 
                        : "bg-slate-900 text-slate-500"
                    }`}>
                      1
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-300">Searching Document Database</span>
                      {streamingMessage.current_query && (
                        <span className="text-[10px] text-slate-500 mt-0.5">
                          Query: <code className="text-slate-400 font-mono">"{streamingMessage.current_query}"</code>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Step 2: Generation */}
                  {(streamingMessage.node === "generate" || streamingMessage.content) && (
                    <div className="flex items-start gap-2.5">
                      <div className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
                        streamingMessage.node === "generate" 
                          ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 animate-pulse" 
                          : "bg-slate-900 text-slate-500"
                      }`}>
                        2
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-300">Generating Answer Chunks</span>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Critic Evaluation */}
                  {(streamingMessage.node === "critic" || streamingMessage.critic_result) && (
                    <div className="flex items-start gap-2.5">
                      <div className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
                        streamingMessage.node === "critic" 
                          ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/20 animate-pulse" 
                          : "bg-slate-900 text-slate-500"
                      }`}>
                        3
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-300">Critic Agent Evaluation Review</span>
                        {streamingMessage.critic_result && (
                          <div className="text-[10px] mt-1 bg-slate-900/60 border border-slate-900 p-2 rounded space-y-1">
                            <div className="flex gap-2.5">
                              <span>Grounded: <b className={streamingMessage.critic_result.grounded ? "text-emerald-400" : "text-red-400"}>{streamingMessage.critic_result.grounded ? "YES" : "NO"}</b></span>
                              <span>Confidence: <b>{(streamingMessage.critic_result.confidence * 100).toFixed(0)}%</b></span>
                              <span>Retry flag: <b className={streamingMessage.critic_result.retry ? "text-red-400" : "text-slate-400"}>{streamingMessage.critic_result.retry ? "TRUE" : "FALSE"}</b></span>
                            </div>
                            <p className="text-slate-500 mt-1 italic">"{streamingMessage.critic_result.reason}"</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 4: Query Rewriting (if triggered) */}
                  {streamingMessage.retry_count > 0 && (
                    <div className="flex items-start gap-2.5 border-t border-slate-900/40 pt-2 mt-2">
                      <AlertCircle className="h-4 w-4 text-orange-400 shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-orange-400">
                          Self-Healing Retry Iteration #{streamingMessage.retry_count} Active
                        </span>
                        <span className="text-[10px] text-slate-500 mt-0.5">
                          Critic rejected last generation. Query rewritten for better retrieval.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Box */}
      <div className="p-4 bg-slate-950/80 border-t border-slate-900">
        <form onSubmit={handleSend} className="max-w-3xl mx-auto relative flex items-center">
          <input
            type="text"
            required
            disabled={loading || sending}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              loading 
                ? "Agent is thinking... please wait" 
                : "Ask a question (e.g. What is the contract start date?)"
            }
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-4 pr-12 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/30 transition text-sm disabled:opacity-75"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading || sending}
            className="absolute right-2 p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-50 disabled:hover:bg-indigo-600 cursor-pointer"
          >
            {sending ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Send className="h-4.5 w-4.5" />
            )}
          </button>
        </form>
        <p className="text-center text-[10px] text-slate-600 mt-2">
          Self-Healing RAG validates grounding. All claims are citation-linked to context chunks.
        </p>
      </div>
    </div>
  );
}
