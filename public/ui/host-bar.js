import { $ } from './dom.js';
import { api } from './api.js';

$('#logout').addEventListener('click', async () => {
  await api('/api/host/logout', {}).catch(() => {});
  location.href = '/host';
});
