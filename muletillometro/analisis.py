"""Une transcripción y recuento."""

from pathlib import Path
from typing import BinaryIO

from muletillometro.contador import Recuento, cargar_comunes, cargar_muletillas, contar, repetidas
from muletillometro.transcripcion import transcribir


def analizar(audio: Path | BinaryIO) -> tuple[Recuento, list[tuple[str, int]]]:
    """Las repetidas van aparte: son palabras de la conversación y no deben llegar a la tarjeta."""
    muletillas = cargar_muletillas()
    transcripcion = transcribir(audio)
    recuento = Recuento(
        por_muletilla=contar(transcripcion.texto, muletillas),
        duracion_segundos=transcripcion.duracion_segundos,
    )
    return recuento, repetidas(transcripcion.texto, muletillas, cargar_comunes())
