import { cp, copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'dist');
const staticFiles = [
  'index.html',
  'login/index.html',
  'admin/index.html',
  'admin/vendor-creation/product.html',
  'style.css'
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const file of staticFiles) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, file), destination);
}

await cp(path.join(root, 'assets'), path.join(output, 'assets'), {
  recursive: true,
  force: true
});

await build({
  entryPoints: [path.join(root, 'app.js')],
  bundle: true,
  minify: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  outfile: path.join(output, 'app.bundle.js')
});
