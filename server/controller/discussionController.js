import mongoose from "mongoose";
import Discussion from "../models/Discussion.js";
import Tag from "../models/Tag.js";
import User from "../models/User.js";

const isId = (id) => mongoose.Types.ObjectId.isValid(id);
const fail = (res, status, message) => res.status(status).json({ success: false, message });

/** Turns tag names into Tag ids, creating missing tags in one round trip. */
export async function resolveTags(names = []) {
  const list = (Array.isArray(names) ? names : String(names).split(","))
    .map((t) => (typeof t === "string" ? t : t?.name || "").trim())
    .filter(Boolean)
    .slice(0, 10);
  if (!list.length) return [];
  await Tag.bulkWrite(
    list.map((name) => ({ updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true } }))
  );
  const tags = await Tag.find({ name: { $in: list } }).select("_id").lean();
  return tags.map((t) => t._id);
}

export const getAllDiscussions = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const [discussions, total] = await Promise.all([
      Discussion.find({})
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("title content user tags likes comments createdAt")
        .populate({ path: "user", select: "name profilePicture" })
        .populate({ path: "tags", select: "name" })
        .lean(),
      Discussion.countDocuments({}),
    ]);
    for (const d of discussions) {
      d.likeCount = d.likes.length;
      d.commentCount = d.comments.length;
      delete d.comments;
    }
    return res.status(200).json({
      success: true,
      discussions,
      pagination: { currentPage: page, totalPages: Math.ceil(total / limit), total },
    });
  } catch (e) {
    console.error("Error fetching discussions:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

export const getDiscussionById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isId(id)) return fail(res, 400, "Invalid discussion id");
    const discussion = await Discussion.findById(id)
      .populate({ path: "user", select: "name profilePicture" })
      .populate({ path: "tags", select: "name" })
      .populate({
        path: "comments",
        options: { sort: { createdAt: 1 } },
        populate: { path: "user", select: "name profilePicture" },
      })
      .lean();
    if (!discussion) return fail(res, 404, "Discussion not found");
    return res.status(200).json({ success: true, discussion });
  } catch (e) {
    console.error("Error fetching discussion:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

export const createDiscussion = async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    if (!title?.trim() || !content?.trim()) return fail(res, 400, "Title and content are required");
    const userId = req.user.id;
    const tagIds = await resolveTags(tags);
    const discussion = await Discussion.create({ user: userId, title: title.trim(), content: content.trim(), tags: tagIds });
    await Promise.all([
      User.updateOne({ _id: userId }, { $push: { discussions: discussion._id } }),
      tagIds.length && Tag.updateMany({ _id: { $in: tagIds } }, { $addToSet: { discussions: discussion._id } }),
    ]);
    return res.status(201).json({ success: true, message: "Discussion created successfully", discussion });
  } catch (e) {
    console.error("Error creating discussion:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

export const updateDiscussion = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;
    if (!isId(id)) return fail(res, 400, "Invalid discussion id");
    if (!title?.trim() || !content?.trim()) return fail(res, 400, "Title and content are required");
    const discussion = await Discussion.findById(id).select("user").lean();
    if (!discussion) return fail(res, 404, "Discussion not found");
    if (String(discussion.user) !== String(req.user.id)) return fail(res, 403, "You can only edit your own discussion");
    await Discussion.updateOne({ _id: id }, { title: title.trim(), content: content.trim() });
    return res.status(200).json({ success: true, message: "Discussion updated successfully" });
  } catch (e) {
    console.error("Error updating discussion:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

/** Like or unlike atomically, so concurrent clicks never double-count. */
const setLike = (liked) => async (req, res) => {
  try {
    const { id } = req.params;
    if (!isId(id)) return fail(res, 400, "Invalid discussion id");
    const update = liked ? { $addToSet: { likes: req.user.id } } : { $pull: { likes: req.user.id } };
    const discussion = await Discussion.findByIdAndUpdate(id, update, { new: true, projection: { likes: 1 } }).lean();
    if (!discussion) return fail(res, 404, "Discussion not found");
    return res.status(200).json({
      success: true,
      liked,
      message: liked ? "Discussion liked successfully" : "Like removed",
      likesCount: discussion.likes.length,
    });
  } catch (e) {
    console.error("Error updating discussion like:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

export const likeDiscussion = setLike(true);
export const dislikeDiscussion = setLike(false);
