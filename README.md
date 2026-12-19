# Nucna Studio

Nucna Studio es un editor experimental en el navegador para convertir un guion en una pieza audiovisual animada.

## Estado actual (v0.1)

- Editor de guion y división automática en escenas.
- Previsualización animada en canvas (16:9, 9:16 y 1:1).
- Generación de narración con ElevenLabs mediante una API key que introduce el propio usuario.
- Música ambiental sintética opcional.
- Exportación WebM con voz y audio mezclados, compatible con YouTube.

## Cómo usarlo

1. Abre `index.html` desde GitHub Pages o un navegador Chromium moderno.
2. Pega un guion y separa escenas con una línea en blanco o usa `ESCENA 1 — Título`.
3. Pulsa **Crear escenas**.
4. Para generar voces IA, introduce tu API key de ElevenLabs y un Voice ID. Pulsa **Generar narración**.
5. Elige formato y música y pulsa **Exportar vídeo**.

Sin API key puedes probar la voz del navegador, pero no se incorpora al archivo exportado.

## Privacidad y costes

- La clave API permanece en el campo del navegador durante la sesión: no se guarda en GitHub ni en el repositorio.
- La clave se envía directamente desde el navegador a ElevenLabs para generar audio. No compartas tu clave.
- La generación de voz consume los créditos o el plan de ElevenLabs del usuario. Comprueba los límites actuales antes de generar vídeos largos.
- El procesamiento del vídeo se realiza localmente en el navegador.

## Limitaciones de esta primera versión

- Exporta WebM, no MP4. YouTube admite WebM.
- Las escenas usan gráficos animados generados por código; todavía no se generan ilustraciones originales por escena.
- Una voz principal narra el guion. Voces distintas por personaje, imágenes generativas, sincronización labial y exportación MP4 quedan para siguientes versiones.
- Los vídeos largos pueden requerir bastante memoria y tiempo del navegador.

## Publicar con GitHub Pages

En **Settings → Pages**, elige **Deploy from a branch**, selecciona `main` y la carpeta `/ (root)`, y guarda.

---
Nucna Studio · experimental v0.1
