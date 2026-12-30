import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowRight, FiBookOpen, FiCornerDownLeft, FiCpu, FiFileText, FiGitBranch, FiHelpCircle, FiHome, FiLogIn,
  FiSearch, FiUser, FiUserPlus, FiUsers,
} from "react-icons/fi";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";

const PaletteContext = createContext({ open: () => {} });
export const usePalette = () => useContext(PaletteContext);

const PAGES = [
  { label: "Home", hint: "Start page", to: "/", icon: FiHome },
  { label: "Read articles", hint: "Essays from the community", to: "/content", icon: FiBookOpen },
  { label: "Ask a question", hint: "Questions and answers", to: "/doubts", icon: FiHelpCircle },
  { label: "Seminars", hint: "Live sessions", to: "/seminars", icon: FiUsers },
  { label: "Analyze a passage", hint: "Which school of thought is it?", to: "/analyze", icon: FiCpu },
  { label: "Map an argument", hint: "Thesis, claims, objections, replies", to: "/argument-map", icon: FiGitBranch },
];

/** A ⌘K / Ctrl+K search box for jumping to any page or article. */
export function CommandPaletteProvider({ children }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement?.tagName || "") &&
        !document.activeElement?.isContentEditable) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <PaletteContext.Provider value={{ open }}>
      {children}
      {isOpen && <Palette onClose={() => setOpen(false)} />}
    </PaletteContext.Provider>
  );
}

function Palette({ onClose }) {
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const [q, setQ] = useState("");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setArticles([]);
      return undefined;
    }
    setLoading(true);
    const t = setTimeout(() => {
      api(`/api/content?limit=6&search=${encodeURIComponent(term)}`)
        .then((d) => setArticles(d.contents || []))
        .catch(() => setArticles([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const account = isLoggedIn
      ? [{ label: "Your profile", hint: user?.name || "", to: user?.userType === "philosopher" ? "/philosopher-profile" : "/profile", icon: FiUser }]
      : [
          { label: "Log in", hint: "Welcome back", to: "/login", icon: FiLogIn },
          { label: "Create an account", hint: "Join free", to: "/signup", icon: FiUserPlus },
        ];
    const pages = [...PAGES, ...account]
      .filter((p) => !term || `${p.label} ${p.hint}`.toLowerCase().includes(term))
      .map((p) => ({ ...p, group: "Go to" }));
    const found = articles.map((a) => ({
      label: a.title, hint: `${a.category} · ${a.author?.name || ""}`, to: `/content/${a._id}`, icon: FiFileText, group: "Articles",
    }));
    return [...found, ...pages];
  }, [q, articles, isLoggedIn, user]);

  useEffect(() => setActive(0), [q, articles.length]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = null;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button aria-label="Close search" className="animate-fade absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-[0_30px_80px_-20px_rgba(31,26,23,0.45)]">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <FiSearch className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search articles or jump to a page…"
            className="h-14 w-full bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[active] ? `palette-${active}` : undefined}
          />
          {loading && <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent" />}
          <kbd className="hidden shrink-0 rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted sm:block">Esc</kbd>
        </div>
        <ul id="palette-list" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-muted">{loading ? "Searching…" : `Nothing found for “${q}”.`}</li>
          )}
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={`${item.group}-${item.to}`} role="presentation">
                {header && <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-widest text-muted">{header}</div>}
                <button
                  id={`palette-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    i === active ? "bg-paper-2" : ""
                  }`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${i === active ? "bg-ink text-paper" : "bg-paper-2 text-ink-soft"}`}>
                    <Icon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{item.label}</span>
                    {item.hint && <span className="block truncate text-xs text-muted">{item.hint}</span>}
                  </span>
                  {i === active ? <FiCornerDownLeft className="shrink-0 text-muted" /> : <FiArrowRight className="shrink-0 text-line" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-4 border-t border-line bg-paper px-4 py-2.5 text-[11px] text-muted">
          <span><kbd className="font-sans">↑ ↓</kbd> to move</span>
          <span><kbd className="font-sans">Enter</kbd> to open</span>
          <span className="ml-auto">Press <kbd className="font-sans">/</kbd> anywhere to search</span>
        </div>
      </div>
    </div>
  );
}
