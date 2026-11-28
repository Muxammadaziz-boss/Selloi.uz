"use client";

import { useCallback, useEffect, useState } from "react";

interface UseDashboardPreferencesParams {
  initialTelegramUserId?: number;
  setSuccess: (msg: string) => void;
}

/**
 * Manages persisted UI preferences (theme, font, sidebar state, custom logo, avatar state).
 */
export function useDashboardPreferences({
  initialTelegramUserId = 0,
  setSuccess,
}: UseDashboardPreferencesParams) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [appFont, setAppFont] = useState<string>("olline");
  const [logoUrl, setLogoUrl] = useState<string>("/logo.svg");
  const [customLogoInput, setCustomLogoInput] = useState("");
  const [activeAdminTelegramId] = useState<number>(initialTelegramUserId);
  const [navAvatarError, setNavAvatarError] = useState(false);
  const [profileAvatarError, setProfileAvatarError] = useState(false);

  const applyTheme = useCallback((next: "light" | "dark") => {
    setTheme(next);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", next);
      document.documentElement.setAttribute("data-bs-theme", next);
      if (next === "light") {
        document.documentElement.classList.remove("theme-dark");
        document.documentElement.classList.add("theme-light");
      } else {
        document.documentElement.classList.remove("theme-light");
        document.documentElement.classList.add("theme-dark");
      }
    }
    try {
      localStorage.setItem("ai_sales_theme", next);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === "dark" ? "light" : "dark");
  }, [applyTheme, theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
  }, [theme]);

  useEffect(() => {
    try {
      const savedStyle = localStorage.getItem("ai_sales_ui_style");
      document.documentElement.setAttribute(
        "data-ui-style",
        savedStyle === "ios" || savedStyle === "tabler" ? savedStyle : "tabler"
      );
      const savedFont = localStorage.getItem("ai_sales_app_font") || "quicksand";
      setAppFont(savedFont);
      document.documentElement.setAttribute("data-font", savedFont);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("ai_sales_theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        applyTheme(savedTheme);
      }
      const savedCollapsed = localStorage.getItem("ai_sales_sidebar_collapsed");
      if (savedCollapsed !== null) {
        setSidebarCollapsed(savedCollapsed === "true");
      }
      const savedLogo = localStorage.getItem("ai_sales_custom_logo");
      if (savedLogo) {
        setLogoUrl(savedLogo);
        setCustomLogoInput(savedLogo);
      }
    } catch {}
  }, [applyTheme]);

  const handleSelectFont = useCallback((fontId: string) => {
    setAppFont(fontId);
    document.documentElement.setAttribute("data-font", fontId);
    try {
      localStorage.setItem("ai_sales_app_font", fontId);
    } catch {}
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("ai_sales_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleLogoUpload = useCallback(
    (file: File) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === "string" && result) {
          setLogoUrl(result);
          setCustomLogoInput(result);
          try {
            localStorage.setItem("ai_sales_custom_logo", result);
          } catch {}
          setSuccess("Logotip muvaffaqiyatli o'rnatildi!");
        }
      };
      reader.readAsDataURL(file);
    },
    [setSuccess]
  );

  const handleSaveLogoUrl = useCallback(
    (url: string) => {
      const trimmed = url.trim() || "/logo.svg";
      setLogoUrl(trimmed);
      try {
        if (trimmed === "/logo.svg") {
          localStorage.removeItem("ai_sales_custom_logo");
        } else {
          localStorage.setItem("ai_sales_custom_logo", trimmed);
        }
      } catch {}
      setSuccess("Logotip yangilandi!");
    },
    [setSuccess]
  );

  return {
    sidebarCollapsed,
    setSidebarCollapsed,
    toggleSidebar,
    theme,
    applyTheme,
    toggleTheme,
    appFont,
    handleSelectFont,
    logoUrl,
    customLogoInput,
    setCustomLogoInput,
    handleLogoUpload,
    handleSaveLogoUrl,
    activeAdminTelegramId,
    navAvatarError,
    setNavAvatarError,
    profileAvatarError,
    setProfileAvatarError,
  };
}
