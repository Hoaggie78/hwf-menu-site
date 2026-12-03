/**
 * @OnlyCurrentDoc
 * Menu Site 0.1.0: a free Hoagie Work Force tool. https://github.com/Hoaggie78/hwf-menu-site
 * Paste this whole file into Extensions > Apps Script (replacing what is there), save, then reload the sheet.
 * Generated from src/ by tools/bundle.js. Edit src/, not this file.
 */
// ===== MenuCore.js =====
/**
 * Menu Site: reads the menu, hours and business info from your Google Sheet and draws the page.
 * The pure parts (CSV, hours, "open now", search-engine data) are in MenuCore and unit-tested in Node.
 * You don't need to edit this file. Your settings are in config.js.
 */
(function (root) {
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /** CSV text → rows (handles quotes, commas and line breaks inside quotes). */
  function parseCsv(text) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  /** Rows with a header → objects keyed by lowercased header. */
  function objects(rows) {
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = String(r[i] === undefined ? '' : r[i]).trim(); });
      return o;
    });
  }

  function no(v) { return /^(n|no|false|0|sold out|86)$/i.test(String(v || '').trim()); }

  /** Menu rows → [{section, items: [{name, description, price, tags}]}], keeping the sheet's order. */
  function buildMenu(menuObjects) {
    var sections = [];
    var bySection = {};
    menuObjects.forEach(function (m) {
      if (!m.item || no(m.available)) return;
      var sec = m.section || 'Menu';
      if (!bySection[sec]) { bySection[sec] = { section: sec, items: [] }; sections.push(bySection[sec]); }
      bySection[sec].items.push({
        name: m.item, description: m.description || '', price: formatPrice(m.price),
        tags: (m.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
      });
    });
    return sections;
  }

  function formatPrice(p) {
    var s = String(p || '').trim();
    if (!s) return '';
    if (/^\$?\d+(\.\d+)?$/.test(s)) {
      var n = parseFloat(s.replace('$', ''));
      return '$' + (n % 1 === 0 ? n.toFixed(0) : n.toFixed(2));
    }
    return s; // "Market price", "$12 / $18", etc.
  }

  /** "7:30 am", "07:30", "19:00", "7pm", "noon" → minutes after midnight, or null. */
  function toMinutes(t) {
    var s = String(t || '').trim().toLowerCase().replace(/\./g, '');
    if (!s) return null;
    if (s === 'noon') return 720;
    if (s === 'midnight') return 1440;
    var m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
    if (!m) return null;
    var h = Number(m[1]), min = Number(m[2] || 0);
    var ap = m[3];
    if (ap) { if (h === 12) h = 0; if (ap[0] === 'p') h += 12; }
    if (h > 24 || min > 59) return null;
    return h * 60 + min;
  }

  function fmtMinutes(x) {
    if (x >= 1440) x -= 1440;
    var h = Math.floor(x / 60), m = x % 60;
    var ap = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ':' + ('0' + m).slice(-2) : '') + ' ' + ap;
  }

  /**
   * Weekly hours rows {day, opens, closes} and special rows {date, opens, closes, note}
   * → {week: {Sunday: [{open, close}], ...}, specials: {YYYY-MM-DD: {closed, ranges, note}}, problems: [...]}
   * A day can have several rows (lunch and dinner). "Closed" in opens means closed. Closing after midnight works.
   */
  function buildHours(hourObjects, specialObjects) {
    var week = {};
    var problems = [];
    DAYS.forEach(function (d) { week[d] = []; });
    (hourObjects || []).forEach(function (h) {
      var day = DAYS.filter(function (d) { return d.toLowerCase().indexOf(String(h.day || '').trim().toLowerCase().slice(0, 3)) === 0 && String(h.day || '').trim(); })[0];
      if (!day) { if (h.day) problems.push('Unknown day "' + h.day + '" on the Hours tab.'); return; }
      if (/closed/i.test(h.opens)) return;
      var o = toMinutes(h.opens), c = toMinutes(h.closes);
      if (o === null || c === null) { problems.push('Couldn\'t read the hours for ' + day + ' ("' + h.opens + '" to "' + h.closes + '").'); return; }
      if (c <= o) c += 1440; // closes after midnight
      week[day].push({ open: o, close: c });
    });
    var specials = {};
    (specialObjects || []).forEach(function (s) {
      var d = normDate(s.date);
      if (!d) { if (s.date) problems.push('Couldn\'t read the date "' + s.date + '" on the Special hours tab.'); return; }
      if (!s.opens || /closed/i.test(s.opens)) { specials[d] = { closed: true, ranges: [], note: s.note || '' }; return; }
      var o = toMinutes(s.opens), c = toMinutes(s.closes);
      if (o === null || c === null) { problems.push('Couldn\'t read the special hours for ' + d + '.'); return; }
      if (c <= o) c += 1440;
      if (!specials[d] || specials[d].closed) specials[d] = { closed: false, ranges: [], note: s.note || '' };
      specials[d].ranges.push({ open: o, close: c });
    });
    return { week: week, specials: specials, problems: problems };
  }

  function normDate(v) {
    var s = String(v || '').trim();
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
    return '';
  }

  /** {date: 'YYYY-MM-DD', weekday: 'Monday', minutes} for "now" in the business's time zone. */
  function localNow(date, timeZone) {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'long', hourCycle: 'h23' }).formatToParts(date);
    var g = {};
    parts.forEach(function (p) { g[p.type] = p.value; });
    return { date: g.year + '-' + g.month + '-' + g.day, weekday: g.weekday, minutes: Number(g.hour) * 60 + Number(g.minute) };
  }

  function addDays(d, n) {
    var p = d.split('-').map(Number);
    var x = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return x.getUTCFullYear() + '-' + ('0' + (x.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + x.getUTCDate()).slice(-2);
  }

  function weekdayOf(d) {
    var p = d.split('-').map(Number);
    return DAYS[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
  }

  function rangesFor(hours, d) {
    var sp = hours.specials[d];
    if (sp) return { ranges: sp.closed ? [] : sp.ranges, note: sp.note, special: true };
    return { ranges: hours.week[weekdayOf(d)] || [], note: '', special: false };
  }

  /**
   * Is it open right now? Looks at today and at yesterday's late hours (past midnight).
   * Returns {open, label, todayText, note}.
   */
  function status(hours, now) {
    var today = rangesFor(hours, now.date);
    var yesterday = rangesFor(hours, addDays(now.date, -1));
    var openRange = null;
    yesterday.ranges.forEach(function (r) { if (r.close > 1440 && now.minutes < r.close - 1440) openRange = { close: r.close - 1440 }; });
    today.ranges.forEach(function (r) { if (now.minutes >= r.open && now.minutes < r.close) openRange = r; });
    var todayText = today.ranges.length ? today.ranges.map(function (r) { return fmtMinutes(r.open) + '–' + fmtMinutes(r.close); }).join(', ') : 'Closed';
    if (openRange) return { open: true, label: 'Open now · until ' + fmtMinutes(openRange.close), todayText: todayText, note: today.note };
    var later = today.ranges.filter(function (r) { return r.open > now.minutes; })[0];
    if (later) return { open: false, label: 'Closed now · opens at ' + fmtMinutes(later.open), todayText: todayText, note: today.note };
    for (var i = 1; i <= 7; i++) {
      var d = addDays(now.date, i);
      var next = rangesFor(hours, d).ranges[0];
      if (next) return { open: false, label: 'Closed now · opens ' + (i === 1 ? 'tomorrow' : weekdayOf(d)) + ' at ' + fmtMinutes(next.open), todayText: todayText, note: today.note };
    }
    return { open: false, label: 'Closed', todayText: todayText, note: today.note };
  }

  /** The week as text lines: [["Monday", "7 am–3 pm"], ...] starting Monday. */
  function weekLines(hours) {
    return DAYS.slice(1).concat(DAYS[0]).map(function (d) {
      var r = hours.week[d];
      return [d, r.length ? r.map(function (x) { return fmtMinutes(x.open) + '–' + fmtMinutes(x.close); }).join(', ') : 'Closed'];
    });
  }

  /** schema.org data so Google and Apple Maps can read your hours, address and menu link. */
  function jsonLd(info, hours, pageUrl) {
    var spec = [];
    DAYS.forEach(function (d) {
      hours.week[d].forEach(function (r) {
        spec.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: 'https://schema.org/' + d, opens: hhmm(r.open), closes: hhmm(r.close) });
      });
    });
    Object.keys(hours.specials).sort().forEach(function (d) {
      var s = hours.specials[d];
      if (s.closed) spec.push({ '@type': 'OpeningHoursSpecification', validFrom: d, validThrough: d, opens: '00:00', closes: '00:00' });
      else s.ranges.forEach(function (r) { spec.push({ '@type': 'OpeningHoursSpecification', validFrom: d, validThrough: d, opens: hhmm(r.open), closes: hhmm(r.close) }); });
    });
    var data = { '@context': 'https://schema.org', '@type': info.type || 'Restaurant', name: info.name, openingHoursSpecification: spec };
    if (info.phone) data.telephone = info.phone;
    if (info.address) data.address = info.address;
    if (pageUrl) { data.url = pageUrl; data.hasMenu = pageUrl.replace(/#.*$/, '') + '#menu'; }
    if (info['order link']) data.potentialAction = { '@type': 'OrderAction', target: info['order link'] };
    if (info.cuisine) data.servesCuisine = info.cuisine;
    return data;
  }

  function hhmm(x) {
    if (x >= 1440) x -= 1440;
    return ('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + (x % 60)).slice(-2);
  }

  /** Info tab rows [Field, Value] → {lowercased field: value}. */
  function buildInfo(rows) {
    var info = {};
    rows.forEach(function (r) { if (r[0]) info[String(r[0]).trim().toLowerCase()] = String(r[1] === undefined ? '' : r[1]).trim(); });
    return info;
  }

  function csvUrl(sheetId, tab) {
    return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(sheetId) + '/gviz/tq?tqx=out:csv&headers=1&sheet=' + encodeURIComponent(tab);
  }

  var MenuCore = {
    parseCsv: parseCsv, objects: objects, buildMenu: buildMenu, formatPrice: formatPrice, toMinutes: toMinutes,
    fmtMinutes: fmtMinutes, buildHours: buildHours, localNow: localNow, status: status, weekLines: weekLines,
    jsonLd: jsonLd, buildInfo: buildInfo, csvUrl: csvUrl,
  };
  if (typeof module !== 'undefined') { module.exports = MenuCore; return; }
  root.MenuCore = MenuCore;
  if (typeof document === 'undefined') return; // inside the Google Sheet's script: only the helpers are needed

  // ---------- In the browser: load the sheet and draw the page ----------
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== undefined && attrs[k] !== '') e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  function get(tab) {
    return fetch(csvUrl(root.SITE.sheetId, tab), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(tab + ': HTTP ' + r.status);
      return r.text();
    }).then(parseCsv);
  }

  function draw(infoRows, menuRows, hourRows, specialRows) {
    var info = buildInfo(infoRows);
    var hours = buildHours(objects(hourRows), objects(specialRows));
    var now = localNow(new Date(), root.SITE.timeZone || 'America/Los_Angeles');
    var st = status(hours, now);
    document.title = info.name ? info.name + (info.tagline ? ' · ' + info.tagline : '') : document.title;
    document.getElementById('name').textContent = info.name || '';
    document.getElementById('tagline').textContent = info.tagline || '';
    var badge = document.getElementById('status');
    badge.textContent = st.label;
    badge.className = 'status ' + (st.open ? 'open' : 'closed');
    document.getElementById('today').textContent = 'Today: ' + st.todayText + (st.note ? ' · ' + st.note : '');
    var actions = document.getElementById('actions');
    actions.innerHTML = '';
    if (info.phone) actions.appendChild(el('a', { class: 'btn', href: 'tel:' + info.phone.replace(/[^0-9+]/g, '') }, ['Call ' + info.phone]));
    if (info['order link']) actions.appendChild(el('a', { class: 'btn primary', href: info['order link'] }, ['Order online']));
    if (info['map link'] || info.address) actions.appendChild(el('a', { class: 'btn', href: info['map link'] || 'https://maps.google.com/?q=' + encodeURIComponent(info.address) }, ['Directions']));
    var menu = document.getElementById('menu-list');
    menu.innerHTML = '';
    buildMenu(objects(menuRows)).forEach(function (sec) {
      var items = sec.items.map(function (it) {
        return el('li', {}, [
          el('div', { class: 'row' }, [el('span', { class: 'item' }, [it.name]), el('span', { class: 'price' }, [it.price])]),
          it.description ? el('p', { class: 'desc' }, [it.description]) : el('span'),
          it.tags.length ? el('p', { class: 'tags' }, [it.tags.join(' · ')]) : el('span'),
        ]);
      });
      menu.appendChild(el('section', {}, [el('h3', {}, [sec.section]), el('ul', {}, items)]));
    });
    var tbody = document.getElementById('hours-list');
    tbody.innerHTML = '';
    weekLines(hours).forEach(function (l) {
      tbody.appendChild(el('tr', l[0] === now.weekday ? { class: 'today' } : {}, [el('th', {}, [l[0]]), el('td', {}, [l[1]])]));
    });
    document.getElementById('address').textContent = info.address || '';
    var social = document.getElementById('social');
    social.innerHTML = '';
    ['instagram', 'facebook'].forEach(function (k) { if (info[k]) social.appendChild(el('a', { href: info[k] }, [k[0].toUpperCase() + k.slice(1)])); });
    var ld = document.getElementById('ld');
    ld.textContent = JSON.stringify(jsonLd(info, hours, location.href));
    if (hours.problems.length && /[?&]check/.test(location.search)) alert('Sheet problems:\n' + hours.problems.join('\n'));
  }

  root.addEventListener('DOMContentLoaded', function () {
    if (!root.SITE || !root.SITE.sheetId || /PASTE/.test(root.SITE.sheetId)) {
      document.getElementById('status').textContent = 'Setup needed: put your Sheet ID in config.js';
      return;
    }
    Promise.all(['Info', 'Menu', 'Hours', 'Special hours'].map(get)).then(function (r) { draw(r[0], r[1], r[2], r[3]); })
      .catch(function (e) {
        document.getElementById('status').textContent = 'The menu couldn\'t load right now.' + (root.SITE.phone ? ' Call us: ' + root.SITE.phone : '');
        console.error(e);
      });
  });
})(typeof window !== 'undefined' ? window : this);

