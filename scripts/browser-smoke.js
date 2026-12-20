const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
  const file = path.join(root, pathname === '/' ? 'index.html' : pathname);
  if (!file.startsWith(root) || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'networkidle' });
    assert.match(await page.title(), /Nucna Studio/);
    await page.getByRole('button', { name: /Cargar ejemplo/ }).click();
    assert.equal(await page.locator('#scenes > .scene:nth-child(2n+1)').count(), 3, 'El ejemplo debe crear tres escenas');
    assert.match(await page.locator('#sceneCounter').textContent(), /3/);
    await page.getByRole('button', { name: /Generar ilustraciones automáticas/ }).click();
    await page.waitForFunction(() => scenes.every(scene => scene.autoArtwork && scene.imageBitmap));
    assert.equal(await page.evaluate(() => scenes.filter(scene => scene.autoArtwork).length), 3, 'Debe ilustrar automáticamente todas las escenas');
    assert.equal(await page.locator('#speakerVoices input').count(), 1, 'Debe detectar el personaje Alex');
    assert.equal(await page.locator('#play').isEnabled(), true);
    const visualStyle = page.locator('#sceneEditor select').first();
    await visualStyle.selectOption('cartoon');
    assert.equal(await page.evaluate(() => scenes[0].visualStyle), 'cartoon', 'Debe permitir fijar el estilo cartoon 2D por escena');
    await visualStyle.selectOption('architecture');
    assert.equal(await page.evaluate(() => scenes[0].visualStyle), 'architecture', 'Debe permitir fijar el estilo arquitectónico por escena');
    await visualStyle.selectOption('minimal');
    assert.equal(await page.evaluate(() => scenes[0].visualStyle), 'minimal', 'Debe permitir fijar el estilo minimalista por escena');
    await page.evaluate(() => {
      drawScene(scenes[0], 0, 1200, 'Prueba visual', 0.5);
      drawScene({ title: 'La aventura', narration: 'Alex encuentra un dinosaurio en el pasado' }, 1, 1200, 'Prueba cartoon', 0.5);
      drawScene({ title: 'Edificio residencial', narration: 'Construcción de una vivienda' }, 1, 1200, 'Prueba 3D', 0.5);
    });
    assert.equal(await page.locator('#export').isEnabled(), false, 'No debe exportar sin narración generada');

    await page.evaluate(() => {
      audioClips = scenes.map(scene => scene.segments.map(() => new ArrayBuffer(8)));
      syncExportButton();
    });
    assert.equal(await page.locator('#export').isEnabled(), true, 'Debe habilitar exportación con todos los fragmentos de voz');
    await page.locator('#sceneEditor textarea').first().fill('Diálogo modificado para la prueba');
    assert.equal(await page.locator('#export').isEnabled(), false, 'Editar un diálogo debe invalidar el audio anterior');

    await page.evaluate(() => {
      audioClips = scenes.map(scene => scene.segments.map(() => new ArrayBuffer(8)));
      syncExportButton();
    });
    await page.locator('#speakerVoices input').first().fill('voice-id-de-prueba');
    await page.locator('#speakerVoices input').first().press('Tab');
    assert.equal(await page.locator('#export').isEnabled(), false, 'Cambiar la voz de un personaje debe invalidar el audio anterior');

    const titleInput = page.locator('#sceneEditor input').first();
    await titleInput.fill('La señal revisada');
    assert.match(await page.locator('#scenes > .scene:nth-child(2n+1)').first().textContent(), /La señal revisada/);

    await page.locator('#apiEndpoint').fill('https://nucna-test.workers.dev');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Guardar proyecto/ }).click()
    ]);
    const downloadPath = await download.path();
    assert.ok(downloadPath, 'Debe generar un archivo de proyecto descargable');
    const project = JSON.parse(fs.readFileSync(downloadPath, 'utf8'));
    assert.equal(project.formatVersion, 2);
    assert.equal(project.scenes.length, 3);
    assert.equal(project.scenes[0].title, 'La señal revisada');
    assert.equal(project.scenes[0].visualStyle, 'minimal', 'El proyecto debe guardar el estilo visual de cada escena');
    assert.ok(project.scenes.every(scene => scene.autoArtwork && typeof scene.autoSvg === 'string' && scene.autoSvg.includes('<svg')), 'El proyecto debe conservar las ilustraciones SVG generadas');
    assert.equal(Object.hasOwn(project, 'apiKey'), false, 'El proyecto no debe guardar claves API');
    assert.equal(Object.hasOwn(project, 'apiEndpoint'), false, 'La configuración del servidor no debe guardarse en el proyecto');

    await page.locator('#projectFile').setInputFiles(downloadPath);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Proyecto abierto'));
    await page.waitForFunction(() => scenes.every(scene => !scene.autoArtwork || !!scene.imageBitmap));
    assert.equal(await page.evaluate(() => scenes.filter(scene => scene.autoArtwork && scene.imageBitmap).length), 3, 'Las ilustraciones deben reconstruirse al reabrir el proyecto');
    assert.match(await page.locator('#sceneEditor input').first().inputValue(), /La señal revisada/);

    await page.locator('#format').selectOption('portrait');
    assert.equal(await page.locator('#format').inputValue(), 'portrait');

    await page.evaluate(() => {
      scenes = [scenes[0]];
      const sampleRate = 44100, samples = sampleRate;
      const wav = new ArrayBuffer(44 + samples * 2), view = new DataView(wav);
      const write = (offset, value) => [...value].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
      write(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true); write(8, 'WAVE');
      write(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
      view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
      view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, samples * 2, true);
      for (let i = 0; i < samples; i++) view.setInt16(44 + i * 2, Math.sin(2 * Math.PI * 440 * i / sampleRate) * 4500, true);
      audioClips = [scenes[0].segments.map(() => wav)];
      syncExportButton();
    });
    const [videoDownload] = await Promise.all([
      page.waitForEvent('download', { timeout: 30000 }),
      page.getByRole('button', { name: /Exportar WebM/ }).click()
    ]);
    const videoPath = await videoDownload.path();
    assert.ok(videoPath, 'La exportación debe crear un archivo descargable');
    assert.match(videoDownload.suggestedFilename(), /\.webm$/i);
    assert.ok(fs.statSync(videoPath).size > 1000, 'El WebM exportado no debe estar vacío');
    assert.equal(await page.locator('#mp4').isEnabled(), true, 'Tras exportar WebM debe habilitarse la conversión MP4');

    assert.deepEqual(pageErrors, [], 'No debe haber errores JavaScript en la consola de página');

    console.log('Nucna Studio: prueba real de navegador correcta.');
    console.log('✓ Carga de página y renderizado');
    console.log('✓ Creación de escenas y detección de personajes');
    console.log('✓ Edición y persistencia de escenas');
    console.log('✓ Guardado y reapertura de proyecto JSON');
    console.log('✓ API key excluida del proyecto');
    console.log('✓ Selector de formato y ausencia de errores JS');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
