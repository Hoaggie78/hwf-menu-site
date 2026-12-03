# Menu Site

**A fast, phone-friendly one-page website for your restaurant, with the menu and hours kept in a Google Sheet you already know how to edit.**

Change a price or your holiday hours in the sheet, and the website shows it right away. No web skills, no monthly fee, no PDF menus.

*Made by [Hoagie Work Force](https://hoagieworkforce.com), hands-on AI and automation help for small businesses in Humboldt County, California. The café in the pictures is made up.*

**[See the live demo →](https://hoaggie78.github.io/hwf-menu-site/demo.html)** (a made-up café)

| On a computer | On a phone |
|---|---|
| ![The sample café's site on a computer](images/desktop.jpg) | ![The sample café's hours on a phone](images/phone.jpg) |

---

## Contents

1. [The problem this fixes](#1-the-problem-this-fixes)
2. [What it does (and doesn't do)](#2-what-it-does-and-doesnt-do)
3. [Before you start](#3-before-you-start)
4. [Set it up, step by step](#4-set-it-up-step-by-step)
5. [Changing your menu and hours](#5-changing-your-menu-and-hours)
6. [If something goes wrong](#6-if-something-goes-wrong)
7. [Questions people ask](#7-questions-people-ask)
8. [Safety and privacy](#8-safety-and-privacy)
9. [Ask Claude or ChatGPT for help](#9-ask-claude-or-chatgpt-for-help)
10. [Want it done for you?](#10-want-it-done-for-you)
11. [For builders](#11-for-builders)

---

## 1. The problem this fixes

- **Diners check before they come.** In a Toast survey, 32% of diners "always" and 51% "sometimes" check a restaurant's website before visiting. ([Toast](https://pos.toasttab.com/blog/on-the-line/restaurant-reviews-and-ratings-data))
- **Bad sites send them elsewhere.** About a third of diners have been put off visiting because the site was hard to use, the menu was hard to read, or the site looked out of date. ([PR Newswire, MGH survey](https://prnewswire.com/news-releases/survey-nearly-70-of-us-diners-say-a-restaurants-website-has-discouraged-them-from-visiting-300909229.html))
- **Wrong hours cost money.** A Thai restaurant owner learned from a customer that Apple Maps listed him as "permanently closed", and estimated the error cost about $8,000. ([Inc.](https://www.inc.com/jennifer-conrad/apple-maps-mistakes-can-cause-headaches-for-small-business-owners.html))
- **Seasonal and holiday hours never get updated.** In a tourism county like Humboldt, hours change all year, and a stale website is worse than none.

The usual "fixes" are a PDF menu nobody can read on a phone, or a website builder that costs every month and needs a login nobody remembers.

**Menu Site keeps the menu and hours in a Google Sheet. Edit the sheet, and the website is up to date.**

---

## 2. What it does (and doesn't do)

**It does:**

- Show a clean one-page site: name, tagline, **Open now / Closed now** (with when you open next), today's hours, **Call**, **Order online** and **Directions** buttons, the full menu by section, the week's hours and your address.
- Hide anything you mark **Available = no** (sold out, 86'd, seasonal).
- Handle a lunch break (two rows for one day), closing after midnight, and **special hours** for holidays with a note ("Closing early for Christmas Eve").
- Give Google and Apple Maps your hours in a format they can read (schema.org).
- Load fast on phones, print cleanly, and work with screen readers.
- Check your sheet for mistakes (**Menu Site → Check my sheet for mistakes**).
- Cost nothing. Netlify's free plan hosts it, and Google Sheets is free.

**It doesn't:**

- Take orders or reservations itself. It links to the ones you already use (Toast, Square Online, ChowNow, OpenTable…).
- Change your Google or Apple Maps listing. Update those yourself (or [have it done](#10-want-it-done-for-you)) so they match.
- Have photos built in. You can add them later, or ask for the done-for-you version.

---

## 3. Before you start

- [ ] **A Google account.**
- [ ] **A computer** (Mac or Windows). You can edit the menu from the Google Sheets phone app afterwards.
- [ ] **Your menu** as text, a PDF or a photo. [Section 9](#9-ask-claude-or-chatgpt-for-help) shows how Claude or ChatGPT can type it into the sheet for you.
- [ ] **About 20 minutes.**

No coding. Every step says exactly what to click.

---

## 4. Set it up, step by step

### Part A: the Google Sheet

1. Go to **[sheets.new](https://sheets.new)** and name the sheet **Menu Site**.
2. Click **Extensions → Apps Script**. Click inside the code, press **Ctrl+A** (**⌘+A** on a Mac) and delete it.
3. Open **[MenuSite.gs](dist/MenuSite.gs)**, click **Copy raw file** (two squares, top right), paste it into the editor, and click **Save** (the disk icon).
4. Close that tab and **reload the sheet**. A **Menu Site** menu appears next to **Help**.
5. Click **Menu Site → Set up (first time)**. Google asks for permission:
   1. **Authorisation required** → click **OK** and pick your Google account.
   2. **"Google hasn't verified this app"** → click **Advanced**, then **Go to … (unsafe)**. It's the script you just pasted; see [section 8](#8-safety-and-privacy).
   3. Tick **Select all**, click **Continue**, then **Menu Site → Set up (first time)** again.
6. You now have four tabs filled with a made-up café. Replace it with yours:

   | Tab | What goes in it |
   |---|---|
   | **Info** | Name, Tagline, Phone, Address, Map link, Order link, Instagram, Facebook, Type (Restaurant, CafeOrCoffeeShop, BarOrPub, Bakery, FoodEstablishment), Cuisine |
   | **Menu** | Section, Item, Description, Price (12.95 or "Market price"), Tags (vegan, spicy…), Available (yes/no) |
   | **Hours** | Day, Opens, Closes, like `Tuesday`, `7 am`, `3 pm`. Two rows for a lunch break. `Closed` in Opens for closed days. |
   | **Special hours** | Date, Opens, Closes, Note, like `2026-12-25`, `Closed`, , `Merry Christmas!` |

7. Click **Share** (top right) → under **General access** pick **Anyone with the link** → **Viewer** → **Done**. The website needs this to read your menu.
8. Click **Menu Site → Check my sheet for mistakes**, and fix anything it lists.
9. Click **Menu Site → Get my site code** and copy the two lines it shows.

### Part B: the website (free, on Netlify)

1. On this page, click the green **Code** button → **Download ZIP**, then open (unzip) the file.
2. Inside, open the **docs** folder, then open **config.js**:
   - **Mac:** right-click → **Open With → TextEdit**, then **Format → Make Plain Text**.
   - **Windows:** right-click → **Open with → Notepad**.
3. Replace the `sheetId:` and `timeZone:` lines with the two lines you copied, and **save**.
4. Go to **[app.netlify.com/drop](https://app.netlify.com/drop)** and **sign up for free** (so the site stays up).
5. **Drag the whole `docs` folder** onto the page. After a few seconds Netlify shows your site's link, like `https://lovely-name-123.netlify.app`. Open it: that's your site.
6. *Optional:* in Netlify, **Site configuration → Change site name** for a nicer link, or **Domain management → Add a domain** to use your own (like `driftwoodcafe.com`).
7. Put the link on your Google Business Profile, Instagram bio and Facebook page.

---

## 5. Changing your menu and hours

**Just edit the sheet.** Change a price, mark an item **Available = no**, add a holiday to **Special hours**. Refresh the website and it's there, usually within a minute.

You never need to touch the website files again. The only exception is changing colors: edit the four colors at the top of **docs/style.css**, then drag the folder onto Netlify again (**Deploys → drag and drop**).

---

## 6. If something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| Site says **"Setup needed: put your Sheet ID in config.js"** | config.js still has the placeholder. | Redo [Part B steps 2–3](#part-b-the-website-free-on-netlify), save as plain text, then drag the folder to Netlify again. |
| Site says **"The menu couldn't load right now"** | The sheet isn't shared, or a tab was renamed. | Share → **Anyone with the link → Viewer**. Keep the tab names **Info, Menu, Hours, Special hours**. |
| An item is missing | **Available** says no, or **Item** is empty. | Fix that row. |
| "Open now" is wrong | A time on the Hours tab, or the time zone. | **Menu Site → Check my sheet for mistakes**; check `timeZone` in config.js. |
| A price looks odd | Typed oddly. | Use a number (12.95) or words ("Market price"). |
| Changes don't show | The browser cached the page. | Refresh. Wait a minute. |
| No **Menu Site** menu in the sheet | The script isn't saved, or the sheet wasn't reloaded. | Reload; check Extensions → Apps Script shows the code. |
| "Google hasn't verified this app" | Normal for your own script. | **Advanced → Go to … (unsafe)**, tick **Select all**, **Continue**. |

Still stuck? Email **contact@hoagieworkforce.com** or call or text **(707) 502-2302**.

---

## 7. Questions people ask

**Does it cost anything?** No. Netlify's free plan and Google Sheets are enough for a restaurant site.

**Can I use my own domain?** Yes: Netlify → Domain management → Add a domain, then follow its steps at your domain company.

**Will Google find it?** Yes. The page includes your hours in schema.org format, which Google and Apple read. Link it from your Google Business Profile, and keep the profile's hours the same as the sheet's.

**Can staff edit the menu?** Yes. Share the sheet with them as **Editor**. Everyone else only needs **Viewer**, which "Anyone with the link" already gives.

**Can I add photos?** Not in this free version. Ask for the done-for-you version.

**Two locations?** Make a copy of the sheet and a second Netlify site.

**We close for the winter.** Add each closed date to **Special hours**, or change the tagline to "Closed for the season, back April 1".

---

## 8. Safety and privacy

- **Anyone with the link can read the sheet.** That's how the website reads it. Only put public things in it: menu, prices, hours, address, phone. No staff numbers, costs or recipes.
- **The script only works on this sheet.** It makes the tabs, checks them and shows your site code. You can read every line in [`dist/MenuSite.gs`](dist/MenuSite.gs).
- **Why Google says "unverified":** Google only verifies apps published for the public. A script you paste into your own sheet never is.
- **The website has no logins, no forms and no cookies.** It collects nothing from visitors.

---

## 9. Ask Claude or ChatGPT for help

Add the free **Menu Site helper** to Claude or ChatGPT. Send it a **PDF or a photo of your menu** and it types it up as rows you paste straight into the Menu tab. It also writes short descriptions, turns "open 7 to 3, closed Mondays" into Hours rows, and walks you through setup. Two-minute instructions: **[ai/README.md](ai/README.md)**.

---

## 10. Want it done for you?

**Hoagie Work Force** builds it with you: your own domain, your photos and colors, Google, Apple, Yelp and Bing listings claimed and matched to your hours, online ordering linked, and a one-page "how to change the menu" guide.

It's an **HWF-104 "Simple website or landing page"** job: a fixed price agreed in writing first, with 30 days of free fixes.

**[Book a free session](https://hoagieworkforce.com/#contact)** · call or text **(707) 502-2302** · **contact@hoagieworkforce.com**

---

## 11. For builders

| Path | What it is |
|---|---|
| `docs/` | The website: plain HTML, CSS and one script, no build step. Deploy the folder anywhere static (Netlify, GitHub Pages from `/docs`, Cloudflare Pages). |
| `docs/menu.js` | Reads the four tabs through Google's CSV link (`/gviz/tq?tqx=out:csv&headers=1&sheet=…`), parses them, works out Open now / Closed now in the business time zone, draws the page, and writes schema.org JSON-LD. The pure functions are exported for Node tests. |
| `src/` | The Google Sheet script: Set up, Check my sheet for mistakes, Get my site code. `src/MenuCore.js` is a copy of `docs/menu.js` (a test keeps them identical). |
| `dist/MenuSite.gs` | The one file to paste (`npm run bundle`). |
| `ai/` | The Claude skill and ChatGPT GPT (`npm run build-ai`). |

```sh
npm test   # CSV parsing, menu, hours (lunch breaks, after midnight, holidays), Open now, JSON-LD, page ids, paste file, AI helper
```

GitHub Pages instead of Netlify: fork or "Use this template", edit `docs/config.js`, then Settings → Pages → Branch `main`, folder `/docs`.

Issues and pull requests are welcome.

## License

[MIT](LICENSE): free for anyone to use, change and share, including in a business.
