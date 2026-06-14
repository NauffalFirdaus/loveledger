"use client";

import type React from "react";

type FloatingFabProps = {
  onClick: () => void;
  label?: string;
};

export function FloatingFab({ onClick, label = "+" }: FloatingFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="floatingFab"
      aria-label="Add"
      onMouseOver={(e) => {
        e.currentTarget.style.transform = "scale(1.08)";
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = "scale(1)";
      }}
    >
      {label}
    </button>
  );
}
