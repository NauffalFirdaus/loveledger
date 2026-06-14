"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Overview",  icon: "✦" },
  { href: "/checklist", label: "Checklist", icon: "✓" },
  { href: "/budget",    label: "Budget",    icon: "◇" },
  { href: "/notes",     label: "Notes",     icon: "✎" },
  { href: "/files",     label: "Files",     icon: "⊡" },
  { href: "/settings",  label: "Settings",  icon: "⚙" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)", color: "var(--text-primary)" }}>

      {/* ── Top header ─────────────────────────────── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 40,
        background: "rgba(255,248,251,0.88)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--border)",
        boxShadow: "0 2px 12px rgba(236,46,147,0.06)",
      }}>
        <div style={{
          maxWidth: 1200, margin: "0 auto",
          padding: "0 20px",
          display: "flex", alignItems: "center",
          justifyContent: "space-between", gap: 16,
          height: 64,
        }}>
          {/* Logo */}
          <Link href="/dashboard" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 14,
              background: "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, boxShadow: "0 4px 12px rgba(236,46,147,0.35)",
              flexShrink: 0,
            }}>
              💍
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                Wedding Planner
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", fontFamily: "'DM Serif Display', Georgia, serif", lineHeight: 1.2 }}>
                Shared Workspace
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav style={{ display: "flex", gap: 4, alignItems: "center" }} className="hidden-mobile">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link key={item.href} href={item.href} style={{
                  textDecoration: "none", whiteSpace: "nowrap",
                  padding: "6px 14px", borderRadius: 99, fontSize: 14, fontWeight: 500,
                  background: active ? "linear-gradient(135deg, #ec2e93 0%, #ff6fa8 100%)" : "transparent",
                  color: active ? "#fff" : "var(--text-secondary)",
                  boxShadow: active ? "0 4px 12px rgba(236,46,147,0.3)" : "none",
                  display: "flex", alignItems: "center", gap: 5,
                }}>
                  <span style={{ fontSize: 11 }}>{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              style={{
                display: "none",
                width: 38, height: 38, borderRadius: 12,
                border: "1px solid var(--border)",
                background: "white", cursor: "pointer",
                alignItems: "center", justifyContent: "center",
                fontSize: 16,
              }}
              className="show-mobile"
              aria-label="Menu"
            >
              {menuOpen ? "✕" : "☰"}
            </button>

          </div>
        </div>

        {/* Mobile dropdown nav */}
        {menuOpen && (
          <div style={{
            borderTop: "1px solid var(--border)",
            background: "white",
            padding: "12px 20px 16px",
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8,
          }}>
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link key={item.href} href={item.href}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    textDecoration: "none",
                    padding: "10px 8px", borderRadius: 14, fontSize: 13, fontWeight: 500,
                    textAlign: "center",
                    background: active ? "linear-gradient(135deg, #ec2e93 0%, #ff9bc8 100%)" : "var(--petal)",
                    color: active ? "#fff" : "var(--text-secondary)",
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                    boxShadow: active ? "0 4px 12px rgba(236,46,147,0.25)" : "none",
                  }}>
                  <span style={{ fontSize: 18 }}>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* ── Page content ───────────────────────────── */}
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 60px", animation: "pageFade 0.28s ease both" }}>
        {children}
      </main>

      {/* ── Mobile bottom bar ──────────────────────── */}
      <nav style={{
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 40,
        background: "rgba(255,248,251,0.95)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--border)",
        padding: "8px 8px calc(12px + env(safe-area-inset-bottom))",
        display: "grid",
        gridTemplateColumns: "repeat(6, 1fr)",
        gap: 4,
        boxShadow: "0 -4px 20px rgba(236,46,147,0.08)",
      }} className="show-mobile-flex">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} style={{
              textDecoration: "none",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
              padding: "4px 2px", borderRadius: 10,
              color: active ? "var(--pink-500)" : "var(--text-muted)",
            }}>
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: active ? "var(--petal)" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, transition: "all 0.15s",
              }}>
                {item.icon}
              </div>
              <span style={{ fontSize: 10, fontWeight: active ? 600 : 400 }}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <style>{`
        @keyframes pageFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @media (min-width: 640px) {
          .hidden-mobile { display: flex !important; }
          .show-mobile { display: none !important; }
          .show-mobile-flex { display: none !important; }
        }
        @media (max-width: 639px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
          .show-mobile-flex { display: grid !important; }
          main { padding-bottom: calc(110px + env(safe-area-inset-bottom)) !important; }
        }
      `}</style>
    </div>
  );
}
