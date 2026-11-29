"""Interfaz web mínima, accesible solo desde este equipo."""

import base64
import json
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path

from av import FFmpegError

from muletillometro import AVISO_WHISPER
from muletillometro.analisis import analizar
from muletillometro.tarjeta import generar_tarjeta

ANFITRION = "127.0.0.1"
PUERTO = 8765
TAMANO_MAXIMO = 300 * 1024 * 1024
CARPETA = Path(__file__).resolve().parent
# Lista cerrada: no se sirve ningún otro archivo del disco.
RECURSOS = {
    "/": ("pagina.html", "text/html; charset=utf-8"),
    "/pagina.css": ("pagina.css", "text/css; charset=utf-8"),
    "/pagina.js": ("pagina.js", "text/javascript; charset=utf-8"),
}

_turno_gpu = threading.Lock()


class Manejador(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if not self._es_local():
            return
        recurso = RECURSOS.get(self.path)
        if recurso is None:
            self._responder_error(HTTPStatus.NOT_FOUND, "No existe.")
            return
        nombre, tipo = recurso
        self._responder(HTTPStatus.OK, tipo, (CARPETA / nombre).read_bytes())

    def do_POST(self) -> None:
        if not self._es_local():
            return
        if self.path != "/analizar":
            self._responder_error(HTTPStatus.NOT_FOUND, "No existe.")
            return
        tamano = int(self.headers.get("Content-Length") or 0)
        if not 0 < tamano <= TAMANO_MAXIMO:
            self._responder_error(HTTPStatus.BAD_REQUEST, "Audio vacío o mayor de 300 MB.")
            return
        audio = BytesIO(self.rfile.read(tamano))
        try:
            with _turno_gpu:
                recuento, repetidas = analizar(audio)
        except (FFmpegError, IndexError):
            self._responder_error(HTTPStatus.BAD_REQUEST, "No he podido leer ese archivo como audio.")
            return
        except (OSError, RuntimeError, ValueError) as error:
            self.log_error("Fallo al analizar: %s", error)
            self._responder_error(HTTPStatus.INTERNAL_SERVER_ERROR, f"Fallo al analizar: {error}")
            return
        resultado = {
            "total": recuento.total,
            "por_minuto": round(recuento.por_minuto, 1),
            "aviso": AVISO_WHISPER,
            "repetidas": repetidas,
            "tarjeta": base64.b64encode(generar_tarjeta(recuento)).decode("ascii"),
        }
        self._responder_json(HTTPStatus.OK, resultado)

    def _es_local(self) -> bool:
        """Rechaza peticiones de otras webs abiertas en el navegador."""
        permitidos = {f"{ANFITRION}:{PUERTO}", f"localhost:{PUERTO}"}
        origen = self.headers.get("Origin")
        if self.headers.get("Host") in permitidos and (
            origen is None or origen.removeprefix("http://") in permitidos
        ):
            return True
        self._responder_error(HTTPStatus.FORBIDDEN, "Solo se admite acceso local.")
        return False

    def _responder_error(self, estado: HTTPStatus, mensaje: str) -> None:
        self._responder_json(estado, {"error": mensaje})

    def _responder_json(self, estado: HTTPStatus, contenido: dict[str, object]) -> None:
        cuerpo = json.dumps(contenido).encode("utf-8")
        self._responder(estado, "application/json; charset=utf-8", cuerpo)

    def _responder(self, estado: HTTPStatus, tipo: str, cuerpo: bytes) -> None:
        self.send_response(estado)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)


def servir() -> None:
    with ThreadingHTTPServer((ANFITRION, PUERTO), Manejador) as servidor:
        print(f"Muletillómetro en http://{ANFITRION}:{PUERTO}  (Ctrl+C para salir)")
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            print("\nHasta luego.")
