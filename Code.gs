// FYP Micro-Glider Build Log — Apps Script backend (v1)
// Paste into the sheet: Extensions > Apps Script
// Sheet: "FYP Micro-Glider Build Log"
//   ID: 1T-Mm1A-y5L6KfHgxt-TnBVpMhSr3cx7quztj6sdt_oI
// Deploy: Deploy > New deployment > Web app
//   Execute as: Me
//   Who has access: Anyone
// Copy the /exec URL into SCRIPT_URL in index.html (search for __SCRIPT_URL__)
// NOTE: after any code change, Deploy > Manage deployments > edit > New version.
// The /exec URL keeps running the deployed version until you do that.
//
// Pattern copied from the Sydney Trip Hub, which works:
// writes go through doGet with query parameters, not doPost.
// A fetch POST to an Apps Script /exec URL is redirected by Google and the
// request body is lost on the redirect, so doPost never sees the data.
// A GET keeps its parameters through the redirect, so doGet works.
// The sheet is private, so the site cannot read it directly (gviz returns
// 401); it reads through this script instead, which runs as the sheet owner.
//
// Tabs and columns (row 1 = header):
//   Tasks    A Task | B Status | C Note
//   Log      A Date | B Title | C Tag | D Body
//   Specs    A Spec | B Value | C Target | D Note
//   Ideas    A Question | B Source | C Explored? | D Note
//   BodyDots A ID | B Name | C Status | D X | E Y | F Problem | G Response | H State

const SHEET_ID = '1T-Mm1A-y5L6KfHgxt-TnBVpMhSr3cx7quztj6sdt_oI';

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    switch (String(p.action || 'read')) {
      case 'read': return json({ ok: true, board: readBoard() });
      case 'addTask': return json(addTask(p.title, p.note));
      case 'updateTask': return json(updateTask(p.title, p.status));
      case 'deleteTask': return json(deleteRowByTitle('Tasks', p.title));
      case 'addLog': return json(addLog(p.date, p.title, p.tag, p.body));
      case 'updatePrompt': return json(updatePrompt(p.question, p.note, p.explored));
      case 'addDot': return json(addDot(p));
      case 'updateDot': return json(updateDot(p));
      case 'moveDot': return json(moveDot(p.id, p.x, p.y));
      case 'deleteDot': return json(deleteDot(p.id));
      default: return json({ ok: false, error: 'Unknown action: ' + p.action });
    }
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

function sheet(name) {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
}

function rows(name) {
  const s = sheet(name);
  if (!s) return [];
  return s.getDataRange().getValues();
}

function readBoard() {
  const tasks = rows('Tasks').slice(1).filter(r => String(r[0] || '').trim()).map((r, i) => ({
    id: i + 1, title: String(r[0]), status: statusKey(String(r[1] || 'Backlog')), note: String(r[2] || '')
  }));
  const log = rows('Log').slice(1).filter(r => String(r[1] || '').trim()).map((r, i) => ({
    id: i + 1, entry_date: fmtDate(r[0]), title: String(r[1]), tag: String(r[2] || ''), body: String(r[3] || '')
  }));
  const specs = rows('Specs').slice(1).filter(r => String(r[0] || '').trim()).map((r, i) => ({
    id: i + 1, label: String(r[0]), value: String(r[1]), target: String(r[2] || ''), note: String(r[3] || ''),
    status: 'open', current_num: null, target_num: null
  }));
  // System mass carries the gauge numbers; they are not stored in the sheet.
  if (specs[0]) { specs[0].current_num = 1740; specs[0].target_num = 1800; specs[0].status = 'on_target'; }
  if (specs[1]) specs[1].status = 'on_target';
  if (specs[2]) specs[2].status = 'on_target';
  const prompts = rows('Ideas').slice(1).filter(r => String(r[0] || '').trim()).map((r, i) => ({
    id: i + 1, question: String(r[0]), source: String(r[1] || ''),
    explored: /^(yes|true|x)$/i.test(String(r[2] || '').trim()), note: String(r[3] || '')
  }));
  const bodyDots = rows('BodyDots').slice(1).filter(r => String(r[1] || '').trim()).map((r, i) => ({
    id: Number(r[0]) || i + 1, name: String(r[1]), status: String(r[2] || 'watch'),
    x: Number(r[3]) || 50, y: Number(r[4]) || 50,
    problem: String(r[5] || ''), response: String(r[6] || ''), state: String(r[7] || ''),
    sort_order: i + 1
  }));
  return {
    meta: { lead: 'Prof Peer (lead)', milestone_date: '2026-12-10',
      milestone_label: 'Interim report — full writing day',
      next_meeting: 'Prof Song — Tue 15 Dec 2026, 9:30–10:30 am',
      phase: 'Deck-first design exploration',
      status_note: 'Pivot agreed with Prof Peer — a mobility device, not just a scooter. Inline skates retired.' },
    tasks: tasks, log: log, specs: specs, prompts: prompts, bodyDots: bodyDots
  };
}

