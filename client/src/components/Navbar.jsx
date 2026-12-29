import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiMenu, FiX, FiLogOut } from "react-icons/fi";
import { useAuth } from "../contexts/AuthContext";

const LINKS = [
  { to: "/content", label: "Read" },
  { to: "/doubts", label: "Ask" },
  { to: "/seminars", label: "Seminars" },
  { to: "/analyze", label: "Analyze" },
  { to: "/argument-map", label: "Argument Map" },
  { to: "/research", label: "Research" },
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
    <header
      className={`sticky top-0 z-50 border-b transition ${
        scrolled ? "border-line bg-paper/85 backdrop-blur-md" : "border-transparent bg-paper"
      }`}
    >
      <nav className="container-page flex h-16 items-center justify-between gap-4" aria-label="Main">
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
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

        <button
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <FiX /> : <FiMenu />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-paper lg:hidden">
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
