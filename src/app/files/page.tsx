"use client";

import { AppShell } from "@/src/components/AppShell";
import { FloatingFab } from "@/src/components/FloatingFab";
import { ProtectedRoute } from "@/src/components/ProtectedRoute";
import { ResponsiveSheet } from "@/src/components/ResponsiveSheet";
import "@/src/components/responsive-sheet.css";
import { useAuth } from "@/src/contexts/AuthContext";
import { db, storage } from "@/src/lib/firebase";
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useEffect, useState } from "react";

type FileItem = { id: string; name: string; type: string; size: number; downloadURL: string; storagePath: string; };

function fileIcon(type: string) {
  if (type.startsWith("image/")) return "🖼";
  if (type.includes("pdf")) return "📄";
  if (type.includes("word") || type.includes("document")) return "📝";
  if (type.includes("sheet") || type.includes("excel")) return "📊";
  return "📎";
}

function fmtSize(s: number) {
  if (s < 1024) return `${s} B`;
  if (s < 1048576) return `${(s/1024).toFixed(1)} KB`;
  return `${(s/1048576).toFixed(1)} MB`;
}

export default function FilesPage() {
  const { user } = useAuth();
  const [weddingId, setWeddingId]     = useState("");
  const [files, setFiles]             = useState<FileItem[]>([]);
  const [sheetOpen, setSheetOpen]     = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading]         = useState(true);
  const [uploading, setUploading]     = useState(false);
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
    return onSnapshot(query(collection(db,"weddings",weddingId,"files"), orderBy("createdAt","desc")),
      (snap) => setFiles(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FileItem,"id">) }))),
      () => setError("Failed to load files.")
    );
  }, [weddingId]);

  const closeSheet = () => setSheetOpen(false);

  const uploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weddingId || !selectedFile) return;
    if (selectedFile.size > 10 * 1024 * 1024) { setError("File must be below 10MB."); return; }
    setUploading(true);
    try {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      const storagePath = `weddings/${weddingId}/files/${Date.now()}_${safeName}`;
      const fileRef = ref(storage, storagePath);
      await uploadBytes(fileRef, selectedFile);
      const downloadURL = await getDownloadURL(fileRef);
      await addDoc(collection(db,"weddings",weddingId,"files"), { name: selectedFile.name, type: selectedFile.type||"unknown", size: selectedFile.size, downloadURL, storagePath, createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      setSelectedFile(null);
      const el = document.getElementById("file-upload") as HTMLInputElement|null;
      if (el) el.value = "";
      closeSheet();
    } catch { setError("Failed to upload file."); }
    finally { setUploading(false); }
  };

  const deleteFile = async (file: FileItem) => {
    if (!weddingId) return;
    try { await deleteObject(ref(storage, file.storagePath)); await deleteDoc(doc(db,"weddings",weddingId,"files",file.id)); }
    catch { setError("Failed to delete file."); }
  };

  const totalSize = files.reduce((s,f) => s + Number(f.size||0), 0);

  return (
    <ProtectedRoute>
      <AppShell>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--pink-500)", marginBottom: 4 }}>⊡ Shared files</div>
          <h1 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: "clamp(24px, 5vw, 32px)", margin: "0 0 6px", color: "var(--text-primary)" }}>Files</h1>
          {files.length > 0 && <p style={{ fontSize: 13, color: "var(--text-muted)", margin: 0 }}>{files.length} file{files.length !== 1 ? "s" : ""} · {fmtSize(totalSize)} total</p>}
        </div>

        {loading && <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 36 }} className="heartbeat">💍</div></div>}
        {error && <div style={{ padding: "12px 16px", borderRadius: 14, background: "#fff0f0", border: "1px solid #ffd0d0", color: "#c0392b", fontSize: 14, marginBottom: 16 }}>{error}</div>}

        {!loading && !error && (
          <>
            {files.length === 0 && (
              <div style={{ padding: "60px 20px", textAlign: "center", borderRadius: 20, border: "2px dashed var(--border)", color: "var(--text-muted)", fontSize: 14, background: "white" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>📁</div>
                No files yet. Tap + to upload contracts, photos & more!
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: "140px" }}>
              {files.map((file) => (
                <div key={file.id} style={{ background: "white", borderRadius: 18, padding: "16px 18px", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--petal)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
                    {fileIcon(file.type)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: "0 0 3px", fontSize: 14, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</p>
                    <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>{fmtSize(Number(file.size||0))}</p>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <a href={file.downloadURL} target="_blank" rel="noreferrer" style={{ padding: "7px 12px", borderRadius: 10, background: "var(--petal)", color: "var(--pink-700)", fontSize: 12, fontWeight: 600, textDecoration: "none", border: "1px solid var(--pink-200)" }}>Open</a>
                    <button onClick={() => deleteFile(file)} style={{ width: 32, height: 32, borderRadius: 10, border: "none", background: "#fff0f0", color: "#e74c3c", cursor: "pointer", fontSize: 14 }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && !error && <FloatingFab onClick={() => setSheetOpen(true)} />}

        <ResponsiveSheet open={sheetOpen} onClose={closeSheet} title="Upload file">
          <form onSubmit={uploadFile}>
            <label htmlFor="file-upload" style={{
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: 10, padding: "32px 20px", borderRadius: 18, marginBottom: 20,
              border: "2px dashed var(--pink-300)", background: "var(--petal)",
              cursor: "pointer", textAlign: "center",
            }}>
              <span style={{ fontSize: 32 }}>📎</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--pink-700)" }}>{selectedFile ? selectedFile.name : "Tap to choose a file"}</span>
              {selectedFile && <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{fmtSize(selectedFile.size)}</span>}
              {!selectedFile && <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Contracts, photos, quotes · max 10 MB</span>}
            </label>
            <input id="file-upload" type="file" style={{ display: "none" }} onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} required />

            <button type="submit" disabled={uploading || !selectedFile} style={{ width: "100%", padding: "14px", borderRadius: 16, border: "none", fontFamily: "inherit", background: !selectedFile || uploading ? "var(--pink-200)" : "linear-gradient(135deg, #ec2e93, #ff6fa8)", color: "white", fontSize: 15, fontWeight: 700, cursor: !selectedFile || uploading ? "not-allowed" : "pointer", boxShadow: !selectedFile || uploading ? "none" : "0 4px 16px rgba(236,46,147,0.35)" }}>
              {uploading ? "Uploading…" : "Upload ⊡"}
            </button>
          </form>
        </ResponsiveSheet>
      </AppShell>
    </ProtectedRoute>
  );
}
