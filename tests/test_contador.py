import pytest

from muletillometro.contador import RUTA_COMUNES, Recuento, cargar_comunes, cargar_muletillas, contar, repetidas


def test_ignora_mayusculas_y_puntuacion():
    assert contar("Bueno, BUENO... ¿bueno?", ["bueno"]) == {"bueno": 3}


def test_no_cuenta_dentro_de_otra_palabra():
    assert contar("El vehículo es nuevo", ["eh", "es"]) == {"es": 1}


def test_expresiones_de_varias_palabras():
    assert contar("O sea, que o sea nada", ["o sea"]) == {"o sea": 2}


def test_gana_la_expresion_mas_larga_sin_solapar():
    assert contar("es que es así", ["es", "es que"]) == {"es que": 1, "es": 1}


def test_reduce_alargamientos():
    assert contar("eeeeh... mmmmm", ["eh", "mmm"]) == {"eh": 1, "mmm": 1}


def test_respeta_las_tildes():
    assert contar("si sí", ["sí"]) == {"sí": 1}


def test_texto_vacio():
    assert contar("", ["eh"]) == {}


def test_lista_ignora_comentarios_y_vacias(tmp_path):
    ruta = tmp_path / "lista.txt"
    ruta.write_text("# comentario\n\n eh \no sea\n", encoding="utf-8-sig")
    assert cargar_muletillas(ruta) == ["eh", "o sea"]


def test_lista_incluida_no_esta_vacia():
    assert "o sea" in cargar_muletillas()


def test_total_y_por_minuto():
    recuento = Recuento({"eh": 4, "pues": 2}, duracion_segundos=120)
    assert recuento.total == 6
    assert recuento.por_minuto == pytest.approx(3.0)


def test_sin_duracion_no_divide_por_cero():
    assert Recuento({"eh": 1}, duracion_segundos=0).por_minuto == 0.0


def test_top_ordenado_y_limitado_a_cinco():
    recuento = Recuento({"a": 1, "b": 6, "c": 3, "d": 3, "e": 5, "f": 2}, 60)
    assert recuento.top == [("b", 6), ("e", 5), ("c", 3), ("d", 3), ("f", 2)]


def test_propone_palabras_repetidas_fuera_de_la_lista():
    texto = "bueno, genial el proyecto, genial el equipo, genial todo, equipo bueno"
    assert repetidas(texto, ["bueno"], {"el", "todo"}) == [("genial", 3)]


def test_no_propone_comunes_cifras_ni_partes_de_una_expresion():
    texto = "o sea 2026 que, o sea 2026 que, o sea 2026 que"
    assert repetidas(texto, ["o sea"], cargar_comunes()) == []


def test_la_web_usa_las_mismas_palabras_comunes():
    raiz = RUTA_COMUNES.parent
    assert RUTA_COMUNES.read_text("utf-8") == (raiz / "sitio" / RUTA_COMUNES.name).read_text("utf-8")
