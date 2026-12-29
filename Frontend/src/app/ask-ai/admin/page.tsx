"use client";

import { useState } from "react";
import { AuthGate } from "../../../components/AuthGate";
import { supabase } from "../../../lib/supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function AdminPage() {
  const [title, setTitle] = useState("");
  const [semester, setSemester] = useState("5");
  const [subject, setSubject] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setStatus("Uploading...");

    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;

    const form = new FormData();
    form.append("file", file);
    form.append("title", title);
    form.append("semester", semester);
    form.append("subject", subject);

    const res = await fetch(`${API_URL}/notes/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });

    if (res.ok) {
      setStatus("PDF uploaded & indexed!");
      setTitle("");
      setSubject("");
      setFile(null);
    } else {
      const err = await res.json().catch(() => ({}));
      setStatus(err.detail || "Upload failed.");
    }
  }

  return (
    <AuthGate>
      <main className="mx-auto max-w-xl space-y-6 p-6">
        <h1 className="text-2xl font-bold">CR / Admin Upload</h1>
        <form onSubmit={handleUpload} className="space-y-3 rounded-xl border p-4">
          <input
            required
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={8}
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-24 rounded-lg border px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <input
            type="file"
            accept="application/pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
            Upload PDF
          </button>
          {status && <p className="text-sm text-emerald-700">{status}</p>}
        </form>
      </main>
    </AuthGate>
  );
}
