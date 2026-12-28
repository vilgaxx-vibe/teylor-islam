import { ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** Чуть дольше анимации закрытия (--animate-dialog-out в index.css). */
const CLOSE_MS = 200;

interface ModalProps {
  open: boolean;
  /** Нажатие на затемнённый фон. */
  onBackdropClick: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

/** Окно поверх страницы: плавно появляется и плавно закрывается. */
export function Modal({ open, onBackdropClick, labelledBy, className = '', children }: ModalProps) {
  const [isMounted, setIsMounted] = useState(open);
  // Пока окно закрывается, показываем то, что в нём было, чтобы содержимое не мигало
  const lastChildren = useRef(children);
  if (open) lastChildren.current = children;

  useEffect(() => {
    if (open) {
      setIsMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setIsMounted(false), CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open && !isMounted) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-light-on-background/40 px-4 py-6 ${
        open ? 'animate-fade-in' : 'animate-fade-out pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      inert={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackdropClick();
      }}
    >
      <div
        className={`w-full max-w-md rounded-xl border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col ${className} ${
          open ? 'animate-dialog-in' : 'animate-dialog-out'
        }`}
      >
        {open ? children : lastChildren.current}
      </div>
    </div>,
    document.body
  );
}
