"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "info" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  toast: {
    info: (message: string, duration?: number) => void;
    success: (message: string, duration?: number) => void;
    warning: (message: string, duration?: number) => void;
    error: (message: string, duration?: number) => void;
  };
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TOAST_THEMES: Record<
  ToastType,
  {
    bg: string;
    border: string;
    accent: string;
    text: string;
    iconColor: string;
  }
> = {
  success: {
    bg: "#ecfdf5",
    border: "#a7f3d0",
    accent: "#10b981",
    text: "#065f46",
    iconColor: "#059669",
  },
  warning: {
    bg: "#fffbeb",
    border: "#fde68a",
    accent: "#f59e0b",
    text: "#92400e",
    iconColor: "#d97706",
  },
  error: {
    bg: "#fef2f2",
    border: "#fecaca",
    accent: "#ef4444",
    text: "#991b1b",
    iconColor: "#dc2626",
  },
  info: {
    bg: "#ffffff",
    border: "#e2e8f0",
    accent: "#000000",
    text: "#111827",
    iconColor: "#111827",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      setToasts((prev) => [
        ...prev.filter((t) => !(t.message === message && t.type === type)),
        { id, message, type },
      ]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          removeToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
    },
    [removeToast],
  );

  const toast = {
    info: (msg: string, dur?: number) => showToast(msg, "info", dur),
    success: (msg: string, dur?: number) => showToast(msg, "success", dur),
    warning: (msg: string, dur?: number) => showToast(msg, "warning", dur),
    error: (msg: string, dur?: number) => showToast(msg, "error", dur),
  };

  return (
    <ToastContext.Provider value={{ showToast, toast }}>
      {children}
      {/* Toast Notification Container */}
      <div
        role="region"
        aria-live="polite"
        aria-label="Notifications"
        style={{
          position: "fixed",
          top: 84,
          right: 20,
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          maxWidth: 400,
          width: "calc(100vw - 40px)",
          pointerEvents: "none",
        }}
      >
        {toasts.map((item) => {
          const theme = TOAST_THEMES[item.type] || TOAST_THEMES.info;
          const icon =
            item.type === "success" ? (
              <CheckCircle2 size={18} color={theme.iconColor} style={{ flexShrink: 0, marginTop: 1 }} />
            ) : item.type === "warning" ? (
              <AlertTriangle size={18} color={theme.iconColor} style={{ flexShrink: 0, marginTop: 1 }} />
            ) : item.type === "error" ? (
              <AlertCircle size={18} color={theme.iconColor} style={{ flexShrink: 0, marginTop: 1 }} />
            ) : (
              <Info size={18} color={theme.iconColor} style={{ flexShrink: 0, marginTop: 1 }} />
            );

          return (
            <div
              key={item.id}
              data-toast-item="true"
              style={{
                pointerEvents: "auto",
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: "13px 16px",
                backgroundColor: theme.bg,
                color: theme.text,
                border: `1px solid ${theme.border}`,
                borderLeft: `4px solid ${theme.accent}`,
                borderRadius: 0,
                boxShadow: "0 12px 28px -6px rgba(0, 0, 0, 0.12)",
                animation: "toastSlideIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
              }}
            >
              {icon}
              <div
                style={{
                  flex: 1,
                  fontSize: "0.86rem",
                  lineHeight: "1.45",
                  fontWeight: 700,
                  color: theme.text,
                }}
              >
                {item.message}
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                aria-label="Close notification"
                style={{
                  background: "transparent",
                  border: "none",
                  padding: 2,
                  margin: "-2px -4px 0 0",
                  cursor: "pointer",
                  color: theme.text,
                  opacity: 0.65,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.65")}
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
      <style jsx global>{`
        @keyframes toastSlideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
