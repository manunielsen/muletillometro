import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { contar, leerLista, leerPalabras, repetidas, resumir } from "../sitio/contar.js";

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), "utf-8").replaceAll("\r\n", "\n");
const comoObjeto = (texto, muletillas) => Object.fromEntries(contar(texto, muletillas));

test("ignora mayúsculas y puntuación", () => {
  assert.deepEqual(comoObjeto("Bueno, BUENO... ¿bueno?", ["bueno"]), { bueno: 3 });
});

test("no cuenta dentro de otra palabra", () => {
  assert.deepEqual(comoObjeto("El vehículo es nuevo", ["eh", "es"]), { es: 1 });
});

test("gana la expresión más larga sin solapar", () => {
  assert.deepEqual(comoObjeto("es que es así", ["es", "es que"]), { "es que": 1, es: 1 });
});

test("reduce alargamientos y respeta tildes", () => {
  assert.deepEqual(comoObjeto("eeeeh... mmmmm", ["eh", "mmm"]), { eh: 1, mmm: 1 });
  assert.deepEqual(comoObjeto("si sí", ["sí"]), { sí: 1 });
});

test("la lista ignora comentarios y líneas vacías", () => {
  assert.deepEqual(leerLista("# comentario\n\n eh \r\no sea\n"), ["eh", "o sea"]);
});

test("total, ritmo y top de cinco", () => {
  const resumen = resumir(new Map([["a", 1], ["b", 6], ["c", 3], ["d", 3], ["e", 5], ["f", 2]]), 60);
  assert.equal(resumen.total, 20);
  assert.equal(resumen.porMinuto, 20);
  assert.deepEqual(resumen.top, [["b", 6], ["e", 5], ["c", 3], ["d", 3], ["f", 2]]);
  assert.equal(resumir(new Map([["a", 1]]), 0).porMinuto, 0);
});

test("la web usa la misma lista que la app", () => {
  assert.equal(leer("../sitio/muletillas.txt"), leer("../muletillas.txt"));
});

test("propone palabras repetidas fuera de la lista", () => {
  const texto = "bueno, genial el proyecto, genial el equipo, genial todo, equipo bueno";
  assert.deepEqual(repetidas(texto, ["bueno"], new Set(["el", "todo"])), [["genial", 3]]);
});

test("no propone comunes, cifras ni partes de una expresión", () => {
  const comunes = leerPalabras(leer("../sitio/palabras-comunes.txt"));
  assert.deepEqual(repetidas("o sea 2026 que, o sea 2026 que, o sea 2026 que", ["o sea"], comunes), []);
});
