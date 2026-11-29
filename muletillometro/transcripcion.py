"""Transcripción local con faster-whisper. El audio y el texto no se guardan."""

import os
from dataclasses import dataclass
from functools import lru_cache
from importlib.util import find_spec
from pathlib import Path
from typing import BinaryIO

from faster_whisper import WhisperModel

MODELO = "large-v3"
IDIOMA = "es"
DISPOSITIVO = "cuda"
PRECISION = "float16"
PISTA_MULETILLAS = "Eh, em, mmm, o sea, bueno, pues, vale, en plan, es que, a ver, ¿sabes?"


@dataclass(frozen=True)
class Transcripcion:
    texto: str
    duracion_segundos: float


def _registrar_librerias_cuda() -> None:
    """En Windows, las DLL de los paquetes nvidia-* de pip no están en el PATH."""
    paquete = find_spec("nvidia")
    if paquete is None:
        return
    for raiz in paquete.submodule_search_locations or []:
        for carpeta in Path(raiz).glob("*/bin"):
            os.environ["PATH"] = f"{carpeta}{os.pathsep}{os.environ['PATH']}"


@lru_cache(maxsize=1)
def _cargar_modelo() -> WhisperModel:
    _registrar_librerias_cuda()
    # local_files_only: nunca descarga nada sin que el usuario lo haga a propósito.
    return WhisperModel(MODELO, device=DISPOSITIVO, compute_type=PRECISION, local_files_only=True)


def transcribir(audio: Path | BinaryIO, con_pista: bool = True) -> Transcripcion:
    fuente = str(audio) if isinstance(audio, Path) else audio
    segmentos, info = _cargar_modelo().transcribe(
        fuente,
        language=IDIOMA,
        # hotwords se aplica en todas las ventanas; initial_prompt solo en la primera.
        hotwords=PISTA_MULETILLAS if con_pista else None,
        condition_on_previous_text=False,
        # Sin filtro de voz: podría recortar las vacilaciones.
        vad_filter=False,
    )
    texto = " ".join(segmento.text.strip() for segmento in segmentos)
    return Transcripcion(texto=texto, duracion_segundos=info.duration)
