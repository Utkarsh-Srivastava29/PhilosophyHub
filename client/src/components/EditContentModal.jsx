import Modal from "./ui/Modal";
import ArticleForm from "./ArticleForm";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const EditContentModal = ({ isOpen, onClose, contentToEdit, onContentUpdated }) => (
  <Modal open={isOpen && Boolean(contentToEdit)} onClose={onClose} title="Edit article" wide>
    {contentToEdit && (
      <ArticleForm
        key={contentToEdit._id}
        initial={{
          title: contentToEdit.title || "",
          description: contentToEdit.description || "",
          fullContent: contentToEdit.fullContent || "",
          category: contentToEdit.category || "",
          tags: (contentToEdit.tags || []).join(", "),
        }}
        submitLabel="Save changes"
        onCancel={onClose}
        onSubmit={async (data) => {
          try {
            const res = await api(`/api/content/${contentToEdit._id}`, { method: "PUT", body: data });
            toast.success("Article updated");
            onContentUpdated(res.content);
            onClose();
          } catch (err) {
            toast.error(err.message || "Could not update the article");
          }
        }}
      />
    )}
  </Modal>
);

export default EditContentModal;
