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
    assert.equal(await page.locator('#speakerVoices input').count(), 1, 'Debe detectar el personaje Alex');
    assert.equal(await page.locator('#play').isEnabled(), true);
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

    await page.locator('#apiKey').fill('SECRET-API-KEY-TEST');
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
    assert.equal(Object.hasOwn(project, 'apiKey'), false, 'La API key no debe guardarse');
    assert.equal(JSON.stringify(project).includes('SECRET-API-KEY-TEST'), false, 'El secreto no debe aparecer en el JSON');

    await page.locator('#projectFile').setInputFiles(downloadPath);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Proyecto abierto'));
    assert.match(await page.locator('#sceneEditor input').first().inputValue(), /La señal revisada/);

    await page.locator('#format').selectOption('portrait');
    assert.equal(await page.locator('#format').inputValue(), 'portrait');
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
