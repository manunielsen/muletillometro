from io import BytesIO

from PIL import Image

from muletillometro.contador import Recuento
from muletillometro.medicion import comparar
from muletillometro.tarjeta import LADO, generar_tarjeta


def test_comparar_no_compensa_omisiones_con_sobrantes():
    resultado = comparar({"eh": 4, "pues": 1}, {"eh": 1, "pues": 3})
    assert (resultado.detectadas, resultado.omitidas, resultado.sobrantes) == (2, 3, 2)
    assert resultado.porcentaje_omitido == 60.0


def test_comparar_sin_muletillas_esperadas():
    assert comparar({}, {"eh": 1}).porcentaje_omitido == 0.0


def test_tarjeta_es_un_png_cuadrado():
    for por_muletilla in ({}, {"eh": 3, "una expresión larguísima " * 5: 1}):
        imagen = Image.open(BytesIO(generar_tarjeta(Recuento(por_muletilla, 60))))
        assert (imagen.format, imagen.size) == ("PNG", (LADO, LADO))
