"""Logique métier de StudyMind (indépendante de FastAPI, facilement testable)."""
import io
import json
import re
import sqlite3
from datetime import datetime
from typing import Callable, List, Optional

from pypdf import PdfReader

LEVELS = ("débutant", "intermédiaire", "avancé")
SYS = ("Tu es StudyMind, un tuteur pédagogique bienveillant et rigoureux. "
       "Réponds en français, en t'appuyant sur le cours fourni.")
JSON_SYS = SYS + " Réponds uniquement en JSON valide, sans texte autour."


class AppError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status, self.message = status, message


def extract_text(filename: str, data: bytes) -> str:
    if filename.lower().endswith(".pdf"):
        try:
            text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)
        except Exception:
            raise AppError(400, "PDF illisible")
    else:
        text = data.decode("utf-8", errors="ignore")
    if not text.strip():
        raise AppError(400, "Aucun texte extractible dans ce fichier")
    return text


def parse_json(raw: str):
    cleaned = re.sub(r"```(?:json)?", "", raw).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        m = re.search(r"(\[.*\]|\{.*\})", cleaned, re.S)
        if m:
            try:
                return json.loads(m.group(1))
            except json.JSONDecodeError:
                pass
    raise AppError(502, "Réponse IA invalide, réessayez")


def norm_level(level: str) -> str:
    return level if level in LEVELS else "intermédiaire"


def verdict_for(score: int) -> str:
    return "correct" if score >= 8 else "partiel" if score >= 4 else "incorrect"


