

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const ConfirmModal = ({ open, onClose, onConfirm }: ConfirmModalProps) => {
  if (!open) return null;

  return (
    <div className="fixed mx-10 md:mx-0 inset-0 bg-slate-900/30 flex items-center justify-center z-50 font-sans">
      <div className="bg-white p-6 rounded-xl border border-slate-200 w-96 space-y-4">
        <h2 className="text-xl font-bold text-rose-700">Delete Account</h2>

        <p className="text-slate-600 text-sm">
          This will permanently delete your account including all mocks and request logs.
          This action cannot be undone.
        </p>

        <div className="flex justify-end font-sans gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-slate-50 hover:bg-slate-100 text-slate-600"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
