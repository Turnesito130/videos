# Nucna Studio

Nucna Studio es un prototipo web para convertir un guion en una secuencia animada con imágenes por escena, narración multivoces y exportación de vídeo.

## Estado actual · versión 1.6

- Editor de guion con separación de escenas por encabezados ESCENA o SCENE, y detección de Narrador/Narrator y personajes.
- Nombre de proyecto persistente en archivos JSON y nombres de exportación WebM/MP4 personalizados.
- Estimación de duración basada en el número de palabras de los diálogos y las pausas de cada escena.
- Previsualización animada en formatos 16:9, 9:16 y 1:1.
- Tres motores visuales por escena: animación 2D cartoon (colores vivos, contornos negros y personajes vectoriales), minimalista cinematográfico y explicativo arquitectónico 2.5D.
- Selector de estilo automático o manual en cada escena. El modo automático identifica vocabulario de arquitectura, construcción, ingeniería, edificios e infraestructuras; en los demás casos usa animación 2D cartoon. La selección se conserva al guardar y abrir proyectos.
- Imágenes por escena: puedes cargar imágenes locales o buscar imágenes en Wikimedia Commons sin API key.
- **Ilustrador automático local de storyboard**: crea una ilustración vectorial original para cada escena, con escenarios detectados por contexto (Roma, espacio, océano, prehistoria, castillos, ciudades, bosques, desiertos y laboratorios) y un protagonista recurrente con apariencia coherente. Las ilustraciones SVG se guardan dentro del proyecto y se reconstruyen al abrirlo. No requiere conexión a un proveedor de imágenes ni consume créditos. Es ilustración procedural, no generación mediante un modelo de IA; puedes sustituir cualquier escena por una imagen propia o de Wikimedia. La atribución y la licencia se guardan en el proyecto y se muestran en el vídeo; revisa siempre los términos de cada archivo antes de publicarlo.
- Dirección individual de escenas: título y diálogos editables, añadir líneas y escenas, pausa final, zoom/panorámica, fundido o corte, reordenar y eliminar escenas.
- Audio propio: pista de música de fondo y efectos de sonido individuales por escena (archivos locales de audio).
- Guardar y abrir proyectos `.json`, conservando escenas editadas, diálogos, orden, imágenes, efectos, música, voces asignadas y ajustes. También puede abrir proyectos antiguos de formato 1. La clave API nunca se guarda.
- **Clips de vídeo generativo MiniMax H3/Hailuo por escena:** desde la interfaz se envía un prompt a través del Worker, se crea una tarea asíncrona, se consulta su estado y se previsualiza/abre el clip cuando termina. Requiere el secreto `MINIMAX_API_KEY` y saldo/créditos de API; no se considera gratuito. Los clips todavía no se mezclan automáticamente en la exportación final.
- Generación de narración mediante Deepgram Aura-2 o ElevenLabs a través de un Cloudflare Worker seguro. Incluye presets de ElevenLabs Annabella (voz femenina tranquila, inglés británico) y Alex (voz masculina natural para explicaciones), además de voces Deepgram en inglés y español.
- Voces distintas por personaje: escribe cada diálogo como `Personaje: texto` y asigna un Voice ID compatible con el motor elegido.
- Subtítulos que cambian siguiendo cada fragmento de diálogo durante la exportación.
- Validación de guion y bloqueo de generación de voces duplicada; los cambios de diálogo o Voice ID invalidan el audio anterior para evitar exportar voces desactualizadas.
- Exportación con limpieza de recursos, gestión de errores y botón de detención funcional. El botón de exportar solo se activa cuando todas las voces corresponden al guion y se desactiva al editar diálogos o cambiar Voice IDs.
- Audio ambiental sintético sencillo (tonos, no una composición musical completa).
- Previsualización con voces y efectos generados, y exportación WebM con narración, música y efectos mezclados.
- Conversión local de WebM a MP4 con FFmpeg WebAssembly, sin subir el vídeo a un servidor. El motor de conversión se descarga cuando se pulsa el botón (aprox. 31 MB) y puede tardar varios minutos.

