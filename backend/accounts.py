"""Comptes, sessions, quotas et abonnement Pro."""
import hashlib, hmac, os, re, secrets, sqlite3
from datetime import datetime
from typing import Optional

from core import AppError

ITER = int(os.getenv("PBKDF2_ITERATIONS", "200000"))
FREE_DAILY_LIMIT = 5
PRICE_DH = 5
METHODS = ("card", "orange_money", "inwi_money", "cash")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_pw(pw: str, salt: Optional[bytes] = None) -> str:
    salt = salt or os.urandom(16)
    return salt.hex() + "$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, ITER).hex()


def check_pw(pw: str, stored: str) -> bool:
    salt, h = stored.split("$")
    return hmac.compare_digest(hash_pw(pw, bytes.fromhex(salt)).split("$")[1], h)


class Accounts:
    def __init__(self, path: str):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, pw_hash TEXT,
            plan TEXT DEFAULT 'free', created TEXT);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER, created TEXT);
        CREATE TABLE IF NOT EXISTS usage(user_id INTEGER, day TEXT, count INTEGER DEFAULT 0, PRIMARY KEY(user_id, day));
        CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, user_id INTEGER, method TEXT, amount INTEGER,
            status TEXT, created TEXT);
        """)

    @staticmethod
    def _pub(r) -> dict:
        return {"id": r["id"], "name": r["name"], "email": r["email"], "plan": r["plan"]}

    def _open_session(self, row) -> dict:
        token = secrets.token_urlsafe(32)
        self.db.execute("INSERT INTO sessions(token,user_id,created) VALUES(?,?,?)",
                        (token, row["id"], datetime.now().isoformat()))
        self.db.commit()
        return {"token": token, "user": self._pub(row)}

    def register(self, name: str, email: str, password: str) -> dict:
        name, email = name.strip(), email.strip().lower()
        if not name:
            raise AppError(400, "Nom requis")
        if not EMAIL.match(email):
            raise AppError(400, "Adresse e-mail invalide")
        if len(password) < 8:
            raise AppError(400, "Mot de passe : 8 caractères minimum")
        try:
            cur = self.db.execute("INSERT INTO users(name,email,pw_hash,created) VALUES(?,?,?,?)",
                                  (name, email, hash_pw(password), datetime.now().isoformat()))
        except sqlite3.IntegrityError:
            raise AppError(409, "Un compte existe déjà avec cet e-mail")
        return self._open_session(self.db.execute("SELECT * FROM users WHERE id=?", (cur.lastrowid,)).fetchone())

    def login(self, email: str, password: str) -> dict:
        row = self.db.execute("SELECT * FROM users WHERE email=?", (email.strip().lower(),)).fetchone()
        if not row or not check_pw(password, row["pw_hash"]):
            raise AppError(401, "E-mail ou mot de passe incorrect")
        return self._open_session(row)

    def user_for_token(self, token: str) -> dict:
        row = self.db.execute("SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?",
                              (token,)).fetchone()
        if not row:
            raise AppError(401, "Session expirée, reconnectez-vous")
        return self._pub(row)

    def logout(self, token: str) -> None:
        self.db.execute("DELETE FROM sessions WHERE token=?", (token,))
        self.db.commit()

    def update_name(self, uid: int, name: str) -> None:
        if not name.strip():
            raise AppError(400, "Nom requis")
        self.db.execute("UPDATE users SET name=? WHERE id=?", (name.strip(), uid))
        self.db.commit()

    def change_password(self, uid: int, old: str, new: str) -> None:
        row = self.db.execute("SELECT pw_hash FROM users WHERE id=?", (uid,)).fetchone()
        if not check_pw(old, row["pw_hash"]):
            raise AppError(400, "Mot de passe actuel incorrect")
        if len(new) < 8:
            raise AppError(400, "Mot de passe : 8 caractères minimum")
        self.db.execute("UPDATE users SET pw_hash=? WHERE id=?", (hash_pw(new), uid))
        self.db.commit()

    # --- quota (utilisateurs gratuits) et abonnement
    def _used(self, uid: int) -> int:
        r = self.db.execute("SELECT count FROM usage WHERE user_id=? AND day=?", (uid, str(datetime.now().date()))).fetchone()
        return r["count"] if r else 0

    def quota_left(self, user: dict) -> Optional[int]:
        return None if user["plan"] == "pro" else max(0, FREE_DAILY_LIMIT - self._used(user["id"]))

    def check_quota(self, user: dict) -> None:
        if self.quota_left(user) == 0:
            raise AppError(402, f"Limite de {FREE_DAILY_LIMIT} générations par jour atteinte : passez à la version Pro")

    def record_use(self, uid: int) -> None:
        self.db.execute("INSERT INTO usage(user_id,day,count) VALUES(?,?,1) "
                        "ON CONFLICT(user_id,day) DO UPDATE SET count=count+1", (uid, str(datetime.now().date())))
        self.db.commit()

    def upgrade(self, uid: int, method: str, mode: str = "demo") -> dict:
        if method not in METHODS:
            raise AppError(400, "Moyen de paiement invalide")
        if mode != "demo":
            raise AppError(501, "Le paiement en ligne n'est pas encore configuré")
        cur = self.db.execute("INSERT INTO payments(user_id,method,amount,status,created) VALUES(?,?,?,?,?)",
                              (uid, method, PRICE_DH, "demo", datetime.now().isoformat()))
        self.db.execute("UPDATE users SET plan='pro' WHERE id=?", (uid,))
        self.db.commit()
        return {"payment_id": cur.lastrowid, "plan": "pro", "mode": mode}
