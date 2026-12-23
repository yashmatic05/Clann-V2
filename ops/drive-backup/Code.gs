// Private standalone Google Apps Script. No web app, incoming requests or public sharing.
const ZONE = 'Asia/Kolkata';
const ROUTE = '/api/ops/backup';
const MARKER = 'clann-v1';
const FIELDS = 'id,name,createdTime,sha256Checksum,size,appProperties,shared,trashed,ownedByMe,parents';
const props = () => PropertiesService.getScriptProperties();
const hex = bytes => Array.from(bytes, b => (b & 255).toString(16).padStart(2, '0')).join('');
const today = () => Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd');

function config_() {
  const p = props().getProperties();
  if (!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(p.ORIGIN || '') ||
      !/^[0-9a-f]{64}$/.test(p.SIGNING_SECRET || '')) throw Error('Check script settings');
  return p;
}

function folder_() {
  const id = props().getProperty('FOLDER');
  if (!id) throw Error('Initialize a private folder first');
  const f = Drive.Files.get(id, {fields:'id,shared,trashed,ownedByMe,appProperties,mimeType'});
  if (!f.ownedByMe || f.shared !== false || f.trashed !== false ||
      f.mimeType !== 'application/vnd.google-apps.folder' ||
      !f.appProperties || f.appProperties.job !== MARKER) throw Error('Private folder check failed');
  return id;
}

function initializeFolder() {
  config_();
  if (!props().getProperty('FOLDER')) {
    const f = Drive.Files.create({name:'CLANN encrypted backups',
      mimeType:'application/vnd.google-apps.folder', appProperties:{job:MARKER}});
    props().setProperty('FOLDER', f.id);
  }
  folder_();
}

function list_(folder) {
  const files = [];
  let page;
  do {
    const opts = {q:"'" + folder + "' in parents and trashed = false",
      fields:'nextPageToken,incompleteSearch,files(' + FIELDS + ')', pageSize:100};
    if (page) opts.pageToken = page;
    const r = Drive.Files.list(opts);
    if (r.incompleteSearch) throw Error('Partial Drive listing');
    files.push(...(r.files || []));
    page = r.nextPageToken;
  } while (page);
  return files;
}

function verified_(file, folder) {
  const tags = file.appProperties || {};
  return file.ownedByMe && file.shared === false && file.trashed === false &&
    file.parents && file.parents.length === 1 && file.parents[0] === folder &&
    tags.job === MARKER && /^\d{4}-\d\d-\d\d$/.test(tags.day) &&
    file.name === 'clann-' + tags.day + '.jwe' && Number(file.size) > 0 &&
    /^[0-9a-f]{64}$/.test(tags.digest || '') && tags.digest === file.sha256Checksum;
}

function fetchArchive_(config) {
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = hex(Utilities.computeHmacSha256Signature(
    'POST\n' + ROUTE + '\n' + stamp, config.SIGNING_SECRET, Utilities.Charset.UTF_8));
  const response = UrlFetchApp.fetch(config.ORIGIN + ROUTE, {
    method:'post', followRedirects:false, validateHttpsCertificates:true,
    muteHttpExceptions:true, headers:{'X-Clann-Time':stamp, 'X-Clann-Signature':signature}
  });
  if (response.getResponseCode() !== 200) throw Error('Export failed');
  const headers = response.getHeaders();
  const value = key => headers[Object.keys(headers).find(k => k.toLowerCase() === key)];
  const blob = response.getBlob();
  const bytes = blob.getBytes();
  if (!/^application\/jose($|;)/i.test(value('content-type') || '') ||
      !bytes.length || bytes.length > 8388608) throw Error('Invalid envelope');
  const digest = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
  if (digest !== value('x-archive-sha256')) throw Error('Digest mismatch');
  return {blob, digest};
}

function backupDaily() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw Error('Backup already running');
  try {
    const config = config_();
    const folder = folder_();
    const day = today();
    const files = list_(folder);
    if (files.some(f => verified_(f, folder) && f.appProperties.day === day)) return;
    const {blob, digest} = fetchArchive_(config);
    const metadata = {name:'clann-' + day + '.jwe', parents:[folder],
      mimeType:'application/octet-stream', appProperties:{job:MARKER, day, digest}};
    const file = Drive.Files.create(metadata, blob, {fields:FIELDS});
    if (!verified_(file, folder) || file.sha256Checksum !== digest) throw Error('Upload not verified');
  } catch (_) {
    throw Error('CLANN backup unconfirmed. Check Render, Drive quota and permissions.');
  } finally {
    lock.releaseLock();
  }
}

// Independent scheduled read-back. No deletion on failure. Retention is opt-in.
function checkDaily() {
  const folder = folder_();
  const valid = list_(folder).filter(f => verified_(f, folder));
  if (!valid.some(f => f.appProperties.day === today())) throw Error('No verified CLANN backup today');
  if (props().getProperty('RETENTION') !== 'trash-30-days') return;
  const cutoff = Date.now() - 30 * 86400000;
  const days = [...new Set(valid.map(f => f.appProperties.day))];
  const keep = new Set(days.sort().reverse().slice(0, 7));
  for (const file of valid) {
    if (keep.has(file.appProperties.day) || !(Date.parse(file.createdTime) < cutoff)) continue;
    const fresh = Drive.Files.get(file.id, {fields:FIELDS});
    if (verified_(fresh, folder) && fresh.sha256Checksum === file.sha256Checksum &&
        fresh.appProperties.day === file.appProperties.day && Date.parse(fresh.createdTime) < cutoff) {
      Drive.Files.update({trashed:true}, file.id, null, {fields:'id,trashed'});
    }
  }
}

function installSchedule() {
  config_();
  folder_();
  const previous = ScriptApp.getProjectTriggers().filter(t =>
    ['backupDaily', 'checkDaily'].includes(t.getHandlerFunction()));
  for (const hour of [3,4,5,7]) {
    ScriptApp.newTrigger(hour === 7 ? 'checkDaily' : 'backupDaily')
      .timeBased().inTimezone(ZONE).atHour(hour).everyDays(1).create();
  }
  previous.forEach(t => ScriptApp.deleteTrigger(t));
}
