export const $ = (sel, root = document) => root.querySelector(sel);

export async function api(path, body) {
  let res;
  try {
    res = await fetch(path, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Can’t reach the site. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), data, { status: res.status });
  return data;
}

export function showError(message, input) {
  const el = $('#error');
  el.textContent = message || '';
  el.hidden = !message;
  document.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
}

// h('p', { class: 'x' }, 'text', child) builds an element; strings are always plain text.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false && k !== ''));
  return el;
}

export function bindLogout() {
  $('#logout').addEventListener('click', async () => {
    await api('/api/host/logout', {}).catch(() => {});
    location.href = '/host';
  });
}