// ===== Sample.js =====
/**
 * Menu Site: made-up sample content for the Google Sheet. Nothing here is a real business.
 */

var SAMPLE_INFO = [
  ['Field', 'Value'],
  ['Name', 'Driftwood Café (sample)'],
  ['Tagline', 'Coffee, chowder and pie by the bay'],
  ['Phone', '(707) 555-0142'],
  ['Address', '123 Example St, Arcata, CA 95521'],
  ['Map link', ''],
  ['Order link', ''],
  ['Instagram', ''],
  ['Facebook', ''],
  ['Type', 'CafeOrCoffeeShop'],
  ['Cuisine', 'American, coffee'],
];

var SAMPLE_MENU = [
  ['Section', 'Item', 'Description', 'Price', 'Tags', 'Available'],
  ['Coffee', 'Drip coffee', 'Locally roasted, free refills', '3.25', 'vegan', 'yes'],
  ['Coffee', 'Latte', 'Double shot, any milk', '5.75', '', 'yes'],
  ['Coffee', 'Oat milk mocha', 'House chocolate', '6.50', 'vegan', 'yes'],
  ['Breakfast', 'Breakfast burrito', 'Eggs, potatoes, cheddar, salsa verde', '11.50', '', 'yes'],
  ['Breakfast', 'Avocado toast', 'Sourdough, chili flakes, lemon', '10.50', 'vegetarian', 'yes'],
  ['Lunch', 'Clam chowder bowl', 'With sourdough', '12.95', '', 'yes'],
  ['Lunch', 'Turkey pesto sandwich', 'Provolone, greens, focaccia', '13.50', '', 'yes'],
  ['Lunch', 'Soup of the day', 'Ask us', 'Market price', '', 'yes'],
  ['Sweets', 'Blackberry pie', 'By the slice, while it lasts', '5.95', 'vegetarian', 'no'],
];

