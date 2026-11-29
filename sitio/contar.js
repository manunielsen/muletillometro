// Mismo criterio que muletillometro/contador.py: si cambias uno, cambia el otro.
export const TAMANO_TOP = 5;
const MINIMO_REPETICIONES = 3;
const TAMANO_REPETIDAS = 10;
const SOLO_CIFRAS = /^\p{N}+$/u;

const PALABRA = /[\p{L}\p{N}_]+/gu;
const ALARGAMIENTO = /([\p{L}\p{N}_])\1{2,}/gu;

export function tokenizar(texto) {
  const palabras = texto.normalize("NFC").toLowerCase().match(PALABRA) ?? [];
  return palabras.map((palabra) => palabra.replace(ALARGAMIENTO, "$1"));
}

export function leerLista(contenido) {
  return contenido
    .split("\n")
    .map((linea) => linea.trim())
    .filter((linea) => linea && !linea.startsWith("#"));
}

export function leerPalabras(contenido) {
  return new Set(tokenizar(leerLista(contenido).join(" ")));
}

const porVecesYNombre = ([nombreA, vecesA], [nombreB, vecesB]) => vecesB - vecesA || (nombreA < nombreB ? -1 : 1);

/** Cuenta sin solapamientos, dando prioridad a la expresión más larga. */
export function contar(texto, muletillas) {
  return recorrer(texto, muletillas).recuento;
}

/** Palabras que se repiten y no están en la lista: candidatas a muletilla. */
export function repetidas(texto, muletillas, comunes) {
  const veces = new Map();
  for (const palabra of recorrer(texto, muletillas).sueltas) {
    if (!comunes.has(palabra) && !SOLO_CIFRAS.test(palabra)) veces.set(palabra, (veces.get(palabra) ?? 0) + 1);
  }
  return [...veces]
    .filter(([, total]) => total >= MINIMO_REPETICIONES)
    .sort(porVecesYNombre)
    .slice(0, TAMANO_REPETIDAS);
}

/** Devuelve las muletillas contadas y las palabras que no forman parte de ninguna. */
function recorrer(texto, muletillas) {
  const expresiones = new Map();
  let longitudMaxima = 0;
  for (const muletilla of muletillas) {
    const partes = tokenizar(muletilla);
    const clave = partes.join(" ");
    if (!clave || expresiones.has(clave)) continue;
    expresiones.set(clave, muletilla);
    longitudMaxima = Math.max(longitudMaxima, partes.length);
  }

  const palabras = tokenizar(texto);
  const recuento = new Map();
  const sueltas = [];
  let posicion = 0;
  while (posicion < palabras.length) {
    let avance = 0;
    for (let longitud = longitudMaxima; longitud > 0; longitud--) {
      const trozo = palabras.slice(posicion, posicion + longitud);
      const nombre = expresiones.get(trozo.join(" "));
      if (nombre !== undefined) {
        recuento.set(nombre, (recuento.get(nombre) ?? 0) + 1);
        avance = trozo.length;
        break;
      }
    }
    if (avance === 0) {
      sueltas.push(palabras[posicion]);
      avance = 1;
    }
    posicion += avance;
  }
  return { recuento, sueltas };
}

export function resumir(recuento, duracionSegundos) {
  const total = [...recuento.values()].reduce((suma, veces) => suma + veces, 0);
  const porMinuto = duracionSegundos > 0 ? (total * 60) / duracionSegundos : 0;
  const top = [...recuento].sort(porVecesYNombre).slice(0, TAMANO_TOP);
  return { total, porMinuto, top };
}
