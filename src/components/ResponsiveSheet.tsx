"use client";

import type React from "react";

type ResponsiveSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
};

export function ResponsiveSheet({ open, onClose, title, children }: ResponsiveSheetProps) {
  if (!open) return null;

  return (
    <div className="responsiveSheetOverlay" onClick={onClose}>
      <div className="responsiveSheetPanel" onClick={(e) => e.stopPropagation()}>
        <div className="responsiveSheetHandle" />

        <div className="responsiveSheetHeader">
          <h2 className="responsiveSheetTitle">{title}</h2>
          <button type="button" onClick={onClose} className="responsiveSheetClose" aria-label="Close">
            ✕
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
