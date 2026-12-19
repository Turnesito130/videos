# Nucna Studio

Nucna Studio es un prototipo web para convertir un guion en una secuencia animada con imágenes por escena, narración multivoces y exportación de vídeo.

## Estado actual

- Editor de guion con separación de escenas por encabezados ESCENA o bloques de texto.
- Previsualización animada en formatos 16:9, 9:16 y 1:1.
- Imágenes propias por escena: puedes cargar una imagen local (máximo 15 MB) y se usa como fondo en la vista previa y en el vídeo exportado.
- Guardar y abrir proyectos `.json`, conservando el guion, las imágenes por escena, las voces asignadas y los ajustes. La clave API nunca se guarda.
- Generación de narración con ElevenLabs usando una API key que introduce el usuario.
- Voces distintas por personaje: escribe cada diálogo como `Personaje: texto` y asigna su Voice ID de ElevenLabs.
- Subtítulos que cambian siguiendo cada fragmento de diálogo durante la exportación.
- Audio ambiental sintético sencillo (tonos, no una composición musical completa).
- Exportación WebM con voz y ambiente mezclados. YouTube admite WebM.

## Cómo usarlo

1. Abre index.html en un navegador Chromium moderno o publica el repositorio con GitHub Pages.
2. Pega el guion. Puedes separar escenas con encabezados como ESCENA 1 — Título; no hace falta dejar una línea en blanco entre encabezados.
3. Pulsa Crear escenas.
4. En cada escena, añade opcionalmente una imagen desde tu dispositivo. Puedes guardar el proyecto y abrirlo más tarde con los botones correspondientes.
5. Para voces distintas, escribe los diálogos como `Alex: Hola` o `Narrador: La puerta se abrió` y asigna un Voice ID a cada personaje.
6. Si quieres narración IA, introduce tu API key de ElevenLabs y pulsa Generar narración.
7. Lee la confirmación de uso de créditos y acepta solo si quieres continuar.
8. Elige el formato y pulsa Exportar vídeo.

Sin una API key puedes probar la voz del navegador, pero esa voz de prueba no se incorpora al archivo exportado.

## Voces: limitación importante

El guion admite líneas `Personaje: diálogo`. El estudio detecta los nombres y permite asignar un Voice ID de ElevenLabs a cada uno. Si se deja vacío, utiliza la voz del narrador. Cada línea se genera como un fragmento independiente y se mezcla en orden. Todavía no hay sincronización labial. Eso está previsto para una siguiente fase.

## Privacidad y costes

- La clave API se introduce en el navegador y no se guarda en GitHub ni en el repositorio.
- La clave se envía directamente desde el navegador a ElevenLabs para generar audio. No compartas tu clave ni la incluyas en archivos del proyecto.
- Generar voz puede consumir créditos de ElevenLabs. No se garantiza que el uso sea gratuito; revisa los límites y precios de tu cuenta antes de confirmar.
- El procesamiento del vídeo se realiza localmente en el navegador.

## Limitaciones de esta versión

- Exporta WebM, no MP4.
- Puedes añadir imágenes propias a cada escena, pero todavía no se generan ilustraciones automáticamente con IA ni se mantiene automáticamente la identidad visual de los personajes.
- El ambiente sonoro es un tono sintético básico, no música generada profesionalmente.
- Los vídeos largos pueden requerir bastante memoria y tiempo del navegador.
- El archivo de proyecto puede ocupar bastante espacio si incluye muchas imágenes; las imágenes se comprimen al guardarlo. La clave API y el audio generado no se incluyen, por seguridad y para evitar archivos enormes.

## Próximas fases

1. Motor visual con imágenes por escena y continuidad de personajes.
2. Música y efectos de sonido reales.
3. Editor de línea de tiempo, subtítulos temporizados y transiciones.
4. Exportación MP4 y optimización para vídeos largos.
5. Backend opcional para proteger credenciales si se añaden integraciones de servidor.

## Publicar con GitHub Pages

En Settings → Pages, elige Deploy from a branch, selecciona main y la carpeta / (root), y guarda.

---

Nucna Studio · prototipo experimental