## Cómo usarlo

1. Abre `index.html` en un navegador Chromium moderno o publica el repositorio con GitHub Pages.
2. Pega el guion. Puedes separar escenas con encabezados como ESCENA 1 — Título; no hace falta dejar una línea en blanco entre encabezados.
3. Pulsa Crear escenas.
4. En cada escena, añade una imagen desde tu dispositivo o busca una en Wikimedia Commons. Revisa la licencia y atribución de cada imagen antes de publicar. En el editor puedes modificar el título, editar quién habla y su texto, añadir diálogos o escenas, elegir estilo visual automático, minimalista o arquitectónico, ajustar movimiento, transición, pausa, efectos y orden. Puedes guardar el proyecto y abrirlo más tarde.
5. Para voces distintas, escribe los diálogos como `Alex: Hola` o `Narrador: La puerta se abrió` y asigna un Voice ID a cada personaje. Puedes subir música de fondo y efectos de sonido por escena.
6. Configura la URL del Cloudflare Worker y selecciona Deepgram o ElevenLabs. Para ElevenLabs puedes probar Annabella (narradora tranquila, inglés británico) o Alex (voz masculina natural para explicaciones); necesitas tu propia clave API de ElevenLabs guardada como secreto en Cloudflare. Pulsa Generar narración. El botón Cargar ejemplo ofrece ahora un guion de curiosidades en inglés.
7. Lee la confirmación de uso de créditos y acepta solo si quieres continuar.
8. Elige el formato y pulsa Exportar WebM. Si quieres MP4, pulsa Convertir a MP4 después de exportar.

Sin un Worker desplegado y sus secretos configurados no se puede generar voz IA real.

## Voces: limitación importante

El guion admite líneas `Personaje: diálogo`. El estudio detecta los nombres y permite asignar un Voice ID a cada uno. Si se deja vacío, utiliza la voz del narrador. Cada línea se genera como un fragmento independiente y se mezcla en orden. Todavía no hay sincronización labial.

## Privacidad y costes

- Las claves API se guardan como secretos de Cloudflare Worker y no se exponen al navegador, al repositorio ni al JSON del proyecto.
- El navegador envía texto y selección de voz al Worker; el Worker llama al proveedor de voz.
- Generar voz puede consumir créditos de ElevenLabs. No se garantiza que el uso sea gratuito; revisa los límites y precios de tu cuenta antes de confirmar.
- El procesamiento del vídeo se realiza localmente en el navegador.

## Limitaciones de esta versión

- La conversión a MP4 se ejecuta en el navegador y puede ser lenta o quedarse sin memoria con vídeos largos o equipos modestos. Mantén la pestaña abierta.
- Los motores cartoon y arquitectónico son representaciones vectoriales generadas en Canvas; el motor arquitectónico es una representación isométrica 2.5D: no es un modelador 3D completo ni genera edificios personalizados a partir de cualquier guion. Para escenas arquitectónicas específicas se necesitarán modelos 3D reales o recursos visuales seleccionados.
- El nuevo ilustrador automático produce imágenes vectoriales procedurales y mantiene un diseño de protagonista consistente dentro del storyboard. No equivale a un modelo generativo de imágenes: la variedad de objetos y acciones está limitada a los escenarios y recursos vectoriales incluidos.
- El estudio todavía no genera clips de vídeo directamente con modelos de vídeo IA. El motor actual anima escenas en Canvas y monta esas escenas con las imágenes, voces, música y efectos que aportes o generes por separado. La conexión con proveedores de vídeo IA requiere una integración de servidor segura y está pendiente.
- Si no subes música propia, el ambiente sonoro es un tono sintético básico, no música generada profesionalmente.
- Los vídeos largos pueden requerir bastante memoria y tiempo del navegador.
- El archivo de proyecto puede ocupar bastante espacio si incluye muchas imágenes; las imágenes se comprimen al guardarlo. La clave API y el audio generado no se incluyen, por seguridad y para evitar archivos enormes.

