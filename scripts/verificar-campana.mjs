import { access, readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const dir = resolve(process.argv[2] ?? 'dist-campana');
const html = await readFile(resolve(dir, 'index.html'), 'utf8');
const assets = await readdir(resolve(dir, 'assets'), { recursive: true });
if (!assets.some((archivo) => archivo.endsWith('.js'))) throw new Error('No se encontró el JS de campaña.');
if (!html.includes('Una nueva Av. Fascio')) throw new Error('La entrada no es la edición de campaña.');
if (await access(resolve(dir, 'headsets')).then(() => true, () => false)) {
  throw new Error('La edición de campaña incluye fotos del catálogo comercial.');
}
const prohibidos = /dolarapi|honorarios?|cotizaci[oó]|[\d$]\s*USD\b/i;
for (const archivo of ['index.html', ...assets.filter((f) => /\.(?:js|css)$/.test(f)).map((f) => 'assets/' + f)]) {
  if (prohibidos.test(await readFile(resolve(dir, archivo), 'utf8'))) {
    throw new Error('Contenido comercial en ' + archivo);
  }
}
console.log('OK: edición de campaña sin contenido comercial.');
