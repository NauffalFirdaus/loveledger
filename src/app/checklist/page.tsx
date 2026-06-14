"use client";

import { AppShell } from "@/src/components/AppShell";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { useAuth } from "@/src/contexts/AuthContext";
import { db } from "@/src/lib/firebase";
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

type Task = { id: string; title: string; category: string; dueDate: string; priority: "Low" | "Medium" | "High"; completed: boolean; };
type Filter = "All" | "Ongoing" | "Completed";

const PRIORITY_COLOR: Record<string, { bg: string; color: string }> = {
  High:   { bg: "#fff0f0", color: "#e74c3c" },
  Medium: { bg: "#fff8ee", color: "#e67e22" },
  Low:    { bg: "var(--petal)", color: "var(--pink-600)" },
};

const inp: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  padding: "12px 14px",
  borderRadius: 14,
  border: "1.5px solid var(--border)",
  background: "var(--bg-soft)",
  fontSize: 14,
  outline: "none",
  color: "var(--text-primary)",
  fontFamily: "inherit",
};
const lbl: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 5, letterSpacing: "0.04em" };

export default function ChecklistPage() {
  const { user } = useAuth();
  const [weddingId, setWeddingId] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Medium");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (!snap.exists()) { setError("User profile not found."); return; }
        const wid = snap.data().weddingId;
        if (!wid) { setError("No wedding workspace found."); return; }
        setWeddingId(wid);
      } catch { setError("Failed to load workspace."); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!weddingId) return;
    return onSnapshot(query(collection(db, "weddings", weddingId, "tasks"), orderBy("createdAt", "desc")),
      (snap) => setTasks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, "id">) }))),
      () => setError("Failed to load tasks.")
    );
  }, [weddingId]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weddingId || !title.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "weddings", weddingId, "tasks"), { title: title.trim(), category, dueDate, priority, completed: false, createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      setTitle(""); setCategory("General"); setDueDate(""); setPriority("Medium");
      setSheetOpen(false);
    } catch { setError("Failed to add task."); }
    finally { setSaving(false); }
  };

  const toggleTask = async (task: Task) => {
    if (!weddingId) return;
    try { await updateDoc(doc(db, "weddings", weddingId, "tasks", task.id), { completed: !task.completed, updatedAt: serverTimestamp() }); }
    catch { setError("Failed to update task."); }
  };

  const deleteTask = async (id: string) => {
    if (!weddingId) return;
    try { await deleteDoc(doc(db, "weddings", weddingId, "tasks", id)); }
    catch { setError("Failed to delete task."); }
  };

  const done = tasks.filter((t) => t.completed).length;
  const pct  = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const visible = tasks.filter((t) =>
    filter === "All" ? true : filter === "Completed" ? t.completed : !t.completed
  );

  return (
    <ProtectedRoute>
      <AppShell>
        {/* ── Page header ─────────────────────────── */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--pink-500)", marginBottom: 4 }}>✓ Shared checklist</div>
          <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: "clamp(24px, 5vw, 32px)", margin: "0 0 6px", color: "var(--text-primary)" }}>To-do List</h1>

          {tasks.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
              <div style={{ flex: 1, height: 6, borderRadius: 99, background: "var(--pink-100)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, #ec2e93, #ff9bc8)", borderRadius: 99, transition: "width 0.4s ease" }} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--pink-600)", whiteSpace: "nowrap" }}>{done}/{tasks.length}</span>
            </div>
          )}
        </div>

        {loading && <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 36 }} className="heartbeat">💍</div></div>}
        {error && <div style={{ padding: "12px 16px", borderRadius: 14, background: "#fff0f0", border: "1px solid #ffd0d0", color: "#c0392b", fontSize: 14, marginBottom: 16 }}>{error}</div>}

        {!loading && !error && (
          <>
            {/* ── Filter tabs ──────────────────────── */}
           <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
              {(["All", "Completed", "Ongoing"] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 99,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: 13,
                    fontWeight: filter === f ? 700 : 400,
                    background:
                      filter === f
                        ? "linear-gradient(135deg, #ec2e93, #ff6fa8)"
                        : "white",
                    color: filter === f ? "white" : "var(--text-muted)",
                    boxShadow:
                      filter === f
                        ? "0 4px 12px rgba(236,46,147,0.3)"
                        : "0 1px 4px rgba(0,0,0,0.06)",
                    border: filter === f ? "none" : "1px solid var(--border)",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* ── Task list ────────────────────────── */}
            {visible.length === 0 && (
              <div style={{ padding: "50px 20px", textAlign: "center", borderRadius: 20, border: "2px dashed var(--border)", color: "var(--text-muted)", fontSize: 14, background: "white" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>📋</div>
                {filter === "All" ? "No tasks yet. Tap + to add your first task!" : `No ${filter.toLowerCase()} tasks.`}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: 140 }}>
              {visible.map((task) => {
                const pc = PRIORITY_COLOR[task.priority] || PRIORITY_COLOR.Low;
                return (
                  <div key={task.id} style={{
                    display: "flex", alignItems: "flex-start", gap: 14,
                    padding: "16px 18px", borderRadius: 18,
                    background: task.completed ? "var(--petal)" : "white",
                    border: `1px solid ${task.completed ? "var(--pink-200)" : "var(--border)"}`,
                    boxShadow: "var(--shadow-sm)",
                  }}>
                    <button onClick={() => toggleTask(task)} style={{
                      width: 24, height: 24, borderRadius: 8, border: `2px solid ${task.completed ? "var(--pink-400)" : "var(--border)"}`,
                      background: task.completed ? "var(--pink-400)" : "white",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", flexShrink: 0, marginTop: 1, color: "white", fontSize: 12,
                      transition: "all 0.15s",
                    }}>
                      {task.completed && "✓"}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 500, color: task.completed ? "var(--text-muted)" : "var(--text-primary)", textDecoration: task.completed ? "line-through" : "none", overflowWrap: "anywhere" }}>
                        {task.title}
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        <span style={{ padding: "2px 9px", borderRadius: 99, background: "var(--pink-50)", color: "var(--pink-700)", fontSize: 11, fontWeight: 500 }}>{task.category}</span>
                        <span style={{ padding: "2px 9px", borderRadius: 99, background: pc.bg, color: pc.color, fontSize: 11, fontWeight: 600 }}>{task.priority}</span>
                        {task.dueDate && <span style={{ padding: "2px 9px", borderRadius: 99, background: "#f0f4ff", color: "#4a6cf7", fontSize: 11 }}>📅 {task.dueDate}</span>}
                      </div>
                    </div>
                    <button onClick={() => deleteTask(task.id)} style={{ padding: "4px 8px", borderRadius: 8, border: "none", background: "transparent", color: "var(--text-muted)", cursor: "pointer", fontSize: 14, opacity: 0.5, flexShrink: 0 }}>✕</button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── Floating add button ──────────────────── */}
          {!loading && !error && (
            <button
              onClick={() => setSheetOpen(true)}
              style={{
                position: "fixed",
                right: 20,
                bottom: "calc(92px + env(safe-area-inset-bottom))",
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #ec2e93, #ff6fa8)",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                color: "white",
                boxShadow: "0 6px 24px rgba(236,46,147,0.45)",
                zIndex: 999,
                transition: "transform 0.15s",
              }}
              onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
              onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              +
            </button>
          )}

        {/* ── Bottom sheet / modal ─────────────────── */}
          {sheetOpen && (
            <div
              className="taskModalOverlay"
              onClick={() => setSheetOpen(false)}
            >
              <div
                className="taskModalSheet"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Drag handle */}
                <div
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: 99,
                    background: "var(--pink-200)",
                    margin: "12px auto 20px",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 20,
                    gap: 12,
                  }}
                >
                  <h2
                    style={{
                      fontFamily: "'DM Serif Display', Georgia, serif",
                      fontSize: 22,
                      margin: 0,
                      color: "var(--text-primary)",
                    }}
                  >
                    Add task
                  </h2>

                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      border: "none",
                      background: "var(--bg-soft)",
                      cursor: "pointer",
                      fontSize: 16,
                      color: "var(--text-muted)",
                      flexShrink: 0,
                    }}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={addTask}>
                  <div style={{ marginBottom: 14 }}>
                    <label style={lbl}>Task title</label>
                    <input
                      style={inp}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Book photographer"
                      required
                      autoFocus
                      onFocus={(e) => {
                        e.target.style.borderColor = "var(--pink-400)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "var(--border)";
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <label style={lbl}>Category</label>
                    <select
                      style={inp}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {[
                        "General",
                        "Venue",
                        "Catering",
                        "Attire",
                        "Photography",
                        "Legal",
                        "Invitation",
                      ].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ marginBottom: 14 }}>
                    <label style={lbl}>
                      Due date{" "}
                      <span style={{ fontWeight: 400, opacity: 0.6 }}>
                        (optional)
                      </span>
                    </label>
                    <input
                      style={inp}
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div style={{ marginBottom: 22 }}>
                    <label style={lbl}>Priority</label>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                        gap: 8,
                      }}
                    >
                      {(["Low", "Medium", "High"] as const).map((p) => {
                        const pc = PRIORITY_COLOR[p];

                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPriority(p)}
                            style={{
                              minWidth: 0,
                              padding: "10px 4px",
                              borderRadius: 12,
                              fontFamily: "inherit",
                              border: `2px solid ${
                                priority === p ? pc.color : "var(--border)"
                              }`,
                              background: priority === p ? pc.bg : "white",
                              color: priority === p ? pc.color : "var(--text-muted)",
                              fontSize: 13,
                              fontWeight: priority === p ? 700 : 400,
                              cursor: "pointer",
                            }}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      width: "100%",
                      padding: "14px",
                      borderRadius: 16,
                      border: "none",
                      fontFamily: "inherit",
                      background: saving
                        ? "var(--pink-200)"
                        : "linear-gradient(135deg, #ec2e93, #ff6fa8)",
                      color: "white",
                      fontSize: 15,
                      fontWeight: 700,
                      cursor: saving ? "not-allowed" : "pointer",
                      boxShadow: saving
                        ? "none"
                        : "0 4px 16px rgba(236,46,147,0.35)",
                    }}
                  >
                    {saving ? "Adding…" : "Add task ✓"}
                  </button>
                </form>
              </div>
            </div>
          )}

          <style>{`
            .taskModalOverlay {
              position: fixed;
              inset: 0;
              z-index: 1000;

              display: flex;
              align-items: flex-end;
              justify-content: center;

              background: rgba(45, 18, 40, 0.35);
              backdrop-filter: blur(4px);

              /*
                This bottom padding lifts the popup on mobile.
                Increase 72px to 88px if you want it higher.
                Reduce to 56px if you want it lower.
              */
              padding: 16px 12px calc(110px + env(safe-area-inset-bottom));
              box-sizing: border-box;
            }

            .taskModalSheet {
              width: 100%;
              max-width: 520px;

              /*
                Keeps the popup from becoming too tall on mobile.
                It will scroll internally if the screen is small.
              */
              max-height: calc(100dvh - 120px);
              overflow-y: auto;

              background: white;
              border-radius: 28px;
              padding: 8px 24px 28px;
              box-sizing: border-box;

              box-shadow: 0 18px 60px rgba(236, 46, 147, 0.22);
              animation: slideUpMobile 0.28s cubic-bezier(0.34, 1.56, 0.64, 1) both;

              /*
                Prevents weird horizontal shift.
                Important: no translateX(-50%) here because flexbox already centers it.
              */
              transform-origin: center bottom;
            }

            @keyframes slideUpMobile {
              from {
                transform: translateY(32px);
                opacity: 0;
              }
              to {
                transform: translateY(0);
                opacity: 1;
              }
            }

            @media (min-width: 768px) {
              .taskModalOverlay {
                align-items: center;
                padding: 24px;
              }

              .taskModalSheet {
                border-radius: 28px;
                max-height: calc(100dvh - 80px);
                padding: 10px 28px 28px;
                box-shadow: 0 18px 60px rgba(236, 46, 147, 0.22);
                animation: popInDesktop 0.22s ease-out both;
                transform-origin: center center;
              }

              @keyframes popInDesktop {
                from {
                  transform: translateY(18px) scale(0.98);
                  opacity: 0;
                }
                to {
                  transform: translateY(0) scale(1);
                  opacity: 1;
                }
              }
            }
          `}</style>
      </AppShell>
    </ProtectedRoute>
  );
}
