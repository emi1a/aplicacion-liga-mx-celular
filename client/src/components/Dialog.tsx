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
      className="m-auto max-h-[88dvh] w-[calc(100%-24px)] max-w-xl overflow-y-auto rounded-2xl bg-white text-slate-900"
    >
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b-2 border-slate-200 bg-white px-4 py-3">
        <h2 className="mr-auto text-xl leading-tight font-extrabold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-12 items-center gap-1 rounded-xl border-2 border-slate-400 px-3 font-bold"
        >
          <X aria-hidden size={22} /> Cerrar
        </button>
      </div>
      <div className="p-4">{children}</div>
    </dialog>
  );
}
