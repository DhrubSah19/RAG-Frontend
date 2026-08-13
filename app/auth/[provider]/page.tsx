"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Loader2, AlertCircle } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");

  const provider = params?.provider as string;
  const code = searchParams.get("code");

  useEffect(() => {
    if (!code || !provider) {
      router.push("/login");
      return;
    }

    const exchangeCode = async () => {
      try {
        if (provider === "google") {
          await api.loginWithGoogle(code);
        } else if (provider === "github") {
          await api.loginWithGithub(code);
        }
        router.push("/");
      } catch (err: any) {
        setError(err.message || `Failed to authenticate with ${provider}`);
      }
    };

    exchangeCode();
  }, [code, provider, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 px-4 gap-4">
      {error ? (
        <div className="w-full max-w-md glass-panel-glow border-red-500/20 p-6 rounded-2xl flex flex-col items-center gap-4 text-center">
          <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-slate-200 font-bold text-sm">Authentication Error</h2>
            <p className="text-slate-500 text-xs mt-1">{error}</p>
          </div>
          <button
            onClick={() => router.push("/login")}
            className="w-full bg-red-600/90 hover:bg-red-600 text-white font-semibold py-2 rounded-lg text-xs transition cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      ) : (
        <>
          <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
          <div className="text-center">
            <h2 className="text-slate-200 font-semibold text-sm capitalize">Connecting via {provider}...</h2>
            <p className="text-slate-500 text-[10px] uppercase tracking-widest mt-1">Exchanging security tokens</p>
          </div>
        </>
      )}
    </div>
  );
}
