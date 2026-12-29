# Prompt para Claude — App Celular Liga MX (+50 años / Senior-First)

Copia y pega el siguiente prompt completo a **Claude**:

---

```markdown
Quiero que construyas en este repositorio una aplicación móvil **PWA (Progressive Web App)** enfocada en **personas mayores de 50 años** para seguir la **Liga MX** desde el celular de forma súper clara, cómoda y sin distracciones.

### 1. Objetivo y Perfil del Usuario (+50 años, uso en celular)
El usuario quiere abrir la app en su teléfono y, sin menús complicados ni letras pequeñas, poder:
1. Ver los **partidos de la jornada actual** (con fechas y horas en la zona horaria del teléfono) y navegar entre jornadas.
2. Seguir **partidos en vivo** con actualización automática cada 20–30 segundos, mostrando el **minuto actual** y el **marcador en tiempo real**.
3. Ver **todo lo que pasa en el partido** en español claro:
   - Goles (quién anotó y en qué minuto, penal/autogol si aplica).
   - **Cambios / sustituciones** (mostrando claramente quién **ENTRA** y quién **SALE** y en qué minuto).
   - Tarjetas amarillas y rojas, y anotaciones relevantes (VAR si la API lo reporta).
4. Consultar la **alineación antes de que empiece el partido** (titulares con dorsal y posición en español, banca/suplentes y Director Técnico cuando esté disponible; y si aún no se publica, mostrar un aviso amigable indicando que suele salir ~45–60 min antes del inicio).
5. Consultar la **Tabla General** de la Liga MX de forma simple.

### 2. Principios de Diseño UX/UI (Senior-First, obligatorio)
Diseña toda la interfaz pensando en legibilidad, accesibilidad y cero frustración:
- **Tipografía grande y alto contraste**: Texto base mínimo `18px`, nombres de equipos `18px–20px` en negrita, marcadores en `36px–44px`, fondo claro `#F8FAFC`, tarjetas blancas `#FFFFFF` con bordes definidos y texto oscuro `#0F172A`.
- **Botón accesible de "Letra más grande"**: Un interruptor simple en la parte superior o en ajustes rápidos que aumente la escala tipográfica un ~20% extra y guarde la preferencia en `localStorage`.
- **Áreas táctiles grandes**: Todos los botones y tarjetas deben tener mínimo `48px–56px` de altura para tocarlos fácilmente sin errores.
- **100% español natural (cero siglas confusas en inglés)**:
  - No uses `HT`, `FT`, `SUB`, `YC`, `RC`, `GK`, `DF`, `MF`, `FW`.
  - Usa textos completos y claros: `"Medio Tiempo"`, `"Finalizado"`, `"En vivo • Min 64'"`, `"Por iniciar • Hoy 7:00 PM"`, `"Cambio"`, `"Tarjeta Amarilla"`, `"Tarjeta Roja"`, `"Portero"`, `"Defensa"`, `"Mediocampista"`, `"Delantero"`.
- **Navegación inferior fija de máximo 3 pestañas grandes** (ícono + texto legible):
  1. **En Vivo / Hoy** (muestra primero los partidos en vivo y los de hoy; si no hay hoy, los próximos de la jornada).
  2. **Jornadas** (selector claro con botones grandes `< Anterior` y `Siguiente >` + lista de partidos agrupados por día).
  3. **Tabla** (Posición, Escudo + Equipo, JJ, Dif, Pts, marcando suavemente zona de Liguilla directa y Play-In).
- **Equipo Favorito sin registro ni login**: Un botón visible `"⭐ Mi equipo"` que permita elegir su equipo favorito de Liga MX (guardado en `localStorage`). Los partidos de su equipo deben aparecer destacados arriba con un borde llamativo.
- **Confianza en datos en vivo**: Mostrar siempre `"Actualizado hace X seg"` y un botón grande `"↻ Actualizar"` para refrescar manualmente cuando quiera.

