// Fetch only public viewer dependencies into the offline browser test directory.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {visitViewerFiles} from '../../public/showroom/viewer-files.mjs';
import {viewerTarget} from './viewer-rules.mjs';

const directory = process.argv[2];
if (!directory) throw Error('Specify a temporary viewer fixture directory.');
const rules = (await readFile(new URL('../../dist/_redirects', import.meta.url), 'utf8')).trim().split('\n').map(line => line.split(/\s+/));
await visitViewerFiles(async file => {
  const target = viewerTarget(rules, '/x3d/' + file);
  if (!target) return null;
  const res = await fetch(target, {redirect:'error', signal:AbortSignal.timeout(30000)});
  if (res.status === 404) return null;
  if (!res.ok) throw Error(file + ' returned ' + res.status);
  const bytes = Buffer.from(await res.arrayBuffer());
  const path = resolve(directory, file);
  await mkdir(dirname(path), {recursive:true});
  await writeFile(path, bytes);
  return bytes.toString('utf8');
});
