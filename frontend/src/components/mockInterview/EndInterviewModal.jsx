import Modal from "../ui/Modal";
import Button from "../ui/Button";

export default function EndInterviewModal({ open, onClose, onConfirm, remainingQuestions }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Finish interview?"
      size="sm"
    >
      <div className="py-4">
        <p className="text-text mb-4">
          End this session and ask Gemini to review the saved answers?
        </p>
        {remainingQuestions > 0 && (
          <p className="text-sm text-warning bg-warning/10 p-3 rounded-lg border border-warning/20">
            You still have {remainingQuestions} question{remainingQuestions !== 1 ? 's' : ''} remaining in this session.
          </p>
        )}
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <Button variant="ghost" onClick={onClose}>
          Keep interviewing
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          Finish and review
        </Button>
      </div>
    </Modal>
  );
}
