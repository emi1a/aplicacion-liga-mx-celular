import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-xl animate-dialog overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card text-ink shadow-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-card py-2.5 pr-3 pl-4">
        <h2 className="mr-auto text-2xl leading-tight font-bold">{title}</h2>
        <button type="button" onClick={onClose} className="btn shrink-0 gap-1 px-3">
          <X aria-hidden size={22} /> Cerrar
        </button>
      </div>
      <div className="p-4">{children}</div>
    </dialog>
  );
}
