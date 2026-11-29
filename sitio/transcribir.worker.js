// Transcribe en un hilo aparte para no congelar la página. El audio no sale del navegador.
const URL_LIBRERIA = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";

const transcriptores = new Map();

// Se importa aquí dentro para que un fallo de carga llegue a la página con su motivo.
async function crearTranscriptor(modelo, unHilo) {
  const { env, pipeline } = await import(URL_LIBRERIA);
  env.allowLocalModels = false;
  // En iPhone, ONNX Runtime falla al repartir el trabajo en varios hilos.
  if (unHilo) env.backends.onnx.wasm.numThreads = 1;

  const descargados = new Map();
  return pipeline("automatic-speech-recognition", modelo, {
    device: "wasm",
    dtype: "q8",
    progress_callback: ({ status, file, loaded }) => {
      if (status !== "progress") return;
      descargados.set(file, loaded);
      const bytes = [...descargados.values()].reduce((suma, parte) => suma + parte, 0);
      self.postMessage({ tipo: "descarga", bytes });
    },
  });
}

function cargarTranscriptor(modelo, unHilo) {
  if (!transcriptores.has(modelo)) transcriptores.set(modelo, crearTranscriptor(modelo, unHilo));
  return transcriptores.get(modelo);
}

self.addEventListener("message", async ({ data: { audio, modelo, unHilo } }) => {
  try {
    const transcriptor = await cargarTranscriptor(modelo, unHilo);
    self.postMessage({ tipo: "transcribiendo" });
    const { text } = await transcriptor(audio, {
      language: "spanish",
      task: "transcribe",
      chunk_length_s: 30,
      stride_length_s: 5,
      // Sin marcas de tiempo, al unir los trozos se pierden frases enteras en audios largos.
      return_timestamps: true,
    });
    self.postMessage({ tipo: "texto", texto: text });
  } catch (error) {
    transcriptores.delete(modelo);
    self.postMessage({ tipo: "error", mensaje: error.message ?? String(error) });
  }
});
