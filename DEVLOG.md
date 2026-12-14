# Votale v2 dev log

## Current state

Event page with a lit sign and a line-up of 3D characters, a short checkout, and memberships people can join while ordering. Works end to end on this Mac: order, transfer details, host confirmation, QR tickets, door check-in, members.
Not online. The code is public at github.com/h4rlieee/Votale-V2. Date, venue and price are real. Capacity, age limit and sales closing time in `config.js`, and everything in `private/details.js`, are still placeholders.

## 2026-12-15: Date, venue and price

**Given, "for now":** 1 January, 22:00 until the end, Rp 250,000, Swill House, Jakarta.

**Changed**
- Those details are in `config.js`, with Jakarta time and rupiah. Dates and times now read "Friday 1 January, 22:00".
- One price for everyone. Early bird and member prices are off (`null`) until the host sets them, and the pages leave them out.
- An open end time shows as "till late".

**Assumed:** sales close at 19:00 on the day, three hours before the start.

**Fixed**
- Copying the amount gave "250000.00", which a rupiah bank app could misread. Whole amounts now copy without decimals.
- 24-hour times lost their ":00".

**Verified:** 28 tests pass (2 new). In the browser on a separate test copy: event page, six tickets at phone size, copying the amount, payment, confirmed tickets, orders and members pages.

## 2026-12-15: Ready for hosting

**Asked:** how to run it on GitHub Pages. Pages can't run a server, so the site was prepared for a real host instead.

**Added**
- `HOSTING.md`: steps for a free test tunnel and for Railway.
- `Dockerfile`, `.dockerignore` and `railway.json`. Only named files go into the build, so nothing private can.
- Private details can come from a `VOTALE_DETAILS` variable. `npm run -s details` prints it, including the payment QR image.
- On a host, the site refuses to start without a passcode of 12 or more characters or without a permanent disk, and says why.

**Fixed**
- Spam limits went by the connecting address, which on a host is the same for everyone, so the 11th order in an hour would have been refused. `CLIENT_IP_HEADER` now names the header with the real address.
- The order limit is 20 an hour per address instead of 10, because guests on one Wi-Fi share an address. Reporting a payment is limited per order.

**Decisions**
- Railway first: low monthly price, permanent disk, backups, and it fills in each visitor's address.

**Verified:** 26 tests pass (2 new). A clean copy with only the Dockerfile's files ran on this Mac with host settings and a separate disk: refused to start without the disk, limits per visitor, secure sign-in cookie, private details and QR image on an order, order kept after a restart.

