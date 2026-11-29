"""Tarjeta PNG para compartir. Solo recibe cifras y nombres de la lista, nunca la transcripción."""

from io import BytesIO

from PIL import Image, ImageDraw, ImageFont

from muletillometro import AVISO_WHISPER
from muletillometro.contador import Recuento

LADO = 1080
MARGEN = 80
DERECHA = LADO - MARGEN
ALTO_CABECERA = 480
ANCHO_NOMBRE = 760
GROSOR_BARRA = 16
FONDO = "#ffffff"
AZUL = "#1f5bff"
AZUL_OSCURO = "#1940b8"
CELESTE = "#dfe9ff"
TINTA = "#06122e"
TENUE = "#4a5878"
FUENTES_NORMAL = ("segoeui.ttf", "DejaVuSans.ttf", "Arial.ttf")
FUENTES_NEGRITA = ("segoeuib.ttf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf")

Fuente = ImageFont.FreeTypeFont | ImageFont.ImageFont


def _fuente(tamano: int, negrita: bool = False) -> Fuente:
    for nombre in FUENTES_NEGRITA if negrita else FUENTES_NORMAL:
        try:
            return ImageFont.truetype(nombre, tamano)
        except OSError:
            continue
    return ImageFont.load_default(tamano)


def _recortar(lienzo: ImageDraw.ImageDraw, texto: str, fuente: Fuente, ancho: float) -> str:
    if lienzo.textlength(texto, font=fuente) <= ancho:
        return texto
    while texto and lienzo.textlength(texto + "…", font=fuente) > ancho:
        texto = texto[:-1]
    return texto + "…"


def _escribir(
    lienzo: ImageDraw.ImageDraw,
    punto: tuple[int, int],
    texto: str,
    fuente: Fuente,
    color: str = TINTA,
    ancla: str = "ls",
) -> None:
    lienzo.text(punto, texto, font=fuente, fill=color, anchor=ancla)


def _dibujar_cabecera(lienzo: ImageDraw.ImageDraw, recuento: Recuento) -> None:
    lienzo.rectangle((0, 0, LADO, ALTO_CABECERA), fill=AZUL)
    _escribir(lienzo, (MARGEN, 105), "Muletillómetro", _fuente(42, True), FONDO)
    _escribir(lienzo, (MARGEN - 8, 345), str(recuento.total), _fuente(230, True), FONDO)
    etiqueta = "muletilla" if recuento.total == 1 else "muletillas"
    _escribir(lienzo, (MARGEN, 420), etiqueta, _fuente(56, True), FONDO)
    ritmo = f"{recuento.por_minuto:.1f}".replace(".", ",")
    lienzo.rounded_rectangle((680, 180, DERECHA, 420), radius=48, fill=FONDO)
    _escribir(lienzo, (840, 315), ritmo, _fuente(104, True), AZUL_OSCURO, "ms")
    _escribir(lienzo, (840, 375), "por minuto", _fuente(38), TINTA, "ms")


def _dibujar_barra(lienzo: ImageDraw.ImageDraw, arriba: int, proporcion: float) -> None:
    abajo = arriba + GROSOR_BARRA
    radio = GROSOR_BARRA // 2
    lienzo.rounded_rectangle((MARGEN, arriba, DERECHA, abajo), radius=radio, fill=CELESTE)
    final = MARGEN + max(GROSOR_BARRA, (DERECHA - MARGEN) * proporcion)
    lienzo.rounded_rectangle((MARGEN, arriba, final, abajo), radius=radio, fill=AZUL)


def _dibujar_top(lienzo: ImageDraw.ImageDraw, recuento: Recuento) -> None:
    top = recuento.top
    if not top:
        _escribir(lienzo, (LADO // 2, 740), "Ni una. Impecable.", _fuente(64, True), TINTA, "ms")
        return
    _escribir(lienzo, (MARGEN, 560), "Las que más repites", _fuente(40, True))
    maximo = top[0][1]
    fuente = _fuente(34)
    for fila, (nombre, veces) in enumerate(top):
        base = 625 + fila * 72
        _escribir(lienzo, (MARGEN, base), _recortar(lienzo, nombre, fuente, ANCHO_NOMBRE), fuente)
        _escribir(lienzo, (DERECHA, base), str(veces), _fuente(34, True), TINTA, "rs")
        _dibujar_barra(lienzo, base + 14, veces / maximo)


def generar_tarjeta(recuento: Recuento) -> bytes:
    imagen = Image.new("RGB", (LADO, LADO), FONDO)
    lienzo = ImageDraw.Draw(imagen)
    _dibujar_cabecera(lienzo, recuento)
    _dibujar_top(lienzo, recuento)
    _escribir(lienzo, (MARGEN, 1005), "¿Y tú cuántas sueltas?", _fuente(34, True), AZUL_OSCURO)
    _escribir(lienzo, (MARGEN, 1048), AVISO_WHISPER, _fuente(24), TENUE)
    salida = BytesIO()
    imagen.save(salida, format="PNG")
    return salida.getvalue()
