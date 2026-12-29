# AI College Notes & Notice Portal

A full-stack college portal built to manage semester-wise PDF notes, auto-summarize official notices with AI, and answer student doubts directly from uploaded notes using RAG (Retrieval-Augmented Generation).

## Features
- **Smart Notice Board:** Admin/CR posts circulars and Gemini AI automatically generates concise bullet-point summaries with key dates and action items.
- **PDF Notes Hub:** Filter notes by semester and subject, stored securely in Supabase Storage with signed download links.
- **AI Doubt Solver (RAG):** Extracts text from PDFs using PyMuPDF, stores vector embeddings in Supabase `pgvector`, and answers student questions with source citations.
- **Role-Based Auth:** Supabase JWT authentication with `student` (read/ask) and `admin` (upload/post) access control.

## Tech Stack
- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Backend:** FastAPI (Python), PyMuPDF, PyJWT
- **Database & Storage:** Supabase (PostgreSQL, `pgvector`, Auth, Storage)
- **AI:** Google Gemini API (`gemini-2.5-flash` & `text-embedding-004`)
- **Deployment:** Vercel (Frontend) + Render (Backend)

## Project Structure
```text
college-portal/
├── backend/          # FastAPI API, JWT Auth, PDF parser & pgvector RAG
└── frontend/         # Next.js UI (notices, notes, ask-ai, admin)
