import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { dirname, resolve } from 'node:path';

// The original source table JSON is gzip-compressed in Git to reduce repository
// size. Restore it at install time; never modify or deduplicate its records.
const input = resolve('public/data/source-data.json.gz');
const output = resolve('public/data/source-data.json');
if (!existsSync(input)) throw new Error('Missing committed source-data.json.gz');
if (!existsSync(output)) {
  mkdirSync(dirname(output), { recursive: true });
  const temp = output + '.restore-tmp';
  try {
    await pipeline(createReadStream(input), createGunzip(), createWriteStream(temp, { flags: 'wx' }));
    renameSync(temp, output);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}
