import Content from "../models/Content.js";

const SORTABLE = new Set(["createdAt", "updatedAt", "title", "readTime", "shares"]);
const MAX_LIMIT = 50;

export function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

export function parsePaging({ page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" }) {
  const p = Math.max(1, parseInt(page) || 1);
  const l = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit) || 10));
  const field = SORTABLE.has(sortBy) ? sortBy : "createdAt";
  return { page: p, limit: l, sort: { [field]: sortOrder === "asc" ? 1 : -1, _id: -1 } };
}

/**
 * One page of content cards. Runs in the database: sorts on an index, skips the
 * full text and comment bodies, computes like/comment counts with $size, and
 * fetches only the author's name and role (never the email). The total is counted in parallel.
 */
export async function listContent(filter, paging) {
  const { page, limit, sort } = paging;
  const [items, total] = await Promise.all([
    Content.aggregate([
      { $match: filter },
      { $sort: sort },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $project: {
          title: 1, description: 1, category: 1, shares: 1, status: 1, readTime: 1,
          tags: 1, createdAt: 1, updatedAt: 1, author: 1,
          likes: "$likes.user",
          likeCount: { $size: "$likes" },
          commentCount: { $size: "$comments" },
        },
      },
      {
        $lookup: {
          from: "users", localField: "author", foreignField: "_id", as: "author",
          pipeline: [{ $project: { name: 1, userType: 1 } }],
        },
      },
      { $set: { author: { $first: "$author" } } },
    ]),
    Content.countDocuments(filter),
  ]);
  for (const item of items) item.timeAgo = timeAgo(item.createdAt);
  return { items, total, totalPages: Math.ceil(total / limit) };
}
