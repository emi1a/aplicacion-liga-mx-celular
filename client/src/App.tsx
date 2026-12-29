import { CalendarDays, ListOrdered, Radio } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FavoriteDialog } from './components/FavoriteDialog.tsx';
import { Header } from './components/Header.tsx';
import { InstallDialog } from './components/InstallDialog.tsx';
import { DemoContext } from './lib/api.ts';
import { type Tab, useRoute } from './lib/route.ts';
import { applyBigText, KEYS, useStored } from './lib/settings.ts';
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
  const route = useRoute();
  const [favorite, setFavorite] = useStored(KEYS.favorite);
  const [bigText, setBigText] = useStored(KEYS.bigText);
  const [demoStart, setDemoStart] = useStored(KEYS.demoStart);
  const [dialog, setDialog] = useState<'favorite' | 'install' | null>(null);
  const lastTab = useRef<Tab>('hoy');
  if (route.tab) lastTab.current = route.tab;

  const isDemo = demoStart !== null;
  useEffect(() => applyBigText(bigText === '1'), [bigText]);
  useLayoutEffect(() => {
    // Con llaves a propósito: en navegadores recientes scrollTo devuelve una promesa.
    window.scrollTo(0, 0);
  }, [route.tab, route.matchId]);

  const toggleDemo = () => {
    setDemoStart(isDemo ? null : String(Date.now()));
    window.location.hash = '#/hoy';
    window.scrollTo(0, 0);
  };

  return (
    <DemoContext value={isDemo ? Number(demoStart) : null}>
      <Header
        hasFavorite={favorite !== null}
        bigText={bigText === '1'}
        isDemo={isDemo}
        onFavorite={() => setDialog('favorite')}
        onBigText={() => setBigText(bigText === '1' ? null : '1')}
        onExitDemo={toggleDemo}
      />

      <main className="mx-auto max-w-2xl px-4 pt-4 pb-36">
        {route.matchId !== undefined && (
          <MatchScreen key={route.matchId} id={route.matchId} backTo={`#/${lastTab.current}`} />
        )}
        {route.tab === 'hoy' && (
          <TodayScreen
            favorite={favorite}
            isDemo={isDemo}
            onToggleDemo={toggleDemo}
            onInstall={() => setDialog('install')}
          />
        )}
        {route.tab === 'jornadas' && <RoundsScreen favorite={favorite} />}
        {route.tab === 'tabla' && <TableScreen favorite={favorite} />}
      </main>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-slate-300 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-3">
          {TABS.map(({ id, label, Icon }) => {
            const active = route.tab === id;
            return (
              <li key={id}>
                <a
                  href={`#/${id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-18 flex-col items-center justify-center gap-0.5 border-t-4 px-1 py-1.5 text-center leading-tight font-bold ${
                    active ? 'border-blue-700 bg-blue-50 text-blue-800' : 'border-transparent text-slate-700'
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

      {dialog === 'favorite' && (
        <FavoriteDialog favorite={favorite} onChoose={setFavorite} onClose={() => setDialog(null)} />
      )}
      {dialog === 'install' && <InstallDialog onClose={() => setDialog(null)} />}
    </DemoContext>
  );
}