class Core:
    def __init__(self, db_path: str, llm: Callable[..., str], max_chars: int = 60000):
        self.llm, self.max_chars = llm, max_chars
        self.db = sqlite3.connect(db_path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS documents(id INTEGER PRIMARY KEY, title TEXT, text TEXT, subject TEXT DEFAULT 'Général', created TEXT);
        CREATE TABLE IF NOT EXISTS exercises(id INTEGER PRIMARY KEY, doc_id INTEGER, question TEXT,
            hint TEXT, solution TEXT, level TEXT, created TEXT);
        CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY, doc_id INTEGER, kind TEXT DEFAULT 'qcm',
            score INTEGER, total INTEGER, created TEXT);
        """)

    # --- documents
    def add_document(self, title: str, text: str, subject: str = "Général") -> dict:
        subject = (subject or "").strip()[:40] or "Général"
        cur = self.db.execute("INSERT INTO documents(title,text,subject,created) VALUES(?,?,?,?)",
                              (title, text[: self.max_chars], subject, datetime.now().isoformat()))
        self.db.commit()
        return {"id": cur.lastrowid, "title": title, "subject": subject}

    def list_documents(self) -> List[dict]:
        return [dict(r) for r in self.db.execute(
            "SELECT d.id,d.title,d.subject,d.created,"
            "(SELECT COUNT(*) FROM exercises e WHERE e.doc_id=d.id) AS exercises FROM documents d ORDER BY d.id DESC")]

    def _doc(self, doc_id: int):
        row = self.db.execute("SELECT * FROM documents WHERE id=?", (doc_id,)).fetchone()
        if not row:
            raise AppError(404, "Document introuvable")
        return row

    # --- IA : résumé, questions, QCM
    def summary(self, doc_id: int) -> str:
        d = self._doc(doc_id)
        return self.llm(SYS, f"Résume ce cours : idées clés, définitions, formules.\n\n{d['text']}")

    def sheet(self, doc_id: int) -> str:
        d = self._doc(doc_id)
        return self.llm(SYS, "Crée une fiche de révision concise : définitions, formules ou règles clés, "
                             f"exemples courts, pièges à éviter.\n\n{d['text']}")

    def ask(self, doc_id: int, question: str, level: str) -> str:
        if not question.strip():
            raise AppError(400, "Question vide")
        d = self._doc(doc_id)
        return self.llm(SYS, f"Niveau de l'étudiant : {norm_level(level)}.\nCours :\n{d['text']}\n\nQuestion : {question}")

    def quiz(self, doc_id: int, n: int = 5) -> List[dict]:
        d = self._doc(doc_id)
        n = max(1, min(int(n), 10))
        fmt = '[{"question":"...","options":["A","B","C","D"],"answer":0,"explanation":"..."}]'
        data = parse_json(self.llm(JSON_SYS, f"Génère {n} QCM sur ce cours au format : {fmt}\n"
                                             f"(answer = index de la bonne option)\n\n{d['text']}", 3000))
        items = [q for q in data if isinstance(q, dict) and q.get("question")
                 and isinstance(q.get("options"), list) and len(q["options"]) >= 2
                 and isinstance(q.get("answer"), int) and 0 <= q["answer"] < len(q["options"])] \
            if isinstance(data, list) else []
        if not items:
            raise AppError(502, "Réponse IA invalide, réessayez")
        return [{**q, "explanation": q.get("explanation", "")} for q in items[:n]]

    # --- exercices corrigés
    def generate_exercises(self, doc_id: int, n: int = 3, level: str = "intermédiaire") -> List[dict]:
        d = self._doc(doc_id)
        n, level = max(1, min(int(n), 8)), norm_level(level)
        fmt = '[{"question":"énoncé complet","hint":"indice court","solution":"corrigé détaillé étape par étape"}]'
        data = parse_json(self.llm(JSON_SYS, f"Génère {n} exercices de niveau {level} sur ce cours, "
                                             f"avec corrigé détaillé, au format : {fmt}\n\n{d['text']}", 3500))
        items = [e for e in data if isinstance(e, dict) and e.get("question") and e.get("solution")] \
            if isinstance(data, list) else []
        if not items:
            raise AppError(502, "Réponse IA invalide, réessayez")
        out = []
        for e in items[:n]:
            cur = self.db.execute(
                "INSERT INTO exercises(doc_id,question,hint,solution,level,created) VALUES(?,?,?,?,?,?)",
                (doc_id, e["question"], e.get("hint", ""), e["solution"], level, datetime.now().isoformat()))
            out.append({"id": cur.lastrowid, "question": e["question"], "hint": e.get("hint", "")})
        self.db.commit()
        return out  # le corrigé n'est jamais envoyé avant la correction

    def _exercise(self, ex_id: int):
        row = self.db.execute("SELECT * FROM exercises WHERE id=?", (ex_id,)).fetchone()
        if not row:
            raise AppError(404, "Exercice introuvable")
        return row

    def solution(self, ex_id: int) -> str:
        return self._exercise(ex_id)["solution"]

    def correct_exercise(self, ex_id: int, answer: str) -> dict:
        answer = (answer or "").strip()[:5000]
        if not answer:
            raise AppError(400, "Écrivez votre réponse avant de demander la correction")
        ex = self._exercise(ex_id)
        fmt = '{"score": <entier de 0 à 10>, "feedback": "points justes, erreurs, conseils personnalisés"}'
        data = parse_json(self.llm(
            JSON_SYS + " Tu corriges la copie d'un étudiant avec bienveillance.",
            f"Niveau : {ex['level']}\nÉnoncé : {ex['question']}\nCorrigé de référence : {ex['solution']}\n"
            f"Réponse de l'étudiant : {answer}\n\nNote la réponse sur 10 (une démarche correcte différente "
            f"du corrigé est acceptée). Format : {fmt}", 1200))
        try:
            score = max(0, min(10, int(round(float(data["score"])))))
        except (TypeError, KeyError, ValueError):
            raise AppError(502, "Réponse IA invalide, réessayez")
        self.add_result(ex["doc_id"], score, 10, "exercice")
        return {"score": score, "total": 10, "verdict": verdict_for(score),
                "feedback": str(data.get("feedback", "")), "correction": ex["solution"]}

    # --- planning
    def planning(self, exam_date: str, hours_per_day: float = 2, doc_ids: Optional[List[int]] = None) -> list:
        try:
            day = datetime.strptime(exam_date, "%Y-%m-%d").date()
        except ValueError:
            raise AppError(400, "Date invalide : utilisez AAAA-MM-JJ")
        if day < datetime.now().date():
            raise AppError(400, "La date d'examen est déjà passée")
        if not 0.5 <= hours_per_day <= 12:
            raise AppError(400, "Heures par jour : entre 0,5 et 12")
        rows = [r for r in self.db.execute("SELECT id,title,text FROM documents")
                if not doc_ids or r["id"] in doc_ids]
        if not rows:
            raise AppError(400, "Importez d'abord un cours")
        outline = "\n".join(f"- {r['title']}: {r['text'][:600]}" for r in rows)
        data = parse_json(self.llm(
            "Tu es un coach d'organisation. Réponds uniquement en JSON valide.",
            f"Aujourd'hui : {datetime.now().date()}. Examen : {exam_date}. {hours_per_day} h/jour.\n"
            f"Supports :\n{outline}\n\nPlanning de révision (avec révisions espacées) au format "
            '[{"date":"AAAA-MM-JJ","tasks":["..."]}]', 3000))
        plan = [p for p in data if isinstance(p, dict) and p.get("date") and isinstance(p.get("tasks"), list)] \
            if isinstance(data, list) else []
        if not plan:
            raise AppError(502, "Réponse IA invalide, réessayez")
        return plan

    # --- suivi
    def add_result(self, doc_id: int, score: int, total: int, kind: str = "qcm") -> None:
        if kind not in ("qcm", "exercice") or total <= 0 or not 0 <= score <= total:
            raise AppError(400, "Résultat invalide")
        self._doc(doc_id)
        self.db.execute("INSERT INTO results(doc_id,kind,score,total,created) VALUES(?,?,?,?,?)",
                        (doc_id, kind, score, total, datetime.now().isoformat()))
        self.db.commit()

    def progress(self) -> dict:
        rows = self.db.execute("""SELECT r.kind,r.score,r.total,r.created,d.title,d.subject FROM results r
                                  JOIN documents d ON d.id=r.doc_id ORDER BY r.id DESC""").fetchall()
        pct = lambda rs: round(100 * sum(r["score"] for r in rs) / sum(r["total"] for r in rs)) if rs else 0
        return {"average_percent": pct(rows), "tests_count": len(rows),
                "by_kind": {k: pct([r for r in rows if r["kind"] == k]) for k in ("qcm", "exercice")},
                "by_subject": {s: pct([r for r in rows if r["subject"] == s]) for s in sorted({r["subject"] for r in rows})},
                "history": [dict(r) for r in rows[:20]]}
