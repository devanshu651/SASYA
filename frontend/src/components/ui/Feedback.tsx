import { useEffect, useRef, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEntrance } from '@/app/motion';
import { Button, IconButton } from './Buttons';
import type { Tone } from './Data';
export function Alert({
  title,
  children,
  tone = 'info',
}: {
  title: string;
  children?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div
      className={`notice tone-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {tone === 'success' ? (
        <CheckCircle2 size={18} />
      ) : tone === 'error' || tone === 'warning' ? (
        <AlertCircle size={18} />
      ) : (
        <Info size={18} />
      )}
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="stack">
      <Alert title="Unable to load" tone="error">
        {message}
      </Alert>
      <div>
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
export function ModalDialog({
  title,
  description,
  trigger,
  children,
}: {
  title: string;
  description: string;
  trigger: ReactNode;
  children?: ReactNode;
}) {
  const entrance = useEntrance('dialog');
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-shade" />
        <Dialog.Content className="dialog-box">
          <motion.div {...entrance}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Description>{description}</Dialog.Description>
            {children}
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <Button>Done</Button>
              </Dialog.Close>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function ConfirmationDialog({
  title,
  description,
  action,
  trigger,
  onConfirm,
}: {
  title: string;
  description: string;
  action: string;
  trigger: ReactNode;
  onConfirm: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null),
    entrance = useEntrance('dialog');
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-shade" />
        <Dialog.Content
          role="alertdialog"
          className="dialog-box"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            cancel.current?.focus();
          }}
        >
          <motion.div {...entrance}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Description>{description}</Dialog.Description>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <Button variant="outline" ref={cancel}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Dialog.Close asChild>
                <Button variant="destructive" onClick={onConfirm}>
                  {action}
                </Button>
              </Dialog.Close>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type ToastMessage = { id: number; text: string };
export function Toast({
  message,
  onDismiss,
}: {
  message: ToastMessage | null;
  onDismiss: () => void;
}) {
  const entrance = useEntrance('toast');
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onDismiss, 6500);
    return () => window.clearTimeout(t);
  }, [message, onDismiss]);
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {message && (
          <motion.div key={message.id} {...entrance} className="toast">
            <CheckCircle2 size={18} />
            {message.text}
            <IconButton
              label="Dismiss notification"
              size="sm"
              variant="ghost"
              onClick={onDismiss}
            >
              <X size={16} />
            </IconButton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
