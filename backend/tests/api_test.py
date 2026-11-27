"""Tests des routes HTTP (pip install -r requirements-dev.txt puis : pytest)"""
import json, os, sys, tempfile

os.environ["DATA_DIR"] = tempfile.mkdtemp()
os.environ["PBKDF2_ITERATIONS"] = "1000"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fastapi.testclient import TestClient
import main

client = TestClient(main.app)


def signup(email):
    r = client.post("/auth/register", json={"name": "Test", "email": email, "password": "motdepasse1"}).json()
    return {"Authorization": "Bearer " + r["token"]}


def test_auth_required_and_isolation():
    assert client.get("/documents").status_code == 401
    a, b = signup("a@x.ma"), signup("b@x.ma")
    client.post("/documents", files={"file": ("c.txt", b"cours", "text/plain")}, data={"subject": "Maths"}, headers=a)
    assert len(client.get("/documents", headers=a).json()) == 1
    assert client.get("/documents", headers=b).json() == []


def test_exercise_flow_and_quota():
    h = signup("c@x.ma")
    doc = client.post("/documents", files={"file": ("c.txt", b"cours", "text/plain")}, headers=h).json()["id"]
    main.llm = lambda *a, **k: json.dumps([{"question": "Q", "hint": "h", "solution": "S"}])
    ex = client.post(f"/documents/{doc}/exercises", json={"n": 1}, headers=h).json()["exercises"][0]
    assert "solution" not in ex
    main.llm = lambda *a, **k: json.dumps({"score": 8, "feedback": "ok"})
    res = client.post(f"/exercises/{ex['id']}/correct", json={"answer": "x"}, headers=h).json()
    assert res["verdict"] == "correct"
    main.llm = lambda *a, **k: json.dumps([{"question": "Q", "hint": "", "solution": "S"}])
    codes = [client.post(f"/documents/{doc}/exercises", json={"n": 1}, headers=h).status_code for _ in range(6)]
    assert codes[-1] == 402
    assert client.post("/subscription", json={"method": "cash"}, headers=h).json()["plan"] == "pro"
    assert client.post(f"/documents/{doc}/exercises", json={"n": 1}, headers=h).status_code == 200
