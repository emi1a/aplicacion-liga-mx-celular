import { CalendarDays, ListOrdered, Radio } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { TodayData } from '../../shared/types.ts';
import { DemoBar } from './components/DemoBar.tsx';
import { FavoriteDialog } from './components/FavoriteDialog.tsx';
import { Header } from './components/Header.tsx';
import { InstallDialog } from './components/InstallDialog.tsx';
import { OptionsDialog } from './components/OptionsDialog.tsx';
import { DemoContext, useLiveData } from './lib/api.ts';
import { isLive } from './lib/format.ts';
import { type Tab, useRoute } from './lib/route.ts';
import { applyBigText, KEYS, useStored, useTheme } from './lib/settings.ts';
import { MatchScreen } from './screens/MatchScreen.tsx';
import { RoundsScreen } from './screens/RoundsScreen.tsx';
import { TableScreen } from './screens/TableScreen.tsx';
import { TodayScreen } from './screens/TodayScreen.tsx';

const TABS: ReadonlyArray<{ id: Tab; label: string; Icon: typeof Radio }> = [
  { id: 'hoy', label: 'En Vivo / Hoy', Icon: Radio },
  { id: 'jornadas', label: 'Jornadas', Icon: CalendarDays },
  { id: 'tabla', label: 'Tabla', Icon: ListOrdered },
];

export function App() {
  const [demoStart, setDemoStart] = useStored(KEYS.demoStart);
  return (
    <DemoContext value={demoStart === null ? null : Number(demoStart)}>
      <Shell isDemo={demoStart !== null} onDemo={(on) => setDemoStart(on ? String(Date.now()) : null)} />
    </DemoContext>
  );
}

function Shell({ isDemo, onDemo }: { isDemo: boolean; onDemo: (on: boolean) => void }) {
  const route = useRoute();
  const [favorite, setFavorite] = useStored(KEYS.favorite);
  const [bigText, setBigText] = useStored(KEYS.bigText);
  const [vibration, setVibration] = useStored(KEYS.vibrate);
  const [theme, setTheme] = useTheme();
  const [dialog, setDialog] = useState<'favorite' | 'options' | 'install' | null>(null);
  // Vive aquí porque el punto verde de la cabecera se ve en todas las pantallas.
  const today = useLiveData<TodayData>('/api/today');
  const main = useRef<HTMLElement>(null);
  const opened = useRef(false);
  const lastTab = useRef<Tab>('hoy');
  if (route.tab) lastTab.current = route.tab;

  const vibrates = vibration !== '0';
  useEffect(() => applyBigText(bigText === '1'), [bigText]);
  useLayoutEffect(() => {
    // Con llaves a propósito: en navegadores recientes scrollTo devuelve una promesa.
    window.scrollTo(0, 0);
  }, [route.tab, route.matchId]);
  useEffect(() => {
    // El partido pone su propio título en cuanto sabe quiénes juegan.
    if (route.tab) document.title = `${TABS.find(({ id }) => id === route.tab)?.label} | Liga MX`;
    // Al cambiar de pantalla el lector de voz empieza por el contenido nuevo.
    if (opened.current) main.current?.focus({ preventScroll: true });
    opened.current = true;
  }, [route.tab, route.matchId]);

  const closeDialog = () => setDialog(null);
  const toggleDemo = () => {
    const change = () => onDemo(!isDemo);
    // Primero se sale de la pantalla actual: un partido simulado no existe en los datos reales.
    if (route.tab === 'hoy') change();
    else window.addEventListener('hashchange', change, { once: true });
    window.location.hash = '#/hoy';
    window.scrollTo(0, 0);
    closeDialog();
  };

  return (
    <>
      <div className="shell h-[env(safe-area-inset-top)]" />
      {isDemo && <DemoBar onExit={toggleDemo} />}
      {/* El partido trae su propia barra, con Regresar y Compartir, unida al marcador. */}
      {route.tab && (
        <Header
          favorite={favorite}
          hasLive={today.data?.matches.some(isLive) ?? false}
          onFavorite={() => setDialog('favorite')}
          onOptions={() => setDialog('options')}
        />
      )}

      <main
        ref={main}
        key={route.matchId ?? route.tab}
        tabIndex={-1}
        className="mx-auto max-w-2xl animate-screen px-4 pt-4 pb-36 outline-none"
      >
        {route.matchId !== undefined && (
          <MatchScreen id={route.matchId} backTo={`#/${lastTab.current}`} vibrates={vibrates} />
        )}
        {route.tab === 'hoy' && <TodayScreen live={today} favorite={favorite} />}
        {route.tab === 'jornadas' && <RoundsScreen favorite={favorite} />}
        {route.tab === 'tabla' && <TableScreen favorite={favorite} />}
      </main>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-3 gap-0.5 px-1 py-1.5">
          {TABS.map(({ id, label, Icon }) => {
            const active = route.tab === id;
            return (
              <li key={id}>
                <a
                  href={`#/${id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-center text-[min(1rem,5vw)] leading-tight font-bold ${
                    active ? 'bg-info text-accent' : 'text-muted active:bg-soft'
                  }`}
                >
                  <Icon aria-hidden size={28} strokeWidth={2.4} />
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {dialog === 'favorite' && <FavoriteDialog favorite={favorite} onChoose={setFavorite} onClose={closeDialog} />}
      {dialog === 'options' && (
        <OptionsDialog
          theme={theme}
          bigText={bigText === '1'}
          vibrates={vibrates}
          isDemo={isDemo}
          onTheme={setTheme}
          onBigText={(enabled) => setBigText(enabled ? '1' : null)}
          onVibrates={(enabled) => setVibration(enabled ? null : '0')}
          onInstall={() => setDialog('install')}
          onDemo={toggleDemo}
          onClose={closeDialog}
        />
      )}
      {dialog === 'install' && <InstallDialog onClose={closeDialog} />}
    </>
  );
}
