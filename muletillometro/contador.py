"""Recuento de muletillas sobre un texto. Sin dependencias externas."""

import re
import unicodedata
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path

RUTA_LISTA = Path(__file__).resolve().parent.parent / "muletillas.txt"
RUTA_COMUNES = RUTA_LISTA.with_name("palabras-comunes.txt")
TAMANO_TOP = 5
MINIMO_REPETICIONES = 3
TAMANO_REPETIDAS = 10

_PALABRA = re.compile(r"\w+")
_ALARGAMIENTO = re.compile(r"(\w)\1{2,}")

Expresion = tuple[str, ...]


@dataclass(frozen=True)
class Recuento:
    por_muletilla: dict[str, int]
    duracion_segundos: float

    @property
    def total(self) -> int:
        return sum(self.por_muletilla.values())

    @property
    def por_minuto(self) -> float:
        if self.duracion_segundos <= 0:
            return 0.0
        return self.total * 60 / self.duracion_segundos

    @property
    def top(self) -> list[tuple[str, int]]:
        ordenadas = sorted(self.por_muletilla.items(), key=lambda par: (-par[1], par[0]))
        return ordenadas[:TAMANO_TOP]


def tokenizar(texto: str) -> list[str]:
    """Palabras en minúsculas; reduce alargamientos ("eeeeh" -> "eh")."""
    normalizado = unicodedata.normalize("NFC", texto).casefold()
    return [_ALARGAMIENTO.sub(r"\1", palabra) for palabra in _PALABRA.findall(normalizado)]


def cargar_muletillas(ruta: Path = RUTA_LISTA) -> list[str]:
    lineas = (linea.strip() for linea in ruta.read_text(encoding="utf-8-sig").splitlines())
    return [linea for linea in lineas if linea and not linea.startswith("#")]


def cargar_comunes(ruta: Path = RUTA_COMUNES) -> set[str]:
    return set(tokenizar(" ".join(cargar_muletillas(ruta))))


def contar(texto: str, muletillas: Iterable[str]) -> dict[str, int]:
    """Cuenta sin solapamientos, dando prioridad a la expresión más larga."""
    return _recorrer(texto, muletillas)[0]


def repetidas(texto: str, muletillas: Iterable[str], comunes: set[str]) -> list[tuple[str, int]]:
    """Palabras que se repiten y no están en la lista: candidatas a muletilla."""
    sueltas = _recorrer(texto, muletillas)[1]
    veces = Counter(palabra for palabra in sueltas if palabra not in comunes and not palabra.isdigit())
    frecuentes = [par for par in veces.items() if par[1] >= MINIMO_REPETICIONES]
    return sorted(frecuentes, key=lambda par: (-par[1], par[0]))[:TAMANO_REPETIDAS]


def _recorrer(texto: str, muletillas: Iterable[str]) -> tuple[dict[str, int], list[str]]:
    """Devuelve las muletillas contadas y las palabras que no forman parte de ninguna."""
    expresiones: dict[Expresion, str] = {}
    for muletilla in muletillas:
        clave = tuple(tokenizar(muletilla))
        if clave:
            expresiones.setdefault(clave, muletilla)

    longitudes = sorted({len(clave) for clave in expresiones}, reverse=True)
    palabras = tokenizar(texto)
    recuento: Counter[str] = Counter()
    sueltas: list[str] = []
    posicion = 0
    while posicion < len(palabras):
        for longitud in longitudes:
            nombre = expresiones.get(tuple(palabras[posicion : posicion + longitud]))
            if nombre is not None:
                recuento[nombre] += 1
                posicion += longitud
                break
        else:
            sueltas.append(palabras[posicion])
            posicion += 1
    return dict(recuento), sueltas
