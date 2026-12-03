const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../docs/menu.js');
const S = require('../src/Sample.js');

const root = path.join(__dirname, '..');
const csv = (rows) => rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\n');

test('reads CSV the way Google Sheets writes it (quotes, commas, line breaks, blank rows)', () => {
  const rows = M.parseCsv('"Section","Item","Description","Price"\r\n"Lunch","Chowder","Clams, potatoes, ""our"" bread\nwith butter","12.95"\r\n,,,\r\n"Coffee","Latte","","5"');
  assert.deepEqual(rows, [['Section', 'Item', 'Description', 'Price'], ['Lunch', 'Chowder', 'Clams, potatoes, "our" bread\nwith butter', '12.95'], ['Coffee', 'Latte', '', '5']]);
});

test('menu keeps the sheet order, hides sold-out items and tidies prices', () => {
  const menu = M.buildMenu(M.objects(M.parseCsv(csv(S.SAMPLE_MENU))));
  assert.deepEqual(menu.map((s) => s.section), ['Coffee', 'Breakfast', 'Lunch']);
  assert.ok(!menu.flatMap((s) => s.items).some((i) => i.name === 'Blackberry pie'), 'Available = no is hidden');
  const prices = Object.fromEntries(menu.flatMap((s) => s.items).map((i) => [i.name, i.price]));
  assert.equal(prices['Drip coffee'], '$3.25');
  assert.equal(prices['Soup of the day'], 'Market price');
  assert.equal(M.formatPrice('12'), '$12');
  assert.equal(M.formatPrice('$4.5'), '$4.50');
  assert.equal(M.formatPrice('$12 / $18'), '$12 / $18');
  assert.deepEqual(menu[0].items[0].tags, ['vegan']);
});

test('times in the ways people type them', () => {
  const t = (s) => M.toMinutes(s);
  assert.equal(t('7 am'), 420); assert.equal(t('7:30am'), 450); assert.equal(t('07:30'), 450);
  assert.equal(t('19:00'), 1140); assert.equal(t('7pm'), 1140); assert.equal(t('12 pm'), 720);
  assert.equal(t('12 am'), 0); assert.equal(t('noon'), 720); assert.equal(t('midnight'), 1440);
  assert.equal(t('7 p.m.'), 1140); assert.equal(t('lunch'), null); assert.equal(t(''), null);
  assert.equal(M.fmtMinutes(1140), '7 pm'); assert.equal(M.fmtMinutes(450), '7:30 am'); assert.equal(M.fmtMinutes(1500), '1 am');
});

const hours = () => M.buildHours(M.objects(S.SAMPLE_HOURS), M.objects(S.SAMPLE_SPECIAL));

test('weekly hours: closed days, two shifts a day, and a plain week list', () => {
  const h = hours();
  assert.deepEqual(h.problems, []);
  assert.deepEqual(h.week.Monday, []);
  assert.deepEqual(h.week.Friday, [{ open: 420, close: 900 }, { open: 1020, close: 1260 }]);
  assert.deepEqual(M.weekLines(h)[4], ['Friday', '7 am–3 pm, 5 pm–9 pm']);
  assert.deepEqual(M.weekLines(h)[0], ['Monday', 'Closed']);
});

test('open now / closed now, including lunch gaps, special days and the next opening', () => {
  const h = hours();
  const at = (date, weekday, hhmm) => M.status(h, { date, weekday, minutes: M.toMinutes(hhmm) });
  assert.equal(at('2026-12-04', 'Friday', '10:00').label, 'Open now · until 3 pm');
  assert.equal(at('2026-12-04', 'Friday', '16:00').label, 'Closed now · opens at 5 pm');
  assert.equal(at('2026-12-04', 'Friday', '22:00').label, 'Closed now · opens tomorrow at 8 am');
  assert.equal(at('2026-12-06', 'Sunday', '15:00').label, 'Closed now · opens Tuesday at 7 am', 'Monday is closed');
  const eve = at('2026-12-24', 'Thursday', '11:00');
  assert.equal(eve.label, 'Open now · until 12 pm');
  assert.equal(eve.note, 'Christmas Eve: closing early');
  const xmas = at('2026-12-25', 'Friday', '10:00');
  assert.equal(xmas.open, false);
  assert.equal(xmas.todayText, 'Closed');
  assert.equal(xmas.note, 'Merry Christmas!');
});

