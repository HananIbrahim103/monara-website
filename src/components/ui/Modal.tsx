"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "./Icons";

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="reveal relative flex max-h-[88vh] w-full max-w-3xl flex-col rounded-t-2xl bg-cream-50 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-cream-200 px-6 py-4">
          <h3 className="text-2xl">{title}</h3>
          <button className="rounded-full p-2 hover:bg-cream-100" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && <div className="border-t border-cream-200 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
