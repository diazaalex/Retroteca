/**
 * Ficha técnica de cada tipo de vehículo. Diseños y nombres propios del juego.
 * z crece hacia el frente, x hacia la izquierda del conductor. Medidas en metros.
 */
export const TIPOS = {
  compacto: {
    nombre: 'Chapulín', clase: 'Compacto', precio: 3500, L: 3.76, W: 1.66, H: 1.48, base: 2.36, rueda: 0.29, gomaW: 0.18, via: 0.72, masa: 950,
    acel: 5.4, vmax: 37, freno: 10, mu: 0.95, tanque: 38, consumo: 0.75, asiento: [0.35, 0.5, -0.12], camara: 5.4, aro: 0.17, tono: 1.12,
    sill: 0.21, ys: [[-1.88, 0.84], [-1.72, 0.95], [-0.5, 0.94], [0.75, 0.92], [1, 0.9], [1.7, 0.78], [1.88, 0.66]], w: [[-1.88, 0.7], [-1.6, 0.81], [0.9, 0.83], [1.55, 0.8], [1.88, 0.64]], techo: { para: 0.98, t0: 0.12, t1: -1.2, med: -1.66, y: 1.48 },
  },
  sedan: {
    nombre: 'Correcaminos', clase: 'Sedán', precio: 7200, L: 4.6, W: 1.8, H: 1.45, base: 2.72, rueda: 0.32, gomaW: 0.21, via: 0.78, masa: 1350,
    acel: 6.3, vmax: 46, freno: 10.5, mu: 0.97, tanque: 50, consumo: 1, asiento: [0.38, 0.46, -0.1], camara: 6, aro: 0.17, tono: 1,
    sill: 0.21, ys: [[-2.3, 0.82], [-2.12, 0.93], [-1.45, 0.95], [-0.6, 0.93], [0.85, 0.91], [1.1, 0.89], [2, 0.76], [2.3, 0.64]], w: [[-2.3, 0.72], [-2.05, 0.86], [-1.2, 0.9], [1.2, 0.9], [1.95, 0.86], [2.3, 0.68]], techo: { para: 1.05, t0: 0.18, t1: -0.88, med: -1.62, y: 1.45 },
  },
  suv: {
    nombre: 'Bavispe', clase: 'SUV', precio: 11800, L: 4.76, W: 1.92, H: 1.82, base: 2.78, rueda: 0.38, gomaW: 0.25, via: 0.82, masa: 1900,
    acel: 5.7, vmax: 42, freno: 9.8, mu: 0.95, tanque: 65, consumo: 1.4, asiento: [0.4, 0.74, -0.05], camara: 6.4, aro: 0.18, tono: 0.86,
    sill: 0.32, ys: [[-2.38, 1.0], [-2.22, 1.12], [-0.6, 1.1], [0.85, 1.08], [1.1, 1.06], [2.05, 0.98], [2.38, 0.84]], w: [[-2.38, 0.8], [-2.1, 0.93], [-1.2, 0.96], [1.2, 0.96], [2, 0.93], [2.38, 0.76]], techo: { para: 1.08, t0: 0.28, t1: -1.86, med: -2.2, y: 1.82 },
  },
  pickup: {
    nombre: 'Jornalera', clase: 'Pickup', precio: 9600, L: 5.4, W: 1.96, H: 1.86, base: 3.35, rueda: 0.39, gomaW: 0.25, via: 0.83, masa: 1950,
    acel: 5.5, vmax: 41, freno: 9.4, mu: 0.93, tanque: 70, consumo: 1.35, asiento: [0.4, 0.76, 0.25], camara: 6.9, aro: 0.18, tono: 0.82,
    sill: 0.34, ys: [[-2.7, 1.06], [-2.6, 1.1], [-0.6, 1.1], [1.1, 1.1], [1.35, 1.08], [2.35, 1.0], [2.7, 0.86]], w: [[-2.7, 0.92], [-2.55, 0.96], [1.3, 0.97], [2.3, 0.94], [2.7, 0.78]], techo: { para: 1.38, t0: 0.62, t1: -0.52, med: -0.72, y: 1.86 }, caja: [-2.58, -0.92, 0.72],
  },
  moto: {
    nombre: 'Alacrán 250', clase: 'Motocicleta', precio: 2400, L: 2.1, W: 0.62, H: 1.15, base: 1.4, rueda: 0.31, gomaW: 0.13, via: 0, masa: 240,
    acel: 8.2, vmax: 45, freno: 11, mu: 1.02, tanque: 14, consumo: 0.4, asiento: [0, 0.79, -0.28], camara: 4.3, aro: 0, tono: 1.5, dos: true,
  },
  camion: {
    nombre: 'Tlacuache', clase: 'Camión', precio: 16500, L: 7.2, W: 2.3, H: 3.05, base: 4.1, rueda: 0.46, gomaW: 0.3, via: 0.95, masa: 4800,
    acel: 3.5, vmax: 28, freno: 8, mu: 0.88, tanque: 110, consumo: 2.3, asiento: [0.52, 1.12, 2.3], camara: 9.6, aro: 0.22, tono: 0.6, ejeZ: 0.35,
    sill: 0.42, z0: 1.35, ys: [[1.35, 1.42], [1.5, 1.42], [3.2, 1.4], [3.45, 1.32], [3.6, 1.16]], w: [[1.35, 1.06], [1.6, 1.1], [3.2, 1.1], [3.6, 0.98]], techo: { para: 3.36, t0: 3.0, t1: 1.5, med: 1.4, y: 2.52 },
  },
};
export const COLORES = [0xf4f2ec, 0xb9bec2, 0x2b2d33, 0xb32025, 0x1f4f9c, 0x1d7a6d, 0xe0a321, 0xd85f22, 0x5a2a72, 0x7c8f3a, 0xd9508b, 0x6a4a34];
export const RINES = [0xc9ccd0, 0x26272b, 0xd6a83a, 0xc23a2e, 0xf4f2ec];
