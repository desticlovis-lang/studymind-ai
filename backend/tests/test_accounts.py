import os, sys, unittest
os.environ["PBKDF2_ITERATIONS"] = "1000"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from accounts import Accounts, FREE_DAILY_LIMIT, check_pw, hash_pw
from core import AppError, Core


class AccountsTest(unittest.TestCase):
    def setUp(self):
        self.acc = Accounts(":memory:")
        self.r = self.acc.register("Sara", " Sara@Mail.com ", "motdepasse1")

    def code(self, fn, *a):
        with self.assertRaises(AppError) as c:
            fn(*a)
        return c.exception.status

    def test_hash(self):
        h = hash_pw("secret12")
        self.assertTrue(check_pw("secret12", h))
        self.assertFalse(check_pw("autre", h))
        self.assertNotEqual(h, hash_pw("secret12"))  # sel aléatoire

    def test_register_validation(self):
        self.assertEqual(self.code(self.acc.register, "", "a@b.co", "motdepasse1"), 400)
        self.assertEqual(self.code(self.acc.register, "A", "pas-un-mail", "motdepasse1"), 400)
        self.assertEqual(self.code(self.acc.register, "A", "a@b.co", "court"), 400)
        self.assertEqual(self.code(self.acc.register, "Sara", "sara@mail.com", "motdepasse1"), 409)

    def test_login_and_token(self):
        self.assertEqual(self.r["user"]["email"], "sara@mail.com")
        self.assertEqual(self.r["user"]["plan"], "free")
        r = self.acc.login("SARA@mail.com", "motdepasse1")
        self.assertEqual(self.acc.user_for_token(r["token"])["name"], "Sara")
        self.assertEqual(self.code(self.acc.login, "sara@mail.com", "faux"), 401)
        self.assertEqual(self.code(self.acc.login, "inconnu@mail.com", "motdepasse1"), 401)
        self.acc.logout(r["token"])
        self.assertEqual(self.code(self.acc.user_for_token, r["token"]), 401)

    def test_update_and_password(self):
        uid = self.r["user"]["id"]
        self.acc.update_name(uid, " Sara B ")
        self.assertEqual(self.acc.user_for_token(self.r["token"])["name"], "Sara B")
        self.assertEqual(self.code(self.acc.change_password, uid, "faux", "nouveaumdp1"), 400)
        self.assertEqual(self.code(self.acc.change_password, uid, "motdepasse1", "court"), 400)
        self.acc.change_password(uid, "motdepasse1", "nouveaumdp1")
        self.acc.login("sara@mail.com", "nouveaumdp1")

    def test_quota_and_pro(self):
        u = self.r["user"]
        self.assertEqual(self.acc.quota_left(u), FREE_DAILY_LIMIT)
        for _ in range(FREE_DAILY_LIMIT):
            self.acc.check_quota(u); self.acc.record_use(u["id"])
        self.assertEqual(self.code(self.acc.check_quota, u), 402)
        self.assertEqual(self.acc.upgrade(u["id"], "orange_money")["plan"], "pro")
        pro = self.acc.user_for_token(self.r["token"])
        self.assertIsNone(self.acc.quota_left(pro))
        self.acc.check_quota(pro)

    def test_upgrade_validation(self):
        uid = self.r["user"]["id"]
        self.assertEqual(self.code(self.acc.upgrade, uid, "bitcoin"), 400)
        self.assertEqual(self.code(self.acc.upgrade, uid, "card", "live"), 501)
        self.assertEqual(self.acc.user_for_token(self.r["token"])["plan"], "free")


class FeaturesTest(unittest.TestCase):
    def test_subjects_and_sheet(self):
        core = Core(":memory:", lambda *a, **k: "FICHE")
        a = core.add_document("a.txt", "x", " Maths ")["id"]
        b = core.add_document("b.txt", "y", "")["id"]
        subj = {d["id"]: d["subject"] for d in core.list_documents()}
        self.assertEqual((subj[a], subj[b]), ("Maths", "Général"))
        self.assertEqual(core.sheet(a), "FICHE")
        core.add_result(a, 4, 5); core.add_result(b, 1, 5)
        self.assertEqual(core.progress()["by_subject"], {"Maths": 80, "Général": 20})


if __name__ == "__main__":
    unittest.main()
