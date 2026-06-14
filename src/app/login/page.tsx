"use client";

import { auth } from "@/src/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "12px 16px",
  borderRadius: 14, border: "1.5px solid var(--border)",
  background: "white", fontSize: 15, outline: "none",
  color: "var(--text-primary)", fontFamily: "inherit",
  boxShadow: "inset 0 1px 3px rgba(236,46,147,0.05)",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 13, fontWeight: 600,
  color: "var(--text-secondary)", marginBottom: 6,
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace("/dashboard");
    } catch {
      setError("Incorrect email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px 16px",
      background: "linear-gradient(145deg, #fff0f8 0%, #ffedf5 50%, #fff8fb 100%)",
    }}>
      {/* Decorative circles */}
      <div style={{ position: "fixed", top: -80, right: -80, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(236,46,147,0.12) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: -60, left: -60, width: 260, height: 260, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,111,168,0.10) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div style={{ width: "100%", maxWidth: 420, position: "relative" }}>
        {/* Card */}
        <div style={{
          background: "white", borderRadius: 28,
          padding: "40px 36px",
          boxShadow: "0 8px 40px rgba(236,46,147,0.12), 0 2px 8px rgba(236,46,147,0.06)",
          border: "1px solid var(--border)",
        }}>
          {/* Logo area */}
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div style={{
              width: 60, height: 60, borderRadius: 20,
              background: "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28, margin: "0 auto 16px",
              boxShadow: "0 6px 20px rgba(236,46,147,0.35)",
            }} className="float">
              💍
            </div>
            <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 28, fontWeight: 400, color: "var(--text-primary)", margin: "0 0 6px" }}>
              Welcome back
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-muted)", margin: 0 }}>
              Continue planning your perfect day ✨
            </p>
          </div>

          <form onSubmit={login}>
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Email</label>
              <input style={inputStyle} type="email" value={email}
                placeholder="you@example.com"
                onChange={(e) => setEmail(e.target.value)} required
                onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label style={labelStyle}>Password</label>
              <input style={inputStyle} type="password" value={password}
                placeholder="Your password"
                onChange={(e) => setPassword(e.target.value)} required
                onFocus={(e) => e.target.style.borderColor = "var(--pink-400)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            {error && (
              <div style={{
                marginTop: 12, padding: "10px 14px", borderRadius: 12,
                background: "#fff0f0", border: "1px solid #ffd0d0",
                fontSize: 13, color: "#c0392b",
              }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              marginTop: 20, width: "100%", padding: "13px",
              borderRadius: 14, border: "none", cursor: loading ? "not-allowed" : "pointer",
              background: loading ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)",
              color: "white", fontSize: 15, fontWeight: 600,
              boxShadow: loading ? "none" : "0 4px 16px rgba(236,46,147,0.35)",
              transform: loading ? "none" : undefined,
              fontFamily: "inherit",
            }}
              onMouseOver={(e) => { if (!loading) (e.target as HTMLButtonElement).style.transform = "translateY(-1px)"; }}
              onMouseOut={(e) => { (e.target as HTMLButtonElement).style.transform = "none"; }}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p style={{ marginTop: 20, textAlign: "center", fontSize: 14, color: "var(--text-muted)" }}>
            New here?{" "}
            <Link href="/register" style={{ color: "var(--pink-500)", fontWeight: 600, textDecoration: "none" }}>
              Create your workspace →
            </Link>
          </p>
        </div>

        {/* Cute flowers */}
        <div style={{ textAlign: "center", marginTop: 20, fontSize: 20, opacity: 0.5, letterSpacing: 8 }}>
          🌸 🌷 🌸
        </div>
      </div>
    </main>
  );
}
