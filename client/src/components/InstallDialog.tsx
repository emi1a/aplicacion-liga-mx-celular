import { Dialog } from './Dialog.tsx';

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <section className="rounded-xl border-2 border-slate-300 p-4">
      <h3 className="mb-3 text-lg font-extrabold">{title}</h3>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-700 font-extrabold text-white">
              {index + 1}
            </span>
            <span className="self-center">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function InstallDialog({ onClose }: { onClose: () => void }) {
  const iphone = (
    <Steps
      key="iphone"
      title="iPhone (Safari)"
      steps={[
        'Toca el botón Compartir: un cuadrito con una flecha hacia arriba.',
        'Elige “Agregar a inicio” y toca “Agregar”.',
      ]}
    />
  );
  const android = (
    <Steps
      key="android"
      title="Android (Chrome)"
      steps={[
        'Toca los tres puntitos de arriba a la derecha.',
        'Elige “Agregar a la pantalla principal” o “Instalar app” y confirma.',
      ]}
    />
  );
  const isIphone = /iPhone|iPad/.test(navigator.userAgent);
  return (
    <Dialog title="Ponla en tu celular" onClose={onClose}>
      <p className="mb-4">Así la abres con un toque, como cualquier otra aplicación.</p>
      <div className="space-y-4">{isIphone ? [iphone, android] : [android, iphone]}</div>
    </Dialog>
  );
}
