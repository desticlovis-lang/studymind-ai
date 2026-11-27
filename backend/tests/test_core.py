"""Tests de la logique métier (stdlib uniquement) : python -m unittest discover -s tests"""
import io, json, os, sys, unittest
from datetime import date, timedelta

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from pypdf import PdfWriter
from core import AppError, Core, extract_text, parse_json, verdict_for

FUTURE = (date.today() + timedelta(days=30)).isoformat()


class FakeLLM:
    def __init__(self):
        self.reply, self.calls = "ok", []

    def __call__(self, system, prompt, max_tokens=2000):
        self.calls.append(prompt)
        return self.reply


class CoreTest(unittest.TestCase):
    def setUp(self):
        self.llm = FakeLLM()
        self.core = Core(":memory:", self.llm, max_chars=100)
        self.doc = self.core.add_document("cours.txt", "x" * 500)["id"]

    def code(self, fn, *a, **k):
        with self.assertRaises(AppError) as ctx:
            fn(*a, **k)
        return ctx.exception.status

    # documents
    def test_documents_list_and_truncate(self):
        self.assertEqual(self.core.list_documents()[0]["title"], "cours.txt")
        self.assertEqual(len(self.core._doc(self.doc)["text"]), 100)
        self.assertEqual(self.code(self.core.summary, 999), 404)

    def test_extract_text(self):
        self.assertEqual(extract_text("a.txt", "bonjour é".encode()), "bonjour é")
        self.assertEqual(self.code(extract_text, "a.txt", b"   "), 400)
        buf = io.BytesIO(); w = PdfWriter(); w.add_blank_page(100, 100); w.write(buf)
        self.assertEqual(self.code(extract_text, "vide.pdf", buf.getvalue()), 400)
        self.assertEqual(self.code(extract_text, "cassé.pdf", b"pas un pdf"), 400)

    def test_parse_json(self):
        self.assertEqual(parse_json('```json\n[1,2]\n```'), [1, 2])
        self.assertEqual(parse_json('Voici : {"a": 1} merci'), {"a": 1})
        self.assertEqual(self.code(parse_json, "pas du json"), 502)

    # QCM
    def test_quiz_filters_invalid_items(self):
        good = {"question": "Q?", "options": ["a", "b"], "answer": 1}
        bad = [{"question": "Q", "options": ["a", "b"], "answer": 5}, {"question": "", "options": [], "answer": 0}]
        self.llm.reply = json.dumps([good] + bad)
        qs = self.core.quiz(self.doc, 5)
        self.assertEqual(len(qs), 1)
        self.assertEqual(qs[0]["explanation"], "")
        self.llm.reply = json.dumps(bad)
        self.assertEqual(self.code(self.core.quiz, self.doc), 502)

    # exercices
    def gen(self):
        self.llm.reply = json.dumps([{"question": "Calcule 2+2", "hint": "addition", "solution": "4"},
                                     {"question": "", "solution": "x"}])
        return self.core.generate_exercises(self.doc, 3, "avancé")

    def test_generate_exercises_hides_solution(self):
        ex = self.gen()
        self.assertEqual(len(ex), 1)
        self.assertNotIn("solution", ex[0])
        self.assertEqual(self.core.solution(ex[0]["id"]), "4")
        self.assertEqual(self.code(self.core.solution, 999), 404)

    def test_correct_exercise(self):
        ex_id = self.gen()[0]["id"]
        self.llm.reply = json.dumps({"score": 9, "feedback": "Bravo"})
        r = self.core.correct_exercise(ex_id, "  4  ")
        self.assertEqual((r["score"], r["verdict"], r["correction"]), (9, "correct", "4"))
        self.assertIn("Réponse de l'étudiant : 4", self.llm.calls[-1])
        self.assertEqual(self.core.progress()["by_kind"]["exercice"], 90)

    def test_correct_exercise_clamps_and_validates(self):
        ex_id = self.gen()[0]["id"]
        self.llm.reply = json.dumps({"score": 15, "feedback": ""})
        self.assertEqual(self.core.correct_exercise(ex_id, "a")["score"], 10)
        self.llm.reply = json.dumps({"score": -3, "feedback": ""})
        self.assertEqual(self.core.correct_exercise(ex_id, "a")["verdict"], "incorrect")
        self.llm.reply = json.dumps({"feedback": "pas de note"})
        self.assertEqual(self.code(self.core.correct_exercise, ex_id, "a"), 502)
        self.assertEqual(self.code(self.core.correct_exercise, ex_id, "   "), 400)
        self.assertEqual(self.code(self.core.correct_exercise, 999, "a"), 404)

    def test_verdict_thresholds(self):
        self.assertEqual([verdict_for(s) for s in (0, 3, 4, 7, 8, 10)],
                         ["incorrect", "incorrect", "partiel", "partiel", "correct", "correct"])

    # suivi
    def test_progress(self):
        self.assertEqual(self.core.progress()["average_percent"], 0)
        self.core.add_result(self.doc, 3, 5, "qcm")
        self.core.add_result(self.doc, 7, 10, "exercice")
        p = self.core.progress()
        self.assertEqual((p["average_percent"], p["tests_count"]), (67, 2))
        self.assertEqual(p["by_kind"], {"qcm": 60, "exercice": 70})
        self.assertEqual(p["history"][0]["kind"], "exercice")

    def test_add_result_validation(self):
        for args in [(self.doc, 6, 5, "qcm"), (self.doc, -1, 5, "qcm"), (self.doc, 1, 0, "qcm"), (self.doc, 1, 5, "x")]:
            self.assertEqual(self.code(self.core.add_result, *args), 400)
        self.assertEqual(self.code(self.core.add_result, 999, 1, 5, "qcm"), 404)

    # planning & questions
    def test_planning(self):
        self.assertEqual(self.code(self.core.planning, "demain"), 400)
        self.assertEqual(self.code(self.core.planning, "2000-01-01"), 400)
        self.assertEqual(self.code(self.core.planning, FUTURE, 20), 400)
        self.llm.reply = json.dumps([{"date": FUTURE, "tasks": ["Réviser"]}])
        self.assertEqual(self.core.planning(FUTURE, 2)[0]["tasks"], ["Réviser"])
        self.assertEqual(self.code(Core(":memory:", self.llm).planning, FUTURE), 400)  # aucun cours

    def test_ask_level_normalised(self):
        self.core.ask(self.doc, "Pourquoi ?", "expert")
        self.assertIn("Niveau de l'étudiant : intermédiaire", self.llm.calls[-1])
        self.assertEqual(self.code(self.core.ask, self.doc, "  ", "débutant"), 400)


if __name__ == "__main__":
    unittest.main()
