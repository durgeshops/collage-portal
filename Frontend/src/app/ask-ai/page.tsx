"use client";

import { useState } from "react";
import { AuthGate } from "../../components/AuthGate";
import { askDoubt, type DoubtResponse } from "../../lib/api";

export default function AskAiPage() {
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState("");
  const [result, setResult] = useState<DoubtResponse | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    try {
      const data = await askDoubt({ question, subject: subject || undefined });
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthGate>
      <main className="mx-auto max-w-3xl space-y-6 p-6">
        <h1 className="text-2xl font-bold">AI Doubt Solver (RAG)</h1>
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border p-4">
          <input
            placeholder="Subject filter (optional, e.g. OS)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            placeholder="Uploaded PDFs se koi bhi sawal puchein..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <button
            disabled={loading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Searching notes..." : "Ask AI"}
          </button>
        </form>

        {result && (
          <section className="space-y-3 rounded-xl border bg-slate-50 p-5">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{result.answer}</p>
            {result.sources.length > 0 && (
              <p className="text-xs text-slate-600">Sources: {result.sources.join(", ")}</p>
            )}
          </section>
        )}
      </main>
    </AuthGate>
  );
}
