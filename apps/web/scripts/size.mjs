import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

for (const [ext, limit] of Object.entries({ js: 280000, css: 20000 })) {
    const size = readdirSync('dist/assets')
        .filter((f) => f.endsWith('.' + ext))
        .reduce((n, f) => n + gzipSync(readFileSync('dist/assets/' + f)).length, 0);
    console.log(ext, size, 'gzip bytes');
    if (size === 0 || size > limit) throw new Error('Unexpected bundle size for ' + ext);
}
