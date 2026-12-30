import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FiSearch, FiPlus, FiBookOpen, FiRefreshCw } from "react-icons/fi";
import ContentCard from "../components/ContentCard";
import { Reveal, TiltCard } from "../components/Motion";
import CreateContentModal from "../components/CreateContentModal";
import PageHeader from "../components/ui/PageHeader";
import { SkeletonCards, EmptyState, Spinner } from "../components/ui/States";
import { CATEGORIES } from "../constants/categories";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const PERIODS = [
  ["all", "Any time"],
  ["week", "This week"],
  ["month", "This month"],
  ["year", "This year"],
];
const DAYS = { week: 7, month: 30, year: 365 };

export default function Content() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const isPhilosopher = currentUser?.userType === "philosopher";

  const [contents, setContents] = useState([]);
  const [category, setCategory] = useState("");
  const [period, setPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchContents = async (nextPage = 1) => {
    setLoadError("");
    if (nextPage > 1) setLoadingMore(true);
    try {
      const data = await api(`/api/content?page=${nextPage}&limit=30`);
      const items = data.contents || [];
      setContents((prev) => (nextPage === 1 ? items : [...prev, ...items]));
      setPage(nextPage);
      setHasMore(Boolean(data.pagination?.hasNextPage));
    } catch (err) {
      setLoadError(err.message || "Could not load articles.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchContents();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return contents.filter((c) => {
      if (category && c.category !== category) return false;
      if (period !== "all" && now - new Date(c.createdAt) > DAYS[period] * 864e5) return false;
      if (!q) return true;
      return [c.title, c.description, c.author?.name, c.category].some((v) => v?.toLowerCase().includes(q));
    });
  }, [contents, category, period, query]);

  const handleLike = async (id) => {
    try {
      const { isLiked, likeCount } = await api(`/api/content/${id}/like`, { method: "POST" });
      const me = currentUser?._id || currentUser?.id;
      setContents((prev) =>
        prev.map((c) =>
          c._id === id
            ? {
                ...c,
                likeCount,
                likes: isLiked ? [...(c.likes || []), me] : (c.likes || []).filter((x) => String(x?.user || x) !== String(me)),
              }
            : c
        )
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtersOn = category || period !== "all" || query;

  return (
    <>
      <PageHeader
        eyebrow="Read"
        title="Articles from the community"
        solid="dodecahedron"
        actions={
          isPhilosopher ? (
            <button onClick={() => setCreating(true)} className="btn-primary">
              <FiPlus /> Write an article
            </button>
          ) : !currentUser ? (
            <Link to="/signup" className="btn-ghost">
              Join as a philosopher to write
            </Link>
          ) : null
        }
      >
        Essays and reflections on ethics, mind, knowledge, politics and more, written by philosophers on PhilosophyHub.
      </PageHeader>

      <section className="container-page py-10">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative md:w-80">
            <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, authors, topics"
              aria-label="Search articles"
              className="input !rounded-full !pl-11"
            />
          </div>
          <div className="flex items-center gap-3">
            <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input !w-auto !rounded-full" aria-label="Published">
              {PERIODS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            {filtersOn && (
              <button
                onClick={() => {
                  setCategory("");
                  setPeriod("all");
                  setQuery("");
                }}
                className="text-sm font-medium text-accent hover:text-accent-dark"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Categories">
          <button onClick={() => setCategory("")} className={`chip shrink-0 ${!category ? "chip-active" : ""}`} aria-pressed={!category}>
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c === category ? "" : c)}
              className={`chip shrink-0 ${category === c ? "chip-active" : ""}`}
              aria-pressed={category === c}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {loading ? (
            <SkeletonCards />
          ) : loadError ? (
            <EmptyState
              icon={FiRefreshCw}
              title="Articles could not be loaded"
              action={
                <button onClick={() => fetchContents()} className="btn-primary">
                  Try again
                </button>
              }
            >
              {loadError}
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={FiBookOpen}
              title={contents.length ? "No articles match these filters" : "No articles yet"}
              action={
                isPhilosopher ? (
                  <button onClick={() => setCreating(true)} className="btn-primary">
                    <FiPlus /> Write the first one
                  </button>
                ) : null
              }
            >
              {contents.length
                ? "Try another category or search term."
                : "Philosophers can publish the first article. Meanwhile, try the reading tools or ask a question."}
            </EmptyState>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted">
                {filtered.length} article{filtered.length === 1 ? "" : "s"}
              </p>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((c, k) => (
                  <Reveal key={c._id} delay={(k % 3) * 110} className="h-full" variant="slab">
                    <TiltCard max={5} className="h-full rounded-2xl [&>article]:h-full">
                      <ContentCard
                        content={c}
                        onLike={handleLike}
                        onContentClick={() => navigate(`/content/${c._id}`)}
                        currentUser={currentUser}
                      />
                    </TiltCard>
                  </Reveal>
                ))}
              </div>
              {hasMore && (
                <div className="mt-10 text-center">
                  <button onClick={() => fetchContents(page + 1)} disabled={loadingMore} className="btn-ghost">
                    {loadingMore && <Spinner />} Load more
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CreateContentModal
        isOpen={creating}
        onClose={() => setCreating(false)}
        onContentCreated={(c) => setContents((prev) => [c, ...prev])}
      />
    </>
  );
}
