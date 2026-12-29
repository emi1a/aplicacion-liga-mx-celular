export function DemoBar({ onExit }: { onExit: () => void }) {
  return (
    <div className="bg-caution text-on-caution">
      <div className="mx-auto flex max-w-2xl items-center gap-3 py-1.5 pr-3 pl-4">
        <p className="mr-auto leading-tight font-bold text-balance">Modo Demo: partidos simulados</p>
        <button type="button" onClick={onExit} className="btn shrink-0 px-4">
          Salir
        </button>
      </div>
    </div>
  );
}
