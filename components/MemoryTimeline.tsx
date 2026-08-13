import React, { useState, useEffect } from "react";
import { api, Memory, MemoryStats } from "@/lib/api";
import { Brain, Pin, Trash2, Calendar, Sparkles, Search, Loader2, ArrowUpDown, ChevronDown } from "lucide-react";

export default function MemoryTimeline() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [stats, setStats] = useState<MemoryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [error, setError] = useState("");

  const fetchStats = async () => {
    try {
      const s = await api.getMemoryStats();
      setStats(s);
    } catch (err) {}
  };

  const fetchMemories = async (pageNumber = 1, append = false) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listMemories({
        page: pageNumber,
        pageSize: 10,
        sort,
        search
      });

      if (append) {
        setMemories((prev) => [...prev, ...res.data]);
      } else {
        setMemories(res.data);
      }
      setPage(pageNumber);
      setHasNext(res.pagination.hasNext);
    } catch (err: any) {
      setError(err.message || "Failed to load memories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMemories(1, false);
  }, [sort, search]);

  const handleTogglePin = async (memory: Memory) => {
    try {
      const updated = await api.togglePinMemory(memory.id, !memory.pinned);
      setMemories((prev) =>
        prev.map((m) => (m.id === memory.id ? { ...m, pinned: updated.pinned } : m))
      );
      fetchStats();
    } catch (err: any) {
      alert("Failed to pin memory: " + err.message);
    }
  };

  const handleDelete = async (memoryId: string) => {
    if (!confirm("Are you sure you want to delete this memory?")) return;
    try {
      await api.deleteMemory(memoryId);
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      fetchStats();
    } catch (err: any) {
      alert("Failed to delete memory: " + err.message);
    }
  };

  const handleLoadMore = () => {
    if (hasNext && !loading) {
      fetchMemories(page + 1, true);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 border-l border-slate-900 w-80 text-slate-200">
      {/* Header Panel */}
      <div className="p-4 border-b border-slate-900 bg-slate-900/10 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Brain className="h-5 w-5 animate-pulse" />
          </div>
          <h2 className="text-sm font-bold text-slate-100">Conversation Memory</h2>
        </div>
        <p className="text-[10px] text-slate-400 uppercase tracking-widest leading-none">
          Long-Term Semantic Cache
        </p>
      </div>

      {/* Statistics Section */}
      {stats && (
        <div className="grid grid-cols-3 gap-2 px-4 py-3 bg-slate-950 border-b border-slate-900/50">
          <div className="bg-slate-900/40 border border-slate-850 p-2 rounded-lg text-center">
            <p className="text-[9px] text-slate-500 uppercase font-semibold">Total</p>
            <p className="text-sm font-bold text-slate-200">{stats.total_memories}</p>
          </div>
          <div className="bg-slate-900/40 border border-slate-850 p-2 rounded-lg text-center">
            <p className="text-[9px] text-slate-500 uppercase font-semibold">Pinned</p>
            <p className="text-sm font-bold text-indigo-400">{stats.pinned_memories}</p>
          </div>
          <div className="bg-slate-900/40 border border-slate-850 p-2 rounded-lg text-center">
            <p className="text-[9px] text-slate-500 uppercase font-semibold">Avg Imp</p>
            <p className="text-sm font-bold text-purple-400">
              {stats.average_importance?.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-3 border-b border-slate-900 space-y-2">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-500">
            <Search className="h-3.5 w-3.5" />
          </span>
          <input
            type="text"
            placeholder="Search memories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-850 rounded-lg py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/80 transition"
          />
        </div>

        <div className="flex gap-2 justify-between items-center">
          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Sort by</span>
          <div className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-slate-900/50 border border-slate-850 text-[10px] text-slate-300 rounded px-2 py-1 focus:outline-none cursor-pointer hover:border-slate-800"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="importance">Highest Importance</option>
            </select>
          </div>
        </div>
      </div>

      {/* Memories Timeline viewport */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {memories.length === 0 && !loading && (
          <div className="text-center py-8 text-slate-500 text-xs">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-slate-600" />
            No memories saved yet.
          </div>
        )}

        {error && (
          <div className="bg-red-500/5 border border-red-500/10 text-red-400 text-[10px] p-2.5 rounded text-center">
            {error}
          </div>
        )}

        {memories.map((memory) => (
          <div
            key={memory.id}
            className={`group relative p-3 rounded-xl border transition duration-200 ${
              memory.pinned
                ? "bg-slate-900/60 border-indigo-500/30 shadow-sm shadow-indigo-500/5"
                : "bg-slate-900/30 border-slate-900 hover:border-slate-800"
            }`}
          >
            {/* Memory Header Info */}
            <div className="flex justify-between items-start gap-1.5 mb-1.5">
              <div className="flex items-center gap-1">
                <span className="text-[9px] bg-purple-500/15 border border-purple-500/20 text-purple-400 font-semibold px-1.5 py-0.5 rounded-full">
                  Imp: {memory.importance.toFixed(2)}
                </span>
                <span className="text-[9px] text-slate-500 flex items-center gap-0.5 ml-1">
                  <Calendar className="h-2.5 w-2.5" />
                  {new Date(memory.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* Pin & Delete Actions */}
              <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition duration-150">
                <button
                  onClick={() => handleTogglePin(memory)}
                  className={`p-1 rounded hover:bg-slate-800 transition ${
                    memory.pinned ? "text-indigo-400" : "text-slate-500"
                  }`}
                  title="Pin memory"
                >
                  <Pin className="h-3 w-3" />
                </button>
                <button
                  onClick={() => handleDelete(memory.id)}
                  className="p-1 rounded hover:bg-red-950/20 text-slate-500 hover:text-red-400 transition"
                  title="Delete memory"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Memory Content Text */}
            <p className="text-xs text-slate-300 leading-relaxed break-words">{memory.summary}</p>

            {/* Original query tooltip snippet */}
            <div className="mt-2 text-[10px] text-slate-500 border-t border-slate-850/50 pt-1.5 italic line-clamp-1 group-hover:line-clamp-none transition-all duration-150">
              Q: "{memory.original_message}"
            </div>

            {/* Tags badges */}
            {memory.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {memory.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[8px] bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Paginated Loading Trigger */}
        {hasNext && (
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="w-full text-center text-xs text-indigo-400 hover:text-indigo-300 py-2 border border-dashed border-slate-850 hover:border-slate-800 bg-slate-900/10 hover:bg-slate-900/30 rounded-lg cursor-pointer transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading...
              </>
            ) : (
              "Load More Memories"
            )}
          </button>
        )}

        {loading && memories.length === 0 && (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
          </div>
        )}
      </div>
    </div>
  );
}
