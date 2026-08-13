"use client";

import React from "react";
import { 
  BarChart3, Clock, Compass, HelpCircle, 
  RotateCcw, ShieldAlert, Award, FileSpreadsheet, Loader2 
} from "lucide-react";
import { AnalyticsSummary } from "@/lib/api";

interface MetricsDashboardProps {
  analytics: AnalyticsSummary | null;
  loading: boolean;
}

export default function MetricsDashboard({ analytics, loading }: MetricsDashboardProps) {
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 p-8 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mb-3" />
        <span className="text-slate-400 text-sm">Aggregating telemetry logs...</span>
      </div>
    );
  }

  if (!analytics || analytics.total_queries === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 p-8 text-center">
        <div className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mb-3">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-300">No Analytics Telemetry</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
          Ask questions in the chat session to begin logging retrieval latencies, embedding latencies, and critic evaluation scores in PostgreSQL.
        </p>
      </div>
    );
  }

  // Calculate average latency
  const avgTotalLatency = analytics.avg_retrieval_latency + analytics.avg_llm_latency + analytics.avg_embedding_latency;

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950/60 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-indigo-400" /> Observability Console
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Detailed metrics and latency traces of the Self-Healing RAG multi-agent loop.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Average Latency */}
        <div className="glass-panel p-4 rounded-xl flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Avg Latency</span>
            <span className="text-lg font-bold text-slate-100 block">{avgTotalLatency.toFixed(2)}s</span>
            <span className="text-[9px] text-slate-500 block">Round-trip execution</span>
          </div>
        </div>

        {/* Card 2: Avg Critic Confidence */}
        <div className="glass-panel p-4 rounded-xl flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Avg Confidence</span>
            <span className="text-lg font-bold text-slate-100 block">{(analytics.avg_confidence * 100).toFixed(0)}%</span>
            <span className="text-[9px] text-slate-500 block">Critic grounded score</span>
          </div>
        </div>

        {/* Card 3: Avg Retry Iterations */}
        <div className="glass-panel p-4 rounded-xl flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Avg Retry Rate</span>
            <span className="text-lg font-bold text-slate-100 block">{analytics.avg_retry_count.toFixed(1)}</span>
            <span className="text-[9px] text-slate-500 block">Self-heal attempts</span>
          </div>
        </div>

        {/* Card 4: Total Inquiries */}
        <div className="glass-panel p-4 rounded-xl flex items-center gap-4">
          <div className="h-10 w-10 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">Total Inquiries</span>
            <span className="text-lg font-bold text-slate-100 block">{analytics.total_queries}</span>
            <span className="text-[9px] text-slate-500 block">Logged requests</span>
          </div>
        </div>
      </div>

      {/* Intermediate Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Latency Breakdown Bar */}
        <div className="glass-panel p-5 rounded-xl flex flex-col gap-4">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Latency Breakdown
          </h3>
          <div className="space-y-4">
            {/* Embedding Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Embedding Vectorization</span>
                <span className="text-slate-200 font-semibold">{analytics.avg_embedding_latency.toFixed(3)}s</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${(analytics.avg_embedding_latency / avgTotalLatency) * 100}%` }}
                />
              </div>
            </div>

            {/* Retrieval Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Vector Search (Qdrant)</span>
                <span className="text-slate-200 font-semibold">{analytics.avg_retrieval_latency.toFixed(3)}s</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-purple-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${(analytics.avg_retrieval_latency / avgTotalLatency) * 100}%` }}
                />
              </div>
            </div>

            {/* LLM Generation Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Generation & Evaluation (LLM)</span>
                <span className="text-slate-200 font-semibold">{analytics.avg_llm_latency.toFixed(3)}s</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${(analytics.avg_llm_latency / avgTotalLatency) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Self-Healing Retry Loop Distribution */}
        <div className="glass-panel p-5 rounded-xl flex flex-col gap-4 lg:col-span-2">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Self-Healing Retry Distribution
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((retries) => {
              const percentage = analytics.retry_rates[retries] || 0;
              return (
                <div 
                  key={retries} 
                  className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col items-center justify-center text-center gap-1"
                >
                  <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    {retries === 0 ? "Direct Pass" : `Retry x${retries}`}
                  </span>
                  <span className="text-xl font-extrabold text-slate-100">{percentage}%</span>
                  <div className="w-12 bg-slate-950 h-1.5 rounded-full overflow-hidden mt-1">
                    <div 
                      className="bg-indigo-500 h-full rounded-full" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Latency over Time - Custom HTML bar chart */}
      <div className="glass-panel p-5 rounded-xl flex flex-col gap-4">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Latency Timeline (Last 20 Queries)
        </h3>
        <div className="h-64 flex items-end gap-2 border-b border-slate-900 pb-2 pt-6 px-4 select-none relative">
          {/* Grid lines */}
          <div className="absolute inset-x-0 top-1/4 border-t border-slate-950 pointer-events-none" />
          <div className="absolute inset-x-0 top-2/4 border-t border-slate-950 pointer-events-none" />
          <div className="absolute inset-x-0 top-3/4 border-t border-slate-950 pointer-events-none" />

          {analytics.latency_over_time.map((item, idx) => {
            const total = item.retrieval + item.llm + item.embedding;
            // Find max latency to scale chart
            const maxVal = Math.max(...analytics.latency_over_time.map(i => i.retrieval + i.llm + i.embedding), 1);
            const heightPercent = (total / maxVal) * 90; // cap at 90%

            const retH = (item.retrieval / total) * 100;
            const llmH = (item.llm / total) * 100;
            const embH = (item.embedding / total) * 100;

            return (
              <div 
                key={idx} 
                className="flex-1 flex flex-col items-center gap-1 group relative cursor-help"
                style={{ height: `${heightPercent}%` }}
              >
                {/* Stacked bar */}
                <div className="w-full flex-grow flex flex-col rounded-t overflow-hidden">
                  <div className="bg-blue-500" style={{ height: `${embH}%` }} title={`Embed: ${item.embedding}s`} />
                  <div className="bg-purple-500" style={{ height: `${retH}%` }} title={`Retrieval: ${item.retrieval}s`} />
                  <div className="bg-indigo-500" style={{ height: `${llmH}%` }} title={`LLM: ${item.llm}s`} />
                </div>

                {/* Hover Tooltip */}
                <div className="absolute bottom-full mb-2 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-[9.5px] text-slate-300 w-36 pointer-events-none opacity-0 group-hover:opacity-100 transition z-30 shadow-xl leading-normal">
                  <div className="font-bold text-slate-200 border-b border-slate-900 pb-1 mb-1">Trace Details</div>
                  <div className="flex justify-between"><span>Embedding:</span><span>{item.embedding.toFixed(2)}s</span></div>
                  <div className="flex justify-between"><span>Retrieval:</span><span>{item.retrieval.toFixed(2)}s</span></div>
                  <div className="flex justify-between"><span>LLM/Critic:</span><span>{item.llm.toFixed(2)}s</span></div>
                  <div className="flex justify-between font-bold border-t border-slate-900 pt-1 mt-1 text-slate-100">
                    <span>Total:</span><span>{total.toFixed(2)}s</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between px-4 text-[9px] text-slate-500">
          <span>Older Requests</span>
          <div className="flex gap-4">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Embed</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-500" /> Vector</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-500" /> LLM/Critic</span>
          </div>
          <span>Newest Request</span>
        </div>
      </div>
    </div>
  );
}
