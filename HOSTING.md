# Putting Votale online

GitHub Pages can't run this site: it needs a running server and a database. Two ways that work:

- **Tunnel from your Mac:** free, for trying the site on a phone. It's only up while your Mac is awake.
- **Railway:** for real sales. $5 a month when this was written (December 2026); check https://railway.com/pricing.

## Try it on your phone: tunnel

1. Start the site on your Mac with `npm start`.
2. Install the tunnel tool once: `brew install cloudflared`
3. Open the tunnel: `cloudflared tunnel --url http://localhost:8180`
4. Open the `trycloudflare.com` address it prints on your phone. Anyone with that address can reach your site, so stop the tunnel (Ctrl+C) when you're done.

Cloudflare offers these quick addresses for testing only. Every order made this way goes into the database on your Mac.

## Sell tickets: Railway

### 1. Fill in the party details

- Set the real date, prices and capacity in `config.js`, and set `draft: false`.
- Put your address, contact and bank details in `private/details.js`. An optional payment QR image goes in the same folder.
- Commit and push `config.js`. Railway builds the site from GitHub.

### 2. Create the project

1. Sign in at https://railway.com with GitHub and choose the Hobby plan.
2. Make a new project from the GitHub repository `Votale-V2`.

The first deploy fails on purpose until the next two steps are done. Its log says what's missing.

### 3. Add the variables

In the service's Variables tab:

| Name | Value |
| --- | --- |
| `HOST_PASSCODE` | A new passcode, at least 12 characters. You sign in with it at `/host`. |
| `VOTALE_DETAILS` | Run `npm run -s details \| pbcopy` in this folder, then paste. It contains your bank details, so paste it nowhere else. |
| `CLIENT_IP_HEADER` | `X-Real-IP` |

### 4. Add the disk

Add a volume to the service with the mount path `/data`. Orders, members and screenshots are kept there. In the service's Backups tab, turn on daily backups.

### 5. Get the address

Deploy the changes, then in Settings, under Networking, generate a domain.

### 6. Check before you share it

- The draft warning is gone, and the bank details on a test order are right.
- On a real phone: order, attach a screenshot, confirm it at `/host`, then scan the ticket at `/host/door`.
- If guests are in mainland China, open the address there without a VPN.
- Cancel your test order on the Orders page.

## After it's online

- Pushing to `main` on GitHub updates the site. It's down for a moment each time, so avoid it on the night.
- After editing `private/details.js`, paste `VOTALE_DETAILS` again and redeploy.
- The online site has its own orders and members. Nothing moves over from your Mac.
- Keep it at one copy (replica). The database is a single file.
- One internet address can place 20 orders an hour. Guests on the same Wi-Fi share that.
- After the party, download the guest list if you want it, then delete the volume and its backups. They hold guests' contacts and payment screenshots.

## Another host

Any host that builds a Dockerfile and has a permanent disk will do. Mount the disk at `/data`, set the same variables, and use one copy. Set `CLIENT_IP_HEADER` to the header that host fills in with the visitor's address. Pick one the host always overwrites, because visitors can fake the others. If you put Cloudflare in front of the site, that's `CF-Connecting-IP`.
