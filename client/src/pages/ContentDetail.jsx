import { useEffect, useState } from "react";
import Solid3D from "../components/Solid3D";
import { SplitReveal } from "../components/Motion";
import { useParams, useNavigate, Link } from "react-router-dom";
import { FiArrowLeft, FiHeart, FiClock, FiCpu, FiMessageCircle } from "react-icons/fi";
import { toast } from "../utils/toast";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { categoryTone } from "../lib/tone";
import { EmptyState, Spinner } from "../components/ui/States";

export default function ContentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiking, setIsLiking] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [posting, setPosting] = useState(false);
  const [school, setSchool] = useState(null);
  const [analysing, setAnalysing] = useState(false);

  useEffect(() => {
    setLoading(true);
    api(`/api/content/${id}`)
      .then((d) => setContent(d.content))
      .catch(() => setContent(null))
      .finally(() => setLoading(false));
  }, [id]);

  const me = user?._id || user?.id;
  const liked =
    content?.isLiked ?? (Boolean(me) && (content?.likes || []).some((l) => String(l?.user?._id || l?.user || l) === String(me)));

  const handleLike = async () => {
    if (!isLoggedIn) {
      toast.warning("Log in to like articles");
      return navigate("/login");
    }
    setIsLiking(true);
    try {
      const d = await api(`/api/content/${id}/like`, { method: "POST" });
      setContent((prev) => ({ ...prev, likeCount: d.likeCount, isLiked: d.isLiked }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsLiking(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      const d = await api(`/api/content/${id}/comment`, { method: "POST", body: { text: commentText } });
      setContent((prev) => ({ ...prev, comments: [...(prev.comments || []), d.comment] }));
      setCommentText("");
    } catch (err) {
      toast.error(err.message || "Could not post the comment");
    } finally {
      setPosting(false);
    }
  };

  const analyse = async () => {
    setAnalysing(true);
    try {
      setSchool(await api("/api/ai/school", { method: "POST", body: { text: content.fullContent.slice(0, 6000) } }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalysing(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page max-w-3xl animate-pulse py-16">
        <div className="h-5 w-28 rounded-full bg-paper-2" />
        <div className="mt-6 h-12 w-4/5 rounded bg-paper-2" />
        <div className="mt-4 h-5 w-full rounded bg-paper-2" />
        <div className="mt-10 space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-4 rounded bg-paper-2" />
          ))}
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="container-page py-20">
        <EmptyState title="Article not found" action={<Link to="/content" className="btn-primary">Back to articles</Link>}>
          It may have been removed by its author.
        </EmptyState>
      </div>
    );
  }

  const likeCount = content.likeCount ?? content.likes?.length ?? 0;
  const paragraphs = (content.fullContent || "").split(/\n+/).filter((p) => p.trim());
  const readTime = content.readTime || Math.max(1, Math.round((content.fullContent || "").split(/\s+/).length / 200));

  return (
    <article className="pb-10">
      <header className="relative -mt-16 overflow-hidden border-b border-line pt-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="aurora absolute -right-[10%] -top-[60%] h-[34rem] w-[34rem] rounded-full opacity-60" />
          <div className="grain absolute inset-0" />
        </div>
        <div aria-hidden className="animate-float pointer-events-none absolute right-[3%] top-24 hidden h-56 w-56 opacity-70 xl:block">
          <Solid3D shape="dodecahedron" />
        </div>
        <div className="container-page relative max-w-3xl py-12 sm:py-16">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
            <FiArrowLeft /> Back
          </button>
          <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-muted">
            <span className={`badge ${categoryTone(content.category)}`}>{content.category}</span>
            <span className="inline-flex items-center gap-1.5">
              <FiClock /> {readTime} min read
            </span>
          </div>
          <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight sm:text-5xl"><SplitReveal text={content.title} step={45} /></h1>
          <p className="animate-rise mt-5 font-serif text-xl italic leading-relaxed text-ink-soft [animation-delay:300ms]">{content.description}</p>
          <div className="mt-8 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-accent font-semibold text-white">
              {content.author?.name?.charAt(0)?.toUpperCase() || "A"}
            </span>
            <div>
              <p className="font-semibold">{content.author?.name || "Anonymous"}</p>
              <p className="text-sm text-muted">
                {new Date(content.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="container-page max-w-3xl">
        <div className="prose-body py-10 font-serif text-[1.15rem]">
          {paragraphs.map((p, i) => (
            <p key={i} className={i === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-6xl first-letter:font-semibold first-letter:leading-[0.85] first-letter:text-accent" : ""}>
              {p}
            </p>
          ))}
        </div>

        {content.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {content.tags.map((t) => (
              <span key={t} className="chip">#{t}</span>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-line py-5">
          <button onClick={handleLike} disabled={isLiking} aria-pressed={liked} className={liked ? "btn-accent" : "btn-ghost"}>
            <FiHeart className={liked ? "fill-current" : ""} /> {likeCount} {likeCount === 1 ? "like" : "likes"}
          </button>
          <a href="#comments" className="btn-ghost">
            <FiMessageCircle /> {content.comments?.length || 0} comments
          </a>
          <button onClick={analyse} disabled={analysing} className="btn-ghost sm:ml-auto">
            {analysing ? <Spinner /> : <FiCpu />} Which school is this?
          </button>
        </div>

        {school && (
          <div className="card flip-in mt-6 p-6" aria-live="polite">
            <p className="eyebrow !text-muted">Close in spirit to</p>
            <p className="mt-2 text-lg">
              This article reads most like <b className="font-serif text-2xl text-accent-dark">{school.label}</b>{" "}
              <span className="text-sm text-muted">({(school.confidence * 100).toFixed(0)}% confidence)</span>
            </p>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-paper-2">
              {school.probabilities.map((p, i) => (
                <div
                  key={p.school}
                  title={`${p.label} ${(p.probability * 100).toFixed(0)}%`}
                  className={["bg-accent", "bg-indigo", "bg-sage", "bg-ink/40", "bg-ink/25", "bg-ink/15"][i]}
                  style={{ width: `${p.probability * 100}%` }}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              {school.probabilities.slice(0, 3).map((p) => `${p.label} ${(p.probability * 100).toFixed(0)}%`).join(" · ")}. A hint from the words used, not a verdict.
            </p>
          </div>
        )}

        <section id="comments" className="scroll-mt-24 py-10" aria-labelledby="comments-heading">
          <h2 id="comments-heading" className="text-2xl font-semibold">
            Discussion <span className="text-muted">({content.comments?.length || 0})</span>
          </h2>
          {isLoggedIn ? (
            <form onSubmit={handleComment} className="card mt-6 p-5">
              <label htmlFor="comment" className="sr-only">Add a comment</label>
              <textarea
                id="comment"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Add to the discussion: agree, object, or ask…"
                className="input !border-0 !p-0 !ring-0"
              />
              <div className="mt-3 flex justify-end">
                <button type="submit" disabled={posting || !commentText.trim()} className="btn-primary btn-sm">
                  {posting && <Spinner />} Post comment
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-4 text-ink-soft">
              <Link to="/login" className="font-semibold text-accent underline">Log in</Link> to join the discussion.
            </p>
          )}
          <ul className="mt-6 space-y-4">
            {(content.comments || []).map((c) => (
              <li key={c._id} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper-2 text-sm font-semibold">
                  {c.user?.name?.charAt(0)?.toUpperCase() || "R"}
                </span>
                <div className="flex-1 rounded-2xl border border-line bg-white px-4 py-3">
                  <p className="text-sm">
                    <span className="font-semibold">{c.user?.name || "Reader"}</span>{" "}
                    <span className="text-xs text-muted">· {new Date(c.createdAt).toLocaleDateString()}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[15px] text-ink-soft">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
