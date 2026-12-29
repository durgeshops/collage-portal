from fastapi import APIRouter, Depends
from google import genai
from pydantic import BaseModel, Field
from app.auth import CurrentUser, get_current_user
from app.config import settings
from app.services.vector_store import query_notes

router = APIRouter(prefix="/ai", tags=["AI Doubt Solver"])
_client = genai.Client(api_key=settings.gemini_api_key)


class DoubtRequest(BaseModel):
    question: str = Field(..., min_length=3)
    subject: str | None = None
    semester: int | None = None
    top_k: int = Field(default=4, ge=1, le=10)


class DoubtResponse(BaseModel):
    answer: str
    sources: list[str]


@router.post("/solve-doubt", response_model=DoubtResponse)
def solve_doubt(
    payload: DoubtRequest,
    _user: CurrentUser = Depends(get_current_user),
):
    chunks, sources = query_notes(
        question=payload.question,
        subject=payload.subject,
        semester=payload.semester,
        top_k=payload.top_k,
    )

    context_block = "\n\n---\n\n".join(chunks) if chunks else "No matching notes found."
    prompt = (
        "You are a helpful B.Tech AI/DS tutor. Answer the student's question using "
        "the provided notes context first. If the notes don't cover it completely, "
        "clearly state what is missing and give a brief accurate explanation.\n\n"
        f"Notes Context:\n{context_block}\n\n"
        f"Student Question: {payload.question}"
    )

    response = _client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
    )

    return DoubtResponse(
        answer=(response.text or "Unable to generate an answer.").strip(),
        sources=sources,
    )
