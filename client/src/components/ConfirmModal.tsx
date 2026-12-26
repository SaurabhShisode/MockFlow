import { useState, type ReactNode } from 'react';
import Modal from './ui/Modal';

interface ConfirmModalProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

const ConfirmModal = ({ title, children, confirmLabel, onConfirm, onClose }: ConfirmModalProps) => {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      width="max-w-md"
      footer={
        <>
          <button type="button" className="btn btn-line" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-stop" onClick={confirm} disabled={busy}>{confirmLabel}</button>
        </>
      }
    >
      <div className="text-ink-2">{children}</div>
    </Modal>
  );
};

export default ConfirmModal;
