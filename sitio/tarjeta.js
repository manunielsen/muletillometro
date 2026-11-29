// Versión en canvas de muletillometro/tarjeta.py, más la firma del autor. Solo recibe cifras y nombres de la lista.
const LADO = 1080;
const MARGEN = 80;
const DERECHA = LADO - MARGEN;
const FONDO = "#ffffff";
const AZUL = "#1f5bff";
const AZUL_OSCURO = "#1940b8";
const CELESTE = "#dfe9ff";
const TINTA = "#06122e";
const TENUE = "#4a5878";
const AVISO = "Whisper puede omitir o inventar muletillas: el recuento es orientativo.";
const USUARIO_GITHUB = "manunielsen";
// Marca de GitHub (Octicons, MIT), dibujada en una caja de 16 x 16.
const ICONO_GITHUB = "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z";
const LADO_ICONO = 44;

export function dibujarTarjeta(lienzo, { total, porMinuto, top }) {
  lienzo.width = LADO;
  lienzo.height = LADO;
  const pincel = lienzo.getContext("2d");

  const rectangulo = (x, y, ancho, alto, radio, color) => {
    pincel.fillStyle = color;
    pincel.beginPath();
    pincel.roundRect(x, y, ancho, alto, radio);
    pincel.fill();
  };
  const escribir = (texto, x, y, tamano, { negrita = false, color = TINTA, alinear = "left", ancho } = {}) => {
    pincel.font = `${negrita ? 700 : 400} ${tamano}px "Segoe UI", system-ui, sans-serif`;
    pincel.fillStyle = color;
    pincel.textAlign = alinear;
    pincel.fillText(texto, x, y, ancho);
  };

  rectangulo(0, 0, LADO, LADO, 0, FONDO);
  rectangulo(0, 0, LADO, 480, 0, AZUL);
  escribir("Muletillómetro", MARGEN, 105, 42, { negrita: true, color: FONDO });
  escribir(String(total), MARGEN - 8, 345, 230, { negrita: true, color: FONDO, ancho: 560 });
  escribir(total === 1 ? "muletilla" : "muletillas", MARGEN, 420, 56, { negrita: true, color: FONDO });
  rectangulo(680, 180, DERECHA - 680, 240, 48, FONDO);
  escribir(porMinuto.toFixed(1).replace(".", ","), 840, 315, 104, { negrita: true, color: AZUL_OSCURO, alinear: "center" });
  escribir("por minuto", 840, 375, 38, { alinear: "center" });

  if (top.length === 0) {
    escribir("Ni una detectada.", LADO / 2, 740, 64, { negrita: true, alinear: "center" });
  } else {
    escribir("Las que más repites", MARGEN, 560, 40, { negrita: true });
    const maximo = top[0][1];
    top.forEach(([nombre, veces], fila) => {
      const base = 625 + fila * 72;
      escribir(nombre, MARGEN, base, 34, { ancho: 760 });
      escribir(String(veces), DERECHA, base, 34, { negrita: true, alinear: "right" });
      rectangulo(MARGEN, base + 14, DERECHA - MARGEN, 16, 8, CELESTE);
      rectangulo(MARGEN, base + 14, Math.max(16, (DERECHA - MARGEN) * (veces / maximo)), 16, 8, AZUL);
    });
  }

  escribir("¿Y tú cuántas sueltas?", MARGEN, 1005, 34, { negrita: true, color: AZUL_OSCURO });
  escribir(AVISO, MARGEN, 1048, 24, { color: TENUE });

  escribir(USUARIO_GITHUB, DERECHA, 105, 42, { negrita: true, color: FONDO, alinear: "right" });
  const anchoUsuario = pincel.measureText(USUARIO_GITHUB).width;
  pincel.translate(DERECHA - anchoUsuario - LADO_ICONO - 14, 69);
  pincel.scale(LADO_ICONO / 16, LADO_ICONO / 16);
  pincel.fill(new Path2D(ICONO_GITHUB));
}
