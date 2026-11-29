import { contar, leerLista, leerPalabras, repetidas, resumir } from "./contar.js";
import { empezarGrabacion } from "./grabadora.js";
import { dibujarTarjeta } from "./tarjeta.js";

const FRECUENCIA_WHISPER = 16000;
const SEGUNDOS_MAXIMOS = 180;
const BYTES_POR_MB = 1e6;
const TEXTO_GRABAR = "Grabar audio";
const TEXTO_PARAR = "Parar y analizar";
const NOMBRE_TARJETA = "muletillometro.png";

const elemento = (id) => document.getElementById(id);
const botonGrabar = elemento("grabar");
const reloj = elemento("reloj");
const zona = elemento("zona");
const selector = elemento("archivo");
const modelo = elemento("modelo");
const lista = elemento("lista");
const estado = elemento("estado");
const linea = elemento("linea");
const resultado = elemento("resultado");
const lienzo = elemento("tarjeta");
const botonCompartir = elemento("compartir");
const esMovil = matchMedia("(pointer: coarse)").matches;
const bloqueRepetidas = elemento("repetidas");

let trabajador = null;
let grabacion = null;
let bloqueoPantalla = null;
let ocupado = false;
let duracionSegundos = 0;
let avisoRecorte = "";
let textoTranscrito = "";
let palabrasComunes = new Set();
let archivoTarjeta = null;

const comoReloj = (segundos) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;

function ocupar() {
  ocupado = true;
  botonGrabar.disabled = true;
  selector.disabled = true;
  modelo.disabled = true;
  zona.classList.add("ocupada");
  resultado.hidden = true;
  estado.textContent = "";
  // La pantalla encendida evita que el móvil corte el trabajo; si no se puede, se sigue igual.
  bloqueoPantalla = navigator.wakeLock?.request("screen").catch(() => null);
}

function terminar(mensaje) {
  ocupado = false;
  botonGrabar.disabled = false;
  botonGrabar.textContent = TEXTO_GRABAR;
  botonGrabar.classList.remove("grabando");
  selector.disabled = false;
  modelo.disabled = false;
  zona.classList.remove("ocupada");
  reloj.hidden = true;
  linea.hidden = true;
  estado.textContent = mensaje;
  bloqueoPantalla?.then((bloqueo) => bloqueo?.release());
}

// Se prepara al pintar: iOS solo deja compartir si no hay esperas tras el toque.
function prepararArchivo() {
  lienzo.toBlob((imagen) => {
    archivoTarjeta = new File([imagen], NOMBRE_TARJETA, { type: "image/png" });
    botonCompartir.hidden = !navigator.canShare?.({ files: [archivoTarjeta] });
  }, "image/png");
}

function descargarTarjeta() {
  const enlace = document.createElement("a");
  enlace.href = lienzo.toDataURL("image/png");
  enlace.download = NOMBRE_TARJETA;
  enlace.click();
}

async function compartirTarjeta() {
  try {
    await navigator.share({ files: [archivoTarjeta] });
  } catch (error) {
    // Cerrar el menú de compartir no es un fallo; cualquier otro caso acaba en descarga.
    if (error.name !== "AbortError") descargarTarjeta();
  }
}

function pintarRecuento() {
  const muletillas = leerLista(lista.value);
  const resumen = resumir(contar(textoTranscrito, muletillas), duracionSegundos);
  dibujarTarjeta(lienzo, resumen);
  prepararArchivo();
  const ritmo = resumen.porMinuto.toFixed(1).replace(".", ",");
  lienzo.setAttribute("aria-label", `${resumen.total} muletillas, ${ritmo} por minuto`);

  const candidatas = repetidas(textoTranscrito, muletillas, palabrasComunes);
  bloqueRepetidas.querySelector("ul").replaceChildren(...candidatas.map(([palabra, veces]) => {
    const fila = document.createElement("li");
    fila.textContent = `${palabra}: ${veces} veces`;
    return fila;
  }));
  bloqueRepetidas.hidden = candidatas.length === 0;
}

function mostrarResultado(texto) {
  textoTranscrito = texto;
  pintarRecuento();
  resultado.hidden = false;
  terminar(`Listo.${avisoRecorte}`);
  resultado.scrollIntoView({ behavior: "smooth" });
}

function recibir({ data }) {
  if (data.tipo === "descarga") {
    estado.textContent = `Descargando el modelo: ${Math.round(data.bytes / BYTES_POR_MB)} MB`;
  } else if (data.tipo === "transcribiendo") {
    estado.textContent = "Escuchando tu audio. Puede tardar unos minutos; no cierres la página.";
  } else if (data.tipo === "texto") {
    mostrarResultado(data.texto);
  } else {
    terminar(`No se ha podido analizar: ${data.mensaje}`);
  }
}

