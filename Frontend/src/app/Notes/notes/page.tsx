"use client";

import { useEffect, useState } from "react";
import { AuthGate } from "../../../components/AuthGate";
import { fetchNotes, type NoteItem } from "../../../lib/api";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [semester, setSemester] = useState<string>("");
  const [subject, setSubject] = useState<string>("");

  useEffect(() => {
    fetchNotes(semester ? Number(semester) : undefined, subject || undefined)
      .then(setNotes)
      .catch(console.error);
  }, [semester, subject]);

  return (
    <AuthGate>
      <main className="mx-auto max-w-4xl space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">PDF Notes Hub</h1>
          <div className="flex gap-2">
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Sem {s}</option>
              ))}
            </select>
            <input
              placeholder="Filter subject (e.g. DBMS)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3">
          {notes.map((note) => (
            <div key={note.id} className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-medium">{note.title}</p>
                <p className="text-xs text-slate-500">
                  Sem {note.semester} · {note.subject}
                </p>
              </div>
              <a
                href={`${API_URL}${note.file_url}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white"
              >
                Download PDF
              </a>
            </div>
          ))}
        </div>
      </main>
    </AuthGate>
  );
}
