import os
import threading
from typing import Dict, List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from accounts import Accounts
from core import AppError, Core, extract_text

load_dotenv()
MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-5-5")
PAYMENT_MODE = os.getenv("PAYMENT_MODE", "demo")  # "demo" : aucun paiement réel
DATA_DIR = os.getenv("DATA_DIR", "data")
os.makedirs(DATA_DIR, exist_ok=True)
_client = None


def llm(system: str, prompt: str, max_tokens: int = 2000) -> str:
    global _client
    try:
        import anthropic
        _client = _client or anthropic.Anthropic()
        msg = _client.messages.create(model=MODEL, max_tokens=max_tokens, system=system,
                                      messages=[{"role": "user", "content": prompt}])
        return "".join(b.text for b in msg.content if b.type == "text")
    except Exception:
        raise AppError(503, "Service IA indisponible (vérifiez ANTHROPIC_API_KEY)")


accounts = Accounts(os.path.join(DATA_DIR, "accounts.db"))
_cores: Dict[int, Core] = {}
_lock = threading.Lock()
app = FastAPI(title="StudyMind API")


@app.exception_handler(AppError)
async def app_error(_, exc: AppError):
    return JSONResponse(status_code=exc.status, content={"detail": exc.message})


def bearer(authorization: str = Header(default="")) -> str:
    return authorization.removeprefix("Bearer ").strip()


def current_user(token: str = Depends(bearer)) -> dict:
    return accounts.user_for_token(token)


def user_core(user: dict = Depends(current_user)) -> Core:
    """Chaque étudiant a sa propre base : ses cours et résultats restent isolés."""
    with _lock:
        if user["id"] not in _cores:
            _cores[user["id"]] = Core(os.path.join(DATA_DIR, f"user_{user['id']}.db"), lambda *a, **k: llm(*a, **k))
        return _cores[user["id"]]


def quota_user(user: dict = Depends(current_user)) -> dict:
    accounts.check_quota(user)
    return user


class Register(BaseModel):
    name: str
    email: str
    password: str


class Login(BaseModel):
    email: str
    password: str


class NameReq(BaseModel):
    name: str


class PwReq(BaseModel):
    old_password: str
    new_password: str


class Pay(BaseModel):
    method: str


class Ask(BaseModel):
    question: str
    level: str = "intermédiaire"


class N(BaseModel):
    n: int = 5
    level: str = "intermédiaire"


class Answer(BaseModel):
    answer: str


class PlanReq(BaseModel):
    exam_date: str
    hours_per_day: float = 2
    doc_ids: Optional[List[int]] = None


class ResultReq(BaseModel):
    doc_id: int
    score: int
    total: int
    kind: str = "qcm"


# --- comptes
@app.post("/auth/register")
def register(r: Register):
    return accounts.register(r.name, r.email, r.password)


@app.post("/auth/login")
def login(r: Login):
    return accounts.login(r.email, r.password)


@app.post("/auth/logout")
def logout(token: str = Depends(bearer)):
    accounts.logout(token)
    return {"ok": True}


@app.get("/me")
def me(user: dict = Depends(current_user)):
    return {**user, "quota_left": accounts.quota_left(user)}


@app.patch("/me")
def update_me(r: NameReq, user: dict = Depends(current_user)):
    accounts.update_name(user["id"], r.name)
    return {"ok": True}


@app.post("/me/password")
def change_password(r: PwReq, user: dict = Depends(current_user)):
    accounts.change_password(user["id"], r.old_password, r.new_password)
    return {"ok": True}


@app.post("/subscription")
def subscribe(r: Pay, user: dict = Depends(current_user)):
    return accounts.upgrade(user["id"], r.method, PAYMENT_MODE)


# --- cours et IA
@app.post("/documents")
async def upload(file: UploadFile = File(...), subject: str = Form("Général"), core: Core = Depends(user_core)):
    return core.add_document(file.filename, extract_text(file.filename, await file.read()), subject)


@app.get("/documents")
def documents(core: Core = Depends(user_core)):
    return core.list_documents()


@app.post("/documents/{doc_id}/summary")
def summary(doc_id: int, core: Core = Depends(user_core)):
    return {"summary": core.summary(doc_id)}


@app.post("/documents/{doc_id}/sheet")
def sheet(doc_id: int, core: Core = Depends(user_core)):
    return {"sheet": core.sheet(doc_id)}


@app.post("/documents/{doc_id}/ask")
def ask(doc_id: int, req: Ask, core: Core = Depends(user_core)):
    return {"answer": core.ask(doc_id, req.question, req.level)}


@app.post("/documents/{doc_id}/quiz")
def quiz(doc_id: int, req: N, user: dict = Depends(quota_user), core: Core = Depends(user_core)):
    out = core.quiz(doc_id, req.n)
    accounts.record_use(user["id"])
    return {"questions": out}


@app.post("/documents/{doc_id}/exercises")
def exercises(doc_id: int, req: N, user: dict = Depends(quota_user), core: Core = Depends(user_core)):
    out = core.generate_exercises(doc_id, req.n, req.level)
    accounts.record_use(user["id"])
    return {"exercises": out}


@app.post("/exercises/{ex_id}/correct")
def correct(ex_id: int, req: Answer, core: Core = Depends(user_core)):
    return core.correct_exercise(ex_id, req.answer)


@app.get("/exercises/{ex_id}/solution")
def solution(ex_id: int, core: Core = Depends(user_core)):
    return {"solution": core.solution(ex_id)}


@app.post("/planning")
def planning(req: PlanReq, core: Core = Depends(user_core)):
    return {"plan": core.planning(req.exam_date, req.hours_per_day, req.doc_ids)}


@app.post("/results")
def add_result(req: ResultReq, core: Core = Depends(user_core)):
    core.add_result(req.doc_id, req.score, req.total, req.kind)
    return {"ok": True}


@app.get("/progress")
def progress(core: Core = Depends(user_core)):
    return core.progress()
