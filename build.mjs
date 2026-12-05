import * as esbuild from 'esbuild';
import fs from 'fs';
fs.mkdirSync('dist', { recursive: true });
await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', outfile: 'dist/app.js', minify: true, target: 'es2019', legalComments: 'eof', logLevel: 'info', loader: { '.json': 'json' } });
for (const f of ['index.html', 'styles.css', 'hubnav.js', 'og.jpg']) fs.copyFileSync('src/' + f, 'dist/' + f);
fs.copyFileSync('LICENSE-three.txt', 'dist/LICENSE-three.txt');
console.log('built → dist/');
