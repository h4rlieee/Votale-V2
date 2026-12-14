// The address, contact and bank details. They live in private/details.js, which git ignores.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const HEADER = `// Your real details go here. Git ignores this folder, so they stay on this computer.
// Edit, then restart the server. The draft warning stays up until nothing made-up is left.
`;
const read = async (file) => (await import(pathToFileURL(file).href)).default;

// Every value as [name, value], with payment's written as "payment.bank".
const list = ({ payment = {}, ...rest }) => [...Object.entries(rest), ...Object.entries(payment).map(([k, v]) => [`payment.${k}`, v])];

// A misspelled name must stop the server. Otherwise guests could be told to pay a made-up account.
export function withDetails(config, details, example) {
  const given = new Map(list(details));
  const names = list(example).map(([name]) => name);
  const problem = [...given.keys()].filter((n) => !names.includes(n)).map((n) => `"${n}" isn't a known name`)
    .concat(names.filter((n) => n !== 'payment.qrImage' && !String(given.get(n) ?? '').trim()).map((n) => `"${n}" is missing or empty`));
  if (problem.length) throw new Error(`Check private/details.js: ${problem.join(', ')}.`);
  // The draft warning stays up until every made-up value has been replaced.
  const unfinished = list(example).some(([name, value]) => value !== null && given.get(name) === value);
  return { ...config, ...details, payment: { qrImage: null, ...details.payment }, draft: config.draft || unfinished };
}

export async function loadConfig(root, config) {
  const example = join(root, 'details.example.js');
  const file = join(root, 'private', 'details.js');
  if (!existsSync(file)) {
    mkdirSync(join(root, 'private'), { recursive: true, mode: 0o700 });
    // Everything but the template's own first comment.
    const text = readFileSync(example, 'utf8');
    writeFileSync(file, HEADER + text.slice(text.indexOf('\nexport default')), { mode: 0o600 });
    console.log('Made private/details.js. Put your real address and bank details there.');
  }
  const full = withDetails(config, await read(file), await read(example));
  const { qrImage } = full.payment;
  if (qrImage && (basename(qrImage) !== qrImage || !existsSync(join(root, 'private', qrImage)))) {
    throw new Error(`Check private/details.js: there is no image called "${qrImage}" in the private folder.`);
  }
  return full;
}
