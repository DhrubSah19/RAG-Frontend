const API_BASE = "/api";

export interface Citations {
  filename: string;
  page_number: string | number;
  chunk_id: string;
  snippet: string;
}

export interface Trace {
  step: string;
  embed_latency_sec?: number;
  vector_search_time_sec?: number;
  retrieval_latency_sec?: number;
  llm_latency_sec?: number;
  critic_latency_sec?: number;
  critic_score?: number;
  critic_decision?: string;
  critic_reason?: string;
  rewriter_latency_sec?: number;
  rewritten_query?: string;
  timestamp: number;
}

export interface Message {
  id: string;
  session_id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citations[];
  traces?: Trace[];
  created_at: string;
}

export interface KB {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Document {
  id: string;
  name: string;
  status: "processing" | "completed" | "failed";
  size_bytes: number;
  uploaded_at: string;
}

export interface Memory {
  id: string;
  session_id: string;
  original_message: string;
  assistant_response: string;
  summary: string;
  importance: number;
  tags: string[];
  pinned: boolean;
  created_at: string;
}

export interface MemoryStats {
  total_memories: number;
  pinned_memories: number;
  average_importance: number;
  tags_frequency: Record<string, number>;
}

export interface AnalyticsSummary {
  avg_retrieval_latency: number;
  avg_llm_latency: number;
  avg_embedding_latency: number;
  avg_vector_search_time: number;
  avg_retry_count: number;
  avg_confidence: number;
  total_queries: number;
  retry_rates: Record<number, number>;
  latency_over_time: { name: string; retrieval: number; llm: number; embedding: number }[];
  confidence_over_time: { name: string; confidence: number }[];
}

// Helper to get authorization headers
function getHeaders(json = true) {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (json) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

export const api = {
  // Auth API
  async register(email: string, password: string): Promise<any> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Registration failed");
    return res.json();
  },

  async login(email: string, password: string): Promise<{ access_token: string }> {
    const params = new URLSearchParams();
    params.append("username", email);
    params.append("password", password);
    const res = await fetch(`${API_BASE}/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Login failed");
    const data = await res.json();
    localStorage.setItem("token", data.access_token);
    return data;
  },

  logout() {
    localStorage.removeItem("token");
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch user profiles");
    return res.json();
  },

  // OAuth API
  async getGoogleAuthUrl(): Promise<{ url: string }> {
    const res = await fetch(`${API_BASE}/auth/google/url`);
    if (!res.ok) throw new Error("Failed to get Google auth URL");
    return res.json();
  },

  async getGithubAuthUrl(): Promise<{ url: string }> {
    const res = await fetch(`${API_BASE}/auth/github/url`);
    if (!res.ok) throw new Error("Failed to get GitHub auth URL");
    return res.json();
  },

  async loginWithGoogle(code: string): Promise<{ access_token: string }> {
    const res = await fetch(`${API_BASE}/auth/google/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Google login failed");
    const data = await res.json();
    localStorage.setItem("token", data.access_token);
    return data;
  },

  async loginWithGithub(code: string): Promise<{ access_token: string }> {
    const res = await fetch(`${API_BASE}/auth/github/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!res.ok) throw new Error((await res.json()).detail || "GitHub login failed");
    const data = await res.json();
    localStorage.setItem("token", data.access_token);
    return data;
  },

  // Memory API
  async listMemories(params: { page?: number; pageSize?: number; sort?: string; search?: string }): Promise<{ data: Memory[]; pagination: any }> {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append("page", String(params.page));
    if (params.pageSize) queryParams.append("pageSize", String(params.pageSize));
    if (params.sort) queryParams.append("sort", params.sort);
    if (params.search) queryParams.append("search", params.search);

    const res = await fetch(`${API_BASE}/memory?${queryParams}`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to list conversational memories");
    return res.json();
  },

  async deleteMemory(memoryId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/memory/${memoryId}`, {
      method: "DELETE",
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to delete memory");
  },

  async clearMemories(): Promise<void> {
    const res = await fetch(`${API_BASE}/memory/clear`, {
      method: "POST",
      headers: getHeaders()
    });
    if (!res.ok) throw new Error("Failed to clear memories");
  },

  async getMemoryStats(): Promise<MemoryStats> {
    const res = await fetch(`${API_BASE}/memory/stats`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to get memory stats");
    return res.json();
  },

  async togglePinMemory(memoryId: string, pinned: boolean): Promise<{ id: string; pinned: boolean }> {
    const res = await fetch(`${API_BASE}/memory/${memoryId}/pin`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ pinned })
    });
    if (!res.ok) throw new Error("Failed to update memory pin status");
    return res.json();
  },

  async searchMemories(query: string, limit = 5): Promise<{ data: any[] }> {
    const res = await fetch(`${API_BASE}/memory/search?query=${encodeURIComponent(query)}&limit=${limit}`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to search memories");
    return res.json();
  },

  // Knowledge Base API (Paginated)
  async listKBs(page = 1, pageSize = 20, search = ""): Promise<{ data: KB[]; pagination: any }> {
    const res = await fetch(`${API_BASE}/kb?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to list Knowledge Bases");
    return res.json();
  },

  async createKB(name: string, description: string): Promise<KB> {
    const res = await fetch(`${API_BASE}/kb/create-kb`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ name, description }),
    });
    if (!res.ok) throw new Error("Failed to create Knowledge Base");
    return res.json();
  },

  async deleteKB(kbId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/kb/${kbId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to delete Knowledge Base");
  },

  // Documents API (Paginated)
  async listDocuments(kbId: string, page = 1, pageSize = 20, search = "", fileType = ""): Promise<{ data: Document[]; pagination: any }> {
    const res = await fetch(
      `${API_BASE}/documents?kb_id=${kbId}&page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}&fileType=${fileType}`,
      { headers: getHeaders() }
    );
    if (!res.ok) throw new Error("Failed to list documents");
    return res.json();
  },

  async uploadDocument(kbId: string, file: File): Promise<Document> {
    const formData = new FormData();
    formData.append("kb_id", kbId);
    formData.append("file", file);
    
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: "POST",
      headers: getHeaders(false),
      body: formData,
    });
    if (!res.ok) throw new Error((await res.json()).detail || "Upload failed");
    return res.json();
  },

  async deleteDocument(docId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/documents/${docId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to delete document");
  },

  // Chat API (Paginated & Cursor-based)
  async listSessions(kbId: string, page = 1, pageSize = 20, search = ""): Promise<{ data: any[]; pagination: any }> {
    const res = await fetch(`${API_BASE}/chat/sessions?kb_id=${kbId}&page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to list chat sessions");
    return res.json();
  },

  async createSession(kbId: string, title?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/chat/session`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ kb_id: kbId, title }),
    });
    if (!res.ok) throw new Error("Failed to create chat session");
    return res.json();
  },

  async getMessages(sessionId: string, cursor?: string, limit = 20): Promise<{ data: Message[]; pagination: any }> {
    const url = `${API_BASE}/chat/session/${sessionId}/messages?limit=${limit}` + (cursor ? `&cursor=${cursor}` : "");
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to load message history");
    return res.json();
  },

  // Analytics API
  async getAnalytics(kbId: string): Promise<AnalyticsSummary> {
    const res = await fetch(`${API_BASE}/analytics?kb_id=${kbId}`, { headers: getHeaders() });
    if (!res.ok) throw new Error("Failed to fetch analytics metrics");
    return res.json();
  },

  // Feedback API
  async submitFeedback(messageId: string, rating: number, comment?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/feedback`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ message_id: messageId, rating, comment }),
    });
    if (!res.ok) throw new Error("Failed to submit feedback");
    return res.json();
  },

  // SSE Custom Chat Stream Reader (with optional metadata metadataFilters forwarding)
  async streamChat(
    sessionId: string, 
    content: string, 
    metadataFilters: any = {},
    onEvent: (event: string, data: any) => void
  ): Promise<void> {
    const response = await fetch(`${API_BASE}/chat/session/${sessionId}/chat`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ content, metadata_filters: metadataFilters }),
    });

    if (!response.ok) {
      const errorMsg = (await response.json()).detail || "Chat error";
      throw new Error(errorMsg);
    }

    if (!response.body) {
      throw new Error("Response body is not readable");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";

      for (const part of parts) {
        if (!part.trim()) continue;

        const lines = part.split("\n");
        let eventName = "message";
        let dataStr = "";

        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventName = line.substring(7).trim();
          } else if (line.startsWith("data: ")) {
            dataStr = line.substring(6).trim();
          }
        }

        if (dataStr) {
          try {
            const dataObj = JSON.parse(dataStr);
            onEvent(eventName, dataObj);
          } catch (e) {
            console.error("Failed to parse SSE payload", dataStr, e);
          }
        }
      }
    }
  }
};
