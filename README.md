# Muletillómetro

[![Pruebas](https://github.com/manunielsen/muletillometro/actions/workflows/tests.yml/badge.svg)](https://github.com/manunielsen/muletillometro/actions/workflows/tests.yml)

Web: <https://muletillometro.manunielsen.com>

Cuenta las muletillas en castellano de un audio y genera una tarjeta para compartir. Todo en local.

**Pruébalo sin instalar nada:** <https://muletillometro.manunielsen.com/probar.html>. Graba hasta 3 minutos desde el móvil o el PC, o sube un audio. Whisper corre en tu navegador y el audio no se sube. Usa un modelo pequeño (falla más que la versión instalada).

![Tarjeta de ejemplo (cifras inventadas)](sitio/tarjeta-ejemplo.png)

![Interfaz](docs/interfaz.png)

## Instalación

Necesitas Python 3.10 o superior y una GPU NVIDIA (probado en una RTX 4060 Ti de 8 GB).

```powershell
git clone https://github.com/manunielsen/muletillometro.git
```

```powershell
cd muletillometro
```

```powershell
pip install -e ".[dev]"
```

```powershell
pip install nvidia-cublas-cu12 nvidia-cudnn-cu12
```

Descarga el modelo una sola vez (unos 3 GB):

```powershell
python -c "from faster_whisper import download_model; download_model('large-v3')"
```

A partir de ahí la app no se conecta a internet para transcribir.

## Uso

Interfaz web local en <http://127.0.0.1:8765> (arrastra el audio):

```powershell
python -m muletillometro
```

Desde la terminal:

```powershell
python -m muletillometro mi-audio.m4a -o tarjeta.png
```

La lista de muletillas está en [`muletillas.txt`](muletillas.txt).

Además se muestran las palabras que repites 3 veces o más aunque no estén en la lista, para que descubras muletillas propias. No suman en el total. Las palabras corrientes que se descartan están en [`palabras-comunes.txt`](palabras-comunes.txt).

## Precisión: léelo antes de presumir de cifra

- Whisper tiende a **omitir** vacilaciones, y la pista que se le da para evitarlo puede hacer que **invente** alguna.
- Se cuentan todas las apariciones: «bueno», «pues», «vale» o «entonces» no siempre son muletillas.

### Mide cuánto omite con tu voz

1. Grábate leyendo [`medicion/guion.txt`](medicion/guion.txt) tal cual, vacilaciones incluidas. Si te sales del guion, corrige el texto para que coincida con lo que has dicho.
2. Ejecuta:

```powershell
python -m muletillometro.medicion mi-lectura.m4a medicion/guion.txt
```

Verás las detectadas, el porcentaje omitido y las que sobran, con y sin pista. Es una sola lectura: sirve de referencia, no de garantía.

## Privacidad

- El servidor solo escucha en `127.0.0.1`.
- El audio subido por la interfaz se procesa en memoria; ni él ni la transcripción se guardan.
- La tarjeta solo lleva cifras y expresiones de tu lista.
- Las palabras repetidas salen de tu audio: se ven solo en pantalla (o en tu terminal), nunca en la tarjeta.

## Pruebas

```powershell
python -m pytest
node --test tests/contar.test.mjs
```

## Web del proyecto

`sitio/` es la web estática (Cloudflare). Incluye la versión online, `sitio/probar.html`.

## Contribuir

Las incidencias y mejoras son bienvenidas. Lee [`CONTRIBUTING.md`](CONTRIBUTING.md) antes de compartir audios o abrir un cambio.

## Licencia

[MIT](LICENSE)
