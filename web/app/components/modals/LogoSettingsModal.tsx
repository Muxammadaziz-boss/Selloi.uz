"use client";

import React, { useEffect, useState } from "react";
import { IconSparkles } from "@tabler/icons-react";

function AppLogoPreview({
  src,
  size = "md",
  className = "",
}: {
  src?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const currentSrc = src || "/logo.svg";

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const dims = {
    sm: { size: 28 },
    md: { size: 38 },
    lg: { size: 52 },
    xl: { size: 68 },
  }[size];

  if (imgError) {
    return (
      <span
        className={`avatar bg-primary text-white rounded-3 shadow-sm ${className}`}
        style={{
          width: dims.size,
          height: dims.size,
          minWidth: dims.size,
        }}
      >
        <IconSparkles size={Math.round(dims.size * 0.55)} />
      </span>
    );
  }

  return (
    <div
      className={`app-brand-logo-container ${className}`}
      style={{
        width: dims.size,
        height: dims.size,
        minWidth: dims.size,
      }}
    >
      <img
        src={currentSrc}
        alt="Brand Logo"
        width={dims.size}
        height={dims.size}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
        onError={() => setImgError(true)}
      />
    </div>
  );
}

export interface LogoSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  logoUrl: string;
  customLogoInput: string;
  setCustomLogoInput: (val: string) => void;
  onSaveLogoUrl: (url: string) => void;
  onLogoUpload: (file: File) => void;
}

export function LogoSettingsModal({
  isOpen,
  onClose,
  logoUrl,
  customLogoInput,
  setCustomLogoInput,
  onSaveLogoUrl,
  onLogoUpload,
}: LogoSettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal modal-blur fade show d-block"
      role="dialog"
      aria-modal="true"
      aria-label="Kompaniya Logotipini Sozlash"
      tabIndex={-1}
      style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
    >
      <div className="modal-dialog modal-dialog-centered" role="document">
        <div className="modal-content border-0 shadow-lg" style={{ background: "var(--bg-surface-elevated)", borderRadius: 16 }}>
          <div className="modal-header border-bottom border-subtle">
            <h5 className="modal-title text-primary d-flex align-items-center gap-2">
              <span>Kompaniya Logotipini Sozlash</span>
            </h5>
            <button type="button" className="btn-close" aria-label="Yopish" onClick={onClose} />
          </div>
          <div className="modal-body">
            <div className="text-center mb-4 p-3 rounded" style={{ background: "var(--bg-canvas)" }}>
              <div className="text-secondary small mb-2">Joriy logotip ko&apos;rinishi:</div>
              <AppLogoPreview src={customLogoInput || logoUrl} size="xl" />
            </div>

            <div className="mb-3">
              <label className="form-label text-secondary small">Fayl yuklash (PNG, SVG, JPG, WebP):</label>
              <input
                type="file"
                accept="image/*"
                className="linear-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onLogoUpload(file);
                }}
              />
            </div>

            <div className="mb-3">
              <label className="form-label text-secondary small">Yoki Logotip URL manzili:</label>
              <div className="d-flex gap-2">
                <input
                  type="text"
                  className="linear-input"
                  placeholder="/logo.svg yoki https://..."
                  value={customLogoInput}
                  onChange={(e) => setCustomLogoInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => onSaveLogoUrl(customLogoInput)}
                >
                  Qo&apos;llash
                </button>
              </div>
            </div>
          </div>
          <div className="modal-footer border-top border-subtle d-flex justify-content-between">
            <button
              type="button"
              className="btn btn-ghost-secondary btn-sm"
              onClick={() => {
                onSaveLogoUrl("/logo.svg");
                setCustomLogoInput("/logo.svg");
              }}
            >
              Standart logotip
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onSaveLogoUrl(customLogoInput);
                onClose();
              }}
            >
              Tayyor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
