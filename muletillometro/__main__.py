"""Uso: python -m muletillometro [audio] [-o tarjeta.png]"""

import argparse
from pathlib import Path

from muletillometro import AVISO_WHISPER
from muletillometro.analisis import analizar
from muletillometro.servidor import servir
from muletillometro.tarjeta import generar_tarjeta


def main() -> None:
    argumentos = argparse.ArgumentParser(prog="muletillometro", description="Cuenta muletillas en un audio.")
    argumentos.add_argument("audio", nargs="?", type=Path, help="sin audio, abre la interfaz web local")
    argumentos.add_argument("-o", "--salida", type=Path, default=Path("tarjeta.png"))
    opciones = argumentos.parse_args()

    if opciones.audio is None:
        servir()
        return
    if not opciones.audio.is_file():
        argumentos.error(f"no existe el archivo: {opciones.audio}")

    recuento, repetidas = analizar(opciones.audio)
    opciones.salida.write_bytes(generar_tarjeta(recuento))
    print(f"Total: {recuento.total}  |  Por minuto: {recuento.por_minuto:.1f}")
    for nombre, veces in recuento.top:
        print(f"  {nombre}: {veces}")
    if repetidas:
        print("Otras palabras que repites:", ", ".join(f"{palabra} ({veces})" for palabra, veces in repetidas))
    print(f"Tarjeta: {opciones.salida}\n{AVISO_WHISPER}")


if __name__ == "__main__":
    main()
