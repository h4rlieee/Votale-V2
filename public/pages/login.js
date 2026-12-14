import { $, showError } from '../ui/dom.js';
import { api } from '../ui/api.js';

$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { passcode } = e.target.elements;
  if (!passcode.value) return showError('Enter the passcode.', passcode);
  try {
    await api('/api/host/login', { passcode: passcode.value });
    location.reload();
  } catch (err) { showError(err.message, passcode); }
});
