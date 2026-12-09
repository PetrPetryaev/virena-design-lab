import {randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join} from 'node:path';

const route = '/__virena-review-notes';
const notesPath = 'temp-outputs/visual-review/continuous-review-notes.json';
const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
const localPeer = /^(?:(?:::ffff:)?127\.0\.0\.1|::1)$/;
const bodyLimit = 128 * 1024;

async function writeNote(path, note) {
 const notes = JSON.parse(await readFile(path, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '[]';
  throw error;
 }));
 const index = notes.findIndex(item => item.pass === note.pass && item.stateId === note.stateId);
 notes[index < 0 ? notes.length : index] = {...note, updatedAt: new Date().toISOString()};

 await mkdir(dirname(path), {recursive: true});
 const tempPath = `${path}.${randomUUID()}.tmp`;
 try {
  await writeFile(tempPath, `${JSON.stringify(notes, null, 2)}\n`, {mode: 0o600, flag: 'wx'});
  await rename(tempPath, path);
 } finally {
  await rm(tempPath, {force: true});
 }
}

export function localReviewNotes(path) {
 // Serialize requests on the local Vite server so each write sees the preceding update.
 let pending = Promise.resolve();
 return {
  name: 'virena-local-review-notes',
  config: () => ({server: {fs: {deny: [
   '.env', '.env.*', '*.{crt,pem}', '**/.git/**', `**/${basename(path || notesPath)}*`,
  ]}}}),
  configureServer(server) {
   const file = path || join(server.config.root, notesPath);
   server.middlewares.use(async (req, res, next) => {
    if (req.url?.split('?')[0] !== route) return next();
    const reply = (status, ok = false) => {
     if (res.destroyed) return;
     res.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
     res.end(JSON.stringify({ok}));
    };

    if (req.method !== 'POST') return reply(405);
    const host = req.headers.host;
    if (!localHost.test(host) || !localPeer.test(req.socket.remoteAddress) || req.headers.origin !== `http://${host}`) {
     return reply(403);
    }
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);

    let note;
    try {
     const chunks = [];
     let size = 0;
     for await (const chunk of req.iterator({destroyOnReturn: false})) {
      size += chunk.length;
      if (size > bodyLimit) {
       req.resume();
       return reply(413);
      }
      chunks.push(chunk);
     }
     const {pass, stateId, text} = JSON.parse(Buffer.concat(chunks).toString('utf8'));
     if (![pass, stateId].every(value => typeof value === 'string' && value.trim() && value.length <= 256)
         || typeof text !== 'string') return reply(400);
     note = {pass, stateId, text};
    } catch {
     return reply(400);
    }

    const save = pending.then(() => writeNote(file, note));
    pending = save.catch(() => {});
    try {
     await save;
     reply(200, true);
    } catch {
     server.config.logger.error('Could not save local review note.');
     reply(500);
    }
   });
  },
 };
}
