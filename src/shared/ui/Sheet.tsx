import { useRef, type ReactNode, type Ref, type PointerEvent } from 'react';
import { Dialog } from 'unlikely-ui/dialog';
import Icon from './Icon.tsx';

export default function Sheet({
  title,
  open,
  onClose,
  children,
  returnTo,
  contentRef,
  className = '',
  closeLabel = 'Закрыть',
}: {
  title: ReactNode;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  returnTo?: () => HTMLElement | boolean;
  contentRef?: Ref<HTMLDivElement>;
  className?: string;
  closeLabel?: string;
}) {
  const drag = useRef<{ y: number; time: number; node: HTMLElement } | null>(
    null,
  );
  function finish(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    const dy = e.clientY - start.y;
    const dismiss =
      e.type === 'pointerup' &&
      (dy > Math.min(105, start.node.offsetHeight * 0.28) ||
        (dy > 35 && dy / (e.timeStamp - start.time) > 0.65));
    start.node.removeAttribute('data-dragging');
    start.node.style.removeProperty('--pull');
    if (dismiss) onClose();
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Content
        ref={contentRef}
        showCloseButton={false}
        finalFocus={returnTo}
        className={`campus-sheet ${className}`}
      >
        <div
          className="sheet-heading"
          onPointerDown={(e) => {
            if (
              !e.isPrimary ||
              e.button !== 0 ||
              (e.target as HTMLElement).closest('button')
            )
              return;
            const node = e.currentTarget.parentElement!;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { y: e.clientY, time: e.timeStamp, node };
            node.dataset.dragging = '';
          }}
          onPointerMove={(e) => {
            const start = drag.current;
            if (!start || !e.isPrimary) return;
            start.node.style.setProperty(
              '--pull',
              Math.max(0, e.clientY - start.y) + 'px',
            );
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        >
          <Dialog.Title className="m-0 min-w-0 text-base font-bold wrap-anywhere">
            {title}
          </Dialog.Title>
          <Dialog.Close aria-label={closeLabel}>
            <Icon name="close" />
          </Dialog.Close>
        </div>
        <div className="sheet-body">{children}</div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
