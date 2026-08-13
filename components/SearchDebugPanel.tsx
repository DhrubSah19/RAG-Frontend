import React from "react";
import { Citations, Trace } from "@/lib/api";
import { Sliders, Calendar, FileText, CheckCircle, AlertTriangle, HelpCircle, Activity } from "lucide-react";

interface SearchDebugPanelProps {
  filters: {
    fileType: string;
    startDate: string;
    endDate: string;
  };
  onFiltersChange: (filters: any) => void;
  citations: Citations[];
  traces: Trace[];
}

export default function SearchDebugPanel({
  filters,
  onFiltersChange,
  citations = [],
  traces = []
}: SearchDebugPanelProps) {
  // Find latency details from traces
  const lastRetrievalTrace = traces.find((t) => t.step.startsWith("hybrid_retrieval"));
  const searchLatency = lastRetrievalTrace?.vector_search_time_sec
    ? (lastRetrievalTrace.vector_search_time_sec * 1000).toFixed(0) + "ms"
    : "N/A";

  const lastExpansionTrace = traces.find((t) => t.step.startsWith("query_expansion"));
  const rewrittenQuery = lastExpansionTrace?.rewritten_query || "";

  // Helper to format score coloring
  const getScoreColorClass = (score: number) => {
    if (score >= 0.85) return "text-emerald-400 border-emerald-500/20 bg-emerald-500/10";
    if (score >= 0.70) return "text-amber-400 border-amber-500/20 bg-amber-500/10";
    return "text-red-400 border-red-500/20 bg-red-500/10";
  };

  return (
    <div className="flex flex-col bg-slate-950 border-t border-slate-900 h-64 w-full text-slate-200">
      {/* Upper Status Bar */}
      <div className="flex justify-between items-center px-4 py-2 border-b border-slate-900 bg-slate-900/10">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-400" />
          <span className="text-xs font-bold text-slate-200">Semantic & Hybrid Search Debugger</span>
        </div>
        <div className="flex items-center gap-4 text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
          <div className="flex items-center gap-1">
            <Activity className="h-3 w-3 text-emerald-400" />
            <span>Search Latency: <strong className="text-slate-200">{searchLatency}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Side: Filter Form */}
        <div className="w-1/3 border-r border-slate-900 p-4 space-y-4 overflow-y-auto">
          <div className="flex justify-between items-center mb-1">
            <h3 className="text-[10px] text-slate-500 uppercase tracking-wider font-bold leading-none">
              Metadata Filters
            </h3>
            {(filters.fileType || filters.startDate || filters.endDate) && (
              <button
                onClick={() => onFiltersChange({ fileType: "", startDate: "", endDate: "" })}
                className="text-[9px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer hover:underline bg-transparent border-none"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-3">
            {/* File Type Filter */}
            <div>
              <label className="block text-[10px] text-slate-400 font-semibold mb-1 flex items-center gap-1">
                <FileText className="h-3 w-3 text-slate-500" />
                File Extension
              </label>
              <select
                value={filters.fileType}
                onChange={(e) => onFiltersChange({ ...filters, fileType: e.target.value })}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500/60"
              >
                <option value="">All File Types</option>
                <option value="pdf">PDF Documents</option>
                <option value="txt">Plain Text</option>
                <option value="docx">Word (DOCX)</option>
              </select>
            </div>

            {/* Date Filters */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-slate-500" />
                  Since
                </label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => onFiltersChange({ ...filters, startDate: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-indigo-500/60"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-slate-500" />
                  Until
                </label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => onFiltersChange({ ...filters, endDate: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-indigo-500/60"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Retrieved chunks and query expansions info */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {rewrittenQuery && (
            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-lg p-2 flex flex-col gap-0.5">
              <span className="text-[8px] text-indigo-400 uppercase tracking-widest font-bold">
                Query Expander Rewrite
              </span>
              <span className="text-xs text-slate-300 font-mono">"{rewrittenQuery}"</span>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-[10px] text-slate-500 uppercase tracking-wider font-bold leading-none mb-1.5">
              Retrieved Context Chunks (Top {citations.length})
            </h3>

            {citations.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-6">
                No active retrieved chunks. Ask a question to view debugger metrics.
              </div>
            ) : (
              <div className="space-y-2">
                {citations.map((cit, idx) => (
                  <div
                    key={cit.chunk_id || idx}
                    className="p-3 bg-slate-900/40 border border-slate-900 rounded-xl space-y-1.5"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-300">
                        {cit.filename} (Page {cit.page_number})
                      </span>
                      {/* Show mock/real score badges */}
                      <span className="text-[9px] border px-1.5 py-0.5 rounded-full bg-slate-950 text-slate-400">
                        Rank #{idx + 1}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono leading-relaxed line-clamp-2">
                      {cit.snippet}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
