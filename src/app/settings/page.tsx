"use client";

import { AppShell } from "@/src/components/AppShell";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { useAuth } from "@/src/contexts/AuthContext";
import { auth, db } from "@/src/lib/firebase";
import { signOut, updateProfile } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

function generateInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 10; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

type Member = {
  uid: string;
  name?: string;
  email: string;
  role: string;
};

const inp: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  padding: "12px 14px",
  borderRadius: 14,
  border: "1.5px solid var(--border)",
  background: "var(--bg-soft)",
  fontSize: 15,
  outline: "none",
  color: "var(--text-primary)",
  fontFamily: "inherit",
};

const lbl: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.06em",
  color: "var(--text-secondary)",
  marginBottom: 6,
};

export default function ProfilePage() {
  const { user } = useAuth();
  const router = useRouter();

  const [weddingId, setWeddingId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);

  const [name, setName] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingInvite, setSavingInvite] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const [editUserName, setEditUserName] = useState("");
  const [editName, setEditName] = useState("");
  const [editDate, setEditDate] = useState("");

  const isOwner = Boolean(user && ownerId === user.uid);

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      setLoading(true);
      setError("");

      try {
        const uSnap = await getDoc(doc(db, "users", user.uid));

        if (!uSnap.exists()) {
          setError("User profile not found.");
          return;
        }

        const userData = uSnap.data();
        const cleanName = userData.name || user.displayName || "";
        const wid = userData.weddingId || "";

        setName(cleanName);
        setEditUserName(cleanName);

        if (!wid) {
          setError("No wedding workspace found.");
          return;
        }

        setWeddingId(wid);

        const wSnap = await getDoc(doc(db, "weddings", wid));

        if (!wSnap.exists()) {
          setError("Wedding workspace not found.");
          return;
        }

        const wd = wSnap.data();

        setInviteCode(wd.inviteCode || "");
        setOwnerId(wd.ownerId || "");
        setPartnerName(wd.partnerName || "");
        setWeddingDate(wd.weddingDate || "");
        setEditName(wd.partnerName || "");
        setEditDate(wd.weddingDate || "");

        const membersSnap = await getDocs(
          collection(db, "weddings", wid, "members")
        );

        const loadedMembers: Member[] = membersSnap.docs.map((d) => {
          const data = d.data() as Member;
          const uid = data.uid || d.id;

          return {
            uid,
            name: uid === user.uid ? cleanName : data.name || "",
            email: data.email || "",
            role: data.role || "partner",
          };
        });

        setMembers(loadedMembers);
      } catch {
        setError("Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user]);

  const getInviteLink = () => {
    if (typeof window === "undefined" || !inviteCode) return "";
    return `${window.location.origin}/register?invite=${inviteCode}`;
  };

  const copyInviteLink = async () => {
    const link = getInviteLink();
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Failed to copy link.");
    }
  };

  const regenerateCode = async () => {
    if (!user || !weddingId || !inviteCode || !isOwner) return;

    setSavingInvite(true);
    setError("");

    try {
      let newCode = generateInviteCode();
      let inviteRef = doc(db, "invites", newCode);
      let inviteSnap = await getDoc(inviteRef);

      while (inviteSnap.exists()) {
        newCode = generateInviteCode();
        inviteRef = doc(db, "invites", newCode);
        inviteSnap = await getDoc(inviteRef);
      }

      await setDoc(inviteRef, {
        weddingId,
        inviteCode: newCode,
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "weddings", weddingId), {
        inviteCode: newCode,
        updatedAt: serverTimestamp(),
      });

      await deleteDoc(doc(db, "invites", inviteCode));
      setInviteCode(newCode);
    } catch {
      setError("Failed to regenerate code.");
    } finally {
      setSavingInvite(false);
    }
  };

  const openEdit = () => {
    setEditUserName(name);
    setEditName(partnerName);
    setEditDate(weddingDate);
    setSheetOpen(true);
  };

  const saveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weddingId) return;

    setSavingDetails(true);
    setError("");

    try {
      const cleanName = editUserName.trim();

      // Important: only update the current user's document here.
      // Do not update weddings/{weddingId}/members/{uid} from this page,
      // because many Firestore rules only let owners write that collection.
      await updateDoc(doc(db, "users", user.uid), {
        name: cleanName,
        updatedAt: serverTimestamp(),
      });

      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: cleanName,
        }).catch(() => {});
      }

      if (isOwner) {
        await updateDoc(doc(db, "weddings", weddingId), {
          partnerName: editName.trim(),
          weddingDate: editDate,
          updatedAt: serverTimestamp(),
        });

        setPartnerName(editName.trim());
        setWeddingDate(editDate);
      }

      setName(cleanName);
      setMembers((prev) =>
        prev.map((m) =>
          m.uid === user.uid
            ? {
                ...m,
                name: cleanName,
                email: user.email || m.email,
              }
            : m
        )
      );
      setSheetOpen(false);
    } catch {
      setError(
        "Failed to save profile. Please check your Firestore rules for users/{uid}."
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch {
      setError("Failed to sign out.");
    }
  };

  return (
    <ProtectedRoute>
      <AppShell>
        <div className="profile-head">
          <p className="profile-kicker">👤 Profile</p>
          <h1 className="profile-page-title">My Profile</h1>
        </div>

        {loading && (
          <div style={{ textAlign: "center", padding: 80 }}>
            <div style={{ fontSize: 40 }} className="heartbeat">
              💍
            </div>
          </div>
        )}

        {error && <div className="profile-error">{error}</div>}

        {!loading && !error && (
          <div className="profile-stack">
            <section className="profile-card profile-hero-card">
              <div className="profile-card-topline" />
              <div className="profile-hero-body">
                <div className="profile-account-row">
                  <div className="profile-avatar">
                    {(name || user?.email || "U")[0]?.toUpperCase()}
                  </div>

                  <div className="profile-account-text">
                    <p className="profile-name">{name || "Set your name"}</p>
                    <p className="profile-email">{user?.email || "No email"}</p>
                  </div>

                  <button type="button" onClick={openEdit} className="profile-chip-btn">
                    Edit
                  </button>
                </div>

                <div className="profile-pill-row">
                  <span className="profile-pill">
                    <span>👑</span>
                    {isOwner ? "Owner" : "Partner"}
                  </span>
                  <span className="profile-pill">
                    <span>✉️</span>
                    {user?.email?.split("@")[0] || "Account"}
                  </span>
                </div>
              </div>
            </section>

            <section className="profile-card profile-section-card">
              <div className="profile-section-header">
                <h2 className="profile-section-title">Wedding</h2>
                {isOwner && (
                  <button type="button" onClick={openEdit} className="profile-small-btn">
                    Edit
                  </button>
                )}
              </div>

              <div className="profile-detail-grid">
                {[
                  { icon: "💍", label: "Couple", value: partnerName || "Not set" },
                  { icon: "📅", label: "Date", value: weddingDate || "Not set" },
                  { icon: "👑", label: "Owner", value: ownerId === user?.uid ? "You" : "Partner" },
                  { icon: "👥", label: "Members", value: `${members.length} joined` },
                ].map((item) => (
                  <div key={item.label} className="profile-detail-box">
                    <div className="profile-detail-icon">{item.icon}</div>
                    <div className="profile-detail-label">{item.label}</div>
                    <p className="profile-detail-value">{item.value}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="profile-card profile-section-card">
              <h2 className="profile-section-title">Members</h2>
              <p className="profile-muted-text">
                {members.length} {members.length === 1 ? "person" : "people"} in this workspace.
              </p>

              <div className="profile-member-list">
                {members.map((m) => (
                  <div
                    key={m.uid}
                    className={`profile-member-row ${m.uid === user?.uid ? "self" : ""}`}
                  >
                    <div className={`profile-member-avatar ${m.role === "owner" ? "owner" : ""}`}>
                      {(m.name || m.email || "U")[0]?.toUpperCase()}
                    </div>
                    <div className="profile-member-main">
                      <p className="profile-member-name">
                        {m.uid === user?.uid ? name || m.name || "You" : m.name || m.email || "Member"}
                        {m.uid === user?.uid && <span className="profile-you">(you)</span>}
                      </p>
                      <p className="profile-member-email">{m.email || "No email"}</p>
                    </div>
                    <span className={`profile-role-pill ${m.role === "owner" ? "owner" : ""}`}>
                      {m.role === "owner" ? "Owner" : "Partner"}
                    </span>
                  </div>
                ))}

                {members.length === 1 && (
                  <div className="profile-waiting-row">
                    <div className="profile-waiting-icon">💌</div>
                    <div>
                      <p className="profile-waiting-title">Waiting for partner</p>
                      <p className="profile-waiting-sub">Share the invite below.</p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="profile-card profile-section-card">
              <h2 className="profile-section-title">Partner invite</h2>
              <p className="profile-muted-text">Share this code or link with your partner.</p>

              <div className="profile-invite-box">
                <div className="profile-invite-label">Invite code</div>
                <div className="profile-invite-code">{inviteCode || "—"}</div>
                <div className="profile-invite-link">{getInviteLink() || "Invite link unavailable"}</div>
              </div>

              <div className="profile-action-row">
                <button
                  type="button"
                  onClick={copyInviteLink}
                  disabled={!inviteCode}
                  className={`profile-primary-btn ${copied ? "success" : ""}`}
                >
                  {copied ? "✓ Copied" : "Copy link"}
                </button>

                {isOwner && (
                  <button
                    type="button"
                    onClick={regenerateCode}
                    disabled={savingInvite || !inviteCode}
                    className="profile-secondary-btn"
                  >
                    {savingInvite ? "Regenerating..." : "Regenerate"}
                  </button>
                )}
              </div>

              {!isOwner && (
                <p className="profile-note">Only the workspace owner can regenerate invite codes.</p>
              )}
            </section>

            <section className="profile-card profile-section-card profile-signout-card">
              <h2 className="profile-section-title">Account session</h2>
              <p className="profile-muted-text">Sign out from this device.</p>
              <button type="button" onClick={handleSignOut} className="profile-signout-btn">
                Sign out
              </button>
            </section>
          </div>
        )}

        {sheetOpen && (
          <div className="profile-modal-overlay" onClick={() => setSheetOpen(false)}>
            <div className="profile-modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="profile-modal-handle" />

              <div className="profile-modal-head">
                <h2 className="profile-modal-title">Edit profile</h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="profile-modal-close"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={saveProfileDetails}>
                <div style={{ marginBottom: 16 }}>
                  <label style={lbl}>Your name</label>
                  <input
                    style={inp}
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    placeholder="e.g. Aina"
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

                {isOwner ? (
                  <>
                    <div style={{ marginBottom: 16 }}>
                      <label style={lbl}>Couple / wedding name</label>
                      <input
                        style={inp}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="e.g. Aina & Hesmes"
                        onFocus={(e) => {
                          e.target.style.borderColor = "var(--pink-400)";
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = "var(--border)";
                        }}
                      />
                    </div>

                    <div style={{ marginBottom: 22 }}>
                      <label style={lbl}>Wedding date</label>
                      <input
                        style={inp}
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <p className="profile-note compact">
                    Only the workspace owner can edit wedding details.
                  </p>
                )}

                <button type="submit" disabled={savingDetails} className="profile-save-btn">
                  {savingDetails ? "Saving..." : "Save profile"}
                </button>
              </form>
            </div>
          </div>
        )}

        <style>{`
          .profile-head {
            margin-bottom: 14px;
          }

          .profile-kicker {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: var(--pink-500);
            margin: 0 0 4px;
          }

          .profile-page-title {
            font-family: 'DM Serif Display', Georgia, serif;
            font-size: clamp(22px, 5vw, 30px);
            margin: 0;
            color: var(--text-primary);
          }

          .profile-error {
            padding: 12px 16px;
            border-radius: 14px;
            background: #fff0f0;
            border: 1px solid #ffd0d0;
            color: #c0392b;
            font-size: 13px;
            margin-bottom: 14px;
          }

          .profile-stack {
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding-bottom: 30px;
          }

          .profile-card {
            background: white;
            border-radius: 22px;
            border: 1px solid var(--border);
            box-shadow: var(--shadow-sm);
            overflow: hidden;
          }

          .profile-card-topline {
            height: 5px;
            background: linear-gradient(90deg, #ec2e93, #ff9bc8, #ffd6ea);
          }

          .profile-hero-body,
          .profile-section-card {
            padding: 18px 20px;
          }

          .profile-account-row {
            display: flex;
            align-items: center;
            gap: 14px;
            margin-bottom: 14px;
          }

          .profile-avatar {
            width: 52px;
            height: 52px;
            border-radius: 17px;
            flex-shrink: 0;
            background: linear-gradient(135deg, #ec2e93, #ff8fbd);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 22px;
            font-weight: 800;
            box-shadow: 0 4px 14px rgba(236,46,147,0.28);
          }

          .profile-account-text {
            flex: 1;
            min-width: 0;
          }

          .profile-name {
            margin: 0 0 2px;
            font-size: 16px;
            font-weight: 700;
            color: var(--text-primary);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .profile-email {
            margin: 0;
            font-size: 12px;
            color: var(--text-muted);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .profile-chip-btn,
          .profile-small-btn {
            padding: 7px 14px;
            border-radius: 10px;
            border: 1.5px solid var(--pink-300);
            background: var(--petal);
            color: var(--pink-700);
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
            flex-shrink: 0;
          }

          .profile-small-btn {
            padding: 6px 12px;
            font-size: 12px;
          }

          .profile-pill-row {
            display: flex;
            gap: 8px;
            overflow-x: auto;
            padding-bottom: 2px;
            scrollbar-width: none;
          }

          .profile-pill-row::-webkit-scrollbar {
            display: none;
          }

          .profile-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 999px;
            background: var(--bg-soft);
            border: 1px solid var(--border);
            white-space: nowrap;
            flex-shrink: 0;
            font-size: 12px;
            font-weight: 500;
            color: var(--text-secondary);
          }

          .profile-section-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 14px;
          }

          .profile-section-title {
            font-family: 'DM Serif Display', Georgia, serif;
            font-size: 18px;
            margin: 0 0 8px;
            color: var(--text-primary);
          }

          .profile-section-header .profile-section-title {
            margin-bottom: 0;
          }

          .profile-muted-text {
            margin: 0 0 14px;
            font-size: 12px;
            line-height: 1.5;
            color: var(--text-muted);
          }

          .profile-detail-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .profile-detail-box {
            padding: 12px 14px;
            border-radius: 14px;
            background: var(--petal);
            border: 1px solid var(--pink-200);
            min-width: 0;
          }

          .profile-detail-icon {
            font-size: 18px;
            margin-bottom: 4px;
          }

          .profile-detail-label,
          .profile-invite-label {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--pink-600);
            margin-bottom: 3px;
          }

          .profile-detail-value {
            margin: 0;
            font-size: 13px;
            font-weight: 600;
            color: var(--text-primary);
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .profile-member-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
          }

          .profile-member-row {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 11px 12px;
            border-radius: 14px;
            background: var(--bg-soft);
            border: 1px solid var(--border);
          }

          .profile-member-row.self {
            background: var(--petal);
            border-color: var(--pink-200);
          }

          .profile-member-avatar {
            width: 38px;
            height: 38px;
            border-radius: 13px;
            background: linear-gradient(135deg, #ff9bc8, #ffd6ea);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: 800;
            font-size: 14px;
            flex-shrink: 0;
          }

          .profile-member-avatar.owner {
            background: linear-gradient(135deg, #ec2e93, #ff8fbd);
          }

          .profile-member-main {
            flex: 1;
            min-width: 0;
          }

          .profile-member-name,
          .profile-member-email {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .profile-member-name {
            margin: 0 0 2px;
            font-size: 13px;
            font-weight: 700;
            color: var(--text-primary);
          }

          .profile-you {
            margin-left: 5px;
            font-size: 11px;
            color: var(--text-muted);
            font-weight: 400;
          }

          .profile-member-email {
            margin: 0;
            font-size: 11px;
            color: var(--text-muted);
          }

          .profile-role-pill {
            padding: 3px 8px;
            border-radius: 999px;
            background: white;
            border: 1px solid var(--border);
            color: var(--text-muted);
            font-size: 10px;
            font-weight: 700;
            flex-shrink: 0;
          }

          .profile-role-pill.owner {
            background: var(--pink-100);
            border-color: var(--pink-200);
            color: var(--pink-700);
          }

          .profile-waiting-row {
            padding: 12px;
            border-radius: 14px;
            border: 2px dashed var(--border);
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .profile-waiting-icon {
            width: 38px;
            height: 38px;
            border-radius: 13px;
            background: var(--bg-soft);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            flex-shrink: 0;
          }

          .profile-waiting-title {
            margin: 0 0 2px;
            font-size: 13px;
            font-weight: 700;
            color: var(--text-muted);
          }

          .profile-waiting-sub {
            margin: 0;
            font-size: 11px;
            color: var(--text-muted);
          }

          .profile-invite-box {
            padding: 14px 16px;
            border-radius: 16px;
            margin-bottom: 12px;
            background: linear-gradient(135deg, var(--petal), var(--pink-100));
            border: 1px solid var(--pink-200);
          }

          .profile-invite-code {
            font-family: 'DM Serif Display', Georgia, serif;
            font-size: 24px;
            letter-spacing: 0.12em;
            color: var(--text-primary);
            margin-bottom: 10px;
            word-break: break-word;
          }

          .profile-invite-link {
            padding: 9px 10px;
            border-radius: 12px;
            background: rgba(255,255,255,0.85);
            border: 1px solid var(--pink-200);
            font-size: 11px;
            color: var(--text-secondary);
            word-break: break-all;
            font-family: monospace;
          }

          .profile-action-row {
            display: flex;
            gap: 8px;
            flex-wrap: wrap;
          }

          .profile-primary-btn,
          .profile-secondary-btn,
          .profile-signout-btn,
          .profile-save-btn {
            width: 100%;
            padding: 12px 14px;
            border-radius: 14px;
            font-family: inherit;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
          }

          .profile-primary-btn {
            border: none;
            background: linear-gradient(135deg, #ec2e93, #ff6fa8);
            color: white;
            box-shadow: 0 4px 14px rgba(236,46,147,0.3);
          }

          .profile-primary-btn.success {
            background: linear-gradient(135deg, #27ae60, #2ecc71);
          }

          .profile-primary-btn:disabled,
          .profile-secondary-btn:disabled,
          .profile-save-btn:disabled {
            opacity: 0.65;
            cursor: not-allowed;
            box-shadow: none;
          }

          .profile-secondary-btn {
            border: 1.5px solid var(--border);
            background: white;
            color: var(--text-secondary);
          }

          .profile-note {
            margin: 12px 0 0;
            padding: 9px 12px;
            border-radius: 12px;
            background: var(--bg-soft);
            font-size: 12px;
            color: var(--text-muted);
            border: 1px solid var(--border);
          }

          .profile-note.compact {
            margin: 0 0 16px;
          }

          .profile-signout-card {
            border-color: #ffd0d0;
          }

          .profile-signout-btn {
            border: 1px solid #ffd0d0;
            background: #fff0f0;
            color: #c0392b;
          }

          .profile-modal-overlay {
            position: fixed;
            inset: 0;
            z-index: 1000;
            display: flex;
            align-items: flex-end;
            justify-content: center;
            background: rgba(45, 18, 40, 0.35);
            backdrop-filter: blur(4px);
            padding: 12px 10px calc(96px + env(safe-area-inset-bottom));
            box-sizing: border-box;
          }

          .profile-modal-sheet {
            width: 100%;
            max-width: 520px;
            max-height: calc(100dvh - 140px);
            overflow-y: auto;
            background: white;
            border-radius: 24px;
            padding: 8px 18px 24px;
            box-sizing: border-box;
            box-shadow: 0 18px 60px rgba(236, 46, 147, 0.22);
            animation: profileSlideUp 0.24s ease-out both;
            transform-origin: center bottom;
          }

          .profile-modal-handle {
            width: 40px;
            height: 4px;
            border-radius: 99px;
            background: var(--pink-200);
            margin: 12px auto 20px;
          }

          .profile-modal-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 20px;
          }

          .profile-modal-title {
            font-family: 'DM Serif Display', Georgia, serif;
            font-size: 22px;
            margin: 0;
            color: var(--text-primary);
          }

          .profile-modal-close {
            width: 34px;
            height: 34px;
            border-radius: 11px;
            border: none;
            background: var(--petal);
            cursor: pointer;
            font-size: 17px;
            color: var(--text-muted);
            flex-shrink: 0;
          }

          .profile-save-btn {
            border: none;
            background: linear-gradient(135deg, #ec2e93, #ff6fa8);
            color: white;
            box-shadow: 0 4px 16px rgba(236,46,147,0.35);
          }

          @keyframes profileSlideUp {
            from {
              transform: translateY(28px);
              opacity: 0;
            }
            to {
              transform: translateY(0);
              opacity: 1;
            }
          }

          @media (min-width: 768px) {
            .profile-stack {
              gap: 16px;
              padding-bottom: 40px;
            }

            .profile-hero-body,
            .profile-section-card {
              padding: 22px 24px;
            }

            .profile-detail-grid {
              grid-template-columns: repeat(4, minmax(0, 1fr));
            }

            .profile-primary-btn,
            .profile-secondary-btn {
              width: auto;
              padding: 12px 22px;
            }

            .profile-modal-overlay {
              align-items: center;
              padding: 24px;
            }

            .profile-modal-sheet {
              border-radius: 28px;
              max-height: calc(100dvh - 80px);
              padding: 10px 28px 28px;
              animation: profilePopIn 0.22s ease-out both;
              transform-origin: center center;
            }

            @keyframes profilePopIn {
              from {
                transform: translateY(-22px) scale(0.98);
                opacity: 0;
              }
              to {
                transform: translateY(-40px) scale(1);
                opacity: 1;
              }
            }
          }
        `}</style>
      </AppShell>
    </ProtectedRoute>
  );
}
