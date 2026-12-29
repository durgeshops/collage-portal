from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import notes, notices, rag_chat

app = FastAPI(title="College Notes & Notice AI Portal")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "https://collage-portal-vert.vercel.app",],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(notices.router)
app.include_router(notes.router)
app.include_router(rag_chat.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}
