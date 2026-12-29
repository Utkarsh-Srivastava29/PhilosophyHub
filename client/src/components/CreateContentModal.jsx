import Modal from "./ui/Modal";
import ArticleForm from "./ArticleForm";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const CreateContentModal = ({ isOpen, onClose, onContentCreated }) => (
  <Modal open={isOpen} onClose={onClose} title="Write an article" subtitle="Share an idea with the community." wide>
    <ArticleForm
      submitLabel="Publish"
      onCancel={onClose}
      onSubmit={async (data) => {
        try {
          const { content } = await api("/api/content", { method: "POST", body: data });
          // Same shape as the feed cards: like ids, counts and a relative time.
          onContentCreated({ ...content, likes: [], likeCount: 0, commentCount: 0, timeAgo: "just now" });
          toast.success("Your article is published");
          onClose();
        } catch (err) {
          toast.error(err.message || "Could not publish the article");
        }
      }}
    />
  </Modal>
);

export default CreateContentModal;
