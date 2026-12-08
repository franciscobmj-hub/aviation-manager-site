import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = join(root, 'public/g3000/assets');
const manuals = [
  { name: 'pilots-guide', parts: 14, sha256: '4ed8e28bc90bd6f4963f045819b5550c3a6936bb8f0a97e75318ab9a96bef7dc' },
  { name: 'pc12-pro-cockpit-poster', parts: 13, sha256: '3320f72b3bb7836cd5a2ad3ac13499261c378d22d7613d08dc2366e3b7f6f336' }
];

await mkdir(assets, { recursive: true });
for (const { name, parts, sha256 } of manuals) {
  const pieces = [];
  for (let i = 0; i < parts; i++) {
    const filename = String(i).padStart(2, '0') + '.part';
    pieces.push(await readFile(join(root, 'build-inputs/g3000', name, filename)));
  }
  const pdf = Buffer.concat(pieces);
  if (createHash('sha256').update(pdf).digest('hex') !== sha256) {
    throw new Error('G3000 manual failed its SHA-256 check: ' + name);
  }
  const target = join(assets, name + '.pdf');
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, pdf);
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}
