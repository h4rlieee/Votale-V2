# Votale v2

Ticket site for the Votale houseparty. An event page with a ticket form, private order pages with QR tickets, and host tools for payments, members and the door.
Node 24 or newer, SQLite, no build step.

    npm install
    npm start

- Guest site: http://localhost:8180
- Host side: http://localhost:8180/host. The passcode is in `.env`, created on first run.
- Dancefloor: http://localhost:8180/dancefloor, where characters from confirmed tickets dance.
- Tests: `npm test`

## Before you share the link

1. Put your real address, contact and bank details in `private/details.js`. The server makes that file on first run, and git ignores the whole `private` folder.
2. Replace every value marked `PLACEHOLDER` in `config.js`.
3. Set `draft: false` in `config.js` to remove the warning strip. It stays up until `private/details.js` is filled in too.
4. Put the site online: see `HOSTING.md`. Phone cameras only work for live scanning on https, which hosts provide.

`config.js` is on GitHub, so never put private details there. `private/`, `.env` and `data/` exist only on your computer: back them up. `HOSTING.md` says how to give a host the same details.

Restart the server after editing `config.js`, `private/details.js` or anything in `lib/`.

## Where things are

| To change | Open |
| --- | --- |
| Date, prices, member price, capacity | `config.js` |
| Address, contact, bank details, payment QR image | `private/details.js` |
| The lit sign on the event page | `public/sign/` |
| The line-up under the sign, and the light on it | `public/party/cast.js` |
| Who is in the line-up, and what new tickets start from | `CAST` in `public/party/looks.js` |
| The ticket form | `public/ui/ticket-form.js`, `member-code.js` |
| The payment screenshot | `public/ui/attach.js` (picking and shrinking), `lib/proof.js` (what's accepted) |
| Characters in the ticket form | `public/ui/studio.js` (the stage), `maker.js` (the options) |
| How prices add up | `public/shared/quote.js` |
| Member rules | `lib/store/members.js`, matching in `contact.js` |
| Members page | `public/pages/members.js`, `public/ui/member-row.js` |
| Site colours (light and dark) and buttons | `public/styles/base.css` |
| Dancefloor colours | `public/party/themes.js` |
| Character options (names, colours) | `public/party/looks.js` |
| What character parts look like | `public/party/guest-parts.js` |
| Dance moves | `public/party/dances.js` |
| What furniture looks like | `public/party/furniture-parts.js` |
| How furniture moves, and what each piece plays | `public/party/furniture.js`, names in `band-names.js` |
| The music itself | `public/party/music.js` |
| Balloon letters and where they float | `public/party/balloons.js` |
| Camera framing | `public/party/camera.js` |
| Page wording | `lib/views/` |
| Page styles | `public/styles/` |
| Order, stock and door rules | `lib/store/` |
| Web addresses and what they do | `lib/routes/` |

`public/party/party.js` puts the dancefloor together. Pages only talk to that file.
In `looks.js`, only add to the end of a list: existing tickets refer to options by position.

## Members

There are two ways in:
- **At checkout.** The guest ticks "Become a member". They join once you confirm their payment, and their order page shows their link. Their member price starts at the next edition.
- **Added by you.** Use the Members page, then send the person their link. Their member price works right away.

Members check out with their link or code, without typing their name or contact again.
People who have paid for two or more orders are suggested to you.

For the next party, change `edition` and the dates in `config.js`. Sales start from zero; members and past orders are kept.

## How an order moves

`pending` (held for 12 hours) → `submitted` (guest sent a screenshot of their transfer) → `confirmed` (you found the money, tickets issued).
Unpaid holds become `expired` and go back on sale. A reported payment never expires.

`data/votale.db` holds the orders and the payment screenshots, which can show guests' bank details. Back it up once sales start, keep it private, and delete it when you no longer need it.
Screenshots can be faked. Check that the money is in your account before you confirm.
`old-draft/` is the first design, kept for reference. Safe to delete.
