"use client";

import { AppShell } from "@/src/components/AppShell";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { useAuth } from "@/src/contexts/AuthContext";
import { db } from "@/src/lib/firebase";
import { collection, doc, getDoc, onSnapshot, orderBy, query } from "firebase/firestore";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Task       = { id: string; completed: boolean };
type BudgetItem = { id: string; amount: number; paid: boolean };
type Note       = { id: string };
type FileItem   = { id: string; size: number };
type Wedding = { partnerName?: string; weddingDate?: string; inviteCode?: string; totalBudget?: number };

function QuickCard({ href, icon, label, value, sub, accent }: { href: string; icon: string; label: string; value: string; sub: string; accent?: string }) {
  return (
    <Link href={href} style={{ textDecoration: "none", display: "block" }}>
      <div style={{
        background: "white", borderRadius: 22, padding: "20px 20px 18px",
        border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)",
        cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s",
      }}
        onMouseOver={(e) => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--shadow-md)"; }}
        onMouseOut={(e) => { (e.currentTarget as HTMLDivElement).style.transform = "none"; (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--shadow-sm)"; }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, gap: 10 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: "var(--petal)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>{icon}</div>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: accent || "var(--pink-500)", textAlign: "right" }}>{label}</span>
        </div>
        <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 30, color: "var(--text-primary)", lineHeight: 1, marginBottom: 4 }}>{value}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{sub}</div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [weddingId, setWeddingId] = useState("");
  const [wedding, setWedding]     = useState<Wedding | null>(null);
  const [tasks, setTasks]         = useState<Task[]>([]);
  const [budget, setBudget]       = useState<BudgetItem[]>([]);
  const [notes, setNotes]         = useState<Note[]>([]);
  const [files, setFiles]         = useState<FileItem[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");


  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const uSnap = await getDoc(doc(db, "users", user.uid));
        if (!uSnap.exists()) return;
        const wid = uSnap.data().weddingId;
        if (!wid) return;
        setWeddingId(wid);
        const wSnap = await getDoc(doc(db, "weddings", wid));
        if (wSnap.exists()) setWedding(wSnap.data() as Wedding);
      } catch { setError("Failed to load dashboard."); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  useEffect(() => { if (!weddingId) return; return onSnapshot(query(collection(db,"weddings",weddingId,"tasks"), orderBy("createdAt","desc")), (s) => setTasks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task,"id">) })))); }, [weddingId]);
  useEffect(() => { if (!weddingId) return; return onSnapshot(query(collection(db,"weddings",weddingId,"budgetItems"), orderBy("createdAt","desc")), (s) => setBudget(s.docs.map((d) => ({ id: d.id, amount: Number(d.data().amount||0), paid: Boolean(d.data().paid) })))); }, [weddingId]);
  useEffect(() => { if (!weddingId) return; return onSnapshot(query(collection(db,"weddings",weddingId,"notes"), orderBy("createdAt","desc")), (s) => setNotes(s.docs.map((d) => ({ id: d.id })))); }, [weddingId]);
  useEffect(() => { if (!weddingId) return; return onSnapshot(query(collection(db,"weddings",weddingId,"files"), orderBy("createdAt","desc")), (s) => setFiles(s.docs.map((d) => ({ id: d.id, size: Number(d.data().size||0) })))); }, [weddingId]);

  const done      = tasks.filter((t) => t.completed).length;
  const pct       = tasks.length ? Math.round((done/tasks.length)*100) : 0;
  const paid      = budget.filter((i) => i.paid).reduce((s,i) => s + i.amount, 0);
  const total     = Number(wedding?.totalBudget || 0);
  const bPct      = total > 0 ? Math.min(Math.round((paid/total)*100), 100) : 0;
  const isOver    = total > 0 && paid > total;
  const fmt       = (v: number) => `RM${v.toLocaleString("en-MY",{maximumFractionDigits:0})}`;

  const daysUntil = useMemo(() => {
    if (!wedding?.weddingDate) return null;
    const today = new Date(); const date = new Date(wedding.weddingDate);
    today.setHours(0,0,0,0); date.setHours(0,0,0,0);
    return Math.ceil((date.getTime() - today.getTime()) / 86400000);
  }, [wedding?.weddingDate]);

  return (
    <ProtectedRoute>
      <AppShell>
        {loading && <div style={{ textAlign: "center", padding: 80 }}><div style={{ fontSize: 40 }} className="heartbeat">💍</div></div>}
        {error && <div style={{ padding: "12px 16px", borderRadius: 14, background: "#fff0f0", border: "1px solid #ffd0d0", color: "#c0392b", fontSize: 14 }}>{error}</div>}

        {!loading && !error && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20, paddingBottom: "24px" }}>
            <div style={{
              borderRadius: 28, overflow: "hidden",
              background: "linear-gradient(145deg, #ffd6ea 0%, #ffb3d4 40%, #f96ab5 100%)",
              padding: "28px 26px 24px", position: "relative",
            }}>
              <div style={{ position: "absolute", top: -40, right: -40, width: 180, height: 180, borderRadius: "50%", background: "rgba(255,255,255,0.15)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: -30, right: 20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,0.10)", pointerEvents: "none" }} />

              <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.85)", margin: "0 0 6px" }}>We're tying the knot! 🌸</p>
              <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: "clamp(26px, 6vw, 38px)", color: "white", margin: "0 0 16px", lineHeight: 1.2, textShadow: "0 2px 8px rgba(180,0,90,0.2)" }}>
                {wedding?.partnerName || "Your Wedding"}
              </h1>

              {daysUntil !== null && daysUntil > 0 ? (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {[
                    { label: "WEEKS", value: Math.floor(daysUntil/7) },
                    { label: "DAYS",  value: daysUntil % 7 },
                  ].map((u) => (
                    <div key={u.label} style={{ background: "rgba(255,255,255,0.25)", borderRadius: 12, padding: "8px 16px", backdropFilter: "blur(8px)" }}>
                      <span style={{ fontSize: 20, fontWeight: 800, color: "white", fontFamily: "'DM Serif Display',serif" }}>{u.value}</span>
                      <span style={{ fontSize: 10, color: "rgba(255,255,255,0.85)", marginLeft: 5, fontWeight: 700, letterSpacing: "0.1em" }}>{u.label}</span>
                    </div>
                  ))}
                </div>
              ) : daysUntil === 0 ? (
                <div style={{ background: "rgba(255,255,255,0.3)", display: "inline-block", borderRadius: 12, padding: "10px 18px" }}>
                  <span style={{ fontSize: 18, fontWeight: 700, color: "white" }}>🎊 Today's the day!</span>
                </div>
              ) : (
                <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 14, margin: 0 }}>📅 {wedding?.weddingDate || "Set your date in settings"}</p>
              )}
            </div>

            <div>
              <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, margin: "0 0 14px", color: "var(--text-primary)" }}>Continue Planning</h2>
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
                <Link href="/budget" style={{ textDecoration: "none" }}>
                  <div style={{ background: "white", borderRadius: 22, padding: "20px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
                    onMouseOver={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "var(--shadow-md)"; }}
                    onMouseOut={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "none"; el.style.boxShadow = "var(--shadow-sm)"; }}>
                    <div style={{ fontSize: 28, marginBottom: 10 }}>💰</div>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 4px" }}>Budget</p>
                    <p style={{ fontFamily: "'DM Serif Display',serif", fontSize: 20, margin: "0 0 8px", color: "var(--text-primary)" }}>{total > 0 ? fmt(total) : "Not set"}</p>
                    {total > 0 && (
                      <div style={{ height: 4, borderRadius: 99, background: "var(--pink-100)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${bPct}%`, background: isOver ? "#e74c3c" : "var(--pink-500)", borderRadius: 99 }} />
                      </div>
                    )}
                    {total > 0 && <p style={{ fontSize: 11, color: "var(--text-muted)", margin: "4px 0 0" }}>Spent {fmt(paid)}</p>}
                  </div>
                </Link>

                <Link href="/checklist" style={{ textDecoration: "none" }}>
                  <div style={{ background: "white", borderRadius: 22, padding: "20px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
                    onMouseOver={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "var(--shadow-md)"; }}
                    onMouseOut={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "none"; el.style.boxShadow = "var(--shadow-sm)"; }}>
                    <div style={{ fontSize: 28, marginBottom: 10 }}>✅</div>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 4px" }}>To-do Lists</p>
                    <p style={{ fontFamily: "'DM Serif Display',serif", fontSize: 20, margin: "0 0 8px", color: "var(--text-primary)" }}>{done}/{tasks.length}</p>
                    {tasks.length > 0 && (
                      <div style={{ height: 4, borderRadius: 99, background: "var(--pink-100)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: "var(--pink-500)", borderRadius: 99 }} />
                      </div>
                    )}
                    {tasks.length > 0 && <p style={{ fontSize: 11, color: "var(--text-muted)", margin: "4px 0 0" }}>{pct}% done</p>}
                  </div>
                </Link>

                <QuickCard href="/notes" icon="✏️" label="Notes" value={String(notes.length)} sub={`note${notes.length !== 1 ? "s" : ""} saved`} />
                <QuickCard href="/files" icon="📁" label="Files" value={String(files.length)} sub={`file${files.length !== 1 ? "s" : ""} stored`} />
              </div>
            </div>

          </div>
        )}
      </AppShell>
    </ProtectedRoute>
  );
}
