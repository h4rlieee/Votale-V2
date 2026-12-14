// The party's public settings. Edit, then restart the server.
// This file is on GitHub. Your address, contact and bank details go in private/details.js instead.
// Every value marked PLACEHOLDER is made up and must be replaced before you share the link.

export default {
  // While true, guests see a "draft" strip warning that the details aren't real.
  // Set to false once you've replaced every PLACEHOLDER below. It stays on until private/details.js is filled in too.
  draft: true,

  name: 'Votale',
  edition: 'v2', // change this for the next party: sales start fresh, members and past orders are kept

  startsAt: '2027-01-01T22:00:00+07:00', // +07:00 is Jakarta time
  endsAt: null, // null shows "till late"; or a time, like startsAt
  timeZone: 'Asia/Jakarta',
  salesCloseAt: '2027-01-01T19:00:00+07:00', // PLACEHOLDER, three hours before the start

  area: 'Swill House, Jakarta', // public
  minimumAge: 18, // PLACEHOLDER, set to null for no limit

  currency: 'IDR',
  locale: 'en-GB', // how dates and prices are written: 1 January, 22:00, Rp 250,000

  capacity: 80, // PLACEHOLDER, how many people fit
  regular: { price: 250000 },
  earlyBird: null, // for a cheaper first batch: { quantity: 30, price: 200000 }
  // What members pay. null means no member price yet. Keep it below the other prices.
  // ticketsEach is how many tickets per event each member can buy at it; extra guests pay the normal price.
  member: { price: null, ticketsEach: 1 },
  maxPerOrder: 6,

  // How long an unpaid order keeps its tickets before they go back on sale.
  holdHours: 12,
};
