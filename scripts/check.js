const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const worker = fs.readFileSync('server/worker.js', 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(match, 'No se encontró el script principal');
const js = match[1];
new Function(js);

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
assert.deepEqual(duplicates, [], 'Hay IDs HTML duplicados');

const refs = [...js.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]);
const missing = [...new Set(refs.filter(id => !ids.includes(id)))];
assert.deepEqual(missing, [], 'Hay referencias a elementos HTML inexistentes');

const parserSource = js.slice(js.indexOf('function parseScript'), js.indexOf('function drawScene'));
assert.ok(parserSource.includes('function parseScript'), 'No se encontró parseScript');
const parseScript = new Function(parserSource + '; return parseScript;')();

const explicit = parseScript('ESCENA 1 — Inicio\nNarrador: Hola\nAlex: ¿Qué tal?\n\nESCENA 2 — Final\nAlex: Adiós');
assert.equal(explicit.length, 2, 'Debe detectar dos escenas');
assert.equal(explicit[0].segments.length, 2, 'Debe separar dos voces');
assert.equal(explicit[0].segments[1].speaker, 'Alex');

const english = parseScript('SCENE 1 — The mystery\nNarrator: Why does this happen?\nAlex: I have no idea.\n\nSCENE 2 — The answer\nNarrator: Let us find out.');
assert.equal(english.length, 2, 'The parser must recognize English SCENE headings');
assert.equal(english[0].title, 'The mystery');
assert.equal(english[0].segments.length, 2, 'English scenes must preserve character dialogue');
assert.equal(english[0].narration, 'Why does this happen? Alex: I have no idea.', 'Narrator labels must not be spoken aloud');


const paragraphs = parseScript('Primer párrafo.\n\nSegundo párrafo.');
assert.equal(paragraphs.length, 2, 'Debe separar párrafos en escenas');

assert.equal(parseScript('').length, 0, 'Un guion vacío no debe crear escenas');
assert.ok(js.includes('formatVersion:2'), 'Debe guardar proyectos en formato 2');
assert.ok(js.includes('function drawMinimalScene'), 'Debe existir el motor minimalista cinematográfico');
assert.ok(js.includes('function drawCartoonScene'), 'Debe existir el motor de animación 2D cartoon');
assert.ok(js.includes('function drawArchitectureScene'), 'Debe existir el motor arquitectónico 2.5D');
assert.ok(html.includes('zfq0mjESBX0oZFsBn17V'), 'Debe ofrecer la voz femenina Annabella del espacio ElevenLabs');
assert.ok(html.includes('xGlGKBuNUZYW7Vx2RHol'), 'Debe ofrecer la voz masculina Alex del espacio ElevenLabs');
assert.ok(js.includes('function resolveVisualStyle'), 'Debe existir la selección automática de estilo');
assert.ok(js.includes("visualStyle:s.visualStyle||'auto'"), 'Debe persistir el estilo visual por escena');
const styleSource = js.slice(js.indexOf('function resolveVisualStyle'), js.indexOf('function drawScene'));
const resolveStyle = new Function(styleSource + '; return resolveVisualStyle;')();
assert.equal(resolveStyle({title:'La señal',narration:'Una luz aparece en el cielo'}), 'cartoon');
assert.equal(resolveStyle({title:'Edificio',narration:'Construcción de una casa',visualStyle:'cartoon'}), 'cartoon', 'El estilo cartoon manual debe prevalecer sobre la detección automática');
assert.equal(resolveStyle({title:'El edificio',narration:'Comienza la construcción de una vivienda'}), 'architecture');
assert.ok(js.includes('stopFlag=true'), 'Debe permitir detener reproducción/exportación');
assert.ok(js.includes('nucna-output.mp4'), 'Debe conservar el flujo de conversión MP4');
assert.ok(!js.includes("async function imageBitmapToDataURL"), 'La serialización de imágenes debe ser síncrona para conservar la activación de descarga del navegador');
assert.ok(js.includes("$('saveProject').onclick=()=>"), 'Guardar proyecto debe iniciar la descarga dentro del gesto del usuario');
assert.ok(worker.includes('MINIMAX_API_KEY'), 'El Worker debe admitir la clave privada de MiniMax');
assert.ok(worker.includes('/api/video'), 'El Worker debe exponer la generación y consulta de vídeo MiniMax');
assert.ok(worker.includes('/v2/video_generation'), 'La generación debe usar el endpoint oficial de MiniMax H3');
assert.ok(worker.includes('/v2/query/video_generation/'), 'La consulta debe usar el endpoint oficial de tareas MiniMax');
assert.ok(worker.includes('Origin not allowed'), 'El Worker debe validar el origen permitido');
assert.ok(html.includes('id="generateVideo"'), 'La interfaz debe permitir generar clips IA por escena');
assert.ok(html.includes('id="videoModel"'), 'La interfaz debe exponer el modelo de vídeo');
assert.ok(js.includes('aiVideoUrl:s.aiVideoUrl||'), 'El proyecto debe conservar la referencia del clip IA de cada escena');
assert.ok(js.includes("scene.aiVideoTaskId=created.task_id"), 'El proyecto debe conservar el ID de tarea para seguimiento');



console.log('Nucna Studio: validación correcta.');
console.log('✓ JavaScript válido');
console.log('✓ IDs HTML únicos y referencias correctas');
console.log('✓ Parser: escenas, párrafos y voces');
console.log('✓ Guardado de proyectos y controles principales');
