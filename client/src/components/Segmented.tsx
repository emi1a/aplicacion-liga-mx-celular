interface Props<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

/** Opciones en una sola bandeja, con la elegida en color sólido. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex gap-0.5 rounded-xl border border-line-strong bg-soft p-0.75">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          // 5vw son 18 px en un teléfono de 360 px: con letra grande crece solo hasta donde caben las tres.
          className={`min-h-13 flex-auto rounded-lg px-1 text-[min(1rem,5vw)] font-bold whitespace-nowrap ${
            value === option.value ? 'bg-action text-on-action' : 'text-ink active:bg-line'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
