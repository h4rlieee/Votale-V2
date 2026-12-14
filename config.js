// Everything about the party lives here. Edit, then restart the server.
// Every value marked PLACEHOLDER is made up and must be replaced before you share the link.

export default {
  // While true, guests see a "draft" strip warning that the details aren't real.
  // Set to false once you've replaced every PLACEHOLDER below.
  draft: true,

  name: 'Votale',
  edition: 'v2', // change this for the next party: sales start fresh, members and past orders are kept

  startsAt: '2027-01-30T21:00:00+08:00', // PLACEHOLDER (+08:00 is this Mac's current offset)
  endsAt: '2027-01-31T03:00:00+08:00', // PLACEHOLDER
  timeZone: 'Asia/Shanghai', // taken from this Mac; used to show dates
  salesCloseAt: '2027-01-30T18:00:00+08:00', // PLACEHOLDER

  area: 'Your neighbourhood', // PLACEHOLDER, public
  address: '12 Placeholder Street, Unit 34', // PLACEHOLDER, shown only after you confirm payment
  arrivalNote: 'Ring the bell marked Votale.', // PLACEHOLDER, shown with the address
  minimumAge: 18, // PLACEHOLDER, set to null for no limit

  hostContact: 'your phone or Instagram', // PLACEHOLDER, public

  currency: 'USD', // PLACEHOLDER
  locale: 'en-US',

  capacity: 80, // PLACEHOLDER, how many people fit
  earlyBird: { quantity: 30, price: 15 }, // PLACEHOLDER
  regular: { price: 22 }, // PLACEHOLDER
  // People you add on the Members page pay this. Keep it below the early bird price.
  // ticketsEach is how many tickets per event each member can buy at it; extra guests pay the normal price.
  member: { price: 12, ticketsEach: 1 }, // PLACEHOLDER
  maxPerOrder: 6,

  // How long an unpaid order keeps its tickets before they go back on sale.
  holdHours: 12,

  payment: {
    bank: 'Your bank', // PLACEHOLDER
    accountName: 'Your account name', // PLACEHOLDER
    accountNumber: '000 000 000', // PLACEHOLDER
    // Optional: put a payment QR image in /public and write its name here, e.g. 'pay-qr.png'
    qrImage: null,
  },
};
