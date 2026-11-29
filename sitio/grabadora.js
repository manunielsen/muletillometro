/**
 * Graba del micrófono hasta que se llama a parar() o se llega al máximo.
 * Devuelve el control de parada y una promesa con el audio grabado.
 */
export async function empezarGrabacion({ segundosMaximos, alAvanzar }) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
  const soltarMicrofono = () => flujo.getTracks().forEach((pista) => pista.stop());

  let grabadora;
  try {
    grabadora = new MediaRecorder(flujo);
    grabadora.start();
  } catch (error) {
    soltarMicrofono();
    throw error;
  }

  const parar = () => {
    if (grabadora.state !== "inactive") grabadora.stop();
  };
  const inicio = Date.now();
  const reloj = setInterval(() => {
    const segundos = Math.min(Math.floor((Date.now() - inicio) / 1000), segundosMaximos);
    alAvanzar(segundos);
    if (segundos === segundosMaximos) parar();
  }, 250);

  const trozos = [];
  grabadora.addEventListener("dataavailable", (evento) => trozos.push(evento.data));
  const audio = new Promise((resolver) => {
    grabadora.addEventListener("stop", () => {
      clearInterval(reloj);
      soltarMicrofono();
      resolver(new Blob(trozos, { type: grabadora.mimeType }));
    });
  });

  return { parar, audio };
}
