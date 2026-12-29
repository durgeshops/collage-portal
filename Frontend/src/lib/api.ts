import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export interface NoticeItem {
  id: string;
  title: string;
  content: string;
  ai_summary: string;
  posted_by: string;
  created_at: string;
}

export interface NoteItem {
  id: string;
  title: string;
  semester: number;
  subject: string;
  file_url: string;
  created_at: string;
}

export interface DoubtResponse {
  answer: string;
  sources: string[];
}

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchNotices(): Promise<NoticeItem[]> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/notices/`, { headers, cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load notices");
  return res.json();
}

export async function createNotice(payload: {
  title: string;
  content: string;
  posted_by?: string;
}): Promise<NoticeItem> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/notices/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to post notice");
  }
  return res.json();
}

export async function fetchNotes(semester?: number, subject?: string): Promise<NoteItem[]> {
  const headers = await authHeaders();
  const params = new URLSearchParams();
  if (semester) params.set("semester", String(semester));
  if (subject) params.set("subject", subject);
  const res = await fetch(`${API_URL}/notes/?${params.toString()}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load notes");
  return res.json();
}

export async function askDoubt(payload: {
  question: string;
  semester?: number;
  subject?: string;
}): Promise<DoubtResponse> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/ai/solve-doubt`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("AI request failed");
  return res.json();
}
