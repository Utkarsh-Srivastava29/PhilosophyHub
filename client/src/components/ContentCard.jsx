import { useState } from "react";
import { FiHeart, FiMessageCircle, FiArrowUpRight } from "react-icons/fi";
import { toast } from "../utils/toast";
import { categoryTone } from "../lib/tone";


const ContentCard = ({ content, onLike, onContentClick, currentUser }) => {
  const [isLiking, setIsLiking] = useState(false);
  const myId = currentUser?._id || currentUser?.id;
  const isLiked = Boolean(myId) && (content.likes || []).some((id) => String(id?.user || id) === String(myId));

  const handleLike = async (e) => {
    e.stopPropagation();
    if (!currentUser) return toast.warning("Log in to like articles");
    setIsLiking(true);
    try {
      await onLike(content._id);
    } finally {
      setIsLiking(false);
    }
  };

  const open = () => onContentClick(content);

  return (
    <article
      onClick={open}
      onKeyDown={(e) => e.key === "Enter" && open()}
      tabIndex={0}
      className="card card-hover glow-card group flex cursor-pointer flex-col p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`badge ${categoryTone(content.category)}`}>{content.category}</span>
        <span className="text-xs text-muted">{content.timeAgo}</span>
      </div>
      <h3 className="mt-4 font-serif text-xl font-semibold leading-snug text-ink transition group-hover:text-accent-dark">
        {content.title}
      </h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-soft">{content.description}</p>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
        <div className="flex items-center gap-2 text-ink-soft">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-paper-2 text-xs font-semibold text-ink">
            {content.author?.name?.charAt(0)?.toUpperCase() || "?"}
          </span>
          <span className="max-w-[8rem] truncate font-medium">{content.author?.name || "Unknown"}</span>
        </div>
        <div className="flex items-center gap-4 text-muted">
          <button
            onClick={handleLike}
            disabled={isLiking}
            aria-pressed={isLiked}
            aria-label={isLiked ? "Unlike" : "Like"}
            className={`flex items-center gap-1.5 transition hover:text-accent ${isLiked ? "text-accent" : ""}`}
          >
            <FiHeart className={isLiked ? "fill-current" : ""} /> {content.likeCount ?? 0}
          </button>
          <span className="flex items-center gap-1.5" aria-label="Comments">
            <FiMessageCircle /> {content.commentCount ?? 0}
          </span>
          <FiArrowUpRight className="text-ink-soft opacity-0 transition group-hover:opacity-100" aria-hidden />
        </div>
      </div>
    </article>
  );
};

export default ContentCard;
