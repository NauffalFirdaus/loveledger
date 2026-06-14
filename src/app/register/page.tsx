"use client";

import { auth, db } from "@/src/lib/firebase";
import { createUserWithEmailAndPassword, deleteUser } from "firebase/auth";
import { collection, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type RegisterMode = "create" | "join";

function generateInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "12px 16px",
  borderRadius: 14, border: "1.5px solid var(--border)",
  background: "white", fontSize: 15, outline: "none",
  color: "var(--text-primary)", fontFamily: "inherit",
};
const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 13, fontWeight: 600,
  color: "var(--text-secondary)", marginBottom: 6,
};

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteFromUrl = searchParams.get("invite")?.trim().toUpperCase() || "";

  const [mode, setMode] = useState<RegisterMode>(inviteFromUrl ? "join" : "create");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(inviteFromUrl);
  const [partnerName, setPartnerName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (inviteFromUrl) { setMode("join"); setInviteCode(inviteFromUrl); }
  }, [inviteFromUrl]);

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    let createdUser: any = null;
    try {
      const cleanEmail = email.trim();
      const cleanCode = inviteCode.trim().toUpperCase();
      let inviteData: { weddingId: string; active: boolean } | null = null;

      if (mode === "join") {
        if (!cleanCode) throw new Error("Please enter an invite code.");
        const inviteSnap = await getDoc(doc(db, "invites", cleanCode));
        if (!inviteSnap.exists()) throw new Error("Invite code does not exist.");
        const data = inviteSnap.data();
        if (!data.active) throw new Error("This invite code is no longer active.");
        inviteData = { weddingId: data.weddingId, active: data.active };
      }

      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      createdUser = credential.user;

      if (mode === "join") {
        if (!inviteData) throw new Error("Invite data was not loaded.");
        await setDoc(doc(db, "weddings", inviteData.weddingId, "members", createdUser.uid), {
          uid: createdUser.uid, email: createdUser.email, role: "partner",
          inviteCodeUsed: cleanCode, joinedAt: serverTimestamp(),
        });
        await setDoc(doc(db, "users", createdUser.uid), {
          uid: createdUser.uid, email: createdUser.email, weddingId: inviteData.weddingId,
          inviteCodeUsed: cleanCode, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      } else {
        const weddingRef = doc(collection(db, "weddings"));
        const newWeddingId = weddingRef.id;
        let newCode = generateInviteCode();
        let inviteRef = doc(db, "invites", newCode);
        let snap = await getDoc(inviteRef);
        while (snap.exists()) { newCode = generateInviteCode(); inviteRef = doc(db, "invites", newCode); snap = await getDoc(inviteRef); }
        await setDoc(weddingRef, { ownerId: createdUser.uid, partnerName, weddingDate, inviteCode: newCode, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        await setDoc(doc(db, "weddings", newWeddingId, "members", createdUser.uid), { uid: createdUser.uid, email: createdUser.email, role: "owner", joinedAt: serverTimestamp() });
        await setDoc(doc(db, "users", createdUser.uid), { uid: createdUser.uid, email: createdUser.email, weddingId: newWeddingId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        await setDoc(inviteRef, { weddingId: newWeddingId, inviteCode: newCode, active: true, createdBy: createdUser.uid, createdAt: serverTimestamp() });
      }
      router.replace("/dashboard");
    } catch (err: any) {
      if (createdUser) { try { await deleteUser(createdUser); } catch {} }
      if (err.code === "auth/email-already-in-use") setError("Email already registered — sign in instead.");
      else if (err.code === "auth/weak-password") setError("Password must be at least 6 characters.");
      else setError(err.message || "Registration failed. Please try again.");
    } finally { setLoading(false); }
  };

  return (
    <main style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px 16px",
      background: "linear-gradient(145deg, #fff0f8 0%, #ffedf5 50%, #fff8fb 100%)",
    }}>
      <div style={{ position: "fixed", top: -80, right: -80, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(236,46,147,0.10) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{
          background: "white", borderRadius: 28,
          padding: "36px 32px",
          boxShadow: "0 8px 40px rgba(236,46,147,0.12)",
          border: "1px solid var(--border)",
        }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 18,
              background: "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, margin: "0 auto 14px",
              boxShadow: "0 6px 20px rgba(236,46,147,0.35)",
            }}>
              💍
            </div>
            <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 26, fontWeight: 400, color: "var(--text-primary)", margin: "0 0 5px" }}>
              {mode === "join" ? "Join workspace" : "Create workspace"}
            </h1>
            <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0 }}>
              {mode === "join" ? "Join an existing wedding planner" : "Start your shared wedding planning journey"}
            </p>
          </div>

          {/* Tab switcher */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr",
            background: "var(--petal)", borderRadius: 14, padding: 4, marginBottom: 24,
          }}>
            {(["create", "join"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setError(""); }} style={{
                padding: "9px", borderRadius: 11, border: "none", cursor: "pointer",
                background: mode === m ? "white" : "transparent",
                color: mode === m ? "var(--pink-600)" : "var(--text-muted)",
                fontWeight: mode === m ? 600 : 400, fontSize: 14, fontFamily: "inherit",
                boxShadow: mode === m ? "0 2px 8px rgba(236,46,147,0.12)" : "none",
                transition: "all 0.15s",
              }}>
                {m === "create" ? "✦ Create new" : "🔗 Join existing"}
              </button>
            ))}
          </div>

          {mode === "join" && (
            <div style={{
              marginBottom: 20, padding: "12px 16px", borderRadius: 14,
              background: "var(--petal)", border: "1px solid var(--pink-200)",
              fontSize: 13, color: "var(--pink-700)",
            }}>
              <strong>💌 Joining a workspace?</strong>
              <p style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>Ask your partner for the invite code from their dashboard.</p>
            </div>
          )}

          <form onSubmit={register}>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Email</label>
              <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Password</label>
              <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            {mode === "join" ? (
              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>Invite code</label>
                <input style={{ ...inputStyle, textTransform: "uppercase", letterSpacing: "0.1em" }} type="text"
                  value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="E.g. KAHWIN24" required
                  onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                  onBlur={(e) => e.target.style.borderColor = "var(--border)"}
                />
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Workspace's name <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>(optional)</span></label>
                  <input style={inputStyle} type="text" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="e.g. Amir & Sofia"
                    onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                    onBlur={(e) => e.target.style.borderColor = "var(--border)"}
                  />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={labelStyle}>Wedding date <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>(optional)</span></label>
                  <input style={inputStyle} type="date" value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)}
                    onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                    onBlur={(e) => e.target.style.borderColor = "var(--border)"}
                  />
                </div>
              </>
            )}

            {error && (
              <div style={{ marginBottom: 12, padding: "10px 14px", borderRadius: 12, background: "#fff0f0", border: "1px solid #ffd0d0", fontSize: 13, color: "#c0392b" }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              marginTop: 8, width: "100%", padding: "13px", borderRadius: 14, border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              background: loading ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)",
              color: "white", fontSize: 15, fontWeight: 600, fontFamily: "inherit",
              boxShadow: loading ? "none" : "0 4px 16px rgba(236,46,147,0.35)",
            }}>
              {loading
                ? (mode === "join" ? "Joining…" : "Creating…")
                : (mode === "join" ? "Join workspace" : "Create workspace")}
            </button>
          </form>

          <p style={{ marginTop: 18, textAlign: "center", fontSize: 14, color: "var(--text-muted)" }}>
            Already have an account?{" "}
            <Link href="/login" style={{ color: "var(--pink-500)", fontWeight: 600, textDecoration: "none" }}>Sign in →</Link>
          </p>
        </div>
        <div style={{ textAlign: "center", marginTop: 18, fontSize: 18, opacity: 0.45, letterSpacing: 8 }}>🌸 🌷 🌸</div>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px 16px",
            background:
              "linear-gradient(145deg, #fff0f8 0%, #ffedf5 50%, #fff8fb 100%)",
            color: "var(--text-muted)",
            fontSize: 14,
          }}
        >
          Loading registration…
        </main>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
