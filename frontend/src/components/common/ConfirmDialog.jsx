import { AlertTriangle, Info } from "lucide-react";
import { Modal, SlantButton } from "../../ui/kit";

/*
 * ConfirmDialog (staff) — Phase 9a: the kit Modal (focus trap, Esc, focus returns to the opener). The kit footer
 * sizes buttons to their labels and stacks them below 480px with the primary on top. Same props as before;
 * `isLoading` (optional) keeps it open and disables both buttons.
 */
export default function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false, isLoading = false }) {
  const Icon = danger ? AlertTriangle : Info;
  return (
    <Modal open={isOpen} onClose={isLoading ? undefined : onCancel} title={title} size="md" dismissible={!isLoading} escClose={!isLoading}
      footer={(
        <>
          <SlantButton variant="outline" arrow={false} onClick={onCancel} disabled={isLoading}>{cancelLabel}</SlantButton>
          <SlantButton onClick={onConfirm} loading={isLoading} loadingLabel="Working…">{confirmLabel}</SlantButton>
        </>
      )}>
      <div className="flex items-start gap-3">
        <Icon aria-hidden="true" className={`mt-0.5 h-6 w-6 shrink-0 ${danger ? "text-danger" : "text-info"}`} />
        <p className="text-base leading-relaxed text-ink">{message || title}</p>
      </div>
    </Modal>
  );
}
