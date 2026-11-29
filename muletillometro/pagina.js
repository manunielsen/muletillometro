"use strict";

// Debe coincidir con TAMANO_MAXIMO en servidor.py.
const TAMANO_MAXIMO = 300 * 1024 * 1024;

const elemento = (id) => document.getElementById(id);
const zona = elemento("zona");
const entrada = elemento("archivo");
const titulo = elemento("titulo");
const detalle = elemento("detalle");
const linea = elemento("linea");
const error = elemento("error");
const resultado = elemento("resultado");
const resumen = elemento("resumen");
let ocupado = false;

function mostrarReposo() {
  const hayResultado = !resultado.hidden;
  zona.classList.toggle("compacta", hayResultado);
  titulo.textContent = hayResultado ? "Probar con otro audio" : "Arrastra tu audio aquí";
  detalle.textContent = "o haz clic para elegirlo (máximo 300 MB)";
}

function marcarOcupado(valor) {
  ocupado = valor;
  entrada.disabled = valor;
  linea.hidden = !valor;
  zona.classList.toggle("ocupada", valor);
  zona.setAttribute("aria-busy", valor);
}

function mostrarError(mensaje) {
  error.textContent = mensaje;
  error.hidden = false;
}

// Devuelve el motivo de rechazo, o null si el archivo se puede enviar.
function revisarArchivo(archivo) {
  if (archivo.size === 0) return "El archivo está vacío. Elige otro audio.";
  if (archivo.size > TAMANO_MAXIMO) return "El archivo pasa de 300 MB. Recórtalo o expórtalo solo como audio.";
  return null;
}

function iniciarReloj() {
  const inicio = Date.now();
  const pintar = () => {
    const segundos = Math.round((Date.now() - inicio) / 1000);
    detalle.textContent = `Transcribiendo… ${segundos} s. La primera vez tarda más.`;
  };
  pintar();
  return setInterval(pintar, 1000);
}

async function pedirAnalisis(archivo) {
  const respuesta = await fetch("/analizar", { method: "POST", body: archivo });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.error);
  return datos;
}

function mostrarResultado(datos) {
  const url = `data:image/png;base64,${datos.tarjeta}`;
  const ritmo = datos.por_minuto.toLocaleString("es-ES");
  resumen.textContent = `${datos.total} ${datos.total === 1 ? "muletilla" : "muletillas"}, ${ritmo} por minuto`;
  elemento("tarjeta").src = url;
  elemento("descarga").href = url;
  const bloque = elemento("repetidas");
  bloque.querySelector("ul").replaceChildren(...datos.repetidas.map(([palabra, veces]) => {
    const fila = document.createElement("li");
    fila.textContent = `${palabra}: ${veces} veces`;
    return fila;
  }));
  bloque.hidden = datos.repetidas.length === 0;
  resultado.hidden = false;
}

async function analizar(archivo) {
  if (!archivo || ocupado) return;
  error.hidden = true;
  const rechazo = revisarArchivo(archivo);
  if (rechazo) {
    mostrarError(rechazo);
    return;
  }
  marcarOcupado(true);
  resultado.hidden = true;
  zona.classList.remove("compacta");
  titulo.textContent = `Procesando ${archivo.name}`;
  const reloj = iniciarReloj();
  try {
    mostrarResultado(await pedirAnalisis(archivo));
  } catch (fallo) {
    // TypeError: el navegador no ha podido hablar con el servidor local.
    mostrarError(fallo instanceof TypeError
      ? "No hay conexión con la app. Comprueba que sigue abierta en la terminal y vuelve a intentarlo."
      : fallo.message);
  } finally {
    clearInterval(reloj);
    marcarOcupado(false);
    mostrarReposo();
    entrada.value = "";
  }
  // Lleva el foco al resultado para teclado y lector de pantalla.
  if (!resultado.hidden) resumen.focus();
}

mostrarReposo();
entrada.addEventListener("change", () => analizar(entrada.files[0]));
for (const evento of ["dragover", "drop"]) {
  window.addEventListener(evento, (e) => e.preventDefault());
}
zona.addEventListener("dragover", () => zona.classList.toggle("encima", !ocupado));
zona.addEventListener("dragleave", (e) => {
  // Pasar por encima de un hijo de la zona no cuenta como salir.
  if (!zona.contains(e.relatedTarget)) zona.classList.remove("encima");
});
zona.addEventListener("drop", (e) => {
  zona.classList.remove("encima");
  analizar(e.dataTransfer.files[0]);
});
