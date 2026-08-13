"use client";

import React, { useState } from "react";
import { Upload, X, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

interface UploadModalProps {
  kbId: string;
  onClose: () => void;
  onUploadSuccess: () => void;
}

export default function UploadModal({ kbId, onClose, onUploadSuccess }: UploadModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError("");
    const sizeMb = selectedFile.size / (1024 * 1024);

    // Basic extension check
    const allowed = ["pdf", "docx", "txt"];
    const fileExt = selectedFile.name.split(".").pop()?.toLowerCase() || "";
    
    if (!allowed.includes(fileExt)) {
      setError("Only PDF, DOCX, and TXT files are supported.");
      return;
    }

    if (sizeMb > 10) {
      setError("File exceeds 10MB limit.");
      return;
    }

    setFile(selectedFile);
  };

  const handleUploadSubmit = async () => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await api.uploadDocument(kbId, file);
      setSuccess(true);
      onUploadSuccess();
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to upload document");
      setFile(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-md bg-slate-950 border border-slate-900 rounded-2xl p-6 shadow-2xl overflow-hidden flex flex-col gap-5">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-900 pb-3">
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Upload className="h-4 w-4 text-indigo-400" /> Ingest Documents
          </h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 p-0.5 rounded cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-lg p-3 flex items-start gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 animate-bounce" />
            <div className="text-center">
              <span className="text-slate-200 font-bold text-sm block">Upload Queued</span>
              <span className="text-slate-500 text-xs mt-1 block">
                The document is parsing and embedding in the background.
              </span>
            </div>
          </div>
        ) : uploading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-4">
            <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
            <div className="text-center">
              <span className="text-slate-200 font-semibold text-sm block">Uploading document...</span>
              <span className="text-slate-500 text-[10px] uppercase tracking-wider mt-1 block">
                Running virus scan & sending chunks
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Drag & Drop Area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition ${
                dragActive 
                  ? "border-indigo-500 bg-indigo-500/5" 
                  : "border-slate-850 bg-slate-900/10 hover:border-slate-700 hover:bg-slate-900/30"
              }`}
              onClick={() => document.getElementById("file-upload-input")?.click()}
            >
              <input
                id="file-upload-input"
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
              />
              <Upload className="h-8 w-8 text-slate-500 mb-3 group-hover:text-indigo-400 transition" />
              <p className="text-xs text-slate-300 font-medium">
                Drag and drop your file here, or <span className="text-indigo-400 font-semibold hover:underline">browse</span>
              </p>
              <p className="text-[10px] text-slate-500 mt-2">
                Supported formats: PDF, DOCX, TXT (Max 10MB)
              </p>
            </div>

            {/* Selected File Details */}
            {file && (
              <div className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-850">
                <div className="flex items-center gap-2 truncate">
                  <FileText className="h-4.5 w-4.5 text-indigo-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-xs font-semibold text-slate-200 block truncate" title={file.name}>
                      {file.name}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-slate-500 hover:text-slate-300 p-0.5 rounded cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              onClick={handleUploadSubmit}
              disabled={!file}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-lg text-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Ingestion
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
