const BASE = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";
let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };

async function j(path: string, opts: RequestInit = {}) {
  const headers: Record<string, string> = { ...(opts.headers as any) };
  if (token) headers.Authorization = `Bearer ${token}`;
  let r: Response;
  try { r = await fetch(BASE + path, { ...opts, headers }); }
  catch { throw new Error("Serveur injoignable. Vérifiez EXPO_PUBLIC_API_URL et le Wi-Fi."); }
  if (!r.ok) {
    let msg = `Erreur ${r.status}`;
    try { const d = await r.json(); if (typeof d.detail === "string") msg = d.detail; } catch {}
    throw new Error(msg);
  }
  return r.json();
}
const send = (method: string, p: string, body: object = {}) =>
  j(p, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const post = (p: string, body: object = {}) => send("POST", p, body);

export type User = { id: number; name: string; email: string; plan: "free" | "pro"; quota_left: number | null };
export type Doc = { id: number; title: string; subject: string; exercises?: number };
export type Qcm = { question: string; options: string[]; answer: number; explanation: string };
export type Exercise = { id: number; question: string; hint: string };
export type Correction = { score: number; total: number; verdict: "correct" | "partiel" | "incorrect"; feedback: string; correction: string };
export type Progress = {
  average_percent: number; tests_count: number; by_kind: { qcm: number; exercice: number }; by_subject: Record<string, number>;
  history: { kind: string; score: number; total: number; created: string; title: string; subject: string }[];
};
export type Method = "card" | "orange_money" | "inwi_money" | "cash";

export const api = {
  register: (name: string, email: string, password: string): Promise<{ token: string; user: User }> => post("/auth/register", { name, email, password }),
  login: (email: string, password: string): Promise<{ token: string; user: User }> => post("/auth/login", { email, password }),
  logout: () => post("/auth/logout"),
  me: (): Promise<User> => j("/me"),
  rename: (name: string) => send("PATCH", "/me", { name }),
  changePassword: (old_password: string, new_password: string) => post("/me/password", { old_password, new_password }),
  subscribe: (method: Method) => post("/subscription", { method }),
  docs: (): Promise<Doc[]> => j("/documents"),
  upload: (uri: string, name: string, type: string, subject: string) => {
    const f = new FormData();
    f.append("file", { uri, name, type } as any);
    f.append("subject", subject);
    return j("/documents", { method: "POST", body: f });
  },
  summary: (id: number): Promise<{ summary: string }> => post(`/documents/${id}/summary`),
  sheet: (id: number): Promise<{ sheet: string }> => post(`/documents/${id}/sheet`),
  ask: (id: number, question: string, level: string): Promise<{ answer: string }> => post(`/documents/${id}/ask`, { question, level }),
  quiz: (id: number, n = 5): Promise<{ questions: Qcm[] }> => post(`/documents/${id}/quiz`, { n }),
  exercises: (id: number, n: number, level: string): Promise<{ exercises: Exercise[] }> => post(`/documents/${id}/exercises`, { n, level }),
  correct: (exId: number, answer: string): Promise<Correction> => post(`/exercises/${exId}/correct`, { answer }),
  solution: (exId: number): Promise<{ solution: string }> => j(`/exercises/${exId}/solution`),
  planning: (exam_date: string, hours_per_day: number): Promise<{ plan: { date: string; tasks: string[] }[] }> => post("/planning", { exam_date, hours_per_day }),
  addResult: (doc_id: number, score: number, total: number, kind: "qcm" | "exercice") => post("/results", { doc_id, score, total, kind }),
  progress: (): Promise<Progress> => j("/progress"),
};
