"""Mide cuántas muletillas omite Whisper frente a un guion leído en voz alta.

Uso: python -m muletillometro.medicion audio.m4a medicion/guion.txt
"""

import argparse
from dataclasses import dataclass
from pathlib import Path

from muletillometro.contador import cargar_muletillas, contar


@dataclass(frozen=True)
class Comparacion:
    esperadas: int
    detectadas: int
    sobrantes: int

    @property
    def omitidas(self) -> int:
        return self.esperadas - self.detectadas

    @property
    def porcentaje_omitido(self) -> float:
        return 100 * self.omitidas / self.esperadas if self.esperadas else 0.0


def comparar(esperado: dict[str, int], obtenido: dict[str, int]) -> Comparacion:
    """Compara por muletilla: las de más en una no compensan las omitidas en otra."""
    detectadas = sum(min(veces, obtenido.get(nombre, 0)) for nombre, veces in esperado.items())
    return Comparacion(
        esperadas=sum(esperado.values()),
        detectadas=detectadas,
        sobrantes=sum(obtenido.values()) - detectadas,
    )


def main() -> None:
    from muletillometro.transcripcion import transcribir

    argumentos = argparse.ArgumentParser(prog="muletillometro.medicion", description="Mide omisiones.")
    argumentos.add_argument("audio", type=Path)
    argumentos.add_argument("guion", type=Path, help="texto exacto que se dice en el audio")
    opciones = argumentos.parse_args()
    for ruta in (opciones.audio, opciones.guion):
        if not ruta.is_file():
            argumentos.error(f"no existe el archivo: {ruta}")

    muletillas = cargar_muletillas()
    esperado = contar(opciones.guion.read_text(encoding="utf-8-sig"), muletillas)
    for etiqueta, con_pista in (("Sin pista", False), ("Con pista", True)):
        texto = transcribir(opciones.audio, con_pista=con_pista).texto
        resultado = comparar(esperado, contar(texto, muletillas))
        print(
            f"{etiqueta}: {resultado.detectadas}/{resultado.esperadas} detectadas, "
            f"{resultado.porcentaje_omitido:.0f} % omitidas, {resultado.sobrantes} de más"
        )


if __name__ == "__main__":
    main()
