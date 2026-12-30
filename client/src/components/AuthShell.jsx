import { Link } from "react-router-dom";
import Solid3D from "./Solid3D";

/** Two-column layout for the login and signup pages. */
export default function AuthShell({ title, subtitle, children, quote, author }) {
  return (
    <section className="container-page grid min-h-[calc(100vh-4rem)] items-center gap-12 py-12 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-3xl bg-ink p-12 text-paper lg:flex lg:min-h-[36rem] lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />
        <div aria-hidden className="aurora absolute -bottom-32 -left-24 h-96 w-96 rounded-full opacity-20" />
        <div aria-hidden className="absolute -right-4 -top-4 h-64 w-64 opacity-90">
          <Solid3D morph color="#faf7f2" accent="#e9a27f" />
        </div>
        <Link to="/" className="relative font-serif text-xl font-semibold">PhilosophyHub</Link>
        <blockquote className="relative">
          <p className="font-serif text-3xl leading-snug">“{quote}”</p>
          <footer className="mt-4 text-sm text-paper/60">— {author}</footer>
        </blockquote>
        <ul className="relative space-y-2 text-sm text-paper/70">
          <li>• Read and write philosophy</li>
          <li>• Ask questions, get philosophers’ answers</li>
          <li>• Map arguments and hear them read aloud, in English or Hindi</li>
        </ul>
      </div>
      <div className="flip-in mx-auto w-full max-w-md">
        <h1 className="font-serif text-4xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-2 text-ink-soft">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
