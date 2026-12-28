import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Discussion from "../models/Discussion.js";

const isId = (id) => mongoose.Types.ObjectId.isValid(id);
const fail = (res, status, message) => res.status(status).json({ success: false, message });

export const createComment = async (req, res) => {
  try {
    const { id: discussionId, content } = req.body;
    if (!isId(discussionId) || !content?.trim()) return fail(res, 400, "Discussion ID and content are required");
    const exists = await Discussion.exists({ _id: discussionId });
    if (!exists) return fail(res, 404, "Discussion not found");
    const comment = await Comment.create({ user: req.user.id, discussion: discussionId, content: content.trim() });
    await Discussion.updateOne({ _id: discussionId }, { $push: { comments: comment._id } });
    return res.status(201).json({ success: true, message: "Comment added successfully", comment });
  } catch (e) {
    console.error("Error creating comment:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

const setLike = (liked) => async (req, res) => {
  try {
    const { id } = req.params;
    if (!isId(id)) return fail(res, 400, "Invalid comment id");
    const update = liked ? { $addToSet: { likes: req.user.id } } : { $pull: { likes: req.user.id } };
    const comment = await Comment.findByIdAndUpdate(id, update, { new: true, projection: { likes: 1 } }).lean();
    if (!comment) return fail(res, 404, "Comment not found");
    return res.status(200).json({
      success: true,
      liked,
      message: liked ? "Comment liked successfully" : "Like removed",
      likesCount: comment.likes.length,
    });
  } catch (e) {
    console.error("Error updating comment like:", e);
    return fail(res, 500, "Internal Server Error");
  }
};

export const likeComment = setLike(true);
export const dislikeComment = setLike(false);
