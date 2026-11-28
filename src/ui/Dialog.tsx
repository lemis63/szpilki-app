import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Okno modalne na natywnym <dialog> (fokus, Esc, tło blokujące — z przeglądarki, iOS Safari 15.4+).
 * Zamknięcie Esc / tłem woła onClose.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal?.();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // klik w tło
      }}
      className="m-auto w-full max-w-md rounded-lg border border-border bg-surface p-0 text-text shadow-card backdrop:bg-text/50"
    >
      {open && (
        <div className="flex flex-col gap-4 p-5">
          <h2 className="text-lg font-semibold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
