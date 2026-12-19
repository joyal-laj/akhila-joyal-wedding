# Akhila & Joyal: wedding invitation website

Live at **https://joyal-laj.github.io/akhila-joyal-wedding/**

Every time you push a change to GitHub, the site rebuilds and updates itself within about two minutes.
You don't need to deploy anything by hand.

---

## 1. Changing names, dates, venue, the WhatsApp number…

Open **`src/config.js`**. Everything you'd ever want to change is in that one file:

| What | Where in `config.js` |
|---|---|
| Names, monogram, tagline | `couple` |
| Date, time, venue, address, Maps link, dress code | `events` |
| Families | `families` |
| WhatsApp number, RSVP deadline, max guests | `rsvp` |
| Google Sheet link (Apps Script URL) | `rsvp.appsScriptUrl` |
| Text used when guests share the invite | `site.shareText` |
| Which photos the memory game uses | `gamePhotos` |

Tips:
- Keep the quotes `"…"` and the commas at the end of lines.
- Times look like `"2027-02-06T11:15:00+05:30"`. The `+05:30` means India time, so leave it as it is.
- `end` is only used for calendar invites (currently 5:00 PM).

## 2. Photos

1. Put your **original** photos (JPG/PNG straight from your phone is fine) in the folder **`assets/photos/`**.
   Name these ones exactly:
   - `hero.jpg`: the big background photo at the top (landscape works best)
   - **Every other photo** (any name) goes into the gallery automatically. Up to 25 is fine.
2. Run:
   ```
   npm run photos
   ```
   This makes small, fast WebP copies in `public/photos/`. Your originals are never uploaded to GitHub.
3. The memory game uses gallery photos 1–8. Change `gamePhotos` in `config.js` to pick others.

## 3. The song

Your background track (“Invitation Wedding” by Leberch, from Pixabay) is at **`public/audio/song.mp3`**. To change it, replace that file and update `music.credit` in `config.js`. Please use a track you have the rights to use: your own recording, a royalty-free track or a licensed one.
The music button only appears once the file is there. The song starts when a guest taps the wax seal (browsers don't allow music to start before a tap).

## 4. Google Sheet backup for RSVPs and wishes (about 10 minutes, once)

This keeps a full guest list even if a guest forgets to press **Send** in WhatsApp.

1. Go to <https://sheets.new> and name the sheet, e.g. "Wedding RSVPs".
2. In the sheet: **Extensions → Apps Script**.
3. Delete what's there and paste everything from **`apps-script/Code.gs`**. Click 💾 **Save**.
4. In the function list at the top choose **`testSetup`** → **▶ Run** → **Review permissions** → choose your Google account → **Advanced → Go to (project) (unsafe)** → **Allow**.
   (Google shows "unsafe" for every personal script. It's your own code.) The "RSVPs" and "Wishes" tabs now appear in your sheet.
5. **Deploy → New deployment** → click ⚙ → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. Paste it into `src/config.js`:
   ```js
   appsScriptUrl: "https://script.google.com/macros/s/AKfy…/exec",
   ```
7. Push the change (section 7).

If you ever edit `Code.gs`, use **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. That keeps the same URL.

Spam protection is built in: a hidden "honeypot" field catches bots, the same person can't submit twice within 30 seconds, and there's an overall cap per minute.

### Guest photos ("Share your memories")
Once the Apps Script URL is in `config.js`, guests can send up to 10 photos at a time. The site shrinks them first, then they're saved to a private Google Drive folder called **"Akhila & Joyal – Guest memories"**, with a row per photo in the **Memories** tab. Until the URL is added, that section says "Coming soon".

## 5. Test an RSVP end to end

1. Open the site on your phone and tap the seal.
2. Fill in the RSVP form with test details and tap **Send RSVP via WhatsApp**.
3. WhatsApp opens with a message to **+91 7012738913**. Tap Send. (Testing from your own number opens a chat with yourself, which is fine.)
4. Check your Google Sheet: a new row should be in **RSVPs** within a few seconds.
5. Delete the test row. Do the same for **Wishes** if you like.

After **30 January 2027** the form closes automatically and guests see "please message us directly".

## 6. Personalised links for each guest

Add `?guest=Name` to the end of the link:

```
https://joyal-laj.github.io/akhila-joyal-wedding/?guest=Rahul
https://joyal-laj.github.io/akhila-joyal-wedding/?guest=Anu%20%26%20Family
```

The envelope then says "For Rahul", the page says "Dear Rahul," and the RSVP name is pre-filled.
For spaces use `%20`, and for `&` use `%26`.

## 7. Publishing your changes

In a terminal inside this folder:

```
git add . && git commit -m "update" && git push
```

Wait about two minutes, then refresh the site. You can watch progress in the **Actions** tab on GitHub.

To preview on your own computer first: `npm install` (once), then `npm run dev` and open the link it prints.

## After the wedding
From **7 February 2027** the site switches to a thank-you page by itself: the RSVP form becomes a thank-you note, the countdown and calendar buttons disappear, and guests are invited to share their photos. Change the wording or the date under `afterWedding` in `config.js`. To preview it any time, add `?preview=after` to the link.

## Good to know
- The site tells search engines not to list it, so only people you send the link to can find it.
- Guests choose whether their RSVP or wish goes to Joyal or Akhila on WhatsApp, and can also send it to the other. Every reply still lands in the Google Sheet, with a "Sent to" column, so share the Sheet with each other to both see the full list. Names and numbers: `rsvp.contacts` in `config.js`.
- Guests who don't use WhatsApp see "Call us" links (`rsvp.callNumbers` in `config.js`).

- Your WhatsApp number is visible to anyone who views the website's code. That's unavoidable with click-to-chat.
- No guest data is stored in this repository. RSVPs go only to WhatsApp and your private Google Sheet.
- WhatsApp's link preview uses `public/og-image.jpg`. WhatsApp caches previews, so changes can take a while to show.