**Not verified:** building the Docker image (Docker isn't on this Mac), Railway itself, the tunnel.

## 2026-12-15: Payment screenshot

**Asked:** have guests attach a screenshot as payment confirmation.

**Added**
- A required screenshot on the payment page, with a preview and the option to change it. The guest can't press "I've paid" without one.
- Orders page: payments to check show a thumbnail. Pressing it opens the screenshot with the amount and reference it should show. Other orders have a "See screenshot" link.
- If the host marks a payment as not found, the guest is asked for a new screenshot, which replaces the old one.

**Decisions**
- Screenshots are stored in the orders database, so they stay off GitHub, and only the signed-in host can open them.
- The guest's browser shrinks each picture and redraws it as a JPEG. That keeps uploads quick and drops hidden data such as location. The server accepts nothing else.
- The host still confirms by hand. A screenshot is a hint, not proof.

**Verified:** 24 tests pass (2 new). In the browser on a separate test copy: missing screenshot, a file that isn't a picture, upload, host view, not found then a second screenshot, confirming, refused when signed out, phone and desktop size, light and dark.

**Not verified:** choosing a photo on a real phone, including iPhone HEIC photos.

## 2026-12-15: Private details, press to copy

**Asked:** keep the real address and bank details out of the public repository, in a separate private file. Remove the copy buttons and let guests copy by pressing the text itself, and tell them they can.

**Changed**
- Address, arrival note, host contact, bank details and the payment QR image moved from `config.js` to `private/`, which git ignores. The server makes `private/details.js` from `details.example.js` on first run.
- On the payment page every detail is now pressable and copies itself, with "Tap or click any detail to copy it." above the list and a short "Copied" beside it. Bank name can be copied too.

**Decisions**
- A misspelled or empty detail stops the server with a clear message, so guests are never shown a made-up account by mistake.
- The draft warning stays up until every made-up detail has been replaced, even if `draft` is set to false.
- Buttons that copy a link (member link, guest link) stay, because the link itself isn't shown.

**Fixed:** pressing a copy button twice quickly left it stuck on "Copied".

**Verified:** 22 tests pass (3 new). In the browser on a separate test copy: copying the amount, reference and account number, a double press, phone and desktop size, light and dark, the host's guest link button. The private payment image was checked with a short script.

**Not verified:** copying on a real phone.

## 2026-12-15: Dark mode

**Asked:** add dark mode.

**Added**
- Every page follows the visitor's device setting: near-black backgrounds, the same red, light text. Both sets of colours are at the top of `public/styles/base.css`.

**Decisions**
- No switch on the site. It follows the device, so there is nothing to learn or save.
- QR codes stay dark on a light background in both modes so they scan at the door. Printed tickets use the light colours.
- The red wall, the character stage and the dancefloor look the same in both modes.

**Verified:** in the browser on a separate test copy, in dark: event page, ticket form with an error, payment, confirmed ticket, host sign in, orders, members dialog, door with a valid and an already used ticket, dancefloor; form and door also at phone size. Light mode rechecked on the event page and orders.

**Not verified:** a real phone, scanning a ticket from a dark screen, printing.

## 2026-12-15: Characters back up front, short checkout, join while ordering

**Asked:** use the characters, but make them professional; let people check out in a few words, with the choice to sign up as a member.

**Changed: characters**
- A line-up of characters stands under the VOTALE sign, lit by the same light and casting shadows on the wall. The one nearest the light dances. Tapping one makes it jump.
- Cleaner look: smoother shapes, small faces, six muted colours, contrasting shoes. The flower body, open-mouth faces, coral and rose are gone.
- The ticket form has a live stage with one character per ticket. Each starts from a ready-made design, so changing it is optional.

**Changed: checkout**
- A guest fills in two things: name, and phone or email. Members with a link or code fill in nothing.
- Shorter wording everywhere. The payment step fills in the payer name, and no longer asks for a transaction number.

**Added: membership at checkout**
- A "Become a member" box, off by default. The membership starts when the host confirms the payment, and the order page then shows the member link.
- The host sees "Wants to join" on those orders, and "Signed up" or "Added by you" on the Members page.

**Decisions**
- People who sign up at checkout get the member price from the next edition. Otherwise anyone could sign up and immediately order again at the lower price. People the host adds still get it right away.
- If the phone or email already belongs to a member, the order page says so but never shows that member's code.
- Character options were replaced, which was safe because there were still no real orders.

**Verified:** 19 tests pass (2 new). In the browser on a separate test copy: joining at checkout through to the confirmed page, ordering as a new member, ordering with only a code (1 member + 5 early bird = $87), wrong code, empty name, six characters on a phone-size screen, tapping a character, the light switch, Members and Orders pages, dancefloor. The event page ran at about 120 frames a second on this Mac.

**Not verified:** a real phone, live camera scanning, how the music sounds, the reduced-motion setting, the form when 3D graphics are unavailable, the confirmed page of someone who signs up twice (only the storage rule is tested).

## 2026-12-15: Event page redesign and memberships

**Asked:** the UI still looks a bit unprofessional; add a membership feature so the admin can remember repeat customers.

**Chosen by the user:** keep the characters but in a smaller role; members get a lower price; the host adds members.

**Changed: design**
- Homepage is now an event page. The top is a red wall where the pointer (or a finger) is a light, and the VOTALE letters cast real shadows. Below: details, prices, how booking works, and a normal ticket form.
- Characters are an optional extra in the ticket form. The 3D dancefloor moved to its own page, `/dancefloor`.
- Order page reads like a receipt, with a summary beside it. Tickets are red and white stubs. Host pages are plain lists.

**Added: memberships**
- Host page "Members": add, edit, remove, private notes, order history, spending, parties attended.
- Anyone with two or more paid orders is suggested. Matching is by phone or email, however it was typed.
- "Member" and "Repeat customer" labels on orders, "Member" at the door and in the downloaded guest list.
- Each member has a code and a link. Opening the link applies the member price.
- Orders now record which edition they were for. Changing `edition` in `config.js` starts sales fresh and keeps members and history.

**Decisions**
- The member price needs the code. A matching phone or email only links the order to the member, because anyone could type someone else's number.
- One member-price ticket per member per event by default, so a shared link can't be used for a whole group. Set with `ticketsEach`.
- A member never pays more than the going price, even if the member price is set too high.
- The code travels after the # in the link, so it stays out of server logs.
- Two people who always use different contacts (a phone once, an email once) can't be matched automatically. Orders made with the member link are matched either way.

**Verified:** 17 tests pass (7 new, including upgrading an older database). In the browser: ordering with and without characters, the full path to door check-in, adding a suggested repeat customer, adding from an order, duplicate and wrong-code errors, member price applied then used up, removing a member, host data refused when signed out. Main pages checked at phone and desktop sizes.

**Not verified:** a real phone (speed, dragging the light), live camera scanning, how the music sounds, the reduced-motion setting.

## 2026-12-15: Professional red restyle

**Asked:** make it more professional looking, with a red theme.

**Changed**
- Three light settings, all red: red room with white letters, near-black room with red letters, pale room with red letters. The old four-colour set is gone.
- One typeface, Archivo, replacing the two playful ones. Squarer buttons, plainer panels, a ruled bar for date, place and price.
- Guests: smaller faces, a red, black, white and neutral palette, and real headwear (beanie, bucket hat, headphones, fedora, cap) instead of joke hats.
- Furniture: the toaster is now a turntable with a spinning record. Plain white fridge, red-coned speaker, simple lamp and plant. Shapes moved to `furniture-parts.js`.
- Plainer wording throughout, and the host and door pages match.
- On phones, the 3D scene on an order page now scrolls away so it doesn't crowd the QR codes.

**Decisions**
- Kept everything interactive. Only the styling was restrained.
- Guest options were renamed and replaced, which was safe because no real orders existed.
- Each guest colour now carries its own face and ticket text colour in `looks.js`.

**Fixed along the way**
- Motion ran in slow motion at low frame rates. It now keeps real time and drops frames instead.
- Guests dropping in at page load knocked the letters off screen. Only thrown guests hit them now.
- With few guests, everyone stood hidden behind the front one.

**Verified:** 10 tests pass. In the browser: ordering, reporting payment, confirming, tickets, door check-in and reused ticket on phone size; home, guest maker, confirmed order and host list on desktop size; tapping the fridge, throwing a guest, all three light settings, the empty-name error.

**Not verified:** frame rate after the restyle (the test window was running throttled), plus everything listed as not verified in the entry below.

## 2026-12-15: Redone as an interactive 3D party

**Asked:** the first draft was rejected ("pretty ass"). Redo everything, theme is my choice, make it interactive, keep it modular.

**Built**
- A live 3D dancefloor. VOTALE floats in foil balloons you can bat around, and anyone can be picked up and thrown.
- Furniture plays the music: speaker, fridge, toaster, plant and lamp each switch one layer on or off.
- Guest maker: body, colour, face, headwear and dance. Each ticket is one guest, so adding a friend adds a ticket.
- Confirmed guests dance on the homepage. Unpaid ones stand and wait.
- Tickets use the guest's colour and portrait, and the door screen shows the same character beside the name.
- A light switch with four room colours that also recolour the page.

**Decisions**
- Three.js for 3D, no bundler. Everything in the scene is built from code, so there are no model or sound files.
- Code split into small files by job. README has a table of what to open for each kind of change.
- Guest looks are five digits stored on the ticket. No guest names are sent to the homepage.
- Order rules carried over from the first draft (tested, and not what was wrong). Storage split into modules, and the window numbers replaced by looks.
- Reduced-motion setting: people stand still and the camera doesn't move. No 3D available: the page still sells tickets.
- First draft's code kept in `old-draft/`.

**Verified:** 10 tests pass. In the browser on phone and desktop sizes: making guests, ordering, reporting payment, confirming, tickets, QR read from an image, reused and invalid tickets, undo, tapping furniture, throwing a guest, all four light settings. 120 frames a second with 50 guests on this Mac. Music measured for level, no clipping.

**Fixed along the way:** faces sank into curved bodies, hazy colours, balloons blending into the background, thrown guests getting stuck, crowd spilling off phone screens.

**Not verified:** how the music sounds to a person; speed and touch dragging on a real phone; live camera scanning; signed-out access to host data (coded to refuse, not tested); the no-3D and reduced-motion versions.

**Next**
- Real event and bank details.
- Try it on a real phone.
- Hosting. Rate limits use the connecting address, so they need adjusting behind a host's proxy.

## 2026-12-15: First draft

**Asked:** a website to sell tickets for a houseparty, with questions first.

**Answers:** Votale v2 is the party's name (second edition). Placeholder event details. Early bird + regular. Bank transfer, confirmed by the host. "Dark red vibes". Anyone with the link can buy. QR scan at the door. A working site on the Mac.

**Built:** guest page, private order page, host dashboard, door scanner, CSV guest list, 8 tests for the order logic.

**Decisions**
- One window on the house per ticket. Confirmed tickets light up, and the quantity picker previews yours.
- Node's built-in HTTP server and SQLite, so there is little to install or maintain. Packages: `qrcode`, `jsqr`, two fonts.
- Unpaid orders hold tickets for 12 hours. Orders with a reported payment don't expire, so a slow host never costs a guest their place.
- An order that crosses the early bird limit is split across both prices. If the price changes mid-order, the guest must accept the new total.
- The address appears only on confirmed orders.
- No emails. Guests keep their order link, and the host can copy it from the dashboard.
- A "draft" strip warns against sending money until `draft` is set to false.

**Verified:** tests pass. In the browser at phone and desktop sizes: ordering, reporting payment, "not found", confirming, tickets, QR read from an image, reused and invalid tickets, undo. Markup in guest names shows as plain text.

**Fixed along the way:** wordmark overflowed on phones; background was too close to black; payment details sat below the house on phones.

**Not verified:** live camera scanning; signed-out access to the host data and CSV addresses (coded to refuse, not tested); order expiry in the browser (covered by tests only).

**Next**
- Real event and bank details.
- Hosting. Rate limits use the connecting address, so they need adjusting behind a host's proxy.
- Maybe email or WhatsApp delivery of the order link.
