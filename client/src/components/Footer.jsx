import { Link } from "react-router-dom";
import { FiGithub } from "react-icons/fi";
import { Logo } from "./Navbar";

const COLS = [
  { title: "Community", links: [["/content", "Read articles"], ["/doubts", "Ask a question"], ["/seminars", "Seminars"]] },
  { title: "AI tools", links: [["/analyze", "School of thought"], ["/argument-map", "Argument map"], ["/research", "Research & results"]] },
  { title: "Account", links: [["/login", "Log in"], ["/signup", "Create an account"]] },
];

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper/80">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/60">
            A place to read, question and argue well, with tools that help you see how an argument is built.
          </p>
          <a
            href="https://github.com/Utkarsh-Srivastava29/PhilosophyHub"
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm text-paper/70 hover:text-paper"
          >
            <FiGithub /> Source on GitHub
          </a>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-paper/50">{c.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="hover:text-paper">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-paper/50 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} PhilosophyHub</span>
          <span className="font-serif italic">“The unexamined life is not worth living.” · Socrates</span>
        </div>
      </div>
    </footer>
  );
}
