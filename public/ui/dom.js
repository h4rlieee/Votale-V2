export const $ = (sel, root = document) => root.querySelector(sel);

// h('p', { class: 'x', onclick: fn }, 'text', child) builds an element; strings are always plain text.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
  return el;
}

export function showError(message, input, el = $('#error')) {
  el.textContent = message || '';
  el.hidden = !message;
  document.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
}

export const pageData = () => JSON.parse($('#page-data').textContent);

export async function copyText(text, button, done = 'Copied') {
  const was = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = done;
    setTimeout(() => { button.textContent = was; }, 1600);
  } catch { prompt('Copy this:', text); }
}

// Opens the "are you sure?" box. Resolves to true if they go ahead.
export const ask = ([title, text, yes]) => new Promise((done) => {
  const dialog = $('#ask');
  $('h2', dialog).textContent = title;
  $('p', dialog).textContent = text;
  $('.go', dialog).textContent = yes;
  dialog.returnValue = 'no';
  dialog.addEventListener('close', () => done(dialog.returnValue === 'yes'), { once: true });
  dialog.showModal();
});
