import { Check, ChevronRight, CirclePlay, CircleStop, type LucideIcon, Moon, Smartphone, Sun, SunMoon, Vibrate } from 'lucide-react';
import type { ReactNode } from 'react';
import { canVibrate, vibrate } from '../lib/goals.ts';
import type { ThemeChoice } from '../lib/settings.ts';
import { Dialog } from './Dialog.tsx';
import { Segmented } from './Segmented.tsx';

interface Props {
  theme: ThemeChoice;
  bigText: boolean;
  vibrates: boolean;
  isDemo: boolean;
  onTheme: (theme: ThemeChoice) => void;
  onBigText: (enabled: boolean) => void;
  onVibrates: (enabled: boolean) => void;
  onInstall: () => void;
  onDemo: () => void;
  onClose: () => void;
}

const THEMES: ReadonlyArray<{ value: ThemeChoice; label: string; Icon: LucideIcon }> = [
  { value: 'claro', label: 'Claro', Icon: Sun },
  { value: 'oscuro', label: 'Oscuro', Icon: Moon },
  { value: 'automatico', label: 'Automático del celular', Icon: SunMoon },
];

const ROW = 'flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left leading-tight font-bold';

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-bold text-muted">{title}</h3>
      {children}
    </section>
  );
}

/** Todos los ajustes de la app en un solo lugar. Cada cambio se aplica y se guarda al momento. */
export function OptionsDialog(props: Props) {
  const { theme, bigText, vibrates, isDemo, onTheme, onBigText, onVibrates, onInstall, onDemo, onClose } = props;
  return (
    <Dialog title="Opciones" onClose={onClose}>
      <div className="space-y-5">
        <Group title="Tema">
          <div role="group" aria-label="Tema" className="card divide-y divide-line overflow-hidden">
            {THEMES.map(({ value, label, Icon }) => {
              const selected = value === theme;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onTheme(value)}
                  className={`${ROW} -outline-offset-3 ${selected ? 'bg-info text-accent' : 'active:bg-soft'}`}
                >
                  <Icon aria-hidden size={24} className={`shrink-0 ${selected ? '' : 'text-muted'}`} />
                  <span className="mr-auto">{label}</span>
                  {selected && <Check aria-hidden size={26} strokeWidth={3} className="shrink-0" />}
                </button>
              );
            })}
          </div>
        </Group>

        <Group title="Tamaño de letra">
          <Segmented
            label="Tamaño de letra"
            value={bigText ? 'grande' : 'normal'}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'grande', label: 'Grande (Aa+)' },
            ]}
            onChange={(value) => onBigText(value === 'grande')}
          />
        </Group>

        <Group title="Más opciones">
          <div className="card divide-y divide-line overflow-hidden">
            {canVibrate() && (
              <button
                type="button"
                role="switch"
                aria-checked={vibrates}
                onClick={() => {
                  onVibrates(!vibrates);
                  if (!vibrates) vibrate();
                }}
                className={`${ROW} -outline-offset-3 active:bg-soft`}
              >
                <Vibrate aria-hidden size={24} className="shrink-0 text-muted" />
                <span className="mr-auto">Vibrar cuando haya gol</span>
                <span aria-hidden className="flex shrink-0 items-center gap-2">
                  {vibrates ? 'Sí' : 'No'}
                  <span className={`flex h-8 w-13 items-center rounded-full p-1 transition-colors ${vibrates ? 'bg-live' : 'bg-badge'}`}>
                    <span className={`size-6 rounded-full transition-transform ${vibrates ? 'translate-x-5 bg-on-live' : 'bg-white'}`} />
                  </span>
                </span>
              </button>
            )}
            {!isInstalled() && (
              <button type="button" aria-haspopup="dialog" onClick={onInstall} className={`${ROW} -outline-offset-3 active:bg-soft`}>
                <Smartphone aria-hidden size={24} className="shrink-0 text-muted" />
                <span className="mr-auto">Poner en pantalla de inicio</span>
                <ChevronRight aria-hidden size={24} className="shrink-0 text-muted" />
              </button>
            )}
            <button type="button" onClick={onDemo} className={`${ROW} -outline-offset-3 active:bg-soft`}>
              {isDemo ? (
                <CircleStop aria-hidden size={24} className="shrink-0 text-muted" />
              ) : (
                <CirclePlay aria-hidden size={24} className="shrink-0 text-muted" />
              )}
              <span className="mr-auto">
                {isDemo ? 'Salir del Modo Demo' : 'Activar Modo Demo'}
                <span className="block font-normal text-muted">
                  {isDemo ? 'Volver a los partidos reales' : 'Prueba la app con partidos simulados'}
                </span>
              </span>
            </button>
          </div>
        </Group>
      </div>
    </Dialog>
  );
}