## Próximas fases

1. Integración de generación de clips de vídeo IA (MiniMax/Hailuo) con tareas asíncronas, control de coste y descarga de resultados.
2. Generación de imágenes originales por IA con continuidad visual de personajes.
3. Línea de tiempo visual multipista y edición fina de audio.
4. Optimización de la conversión MP4 y procesamiento de vídeos largos.
5. Backend seguro para proteger claves y conectar servicios.
6. Integración de un proveedor de vídeo generativo, con límites y costes visibles antes de cada uso.
7. Sincronización labial y animación de personajes.

## Pruebas automáticas

GitHub Actions ejecuta:
- `scripts/check.js`: sintaxis JavaScript, IDs HTML, referencias a elementos, parser de escenas, detección automática de estilos y controles principales.
- `scripts/browser-smoke.js`: prueba Chromium real de carga, creación de escenas, detección de personajes, edición, invalidación de voces antiguas, guardado y reapertura de proyectos, privacidad de la API key, selector de formato, selección y persistencia de estilos visuales, renderizado de ambos motores y exportación WebM con audio sintético de prueba.

La prueba WebM no consume créditos de voz. La generación real de voz necesita un Worker desplegado y una cuenta válida del proveedor. La conversión MP4 con FFmpeg WebAssembly sigue necesitando una prueba manual.

## Publicar con GitHub Pages

En Settings → Pages, elige Deploy from a branch, selecciona `main` y la carpeta `/ (root)`, y guarda. La publicación no se puede dar por confirmada hasta que GitHub muestre el despliegue activo.

---

Nucna Studio · prototipo experimental


## Voces IA con servidor seguro (nueva integración)

Nucna Studio ahora permite seleccionar **Deepgram Aura-2** o **ElevenLabs** desde el editor. La clave del proveedor ya no se escribe en el navegador: se configura como secreto de Cloudflare Worker.

### Activación de voces

1. Sigue las instrucciones de [server/README.md](server/README.md) para desplegar el Worker.
2. Configura `DEEPGRAM_API_KEY` y/o `ELEVENLABS_API_KEY` como secretos del Worker.
3. En Nucna Studio, selecciona el motor de voz y pega la URL del Worker.
4. Para inglés, Deepgram Aura-2 incluye `aura-2-thalia-en`; para español, el Worker permite `aura-2-nestor-es`, `aura-2-alvaro-es` y `aura-2-agustina-es`.
5. Asigna un ID de voz distinto a cada personaje si quieres voces diferentes.

La clave nunca se incluye en el HTML ni en el JSON del proyecto. Las llamadas a los proveedores se hacen desde el Worker. El uso de los proveedores puede consumir créditos.

**Importante:** esta integración añade voz IA protegida; todavía no integra la generación de clips de vídeo Hailuo/MiniMax. El motor visual del navegador sigue siendo el generador Canvas/SVG descrito en las limitaciones anteriores. No se debe confundir con vídeo generativo.


## Generación de vídeo con MiniMax / Hailuo

El Worker seguro incluye endpoints asíncronos de MiniMax H3: crea una tarea con `POST /api/video` y consulta su progreso con `GET /api/video/{task_id}`. Para activarlo, despliega el Worker y configura el secreto `MINIMAX_API_KEY`. Revisa antes el coste por segundo y la resolución en la consola de MiniMax: no es un servicio ilimitado ni debe considerarse gratuito.

Esta primera integración admite texto a vídeo y devuelve la URL del clip terminado. La entrada de imágenes de referencia, la continuidad de personajes y el montaje automático de todos los clips en una única película todavía requieren desarrollo. El Worker debe protegerse con límites de uso antes de compartirlo públicamente; CORS por sí solo no impide llamadas externas.
