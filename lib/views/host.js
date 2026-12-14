import { page, topBar } from './layout.js';

const bar = (config, current) => topBar(config, [['/host', 'Orders'], ['/host/members', 'Members'], ['/host/door', 'Door']]
  .map(([href, name]) => `<a href="${href}"${name === current ? ' aria-current="page"' : ''}>${name}</a>`).join('')
  + '<button type="button" id="logout">Sign out</button>', 'Host');

// Used for every "are you sure?".
const askBox = '<dialog id="ask"><form method="dialog"><h2></h2><p></p><div class="actions"><button class="soft" value="no">Never mind</button><button class="go" value="yes"></button></div></form></dialog>';

// Opens when the host presses a payment screenshot.
const proofBox = '<dialog id="proof"><form method="dialog"><h2></h2><p></p><a target="_blank" rel="noopener"><img alt="Payment screenshot"></a><small>Screenshots can be faked, so check that the money is in your account. Press the picture to see it full size.</small><div class="actions"><button class="soft">Close</button></div></form></dialog>';

export const loginView = ({ config }) => page(config, {
  title: `Host, ${config.name}`, styles: ['form'], script: 'login',
  body: `${topBar(config)}<main class="single"><h1>Host sign in</h1>
  <form id="login" class="form" novalidate>
    <label class="field">Passcode <input type="password" name="passcode" autocomplete="current-password" required></label>
    <p class="error" id="error" role="alert" hidden></p>
    <button class="go" type="submit">Sign in</button>
  </form></main>`,
});

export const ordersView = ({ config }) => page(config, {
  title: `Orders, ${config.name}`, cls: 'host', styles: ['form', 'host'], script: 'host',
  body: `${bar(config, 'Orders')}
<main>
  <h1>Orders</h1>
  <dl class="stats" id="stats"></dl>
  <div class="tools">
    <label class="field">Find an order <input id="search" type="search" placeholder="Name, contact or reference" autocomplete="off"></label>
    <a class="soft" href="/api/host/guests.csv" download>Download guest list</a>
  </div>
  <p class="error" id="error" role="alert" hidden></p>
  <div id="lists"><p>Loading orders…</p></div>
</main>
${askBox}${proofBox}`,
});

export const membersView = ({ config, format: f }) => page(config, {
  title: `Members, ${config.name}`, cls: 'host', styles: ['form', 'host'], script: 'members',
  body: `${bar(config, 'Members')}
<main>
  <div class="page-head"><h1>Members</h1><button type="button" class="go" id="add">Add member</button></div>
  <p>${config.member.price ? `Members pay ${f.money(config.member.price * 100)} for` : 'There’s no member price yet. Set one in config.js, and members pay it for'} ${config.member.ticketsEach === 1 ? 'one ticket' : `${config.member.ticketsEach} tickets`} per event. People you add get that price right away. People who sign up at checkout get it from the next event. Each member has their own link, so only send it to them.</p>
  <p class="error" id="error" role="alert" hidden></p>
  <section class="group" id="repeats" hidden></section>
  <label class="field search">Find a member <input id="search" type="search" placeholder="Name, contact or notes" autocomplete="off"></label>
  <section class="group" id="list"><p>Loading members…</p></section>
</main>
<dialog id="edit"><form id="edit-form" class="form" novalidate>
  <h2></h2>
  <label class="field">Name <input name="name" maxlength="80" autocomplete="off" required></label>
  <label class="field">Phone or email <input name="contact" maxlength="120" autocapitalize="off" autocomplete="off" spellcheck="false" required>
    <small>Orders with the same phone or email are added to their history.</small></label>
  <label class="field"><span>Notes <small>(only you see these)</small></span> <textarea name="notes" maxlength="500" rows="3"></textarea></label>
  <p class="error" role="alert" hidden></p>
  <div class="actions"><button type="button" class="soft" id="edit-close">Never mind</button><button class="go" type="submit">Save</button></div>
</form></dialog>
${askBox}`,
});

export const doorView = ({ config }) => page(config, {
  title: `Door, ${config.name}`, cls: 'host door', styles: ['form', 'host'], script: 'door', party: true,
  body: `${bar(config, 'Door')}
<main>
  <div class="page-head"><h1>Door</h1><p id="count" aria-live="polite"></p></div>
  <div id="result" class="result" role="status" hidden><img alt="" id="who" width="150" height="150"><div><h2></h2><p></p><span class="tag" id="is-member" hidden>Member</span><button type="button" id="undo" class="soft" hidden>Undo check-in</button></div></div>
  <div class="viewer"><video id="video" playsinline muted hidden></video>
    <div id="idle"><button type="button" class="go" id="start">Start camera</button>
    <label class="soft">Scan from a photo<input type="file" id="photo" accept="image/*" capture="environment"></label></div></div>
  <form id="manual" class="manual" novalidate>
    <label class="field">Or type the ticket code <input name="code" maxlength="14" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
    <button class="soft" type="submit">Check in</button>
  </form>
  <p class="error" id="error" role="alert" hidden></p>
</main>
<script src="/vendor/jsqr.js"></script>`,
});