test('a bar that closes after midnight is still open at 1 am', () => {
  const h = M.buildHours(M.objects([['Day', 'Opens', 'Closes'], ['Fri', '4 pm', '2 am'], ['Sat', '4 pm', '2 am']]), []);
  const st = M.status(h, { date: '2026-12-05', weekday: 'Saturday', minutes: 60 });
  assert.equal(st.label, 'Open now · until 2 am');
  assert.equal(M.weekLines(h)[4][1], '4 pm–2 am');
});

test('mistakes in the sheet are reported in plain words', () => {
  const h = M.buildHours(M.objects([['Day', 'Opens', 'Closes'], ['Funday', '7am', '3pm'], ['Tue', 'early', 'late']]), M.objects([['Date', 'Opens', 'Closes'], ['tomorrow', 'Closed', '']]));
  assert.equal(h.problems.length, 3);
  assert.match(h.problems.join(' '), /Unknown day "Funday".*Tuesday.*"early".*"tomorrow"/);
});

test('local time in the business time zone', () => {
  const now = M.localNow(new Date('2026-12-04T02:30:00Z'), 'America/Los_Angeles');
  assert.deepEqual(now, { date: '2026-12-03', weekday: 'Thursday', minutes: 18 * 60 + 30 });
});

test('search engine data has the hours, holidays, phone and order link', () => {
  const info = M.buildInfo(S.SAMPLE_INFO.concat([['Order link', 'https://order.example.com']]));
  const ld = M.jsonLd(info, hours(), 'https://example.com/');
  assert.equal(ld['@type'], 'CafeOrCoffeeShop');
  assert.equal(ld.telephone, '(707) 555-0142');
  assert.equal(ld.hasMenu, 'https://example.com/#menu');
  assert.equal(ld.potentialAction.target, 'https://order.example.com');
  const fri = ld.openingHoursSpecification.filter((s) => s.dayOfWeek === 'https://schema.org/Friday');
  assert.deepEqual(fri.map((s) => [s.opens, s.closes]), [['07:00', '15:00'], ['17:00', '21:00']]);
  const xmas = ld.openingHoursSpecification.find((s) => s.validFrom === '2026-12-25');
  assert.deepEqual([xmas.opens, xmas.closes], ['00:00', '00:00']);
});

test('the sheet link the site reads from', () => {
  assert.equal(M.csvUrl('abc123', 'Special hours'), 'https://docs.google.com/spreadsheets/d/abc123/gviz/tq?tqx=out:csv&headers=1&sheet=Special%20hours');
});

test('the page has every element the script fills in, and the sheet script uses the same code', () => {
  const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'docs', 'menu.js'), 'utf8');
  for (const id of [...js.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1])) assert.match(html, new RegExp('id="' + id + '"'), 'index.html has #' + id);
  assert.equal(fs.readFileSync(path.join(root, 'src', 'MenuCore.js'), 'utf8'), js, 'run: cp docs/menu.js src/MenuCore.js');
  assert.match(fs.readFileSync(path.join(root, 'docs', 'config.js'), 'utf8'), /sheetId: 'PASTE-YOUR-SHEET-ID-HERE'/);
});

test('the live demo page is up to date with the real page', () => {
  const { demoHtml } = require('../tools/make_demo.js');
  assert.equal(fs.readFileSync(path.join(root, 'docs', 'demo.html'), 'utf8'), demoHtml(), 'run npm run demo');
  assert.match(demoHtml(), /made-up café/);
});
