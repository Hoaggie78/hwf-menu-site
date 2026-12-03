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
