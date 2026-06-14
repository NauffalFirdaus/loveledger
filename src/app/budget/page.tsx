"use client";

import { AppShell } from "@/src/components/AppShell";
import { FloatingFab } from "@/src/components/FloatingFab";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { ResponsiveSheet } from "@/src/components/ResponsiveSheet";
import "@/src/components/responsive-sheet.css";
import { useAuth } from "@/src/contexts/AuthContext";
import { db } from "@/src/lib/firebase";
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";

type BudgetItem = { id: string; name: string; category: string; amount: number; paid: boolean; };
type Sheet = "add" | "budget" | "edit" | null;

const CATEGORIES = ["General","Venue","Catering","Attire","Photography","Legal","Invitation","Decoration","Transportation","Gift"];
const CAT_ICON: Record<string,string> = { Venue:"🏛", Catering:"🍽", Attire:"👗", Photography:"📷", Legal:"📋", Invitation:"💌", Decoration:"🌸", Transportation:"🚗", Gift:"🎁", General:"✦" };

const inp: React.CSSProperties = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1.5px solid var(--border)", background: "var(--bg-soft)", fontSize: 14, outline: "none", color: "var(--text-primary)", fontFamily: "inherit", boxSizing: "border-box" };
const lbl: React.CSSProperties = { display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", marginBottom: 5 };

export default function BudgetPage() {
  const { user } = useAuth();
  const [weddingId, setWeddingId]   = useState("");
  const [totalBudget, setTotalBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState("");
  const [items, setItems]           = useState<BudgetItem[]>([]);
  const [sheet, setSheet]           = useState<Sheet>(null);
  const [editItem, setEditItem]     = useState<BudgetItem | null>(null);
  const [name, setName]             = useState("");
  const [category, setCategory]     = useState("General");
  const [amount, setAmount]         = useState("");
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState("");

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const uSnap = await getDoc(doc(db, "users", user.uid));
        if (!uSnap.exists()) { setError("User profile not found."); return; }
        const wid = uSnap.data().weddingId;
        if (!wid) { setError("No workspace found."); return; }
        setWeddingId(wid);
        const wSnap = await getDoc(doc(db, "weddings", wid));
        if (wSnap.exists()) { const b = Number(wSnap.data().totalBudget || 0); setTotalBudget(b); setBudgetInput(b ? String(b) : ""); }
      } catch { setError("Failed to load workspace."); }
      finally { setLoading(false); }
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!weddingId) return;
    return onSnapshot(query(collection(db, "weddings", weddingId, "budgetItems"), orderBy("createdAt", "desc")),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BudgetItem,"id">) }))),
      () => setError("Failed to load items.")
    );
  }, [weddingId]);

  const paidTotal    = useMemo(() => items.filter((i) => i.paid).reduce((s,i) => s + Number(i.amount||0), 0), [items]);
  const plannedTotal = useMemo(() => items.reduce((s,i) => s + Number(i.amount||0), 0), [items]);
  const remaining    = totalBudget - paidTotal;
  const isOver       = totalBudget > 0 && paidTotal > totalBudget;
  const progress     = totalBudget > 0 ? Math.min(Math.round((paidTotal/totalBudget)*100), 100) : 0;
  const fmt          = (v: number) => `RM${Number(v||0).toLocaleString("en-MY",{minimumFractionDigits:2,maximumFractionDigits:2})}`;

  const closeSheet = () => { setSheet(null); setEditItem(null); };

  const saveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weddingId) return;
    const clean = Number(budgetInput||0);
    setSaving(true);
    try { await updateDoc(doc(db,"weddings",weddingId), { totalBudget: clean, updatedAt: serverTimestamp() }); setTotalBudget(clean); closeSheet(); }
    catch { setError("Failed to save budget."); }
    finally { setSaving(false); }
  };

  const openEdit = (item: BudgetItem) => { setEditItem(item); setName(item.name); setCategory(item.category); setAmount(String(item.amount||"")); setSheet("edit"); };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weddingId || !name.trim()) return;
    const cleanAmt = Number(amount||0);
    setSaving(true);
    try {
      if (editItem) {
        await updateDoc(doc(db,"weddings",weddingId,"budgetItems",editItem.id), { name: name.trim(), category, amount: cleanAmt, updatedAt: serverTimestamp() });
      } else {
        await addDoc(collection(db,"weddings",weddingId,"budgetItems"), { name: name.trim(), category, amount: cleanAmt, paid: false, createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      setName(""); setCategory("General"); setAmount(""); closeSheet();
    } catch { setError("Failed to save."); }
    finally { setSaving(false); }
  };

  const togglePaid = async (item: BudgetItem) => {
    if (!weddingId) return;
    try { await updateDoc(doc(db,"weddings",weddingId,"budgetItems",item.id), { paid: !item.paid, updatedAt: serverTimestamp() }); }
    catch { setError("Failed to update."); }
  };

  const deleteItem = async (id: string) => {
    if (!weddingId) return;
    try { await deleteDoc(doc(db,"weddings",weddingId,"budgetItems",id)); }
    catch { setError("Failed to delete."); }
  };

  const openAdd = () => { setEditItem(null); setName(""); setCategory("General"); setAmount(""); setSheet("add"); };

  return (
    <ProtectedRoute>
      <AppShell>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--pink-500)", marginBottom: 4 }}>◇ Budget tracker</div>
          <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: "clamp(24px, 5vw, 32px)", margin: "0 0 16px", color: "var(--text-primary)" }}>Budget</h1>

          <div style={{ background: "white", borderRadius: 24, padding: "20px 22px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
              <div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, margin: "0 0 2px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Total Budget</p>
                <p style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 32, margin: 0, color: "var(--text-primary)" }}>{totalBudget > 0 ? fmt(totalBudget) : "Not set"}</p>
              </div>
              <button onClick={() => setSheet("budget")} style={{ padding: "7px 16px", borderRadius: 10, border: "1.5px solid var(--pink-300)", background: "var(--petal)", color: "var(--pink-700)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Edit
              </button>
            </div>

            {totalBudget > 0 && (
              <>
                <div style={{ height: 8, borderRadius: 99, background: "var(--pink-100)", overflow: "hidden", marginBottom: 10 }}>
                  <div style={{ height: "100%", width: `${progress}%`, background: isOver ? "linear-gradient(90deg,#e74c3c,#ff6b6b)" : "linear-gradient(90deg,#ec2e93,#ff9bc8)", borderRadius: 99, transition: "width 0.4s ease" }} />
                </div>
                <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>Spent {fmt(paidTotal)} · <span style={{ color: isOver ? "#e74c3c" : "#27ae60", fontWeight: 600 }}>{isOver ? `RM${Math.abs(remaining).toLocaleString()} over` : `${fmt(remaining)} left`}</span></p>
              </>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[
              { label: "Paid", value: fmt(paidTotal), color: "#27ae60", bg: "#f0fff4" },
              { label: "Planned", value: fmt(plannedTotal), color: "var(--pink-600)", bg: "var(--petal)" },
            ].map((s) => (
              <div key={s.label} style={{ background: s.bg, borderRadius: 16, padding: "14px 16px", border: `1px solid ${s.bg === "var(--petal)" ? "var(--pink-200)" : "#c3e6cb"}` }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: s.color, margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.1em" }}>{s.label}</p>
                <p style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, margin: 0, color: "var(--text-primary)" }}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {loading && <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 36 }} className="heartbeat">💍</div></div>}
        {error && <div style={{ padding: "12px 16px", borderRadius: 14, background: "#fff0f0", border: "1px solid #ffd0d0", color: "#c0392b", fontSize: 14, marginBottom: 16 }}>{error}</div>}

        {!loading && !error && (
          <>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, margin: "0 0 12px", color: "var(--text-primary)" }}>
              Expenses <span style={{ fontSize: 14, fontFamily: "inherit", fontWeight: 400, color: "var(--text-muted)" }}>({items.length})</span>
            </h2>

            {items.length === 0 && (
              <div style={{ padding: "50px 20px", textAlign: "center", borderRadius: 20, border: "2px dashed var(--border)", color: "var(--text-muted)", fontSize: 14, background: "white" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>💰</div>
                No expenses yet. Tap + to add your first!
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: "140px" }}>
              {items.map((item) => (
                <div key={item.id} style={{ background: "white", borderRadius: 18, padding: "16px 18px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 14, background: "var(--petal)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                      {CAT_ICON[item.category] || "✦"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: "0 0 3px", fontSize: 14, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</p>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{item.category}</span>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <p style={{ margin: "0 0 3px", fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 18, color: "var(--text-primary)" }}>{fmt(Number(item.amount||0))}</p>
                      <span style={{ fontSize: 11, fontWeight: 600, color: item.paid ? "#27ae60" : "#e67e22" }}>{item.paid ? "✓ Paid" : "Unpaid"}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                    <button onClick={() => togglePaid(item)} style={{ flex: 1, padding: "8px", borderRadius: 10, border: "none", cursor: "pointer", background: item.paid ? "var(--pink-50)" : "#f0fff4", color: item.paid ? "var(--pink-600)" : "#27ae60", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>
                      {item.paid ? "Mark unpaid" : "Mark paid ✓"}
                    </button>
                    <button onClick={() => openEdit(item)} style={{ flex: 1, padding: "8px", borderRadius: 10, border: "1px solid var(--border)", cursor: "pointer", background: "white", color: "var(--text-secondary)", fontSize: 12, fontWeight: 500, fontFamily: "inherit" }}>Edit</button>
                    <button onClick={() => deleteItem(item.id)} style={{ width: 34, height: 34, borderRadius: 10, border: "none", background: "#fff0f0", color: "#e74c3c", cursor: "pointer", fontSize: 14 }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && !error && <FloatingFab onClick={openAdd} />}

        <ResponsiveSheet open={sheet === "add" || sheet === "edit"} onClose={closeSheet} title={sheet === "edit" ? "Edit expense" : "Add expense"}>
          <form onSubmit={saveItem}>
            <div style={{ marginBottom: 14 }}><label style={lbl}>Name</label><input style={inp} value={name} onChange={(e) => setName(e.target.value)} placeholder="Venue deposit" required autoFocus onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"} onBlur={(e) => e.target.style.borderColor = "var(--border)"} /></div>
            <div style={{ marginBottom: 14 }}><label style={lbl}>Category</label><select style={inp} value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div style={{ marginBottom: 22 }}><label style={lbl}>Amount (RM)</label><input style={inp} type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="3000" required onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"} onBlur={(e) => e.target.style.borderColor = "var(--border)"} /></div>
            <button type="submit" disabled={saving} style={{ width: "100%", padding: "14px", borderRadius: 16, border: "none", fontFamily: "inherit", background: saving ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93, #ff6fa8)", color: "white", fontSize: 15, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", boxShadow: saving ? "none" : "0 4px 16px rgba(236,46,147,0.35)" }}>
              {saving ? "Saving…" : sheet === "edit" ? "Update expense" : "Add expense"}
            </button>
          </form>
        </ResponsiveSheet>

        <ResponsiveSheet open={sheet === "budget"} onClose={closeSheet} title="Set total budget">
          <form onSubmit={saveBudget}>
            <label style={lbl}>Total budget (RM)</label>
            <input style={{ ...inp, marginBottom: 20 }} type="number" min="0" step="0.01" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} placeholder="50000" autoFocus />
            <button type="submit" disabled={saving} style={{ width: "100%", padding: "14px", borderRadius: 16, border: "none", fontFamily: "inherit", background: saving ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93, #ff6fa8)", color: "white", fontSize: 15, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", boxShadow: saving ? "none" : "0 4px 16px rgba(236,46,147,0.35)" }}>
              {saving ? "Saving…" : "Save budget"}
            </button>
          </form>
        </ResponsiveSheet>
      </AppShell>
    </ProtectedRoute>
  );
}
