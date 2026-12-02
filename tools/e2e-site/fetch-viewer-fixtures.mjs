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
  const local = process.env.GFS_VIEWER_APP_FILES;
  const readPublic = async () => {
    const res = await fetch(target, {cache:'no-store', redirect:'error', signal:AbortSignal.timeout(30000)});
    if (!res.ok) throw Error(file + ' returned ' + res.status + ' (the versioned app viewer must be live first)');
    return Buffer.from(await res.arrayBuffer());
  };
  const relative = new URL(target).pathname.slice('/app/'.length);
  const bytes = local ? await readFile(resolve(local, relative)) : await readPublic();
  const path = resolve(directory, file);
  await mkdir(dirname(path), {recursive:true});
  await writeFile(path, bytes);
  return bytes.toString('utf8');
});