var SAMPLE_HOURS = [
  ['Day', 'Opens', 'Closes'],
  ['Monday', 'Closed', ''],
  ['Tuesday', '7 am', '3 pm'],
  ['Wednesday', '7 am', '3 pm'],
  ['Thursday', '7 am', '3 pm'],
  ['Friday', '7 am', '3 pm'],
  ['Friday', '5 pm', '9 pm'],
  ['Saturday', '8 am', '9 pm'],
  ['Sunday', '8 am', '2 pm'],
];

var SAMPLE_SPECIAL = [
  ['Date', 'Opens', 'Closes', 'Note'],
  ['2026-12-24', '7 am', '12 pm', 'Christmas Eve: closing early'],
  ['2026-12-25', 'Closed', '', 'Merry Christmas!'],
  ['2027-01-01', 'Closed', '', 'Happy New Year'],
];

if (typeof module !== 'undefined') {
  module.exports = { SAMPLE_INFO: SAMPLE_INFO, SAMPLE_MENU: SAMPLE_MENU, SAMPLE_HOURS: SAMPLE_HOURS, SAMPLE_SPECIAL: SAMPLE_SPECIAL };
}

// ===== Sheet.js =====
/**
 * Menu Site: the Google Sheet side (Apps Script only). It makes the four tabs the website reads
 * (Info, Menu, Hours, Special hours), checks them for mistakes, and gives you the code for config.js.
 */

