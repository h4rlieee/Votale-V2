// The party's public settings. Edit, then restart the server.
// This file is on GitHub. Your address, contact and bank details go in private/details.js instead.
// Every value marked PLACEHOLDER is made up and must be replaced before you share the link.

export default {
  // While true, guests see a "draft" strip warning that the details aren't real.
  // Set to false once you've replaced every PLACEHOLDER below. It stays on until private/details.js is filled in too.
  draft: true,

  name: 'Votale',
  edition: 'v2', // change this for the next party: sales start fresh, members and past orders are kept

  startsAt: '2027-01-30T21:00:00+08:00', // PLACEHOLDER (+08:00 is this Mac's current offset)
  endsAt: '2027-01-31T03:00:00+08:00', // PLACEHOLDER
  timeZone: 'Asia/Shanghai', // taken from this Mac; used to show dates
  salesCloseAt: '2027-01-30T18:00:00+08:00', // PLACEHOLDER

  area: 'Your neighbourhood', // PLACEHOLDER, public
  minimumAge: 18, // PLACEHOLDER, set to null for no limit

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
};
