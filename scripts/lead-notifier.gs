/**
 * Kahani Keepers — website lead handler (Google Apps Script)
 *
 * Lives in the Apps Script project "Kahani Keepers lead notifier" owned by
 * contact@kahanikeepers.com, deployed as a web app (Execute as: me, Who has
 * access: Anyone), so notification emails are sent from contact@.
 * The website's "I'm interested" form POSTs each entry here.
 * For every entry this script:
 *   1. adds a row to the "Kahani Keepers_website leads" sheet (also owned by
 *      contact@kahanikeepers.com), and
 *   2. emails NOTIFY_TO with the lead's details and a link to the row.
 *
 * The web app only accepts new entries; there is no way to read or delete
 * leads through it.
 *
 * After editing: Deploy > Manage deployments > edit (pencil) > Version: New
 * version > Deploy, so the live URL picks up the change.
 */

const SHEET_ID = '15DDFee43L-iZeSTik05Hm_gw58XTnXsTjc0G_RM_82w';
const NOTIFY_TO = 'contact@kahanikeepers.com';
const FIELDS = ['Name', 'Email', 'Mobile', 'Occasion', 'Occasion Details', 'Tier'];
const MAX_LEN = 500;

function doPost(e) {
  let lead;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    lead = body.data && body.data[0] ? body.data[0] : body;
  } catch (err) {
    return json_({ ok: false, error: 'bad request' });
  }

  const clean = {};
  FIELDS.forEach(f => { clean[f] = String(lead[f] == null ? '' : lead[f]).trim().slice(0, MAX_LEN); });
  if (lead.website) return json_({ ok: true }); // honeypot field filled in: a bot
  if (!clean.Name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean.Email)) {
    return json_({ ok: false, error: 'name and a valid email are required' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let rowNum, ss, sheet;
  try {
    ss = SpreadsheetApp.openById(SHEET_ID);
    sheet = ss.getSheets()[0];
    const lastCol = sheet.getLastColumn();
    const headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
    // Leading ' stops values like "+91…" or "=…" being read as numbers/formulas.
    const row = headers.map(h => (h in clean && clean[h] !== '') ? "'" + clean[h] : '');
    rowNum = lastFilledRow_(sheet) + 1;
    sheet.getRange(rowNum, 1, 1, lastCol).setValues([row]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  try {
    sendLeadEmail_(clean, rowNum, ss.getUrl(), sheet.getSheetId());
  } catch (err) {
    console.error('Lead saved in row ' + rowNum + ' but email failed: ' + err);
  }
  return json_({ ok: true });
}

function sendLeadEmail_(lead, rowNum, sheetUrl, gid) {
  const link = sheetUrl + '#gid=' + gid + '&range=A' + rowNum;
  const fields = FIELDS.filter(k => lead[k] !== '');
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const html =
    '<p>A new customer is interested in Kahani Keepers! They just filled in the ' +
    '&ldquo;I&rsquo;m interested&rdquo; form on kahanikeepers.com.</p>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    fields.map(k => '<tr><td style="color:#666">' + esc(k) + '</td><td><b>' + esc(lead[k]) + '</b></td></tr>').join('') +
    '</table>' +
    '<p><a href="' + link + '">Open the leads sheet (row ' + rowNum + ') &rarr;</a></p>';
  const text =
    'A new customer is interested in Kahani Keepers!\n\n' +
    fields.map(k => k + ': ' + lead[k]).join('\n') +
    '\n\nLeads sheet: ' + link;

  MailApp.sendEmail(NOTIFY_TO, 'New customer interested: ' + lead.Name, text, {
    htmlBody: html,
    name: 'Kahani Keepers Website',
    replyTo: lead.Email,
  });
}

function lastFilledRow_(sheet) {
  // Tables can make getLastRow() count empty formatted rows, so find the
  // last row with something in column A.
  const values = sheet.getRange(1, 1, sheet.getMaxRows(), 1).getValues();
  for (let r = values.length - 1; r >= 0; r--) {
    if (String(values[r][0]).trim() !== '') return r + 1;
  }
  return 1;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor: removes the old SheetDB-era triggers. */
function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
}