var TABS = { 'Info': SAMPLE_INFO, 'Menu': SAMPLE_MENU, 'Hours': SAMPLE_HOURS, 'Special hours': SAMPLE_SPECIAL };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Menu Site')
    .addItem('Set up (first time)', 'setUp')
    .addItem('Check my sheet for mistakes', 'checkSheet')
    .addItem('Get my site code', 'showSiteCode')
    .addSeparator()
    .addItem('Put the sample café back (demo)', 'loadSampleData')
    .addToUi();
}

function setUp() {
  var made = [];
  Object.keys(TABS).forEach(function (name) {
    var ss = SpreadsheetApp.getActive();
    var s = ss.getSheetByName(name);
    if (!s) { s = ss.insertSheet(name); made.push(name); }
    if (s.getLastRow() < 1) fill_(s, TABS[name]);
  });
  var first = SpreadsheetApp.getActive().getSheetByName('Sheet1');
  if (first && first.getLastRow() < 1 && SpreadsheetApp.getActive().getSheets().length > 1) SpreadsheetApp.getActive().deleteSheet(first);
  SpreadsheetApp.getActive().setActiveSheet(SpreadsheetApp.getActive().getSheetByName('Info'));
  SpreadsheetApp.getUi().alert('Set up. The tabs are filled with a made-up café: replace it with your own info, menu and hours. Then use Menu Site > Get my site code.');
}

