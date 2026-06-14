"use client";

import { AppShell } from "@/src/components/AppShell";
import { FloatingFab } from "@/src/components/FloatingFab";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { ResponsiveSheet } from "@/src/components/ResponsiveSheet";
import "@/src/components/responsive-sheet.css";
import { useAuth } from "@/src/contexts/AuthContext";
import { db } from "@/src/lib/firebase";
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

type Note = { id: string; title: string; content: string; tag: string; };
const TAG_COLORS: Record<string, { bg: string; color: string; icon: string }> = {
  General:   { bg: "var(--petal)",   color: "var(--pink-600)", icon: "✦" },
  Vendor:    { bg: "#fff8ee",        color: "#e67e22",         icon: "🏪" },
  Ideas:     { bg: "#eef4ff",        color: "#4a6cf7",         icon: "💡" },
  Meeting:   { bg: "#f0fff4",        color: "#27ae60",         icon: "📅" },
  Important: { bg: "#fff0f0",        color: "#e74c3c",         icon: "⭐" },
  Reminder:  { bg: "#f5f0ff",        color: "#8e44ad",         icon: "🔔" },
};

const inp: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1.5px solid var(--border)", background: "var(--bg-soft)", fontSize: 14, outline: "none", color: "var(--text-primary)", fontFamily: "inherit", boxSizing: "border-box" };
const lbl: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 5 };

export default function NotesPage() {
  const { user } = useAuth();
  const [weddingId, setWeddingId]     = useState("");
  const [notes, setNotes]             = useState<Note[]>([]);
  const [sheetOpen, setSheetOpen]     = useState(false);
  const [editNote, setEditNote]       = useState<Note | null>(null);
  const [title, setTitle]             = useState("");
  const [content, setContent]         = useState("");
  const [tag, setTag]                 = useState("General");
  const [loading, setLoading]         = useState(true);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (!snap.exists()) { setError("User profile not found."); return; }
        const wid = snap.data().weddingId;
        if (!wid) { setError("No workspace found."); return; }
        setWeddingId(wid);
      } catch { setError("Failed to load workspace."); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!weddingId) return;
    return onSnapshot(query(collection(db, "weddings", weddingId, "notes"), orderBy("createdAt", "desc")),
      (snap) => setNotes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Note,"id">) }))),
      () => setError("Failed to load notes.")
    );
  }, [weddingId]);

  const openAdd = () => { setEditNote(null); setTitle(""); setContent(""); setTag("General"); setSheetOpen(true); };
  const openEdit = (n: Note) => { setEditNote(n); setTitle(n.title); setContent(n.content); setTag(n.tag); setSheetOpen(true); };
  const closeSheet = () => { setSheetOpen(false); setEditNote(null); };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weddingId || !title.trim()) return;
    setSaving(true);
    try {
      if (editNote) {
        await updateDoc(doc(db,"weddings",weddingId,"notes",editNote.id), { title: title.trim(), content: content.trim(), tag, updatedAt: serverTimestamp() });
      } else {
        await addDoc(collection(db,"weddings",weddingId,"notes"), { title: title.trim(), content: content.trim(), tag, createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      closeSheet();
    } catch { setError("Failed to save note."); }
    finally { setSaving(false); }
  };

  const deleteNote = async (id: string) => {
    if (!weddingId) return;
    try { await deleteDoc(doc(db,"weddings",weddingId,"notes",id)); }
    catch { setError("Failed to delete note."); }
  };

  return (
    <ProtectedRoute>
      <AppShell>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--pink-500)", marginBottom: 4 }}>✎ Shared notes</div>
          <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: "clamp(24px, 5vw, 32px)", margin: 0, color: "var(--text-primary)" }}>Notes</h1>
        </div>

        {loading && <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 36 }} className="heartbeat">💍</div></div>}
        {error && <div style={{ padding: "12px 16px", borderRadius: 14, background: "#fff0f0", border: "1px solid #ffd0d0", color: "#c0392b", fontSize: 14, marginBottom: 16 }}>{error}</div>}

        {!loading && !error && (
          <>
            {notes.length === 0 && (
              <div style={{ padding: "60px 20px", textAlign: "center", borderRadius: 20, border: "2px dashed var(--border)", color: "var(--text-muted)", fontSize: 14, background: "white" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>✏️</div>
                No notes yet. Tap + to jot down your first idea!
              </div>
            )}

            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", paddingBottom: "140px" }}>
              {notes.map((note) => {
                const tc = TAG_COLORS[note.tag] || TAG_COLORS.General;
                return (
                  <article key={note.id} style={{ background: "white", borderRadius: 20, padding: "18px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", position: "relative" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 10, background: tc.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>{tc.icon}</div>
                        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{note.title}</h3>
                      </div>
                      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                        <button onClick={() => openEdit(note)} style={{ width: 28, height: 28, borderRadius: 8, border: "none", background: "var(--bg-soft)", cursor: "pointer", fontSize: 13, color: "var(--text-muted)" }}>✎</button>
                        <button onClick={() => deleteNote(note.id)} style={{ width: 28, height: 28, borderRadius: 8, border: "none", background: "var(--bg-soft)", cursor: "pointer", fontSize: 13, color: "var(--text-muted)" }}>✕</button>
                      </div>
                    </div>
                    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 99, background: tc.bg, color: tc.color, fontSize: 11, fontWeight: 600, marginBottom: 10 }}>{note.tag}</span>
                    {note.content && (
                      <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.65, display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {note.content}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {!loading && !error && <FloatingFab onClick={openAdd} />}

        <ResponsiveSheet open={sheetOpen} onClose={closeSheet} title={editNote ? "Edit note" : "New note"}>
          <div style={{ marginBottom: 16 }}>
            <label style={lbl}>Tag</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {Object.entries(TAG_COLORS).map(([t, tc]) => (
                <button key={t} type="button" onClick={() => setTag(t)} style={{
                  padding: "7px 14px", borderRadius: 99, border: `2px solid ${tag === t ? tc.color : "var(--border)"}`,
                  background: tag === t ? tc.bg : "white",
                  color: tag === t ? tc.color : "var(--text-muted)",
                  fontSize: 12, fontWeight: tag === t ? 700 : 400, cursor: "pointer", fontFamily: "inherit",
                }}>
                  {tc.icon} {t}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={saveNote}>
            <div style={{ marginBottom: 14 }}><label style={lbl}>Title</label><input style={inp} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Photographer meeting notes" required autoFocus onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"} onBlur={(e) => e.target.style.borderColor = "var(--border)"} /></div>
            <div style={{ marginBottom: 22 }}><label style={lbl}>Content <span style={{ fontWeight: 400, opacity: 0.6 }}>(optional)</span></label><textarea style={{ ...inp, minHeight: 120, resize: "vertical" }} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your note here…" onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"} onBlur={(e) => e.target.style.borderColor = "var(--border)"} /></div>
            <button type="submit" disabled={saving} style={{ width: "100%", padding: "14px", borderRadius: 16, border: "none", fontFamily: "inherit", background: saving ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93, #ff6fa8)", color: "white", fontSize: 15, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", boxShadow: saving ? "none" : "0 4px 16px rgba(236,46,147,0.35)" }}>
              {saving ? "Saving…" : editNote ? "Update note" : "Save note ✎"}
            </button>
          </form>
        </ResponsiveSheet>
      </AppShell>
    </ProtectedRoute>
  );
}
