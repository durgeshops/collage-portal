from google import genai
from app.config import settings
from app.db import get_supabase

_genai_client = genai.Client(api_key=settings.gemini_api_key)


def embed_texts(texts: list[str]) -> list[list[float]]:
    response = _genai_client.models.embed_content(
        model="text-embedding-004",
        contents=texts,
    )
    return [item.values for item in response.embeddings]


def add_note_chunks(
    note_id: str,
    chunks: list[str],
    subject: str,
    semester: int,
    title: str,
) -> None:
    if not chunks:
        return

    embeddings = embed_texts(chunks)
    rows = [
        {
            "note_id": note_id,
            "title": title,
            "subject": subject.lower().strip(),
            "semester": semester,
            "content": chunk,
            "embedding": emb,
        }
        for chunk, emb in zip(chunks, embeddings)
    ]
    get_supabase().table("note_chunks").insert(rows).execute()


def query_notes(
    question: str,
    subject: str | None = None,
    semester: int | None = None,
    top_k: int = 4,
) -> tuple[list[str], list[str]]:
    q_embedding = embed_texts([question])[0]

    res = (
        get_supabase()
        .rpc(
            "match_note_chunks",
            {
                "query_embedding": q_embedding,
                "match_count": top_k,
                "filter_subject": subject.lower().strip() if subject else None,
                "filter_semester": semester,
            },
        )
        .execute()
    )

    rows = res.data or []
    docs = [row["content"] for row in rows]
    sources = sorted({row["title"] for row in rows if row.get("title")})
    return docs, sources
