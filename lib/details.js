// The address, contact and bank details. They live in private/details.js, which git ignores.
// On a host they come from the VOTALE_DETAILS variable instead (see details-for-host.js).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const IMAGES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

const HEADER = `// Your real details go here. Git ignores this folder, so they stay on this computer.
// Edit, then restart the server. The draft warning stays up until nothing made-up is left.
`;
const read = async (file) => (await import(pathToFileURL(file).href)).default;

// Every value as [name, value], with payment's written as "payment.bank".
const list = ({ payment = {}, ...rest }) => [...Object.entries(rest), ...Object.entries(payment).map(([k, v]) => [`payment.${k}`, v])];

// A misspelled name must stop the server. Otherwise guests could be told to pay a made-up account.
export function withDetails(config, details, example, from = 'private/details.js') {
  const given = new Map(list(details));
  const names = list(example).map(([name]) => name);
  const problem = [...given.keys()].filter((n) => !names.includes(n)).map((n) => `"${n}" isn't a known name`)
    .concat(names.filter((n) => n !== 'payment.qrImage' && !String(given.get(n) ?? '').trim()).map((n) => `"${n}" is missing or empty`));
  if (problem.length) throw new Error(`Check ${from}: ${problem.join(', ')}.`);
  // The draft warning stays up until every made-up value has been replaced.
  const unfinished = list(example).some(([name, value]) => value !== null && given.get(name) === value);
  return { ...config, ...details, payment: { qrImage: null, ...details.payment }, draft: config.draft || unfinished };
}

// The payment QR image as { type, body }, from a file name or from the text details-for-host.js makes.
function readQr(root, name) {
  if (!name) return null;
  const inline = name.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (inline) return { type: inline[1], body: Buffer.from(inline[2], 'base64') };
  const type = IMAGES[extname(name).toLowerCase()];
  const file = join(root, 'private', name);
  if (basename(name) !== name || !type || !existsSync(file)) {
    throw new Error(`Check private/details.js: there is no PNG, JPG or WebP image called "${name}" in the private folder.`);
  }
  return { type, body: readFileSync(file) };
}

function parse(line) {
  try { return JSON.parse(line); } catch { throw new Error('VOTALE_DETAILS isn’t complete. Run "npm run -s details" on your computer and paste the whole line again.'); }
}

export async function loadConfig(root, config, env = {}) {
  const example = await read(join(root, 'details.example.js'));
  const finish = (details, from) => {
    const full = withDetails(config, details, example, from);
    return { ...full, payQr: readQr(root, full.payment.qrImage) };
  };
  if (env.VOTALE_DETAILS) return finish(parse(env.VOTALE_DETAILS), 'VOTALE_DETAILS');
  if (env.ONLINE) {
    console.warn('VOTALE_DETAILS isn’t set, so the site shows made-up details and the draft warning.');
    return finish(example);
  }
  const file = join(root, 'private', 'details.js');
  if (!existsSync(file)) {
    mkdirSync(join(root, 'private'), { recursive: true, mode: 0o700 });
    // Everything but the template's own first comment.
    const text = readFileSync(join(root, 'details.example.js'), 'utf8');
    writeFileSync(file, HEADER + text.slice(text.indexOf('\nexport default')), { mode: 0o600 });
    console.log('Made private/details.js. Put your real address and bank details there.');
  }
  return finish(await read(file));
}
