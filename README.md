<img src="assets/icon.svg" width="64" height="64" alt="">

# Liga MX en tu celular

Aplicación web instalable (PWA) para seguir la Liga MX con letra grande, botones grandes y todo en español: partidos en vivo, goles, cambios, tarjetas, alineaciones, estadísticas, jornadas y tabla general. Sin registro y sin claves.

## Correrla en la computadora

Requiere [Node.js](https://nodejs.org) 22.18 o más reciente.

```bash
npm install
npm run build
npm start
```

Abre <http://localhost:3000>. Para usar otro puerto, copia `.env.example` como `.env` y cambia `PORT`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga automática (mismo puerto) |
| `npm test` | Pruebas |
| `npm run build` | Revisa tipos y compila a `dist/` |
| `npm run icons` | Regenera los íconos PNG a partir de `assets/icon.svg` |

## Abrirla en el celular

1. Conecta el teléfono al **mismo Wi-Fi** que la computadora.
2. Al arrancar, el servidor muestra una dirección como `http://192.168.1.4:3000`. Escríbela en el navegador del teléfono.
3. Si no abre, permite Node.js en el Firewall de Windows (red privada).

### Agregarla a la pantalla de inicio

- **iPhone (Safari):** Compartir → *Agregar a inicio*.
- **Android (Chrome):** menú ⋮ → *Agregar a la pantalla principal* o *Instalar app*.

Con la dirección `http://` de tu Wi-Fi se crea un acceso directo, pero los navegadores solo permiten la instalación completa y el Service Worker con **HTTPS**. Para usarla fuera de casa y sin depender de tu computadora, publícala en cualquier servicio que ejecute Node.js (compilar: `npm install && npm run build`; iniciar: `npm start`; respeta la variable `PORT`).

## Comodidades

- **Se actualiza sola:** cada 25 segundos mientras está a la vista, al volver a abrirla y al recuperar internet.
- **Opciones:** en la cabecera. Reúne el tema (claro, oscuro o automático), el tamaño de letra, la vibración, la guía para ponerla en la pantalla de inicio y el Modo Demo.
- **Mi equipo:** su nombre queda en la cabecera, su partido va hasta arriba en *Hoy* mientras no termine, y la *Tabla* empieza con su lugar, puntos y zona.
- **Aviso de gol:** aparece 12 segundos si el marcador sube mientras se ve el partido. La vibración se apaga en *Opciones*; en iPhone no aparece porque Safari no la permite.
- **Alineaciones en la cancha:** los 22 titulares en su posición; al tocar a uno se ve su nombre completo y lo que hizo.
- **Punto verde junto a "Liga MX":** hay partidos en vivo.
- **Estadísticas:** una barra por dato con lo que le toca a cada equipo y, en verde, quien va arriba. En faltas, posición adelantada y tarjetas no se marca a nadie.
- **Compartir marcador:** botón arriba del partido; abre el menú de compartir del teléfono, que los navegadores solo ofrecen con HTTPS. Con `http://` abre WhatsApp directamente.

Las preferencias se guardan en el teléfono. Los colores de ambos modos, las superficies y el movimiento están en `client/src/index.css`.

### Diseño

La app se ve como un tablero de estadio: cabecera y marcador en verde oscuro con números grandes. Tres reglas la mantienen pareja:

- **Letras:** [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/), hecha para baja visión, en todo el texto; Barlow Condensed solo en títulos y números de marcador. Van dentro de la app (`client/public/fonts`, licencia OFL incluida), sin pedirlas a otro servidor.
- **Colores con un solo significado:** azul es el local y naranja el visitante, igual en la cancha que en las estadísticas; dorado es tu equipo; verde vivo, en juego.
- **Sombra solo en lo que flota** (avisos, diálogos y el marcador fijo). Lo demás se separa con un borde fino.

## Modo Demo

Se activa en **Opciones** y se sale desde ahí o con el botón *Salir* de la franja amarilla. Simula un América vs Chivas en el que cada minuto dura 4 segundos, un Tigres vs Monterrey con alineación ya publicada y un partido futuro sin alineación. Los jugadores son inventados.

## Cómo está hecha

```
client/   React + Vite + Tailwind (pantallas, componentes y utilidades)
server/   Express: proxy, caché en memoria y proveedores de datos
shared/   Tipos que usan ambos lados
tests/    Pruebas con respuestas reales de ESPN recortadas
```

El teléfono solo habla con `/api/*`. El servidor consulta la fuente, la traduce a un modelo común (`shared/types.ts`) y la guarda en memoria:

| Dato | Se renueva cada |
| --- | --- |
| Marcadores | 20 s |
| Detalle en vivo o a menos de 90 min de empezar | 20 s |
| Detalle de un partido futuro | 5 min |
| Detalle de un partido finalizado | 1 h |
| Tabla general | 10 min |

Si la fuente falla, se muestra el último dato conocido con un aviso.

### Fuentes de datos

- **ESPN** (`mex.1`), la predeterminada. Son endpoints públicos pero no documentados, así que pueden cambiar sin aviso. Particularidades a diciembre de 2026:
  - Los rangos `dates=AAAAMMDD-AAAAMMDD` responden error 400; se consulta por mes (`AAAAMM`) y por día.
  - La tabla está en `/apis/v2/…/standings`; la ruta `/apis/site/v2/…/standings` responde 404.
  - No informa el número de jornada. `server/rounds.ts` lo deduce del calendario; en el Apertura 2026 acierta los 153 partidos.
  - No informa al Director Técnico.
  - El `formationPlace` de cada titular (1 a 11) no va en orden por filas y cambia según la formación. `shared/formations.ts` tiene la tabla; si llega una formación que no está ahí, los titulares se agrupan por su posición.
  - Antes de comenzar, `boxscore` trae números del torneo y no del partido, así que se ignora.
- **API-Football**, opcional. Con `API_FOOTBALL_KEY` en `.env` entra como respaldo si ESPN falla; con `MATCH_PROVIDER=api-football` pasa a ser la principal. Revisa la cuota de tu plan: consultar cada 20 s gasta muchas peticiones.
