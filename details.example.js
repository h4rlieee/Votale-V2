// A template with made-up values. Don't put real details here: this file is on GitHub.
// The server copies it to private/details.js on first run. Edit that copy, which git ignores, then restart the server.

export default {
  address: '12 Placeholder Street, Unit 34', // shown only after you confirm payment
  arrivalNote: 'Ring the bell marked Votale.', // shown with the address
  hostContact: 'your phone or Instagram', // shown to everyone on the site

  // Shown to anyone who places an order.
  payment: {
    bank: 'Your bank',
    accountName: 'Your account name',
    accountNumber: '000 000 000',
    // Optional: put a payment QR image in the private folder and write its name here, e.g. 'pay-qr.png'
    qrImage: null,
  },
};
