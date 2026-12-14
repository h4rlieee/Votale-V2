// The member code part of the ticket form. Remembers the code on this device.
import { $ } from './dom.js';
import { api } from './api.js';

const KEY = 'votale-member';

export function memberCode({ onChange, onError }) {
  const open = $('#member-open'), box = $('#member-form'), input = $('#member-code'), note = $('#member-on');
  let member = null; // { name, code, left, startsNext }

  function show() {
    open.hidden = Boolean(member);
    note.hidden = !member;
    if (member) {
      box.hidden = true;
      const why = member.left ? '' : member.startsNext ? ' Your member price starts next party.' : ' You’ve used your member price for this party.';
      $('span', note).textContent = `Welcome back, ${member.name}.${why}`;
    }
    onChange();
  }

  async function apply(code, quiet) {
    try {
      member = await api('/api/member', { code });
      localStorage.setItem(KEY, member.code);
      onError('');
      show();
    } catch (err) {
      if (err.status === 404) localStorage.removeItem(KEY);
      if (!quiet) onError(err.message, input);
    }
  }
  function clear() {
    member = null;
    input.value = '';
    localStorage.removeItem(KEY);
    show();
  }

  const submit = () => (input.value.trim() ? apply(input.value) : onError('Enter your member code.', input));
  open.addEventListener('click', () => {
    box.hidden = !box.hidden;
    open.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) input.focus();
  });
  $('#member-apply').addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  $('#member-clear').addEventListener('click', clear);

  // A member link carries the code after the #, so it never reaches server logs.
  const linked = location.hash.match(/^#member=(\w+)$/)?.[1];
  if (linked) history.replaceState(null, '', location.pathname);
  const code = linked || localStorage.getItem(KEY);
  if (code) apply(code, !linked).then(() => { if (linked) $('#tickets').scrollIntoView(); });

  return {
    get code() { return member?.code; },
    get left() { return member?.left ?? 0; },
    refresh: () => member && apply(member.code, true),
  };
}
