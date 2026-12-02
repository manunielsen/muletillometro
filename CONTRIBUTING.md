# Contribuir

Gracias por dedicar tiempo a mejorar Muletillómetro.

## Antes de proponer un cambio

Abre una incidencia si el cambio modifica el comportamiento, la privacidad o la forma de contar. Para errores, incluye:

- el sistema operativo y la versión de Python;
- el comando que ejecutaste;
- el resultado esperado y el resultado obtenido;
- un audio mínimo **solo si puedes compartirlo sin exponer datos personales**.

No publiques grabaciones privadas, transcripciones sensibles ni claves.

## Preparar el proyecto

```powershell
git clone https://github.com/manunielsen/muletillometro.git
cd muletillometro
pip install -e ".[dev]"
```

## Ejecutar las pruebas

```powershell
python -m pytest
node --test tests/contar.test.mjs
```

## Criterios para aceptar cambios

- Mantener el procesamiento local del audio.
- Añadir pruebas cuando cambie el conteo.
- Explicar los falsos positivos o límites conocidos.
- Evitar dependencias nuevas salvo que resuelvan una necesidad clara.
- Mantener los textos de la interfaz comprensibles en castellano.

Envía los cambios mediante una rama y un pull request pequeño, con una descripción de qué problema resuelve.
