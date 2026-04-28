"use client";

import { useState } from "react";
import { Sparkles, X, Loader2 } from "lucide-react";

interface ExplainPanelProps {
  opportunity: Record<string, unknown>;
  type: "arb" | "ev" | "promo";
  onClose: () => void;
}

export function ExplainPanel({ opportunity, type, onClose }: ExplainPanelProps) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchExplanation() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunity, type }),
      });
      const data = await res.json();
      setExplanation(data.explanation);
    } catch {
      setError("Failed to load explanation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bb-card w-full max-w-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e2329]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-bold text-white">AI Analyst</span>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          {!explanation && !loading && (
            <div className="text-center py-6">
              <p className="text-sm text-slate-400 mb-4">
                Get a math-first explanation of this opportunity, including failure modes and
                exact execution steps.
              </p>
              <button
                onClick={fetchExplanation}
                className="px-4 py-2 bg-purple-500/20 border border-purple-500/30 text-purple-300 text-sm rounded hover:bg-purple-500/30 transition-colors"
              >
                Analyze this opportunity
              </button>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Analyzing...</span>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400 text-center py-4">{error}</p>
          )}

          {explanation && (
            <div className="text-sm text-slate-300 leading-relaxed space-y-2 whitespace-pre-wrap">
              {explanation}
            </div>
          )}
        </div>

        <div className="px-4 pb-3">
          <p className="text-[10px] text-slate-600">
            AI analysis is for informational purposes only. Not financial advice. Always confirm
            odds before placing bets.
          </p>
        </div>
      </div>
    </div>
  );
}