function fill_(s, rows) {
  s.clear();
  s.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  s.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  s.setFrozenRows(1);
  // Plain text for the whole tab, so prices, times and dates stay exactly as typed. (Google's CSV link drops
  // cells when a column mixes numbers and words, e.g. "12.95" and "Market price".)
  s.getRange(1, 1, s.getMaxRows(), Math.max(rows[0].length, 6)).setNumberFormat('@');
  s.autoResizeColumns(1, rows[0].length);
}

function loadSampleData() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Replace all four tabs with the made-up sample café?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  Object.keys(TABS).forEach(function (name) {
    var s = SpreadsheetApp.getActive().getSheetByName(name) || SpreadsheetApp.getActive().insertSheet(name);
    fill_(s, TABS[name]);
  });
}

function tabRows_(name) {
  var s = SpreadsheetApp.getActive().getSheetByName(name);
  if (!s || s.getLastRow() < 1) return [];
  return s.getDataRange().getDisplayValues();
}

/** Finds the mistakes that would show up wrong on the site. */
function checkSheet() {
  var problems = [];
  Object.keys(TABS).forEach(function (name) { if (!SpreadsheetApp.getActive().getSheetByName(name)) problems.push('The "' + name + '" tab is missing. Use Set up (first time).'); });
  var hours = MenuCore.buildHours(MenuCore.objects(tabRows_('Hours')), MenuCore.objects(tabRows_('Special hours')));
  problems = problems.concat(hours.problems);
  var menu = MenuCore.objects(tabRows_('Menu'));
  menu.forEach(function (m, i) {
    if (m.item && !m.price) problems.push('Menu row ' + (i + 2) + ' ("' + m.item + '") has no price. Put a price or words like "Market price".');
  });
  var info = MenuCore.buildInfo(tabRows_('Info'));
  if (!info.name) problems.push('Info tab: Name is empty.');
  if (!info.phone) problems.push('Info tab: Phone is empty. The Call button won\'t show.');
  if (/\(sample\)/i.test(info.name || '')) problems.push('Info tab: the name still says "(sample)".');
  var open = Object.keys(hours.week).filter(function (d) { return hours.week[d].length; });
  if (!open.length) problems.push('Hours tab: no open days. The site will say Closed every day.');
  var access = sharingOk_();
  if (!access.ok) problems.push(access.message);
  SpreadsheetApp.getUi().alert(problems.length ? 'Fix these and check again:\n\n• ' + problems.join('\n• ') : 'All good. Your site will show ' + MenuCore.buildMenu(menu).reduce(function (n, s) { return n + s.items.length; }, 0) + ' menu items and hours for ' + open.length + ' days.');
}

