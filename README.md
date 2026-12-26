# Rumbo Sonora

Videojuego 3D de mundo abierto para navegador (Chrome o Edge en computadora; también corre en iPad y celular).
Juego original: nombre, ciudades, personajes, vehículos, letreros y sonidos propios.

**Versión 0.8, etapas 1 a 8.** El mapa mide 470 por 1,070 metros y tiene dos ciudades ficticias:

- **Nopalera**, inspirada en Nogales: cerros, calles empinadas, escalinata, mirador, garita y muro.
- **Villa Pitahaya**, inspirada en Navojoa: bulevares, colonias con jardín, plaza comercial, parque, palacio, estadio de béisbol y bodega de granos.
- Entre las dos: carretera, puente sobre un río seco, siembras, canal de riego y un camino de terracería.

## Cómo ejecutarlo

**En Windows, lo más fácil:** instala [Node.js LTS](https://nodejs.org) y abre `JUGAR.bat` con doble clic.

**A mano, en cualquier sistema** (Node.js 20.19 o más nuevo):

```bash
npm install
npm run dev
```

El juego abre en `http://localhost:5173`.

| Comando | Para qué sirve |
| --- | --- |
| `npm run dev` | Jugar y programar; los cambios se ven al guardar |
| `npm run build` | Genera `dist/` para subir a un hosting |
| `npm run preview` | Revisa lo que quedó en `dist/` |
| `npm run un-archivo` | Genera `dist-un-archivo/index.html`, el juego completo en un archivo que abre con doble clic |

## Controles

| Tecla | A pie | Manejando |
| --- | --- | --- |
| W A S D o flechas | Caminar | Acelerar, frenar o reversa, y girar |
| Shift | Correr | |
| Espacio | Saltar | Freno de mano |
| E | Subir, entrar, aceptar trabajo | Bajar, cargar gasolina, taller |
| V | Primera o tercera persona | Igual |
| C | Cámara libre | Igual |
| H | | Claxon |
| R | | Regresar el auto a la calle |
| M | Mapa; toca un punto para marcar ruta | Igual |
| Ratón y rueda | Ver y acercar | Igual |
| Esc | Pausa | Pausa |

En pantalla táctil aparecen palanca, pedales y botones.

## Qué hay para hacer

| Trabajo | Dónde empieza |
| --- | --- |
| Reparto de paquetes (P) | Paquetería Veloz, al sur de la plaza de Nopalera |
| Flete de granos (F) | Bodega de Granos, Villa Pitahaya |
| Taxi, tres pasajeros (X) | Esquina de la plaza de Nopalera |
| Carrera Vuelta del Valle (C) | Salida sur de Nopalera |
| Carrera Circuito del Cerro (C) | Calle Palo Fierro, Nopalera |
| Pizca de garbanzo, a pie (J) | A un lado de la carretera, en las siembras |
| Slalom de la Garita (R) | Camino a la Garita |
| Ruta del fotógrafo (E) | Palacio Municipal, Villa Pitahaya |

Además: 16 tunas doradas escondidas, 18 lugares por descubrir, 6 tipos de vehículo a la venta,
taller (pintura, rines, motor, polarizado, reparación), dos garajes, gasolineras, comida y ropa.

El avance se guarda solo en el navegador donde juegas. Se borra desde Configuración.

## Rendimiento

El juego detecta la tarjeta gráfica y elige calidad. Si va lento, en **Configuración** baja en este orden:
Sombras, Resolución, Autos en la calle, Peatones, Distancia de dibujado.

- Cada manzana se junta en una malla por material; árboles, postes y vehículos se dibujan por instanciación.
- Modelos simples a lo lejos (LOD) y detalle solo de cerca.
- La ciudad cercana se construye primero; el resto se carga de fondo mientras juegas.
- Lo que queda muy lejos se descarga de la memoria de video.
- Tráfico y peatones solo existen cerca de ti.

## Estructura

```
src/main.js        arranque y ciclo del juego
src/config.js      calidad y opciones
src/partida.js     dinero, vida, vehículos y guardado
src/world/         trazo (mapa y relieve), calles, edificios, lugares, villa, campo, cielo, clima, colisiones
src/player/        jugador (física), modelo (esqueleto), animación
src/vehicles/      especificaciones, modelos, física de cada vehículo y flota
src/camera/        primera persona, tercera persona y cambio entre ellas
src/traffic/       red vial, tráfico, semáforos y peatones
src/missions/      catálogo de trabajos, motor de misiones y negocios
src/audio/         sonidos y radio generados por código
src/interface/     entradas, pantalla, minimapa, menús, controles táctiles
public/assets/     licencias
```

Dónde cambiar cosas comunes:

- Velocidad, freno y precio de vehículos: `src/vehicles/especificaciones.js`
- Trabajos y pagos: `src/missions/catalogo.js` (cada misión es un guion corto)
- Precios de negocios: `src/missions/negocios.js`
- Calles, relieve y lugares: `src/world/trazo.js`
- Letreros: `ROTULOS` y `ROTULOS2` en `src/world/texturas.js`
- Dinero inicial: `src/partida.js`

En la consola del navegador, `rumbo` da acceso al juego para hacer pruebas, por ejemplo
`rumbo.mundo.cielo.hora = 20` o `rumbo.clima.poner('lluvia')`.

## Límites de esta versión

- No se puede entrar a los edificios; las tiendas se atienden desde la puerta.
- Los vehículos no se voltean ni se deforman con los golpes; el daño baja la potencia y saca humo.
- El tráfico no usa el camino de terracería.
