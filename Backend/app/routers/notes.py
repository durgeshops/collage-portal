from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from app.auth import CurrentUser, get_current_user, require_admin
from app.db import get_supabase
from app.services.pdf_parser import chunk_text, extract_text_from_pdf
from app.services.vector_store import add_note_chunks

router = APIRouter(prefix="/notes", tags=["Notes"])
BUCKET_NAME = "college-pdfs"


class NoteMetadata(BaseModel):
    id: str
    title: str
    semester: int
    subject: str
    file_url: str
    created_at: datetime


@router.post("/upload", response_model=NoteMetadata, status_code=201)
async def upload_note(
    file: UploadFile = File(...),
    title: str = Form(...),
    semester: int = Form(...),
    subject: str = Form(...),
    admin: CurrentUser = Depends(require_admin),
):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    pdf_bytes = await file.read()
    note_id = str(uuid4())
    storage_path = f"sem-{semester}/{subject.lower().strip()}/{note_id}.pdf"

    get_supabase().storage.from_(BUCKET_NAME).upload(
        path=storage_path,
        file=pdf_bytes,
        file_options={"content-type": "application/pdf"},
    )

    raw_text = extract_text_from_pdf(pdf_bytes)
    chunks = chunk_text(raw_text)
    add_note_chunks(
        note_id=note_id,
        chunks=chunks,
        subject=subject,
        semester=semester,
        title=title,
    )

    row = {
        "id": note_id,
        "title": title,
        "semester": semester,
        "subject": subject.strip(),
        "storage_path": storage_path,
        "file_url": f"/notes/{note_id}/download",
        "uploaded_by": admin.user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = get_supabase().table("notes").insert(row).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Could not save note metadata.")
    return res.data[0]


@router.get("/", response_model=list[NoteMetadata])
def list_notes(
    semester: int | None = None,
    subject: str | None = None,
    _user: CurrentUser = Depends(get_current_user),
):
    query = get_supabase().table("notes").select("*").order("created_at", desc=True)
    if semester is not None:
        query = query.eq("semester", semester)
    if subject:
        query = query.ilike("subject", subject.strip())
    res = query.execute()
    return res.data or []


@router.get("/{note_id}/download")
def download_note(note_id: str, _user: CurrentUser = Depends(get_current_user)):
    res = (
        get_supabase()
        .table("notes")
        .select("storage_path")
        .eq("id", note_id)
        .maybe_single()
        .execute()
    )
    if not res or not res.data:
        raise HTTPException(status_code=404, detail="Note not found.")

    storage_path = res.data["storage_path"]
    signed = get_supabase().storage.from_(BUCKET_NAME).create_signed_url(storage_path, 120)
    signed_url = signed.get("signedURL") or signed.get("signed_url")
    if not signed_url:
        raise HTTPException(status_code=500, detail="Could not generate download link.")
    return RedirectResponse(url=signed_url)