function sharingOk_() {
  try {
    var f = DriveApp.getFileById(SpreadsheetApp.getActive().getId());
    var a = f.getSharingAccess();
    if (a === DriveApp.Access.ANYONE_WITH_LINK || a === DriveApp.Access.ANYONE) return { ok: true };
  } catch (e) { /* can't tell; give the instruction anyway */ }
  return { ok: false, message: 'The website can\'t read this sheet yet. Click Share (top right) → General access → "Anyone with the link" → Viewer → Done.' };
}

function showSiteCode() {
  var id = SpreadsheetApp.getActive().getId();
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  var access = sharingOk_();
  var html = HtmlService.createHtmlOutput(
    '<div style="font:14px system-ui">' +
    (access.ok ? '' : '<p style="color:#a33"><b>First:</b> ' + access.message + '</p>') +
    '<p>In your website\'s <b>docs/config.js</b>, replace the two lines with these:</p>' +
    '<textarea style="width:100%;height:60px" onclick="this.select()">  sheetId: \'' + id + '\',\n  timeZone: \'' + tz + '\',</textarea>' +
    '<p>Click the box to select it, then copy it (Ctrl+C, or ⌘+C on a Mac).</p></div>'
  ).setWidth(520).setHeight(230);
  SpreadsheetApp.getUi().showModalDialog(html, 'Your site code');
}
