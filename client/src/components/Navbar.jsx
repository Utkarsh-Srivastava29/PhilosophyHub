import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiMenu, FiX, FiLogOut, FiSearch } from "react-icons/fi";
import { usePalette } from "./CommandPalette";
import { useAuth } from "../contexts/AuthContext";

const LINKS = [
  { to: "/content", label: "Read" },
  { to: "/doubts", label: "Ask" },
  { to: "/seminars", label: "Seminars" },
  { to: "/analyze", label: "Analyze" },
  { to: "/argument-map", label: "Argument Map" },
];

export function Logo({ light = false }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="PhilosophyHub home">
      <span
        className={`grid h-9 w-9 place-items-center rounded-xl font-serif text-lg font-bold transition group-hover:rotate-[-6deg] ${
          light ? "bg-paper text-ink" : "bg-ink text-paper"
        }`}
      >
        φ
      </span>
      <span className={`font-serif text-xl font-semibold tracking-tight ${light ? "text-paper" : "text-ink"}`}>
        PhilosophyHub
      </span>
    </Link>
  );
}

const Navbar = () => {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const palette = usePalette();
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const profileRoute = user?.userType === "philosopher" ? "/philosopher-profile" : "/profile";
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition ${
      isActive ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-2 hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-50 h-16">
      <nav
        aria-label="Main"
        className={`absolute inset-x-0 mx-auto flex items-center justify-between gap-4 transition-all duration-500 ease-[cubic-bezier(.2,.7,.2,1)] ${
          scrolled
            ? "top-3 mx-3 h-14 max-w-5xl rounded-full lg:mx-auto border border-line/80 bg-white/75 px-3 pl-4 shadow-[0_10px_40px_-15px_rgba(31,26,23,0.3)] backdrop-blur-xl"
            : "top-0 h-16 max-w-6xl border border-transparent bg-transparent px-5 sm:px-8"
        }`}
      >
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            onClick={palette.open}
            className="group flex items-center gap-2 rounded-full border border-line bg-white/80 py-1.5 pl-3 pr-1.5 text-xs text-muted transition hover:border-ink/30 hover:text-ink"
            aria-label="Search"
          >
            <FiSearch />
            <span className="hidden xl:inline">Search</span>
            <kbd className="rounded-md border border-line bg-paper px-1.5 py-0.5 font-sans text-[10px]">{mac ? "⌘" : "Ctrl"} K</kbd>
          </button>
          {isLoggedIn ? (
            <>
              <NavLink to={profileRoute} className="btn-ghost btn-sm !py-1.5 !pl-1.5">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || "?"}
                </span>
                <span className="max-w-[9rem] truncate">{user?.name || "Profile"}</span>
              </NavLink>
              <button onClick={handleLogout} className="btn-ghost btn-sm" aria-label="Log out">
                <FiLogOut /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary btn-sm">
                Join free
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
        <button onClick={palette.open} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white" aria-label="Search">
          <FiSearch />
        </button>
        <button
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <FiX /> : <FiMenu />}
        </button>
        </div>
      </nav>

      {open && (
        <div className={`animate-pop absolute inset-x-3 ${scrolled ? "top-[4.5rem]" : "top-16"} rounded-3xl border border-line bg-white/95 shadow-xl backdrop-blur-xl lg:hidden`}>
          <div className="container-page flex flex-col gap-1 py-4">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-3 flex gap-2 border-t border-line pt-4">
              {isLoggedIn ? (
                <>
                  <Link to={profileRoute} className="btn-ghost flex-1">
                    {user?.name || "Profile"}
                  </Link>
                  <button onClick={handleLogout} className="btn-primary flex-1">
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-ghost flex-1">
                    Log in
                  </Link>
                  <Link to="/signup" className="btn-primary flex-1">
                    Join free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