function crearTrabajador() {
  const nuevo = new Worker(new URL("./transcribir.worker.js", import.meta.url), { type: "module" });
  nuevo.addEventListener("message", recibir);
  nuevo.addEventListener("error", (evento) => {
    nuevo.terminate();
    trabajador = null;
    const motivo = evento.message ? ` (${evento.message})` : "";
    terminar(`No se ha podido cargar el motor. Revisa tu conexión y vuelve a intentarlo.${motivo}`);
  });
  return nuevo;
}

/** Decodifica a mono 16 kHz, que es lo que espera Whisper. */
async function decodificar(archivo) {
  const contexto = new OfflineAudioContext(1, 1, FRECUENCIA_WHISPER);
  const sonido = await contexto.decodeAudioData(await archivo.arrayBuffer());
  const muestras = Math.min(sonido.length, SEGUNDOS_MAXIMOS * FRECUENCIA_WHISPER);
  const mono = new Float32Array(muestras);
  for (let canal = 0; canal < sonido.numberOfChannels; canal++) {
    const origen = sonido.getChannelData(canal);
    for (let i = 0; i < muestras; i++) mono[i] += origen[i] / sonido.numberOfChannels;
  }
  return { mono, recortado: sonido.length > muestras };
}

async function analizar(archivo) {
  linea.hidden = false;
  estado.textContent = "Leyendo el audio…";

  let audio;
  try {
    audio = await decodificar(archivo);
  } catch {
    terminar("Tu navegador no sabe leer ese audio. Prueba con MP3, WAV o M4A.");
    return;
  }

  duracionSegundos = audio.mono.length / FRECUENCIA_WHISPER;
  avisoRecorte = audio.recortado ? ` Solo se han analizado los primeros ${SEGUNDOS_MAXIMOS / 60} minutos.` : "";
  estado.textContent = "Preparando el modelo…";
  trabajador ??= crearTrabajador();
  trabajador.postMessage({ audio: audio.mono, modelo: modelo.value, unHilo: esMovil }, [audio.mono.buffer]);
}

function analizarArchivo(archivo) {
  if (!archivo || ocupado) return;
  ocupar();
  analizar(archivo);
}

function mostrarReloj(segundos) {
  reloj.textContent = `${comoReloj(segundos)} / ${comoReloj(SEGUNDOS_MAXIMOS)}`;
}

async function alternarGrabacion() {
  if (grabacion) {
    grabacion.parar();
    return;
  }
  if (ocupado) return;
  ocupar();
  try {
    grabacion = await empezarGrabacion({ segundosMaximos: SEGUNDOS_MAXIMOS, alAvanzar: mostrarReloj });
  } catch {
    terminar("No se puede usar el micrófono. Dale permiso o abre esta página en Chrome o Safari.");
    return;
  }
  mostrarReloj(0);
  reloj.hidden = false;
  botonGrabar.textContent = TEXTO_PARAR;
  botonGrabar.classList.add("grabando");
  botonGrabar.disabled = false;

  const audio = await grabacion.audio;
  grabacion = null;
  botonGrabar.disabled = true;
  botonGrabar.textContent = TEXTO_GRABAR;
  botonGrabar.classList.remove("grabando");
  reloj.hidden = true;
  analizar(audio);
}

botonGrabar.addEventListener("click", alternarGrabacion);
selector.addEventListener("change", () => {
  analizarArchivo(selector.files[0]);
  selector.value = "";
});
zona.addEventListener("dragover", (evento) => {
  evento.preventDefault();
  zona.classList.add("encima");
});
zona.addEventListener("dragleave", () => zona.classList.remove("encima"));
zona.addEventListener("drop", (evento) => {
  evento.preventDefault();
  zona.classList.remove("encima");
  analizarArchivo(evento.dataTransfer.files[0]);
});
botonCompartir.addEventListener("click", compartirTarjeta);
elemento("descargar").addEventListener("click", descargarTarjeta);

// El modelo grande puede dejar sin memoria a un móvil: allí solo se ofrece el pequeño.
if (esMovil) elemento("opcion-modelo").hidden = true;

lista.addEventListener("change", () => {
  if (!resultado.hidden) pintarRecuento();
});

async function leerRecurso(ruta) {
  const respuesta = await fetch(new URL(ruta, import.meta.url));
  return respuesta.ok ? respuesta.text() : "";
}

const [muletillasPorDefecto, comunes] = await Promise.all(
  ["./muletillas.txt", "./palabras-comunes.txt"].map(leerRecurso),
);
lista.value = leerLista(muletillasPorDefecto).join("\n");
palabrasComunes = leerPalabras(comunes);
