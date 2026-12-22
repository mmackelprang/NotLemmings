// Bundles the TypeScript into one self-contained, readable HTML file.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const out = await build({ entryPoints: ['src/main.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const page = await readFile('src/page.html', 'utf8');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', page.replace('/*GAME*/', () => js));
console.log('dist/index.html');
