// Prints private/details.js as one line, ready to paste into your host's VOTALE_DETAILS variable.
// It holds your address and bank details, so paste it only there. Run: npm run -s details | pbcopy
import { fileURLToPath } from 'node:url';
import settings from './config.js';
import { loadConfig } from './lib/details.js';

const { address, arrivalNote, hostContact, payment, payQr } = await loadConfig(fileURLToPath(new URL('.', import.meta.url)), settings);
if (payQr) payment.qrImage = `data:${payQr.type};base64,${payQr.body.toString('base64')}`;
const line = JSON.stringify({ address, arrivalNote, hostContact, payment });
if (line.length > 32_000) {
  console.error('Your payment QR image is too big for a host variable. Crop it or save it smaller (under 20 KB), then try again.');
  process.exit(1);
}
console.log(line);
