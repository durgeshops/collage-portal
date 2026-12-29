from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from google import genai
from pydantic import BaseModel, Field
from app.auth import CurrentUser, get_current_user, require_admin
from app.config import settings
from app.db import get_supabase

router = APIRouter(prefix="/notices", tags=["Notices"])
_client = genai.Client(api_key=settings.gemini_api_key)


class NoticeCreate(BaseModel):
    title: str = Field(..., min_length=3)
    content: str = Field(..., min_length=10)
    posted_by: str | None = None


class NoticeResponse(BaseModel):
    id: str
    title: str
    content: str
    ai_summary: str
    posted_by: str
    created_at: datetime


def summarize_notice(text: str) -> str:
    prompt = (
        "Summarize this college notice into at most 3 concise bullet points "
        "highlighting dates, deadlines, and action items:\n\n" + text
    )
    resp = _client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
    )
    return (resp.text or "").strip()


@router.get("/", response_model=list[NoticeResponse])
def list_notices(_user: CurrentUser = Depends(get_current_user)):
    res = (
        get_supabase()
        .table("notices")
        .select("*")
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []


@router.post("/", response_model=NoticeResponse, status_code=201)
def create_notice(
    payload: NoticeCreate,
    admin: CurrentUser = Depends(require_admin),
):
    summary = summarize_notice(payload.content)
    row = {
        "id": str(uuid4()),
        "title": payload.title,
        "content": payload.content,
        "ai_summary": summary,
        "posted_by": payload.posted_by or admin.email or "Admin/CR",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = get_supabase().table("notices").insert(row).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Could not save notice to Supabase.")
    return res.data[0]