function statusKey(s) {
  s = s.trim().toLowerCase();
  if (s === 'in progress' || s === 'now') return 'in_progress';
  if (s === 'backlog' || s === 'next') return 'backlog';
  if (s === 'review') return 'review';
  if (s === 'done') return 'done';
  return 'backlog';
}
function statusLabel(k) {
  return { in_progress: 'In progress', backlog: 'Backlog', review: 'Review', done: 'Done' }[k] || 'Backlog';
}
function fmtDate(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'GMT', 'yyyy-MM-dd');
  return String(v || '').trim();
}

function addTask(title, note) {
  title = String(title || '').trim();
  if (!title) return { ok: false, error: 'Missing title.' };
  sheet('Tasks').appendRow([title, 'Backlog', String(note || '')]);
  return { ok: true };
}
function updateTask(title, status) {
  const s = sheet('Tasks');
  const vals = s.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === String(title || '').trim()) {
      s.getRange(i + 1, 2).setValue(statusLabel(statusKey(status)));
      return { ok: true };
    }
  }
  return { ok: false, error: 'Task not found: ' + title };
}
function deleteRowByTitle(tab, title) {
  const s = sheet(tab);
  const vals = s.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === String(title || '').trim()) {
      s.deleteRow(i + 1);
      return { ok: true };
    }
  }
  return { ok: false, error: 'Row not found: ' + title };
}
function addLog(date, title, tag, body) {
  title = String(title || '').trim();
  if (!title) return { ok: false, error: 'Missing title.' };
  sheet('Log').appendRow([String(date || ''), title, String(tag || 'Build'), String(body || '')]);
  return { ok: true };
}
function updatePrompt(question, note, explored) {
  const s = sheet('Ideas');
  const vals = s.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim() === String(question || '').trim()) {
      s.getRange(i + 1, 3).setValue(/^(yes|true)$/i.test(String(explored || '')) ? 'Yes' : 'No');
      s.getRange(i + 1, 4).setValue(String(note || ''));
      return { ok: true };
    }
  }
  return { ok: false, error: 'Prompt not found.' };
}
function addDot(p) {
  const s = sheet('BodyDots');
  const vals = s.getDataRange().getValues();
  let maxId = 0;
  for (let i = 1; i < vals.length; i++) maxId = Math.max(maxId, Number(vals[i][0]) || 0);
  const id = maxId + 1;
  s.appendRow([id, String(p.name || 'New spot'), String(p.status || 'watch'),
    Number(p.x) || 50, Number(p.y) || 50,
    String(p.problem || ''), String(p.response || ''), String(p.state || '')]);
  return { ok: true, id: id };
}
function dotRow(id) {
  const s = sheet('BodyDots');
  const vals = s.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (Number(vals[i][0]) === Number(id)) return { sheet: s, row: i + 1 };
  }
  return null;
}
function updateDot(p) {
  const found = dotRow(p.id);
  if (!found) return { ok: false, error: 'Dot not found: ' + p.id };
  found.sheet.getRange(found.row, 2, 1, 7).setValues([[String(p.name || ''), String(p.status || 'watch'),
    Number(p.x) || 50, Number(p.y) || 50,
    String(p.problem || ''), String(p.response || ''), String(p.state || '')]]);
  return { ok: true };
}
function moveDot(id, x, y) {
  const found = dotRow(id);
  if (!found) return { ok: false, error: 'Dot not found: ' + id };
  found.sheet.getRange(found.row, 4, 1, 2).setValues([[Number(x) || 50, Number(y) || 50]]);
  return { ok: true };
}
function deleteDot(id) {
  const found = dotRow(id);
  if (!found) return { ok: false, error: 'Dot not found: ' + id };
  found.sheet.deleteRow(found.row);
  return { ok: true };
}

function json(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
