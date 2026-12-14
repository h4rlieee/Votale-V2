// Changing a character: pick a guest, pick a part, pick an option.
import { $, h } from './dom.js';
import { PARTS, COLORS, CAST, randomLook } from '../party/looks.js';
import { portrait } from '../party/portraits.js';
import { Studio } from './studio.js';

export class Maker {
  active = 0;
  part = 'color';
  next = Math.floor(Math.random() * CAST.length); // each new ticket starts from another of the house line-up
  looks = [];

  constructor() {
    this.root = $('#maker');
    this.studio = new Studio($('#studio'), (i) => this.change(() => { this.active = i; }));
    $('#shuffle').addEventListener('click', () => this.change(() => { this.looks[this.active] = randomLook(); }));
  }

  // One character per ticket.
  resize(count) {
    while (this.looks.length < count) this.looks.push({ ...CAST[this.next++ % CAST.length] });
    if (count > this.looks.length - 1 && this.shown < count) this.active = count - 1;
    this.looks.length = this.shown = count;
    this.active = Math.min(this.active, count - 1);
    this.render();
  }

  change(fn) {
    const key = document.activeElement?.dataset.key;
    fn();
    this.render();
    if (key) $(`[data-key="${key}"]`, this.root)?.focus({ preventScroll: true });
  }

  render() {
    const look = this.looks[this.active];
    this.studio.show(this.looks, this.active);
    const tab = (group, label, on, fn, key) => h('button', { type: 'button', class: group, 'data-key': key, 'aria-pressed': String(on), onclick: () => this.change(fn) }, label);
    this.root.replaceChildren(
      this.looks.length > 1 ? h('div', { class: 'tabs', role: 'group', 'aria-label': 'Guest' },
        this.looks.map((_, i) => tab('tab', `Guest ${i + 1}`, i === this.active, () => { this.active = i; }, `g${i}`))) : '',
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'Change' },
        PARTS.map((p) => tab('tab', p.label, p.key === this.part, () => { this.part = p.key; }, `p${p.key}`))),
      this.options(PARTS.find((p) => p.key === this.part), look));
  }

  options({ key, label, options }, look) {
    return h('div', { class: `choices ${key}`, role: 'group', 'aria-label': label }, options.map((name, i) => {
      const button = h('button', { type: 'button', class: 'choice', 'data-key': `${key}${i}`, 'aria-pressed': String(look[key] === i), 'aria-label': name, title: name, onclick: () => this.change(() => { this.looks[this.active] = { ...look, [key]: i }; }) });
      if (key === 'color') button.style.setProperty('--c', COLORS[i].hex);
      else if (key === 'dance') button.textContent = name;
      else button.append(h('img', { alt: '', src: portrait({ ...look, dance: 0, ...(key === 'body' ? { hat: 0 } : {}), [key]: i }, { crop: key === 'body' ? 'all' : 'head', size: 160 }) }));
      return button;
    }));
  }
}