### 3. Stack Técnico Recomendado
Construye una arquitectura limpia, rápida y lista para instalar en Android/iPhone desde el navegador:
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + `lucide-react` para íconos claros.
- **PWA**: `manifest.webmanifest` configurado en español, meta tags móviles (`viewport`, `theme-color`, `apple-mobile-web-app-capable`), Service Worker básico (por ejemplo con `vite-plugin-pwa` o manual limpio) reutilizando `assets/icon.svg` para el ícono de la app, y un modal opcional con instrucciones de 2 pasos para agregarla a la pantalla de inicio del celular.
- **Backend Proxy ligero (Node.js + Express + TypeScript o integrado en el servidor de la app)**:
  - Sirve como proxy para evitar bloqueos de **CORS** en el navegador del celular.
  - Implementa **caché en memoria con TTL** para no saturar las APIs externas:
    - Scoreboard / partidos en vivo: TTL `20s`.
    - Detalle de partido / eventos / alineaciones: TTL `20s` si está en vivo o por iniciar (<90 min), `5m` si es futuro, `1h` si ya finalizó.
    - Tabla general: TTL `10m`.

### 4. Fuente de Datos Real de Liga MX + Modo Demo
Implementa una capa de adaptador desacoplada (`MatchProvider`) con estos proveedores:
1. **Proveedor Principal (sin API key, 100% gratuito): Endpoints públicos de ESPN para Liga MX (`mex.1`)**:
   - Marcadores y calendario: `https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard` (soporta `?dates=YYYYMMDD-YYYYMMDD` para consultar fechas/jornadas).
   - Detalle de partido (alineaciones, suplentes, goles, cambios, tarjetas, minuto): `https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/summary?event={eventId}`.
   - Tabla general: `https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/standings`.
   - *Importante*: Normaliza defensivamente las respuestas (usa optional chaining y valores por defecto porque algunas propiedades varían según el estado del partido: previo, en vivo o finalizado).
2. **Proveedor Alternativo Opcional (si existe `API_FOOTBALL_KEY` en `.env`)**:
   - API-Football v3 (`https://v3.football.api-sports.io`, `league=262` para Liga MX) como respaldo configurable.
3. **Modo Demo / Simulación en Vivo**:
   - Incluye un interruptor discreto (ej. `"Modo Demo"` en la cabecera o ajustes) o fallback si el usuario quiere probar cuando no hay partidos reales en curso. En Modo Demo debe simular un partido real de Liga MX en vivo (por ejemplo América vs Chivas o Tigres vs Monterrey) donde el minuto avanza, ocurren goles, tarjetas, cambios (entra/sale) y ya existen alineaciones previas para verificar toda la experiencia al instante.

### 5. Estructura de Pantallas a Entregar
1. **Cabecera simple**: Título `"Liga MX"`, botón `"⭐ Mi equipo"` y botón `"Aa+"` (letra más grande).
2. **Pestaña `Hoy` / `En Vivo`**: Tarjetas grandes de cada partido con escudos, nombres claros, estado/minuto destacado en píldora de color (verde pulsante si está EN VIVO, gris si finalizó, azul con hora local si es próximo), marcador gigante y botón obvio `"Ver detalles, cambios y alineación →"`.
3. **Detalle de Partido**:
   - Marcador superior fijo + minuto en vivo + última actualización + botón `"↻ Actualizar"`.
   - Sub-pestaña **`Qué pasó` (Eventos)**: Lista cronológica (más reciente arriba) con tarjetas visuales claras para Gol, Cambio (Entra en verde / Sale en rojo), Tarjeta Amarilla, Tarjeta Roja.
   - Sub-pestaña **`Alineaciones`**: Equipo Local / Equipo Visitante con selector claro (o uno debajo del otro en móvil), mostrando DT, 11 Titulares (número, nombre, posición en español) y Suplentes.
4. **Pestaña `Jornadas`**: Navegación entre jornadas / fechas con botones grandes.
5. **Pestaña `Tabla`**: Tabla general clara, legible en móvil sin scroll horizontal incómodo.

### 6. Instrucciones de Trabajo y Verificación
1. Revisa primero el contenido actual del repositorio (`README.md` y `assets/icon.svg`) y organiza el proyecto de forma limpia (`client/` y `server/`, o estructura unificada con Vite + Express).
2. Escribe código limpio, tipado estricto en TypeScript y sin dependencias innecesarias.
3. Crea pruebas unitarias para el normalizador/parser de datos de ESPN (estados: previo con alineación, en vivo con goles/cambios/tarjetas, finalizado) y el caché del proxy.
4. Ejecuta instalación de dependencias, tests, `tsc` / build de producción y levanta la app para verificar que funciona tanto con datos reales de ESPN como en Modo Demo en un viewport móvil (`390x844`), sin errores de consola.
5. Al terminar, entrégame las instrucciones exactas para correrlo en local y cómo abrirlo/instalarlo en el celular.
```
