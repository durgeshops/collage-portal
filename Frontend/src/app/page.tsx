"use client";

import { useEffect, useMemo, useState } from "react";
import { AuthGate } from "../components/AuthGate";
import { supabase } from "../lib/supabase";
import { createNotice, fetchNotices, type NoticeItem } from "../lib/api";

export default function NoticesPage() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [{ data: userData }, list] = await Promise.all([
        supabase.auth.getUser(),
        fetchNotices(),
      ]);
      setNotices(list);

      if (userData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userData.user.id)
          .maybeSingle();
        setIsAdmin(profile?.role === "admin");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notices.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notices;
    return notices.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.ai_summary.toLowerCase().includes(q) ||
        n.posted_by.toLowerCase().includes(q)
    );
  }, [notices, query]);

  function toggleFull(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleCreateNotice(e: React.FormEvent) {
    e.preventDefault();
    setPosting(true);
    setError("");
    try {
      const created = await createNotice({ title, content });
      setNotices((prev) => [created, ...prev]);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notice post failed.");
    } finally {
      setPosting(false);
    }
  }

  return (
    <AuthGate>
      <main className="mx-auto max-w-4xl space-y-6 p-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Smart Notice Board</h1>
            <p className="text-sm text-slate-500">
              AI-summarized circulars, exam schedules, aur deadlines.
            </p>
          </div>
          <input
            type="search"
            placeholder="Search notices..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-64 rounded-lg border px-3 py-2 text-sm"
          />
        </header>

        {isAdmin && (
          <form onSubmit={handleCreateNotice} className="space-y-3 rounded-xl border bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">Post New Notice (Auto AI Summary)</h2>
            <input
              required
              placeholder="Notice title (e.g. Mid-Sem 2 Timetable)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={4}
              placeholder="Full circular details paste karein..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
            />
            <button
              disabled={posting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {posting ? "Publishing..." : "Publish Notice"}
            </button>
          </form>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading notices...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border p-8 text-center text-sm text-slate-500">
            Koi notice nahi mila.
          </div>
        ) : (
          <section className="space-y-4">
            {filtered.map((notice) => {
              const showFull = !!expandedIds[notice.id];
              return (
                <article key={notice.id} className="space-y-3 rounded-xl border p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{notice.title}</h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                      {notice.posted_by}
                    </span>
                  </div>

                  <div className="rounded-lg bg-amber-50/70 p-3 text-sm text-slate-800">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
                      AI Summary
                    </p>
                    <p className="whitespace-pre-line">{notice.ai_summary || notice.content}</p>
                  </div>

                  {showFull && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {notice.content}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                    <span>{new Date(notice.created_at).toLocaleString("en-IN")}</span>
                    <button
                      type="button"
                      onClick={() => toggleFull(notice.id)}
                      className="font-medium text-slate-900 underline"
                    >
                      {showFull ? "Hide full circular" : "Read full circular"}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </AuthGate>
  );
}
