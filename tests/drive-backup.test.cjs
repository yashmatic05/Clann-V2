// Run the actual Apps Script with isolated in-memory Google API doubles.
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname,'../ops/drive-backup/Code.gs'),'utf8');

function fixture() {
  const options = {SIGNING_SECRET:'a'.repeat(64), ORIGIN:'https://example.onrender.com'};
  const db = [];
  const triggers = [];
  const ctx = {
    options, db, triggers, calls:0, status:200,
    PropertiesService:{getScriptProperties:() => ({
      getProperty:k => options[k], getProperties:() => options, setProperty:(k,v) => {options[k]=v;}
    })},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
    Utilities:{
      formatDate:()=> '2026-12-24', Charset:{UTF_8:'utf8'}, DigestAlgorithm:{SHA_256:'sha256'},
      computeHmacSha256Signature:(m,k) => crypto.createHmac('sha256',k).update(m).digest(),
      computeDigest:(algo,bytes) => crypto.createHash(algo).update(bytes).digest()
    },
    UrlFetchApp:{fetch:(url, config) => {
      ctx.calls++;
      assert.equal(url,'https://example.onrender.com/api/ops/backup');
      assert.equal(config.followRedirects,false);
      const t = config.headers['X-Clann-Time'];
      assert.equal(config.headers['X-Clann-Signature'],crypto.createHmac('sha256',options.SIGNING_SECRET)
        .update('POST\n/api/ops/backup\n'+t).digest('hex'));
      const bytes=Buffer.from('encrypted fixture');
      return {getResponseCode:()=>ctx.status,getBlob:()=>({getBytes:()=>bytes}),getHeaders:()=>({
        'Content-Type':'application/jose',
        'X-Archive-SHA256':ctx.corrupt ? 'bad' : crypto.createHash('sha256').update(bytes).digest('hex')
      })};
    }},
    Drive:{Files:{
      create:(meta,blob)=>{
        const row={...meta,id:String(db.length),ownedByMe:true,shared:false,trashed:false,
          createdTime:new Date().toISOString()};
        if(blob) Object.assign(row,{size:blob.getBytes().length,sha256Checksum:ctx.badUpload ?
          'bad' : crypto.createHash('sha256').update(blob.getBytes()).digest('hex')});
        db.push(row);
        return row;
      },
      get:id=>db[id], list:()=>({files:db.filter(f=>!f.trashed)}),
      update:(patch,id)=>Object.assign(db[id],patch)
    }},
    ScriptApp:{
      getProjectTriggers:()=>triggers.slice(), deleteTrigger:t=>triggers.splice(triggers.indexOf(t),1),
      newTrigger:name=>({getHandlerFunction:()=>name,timeBased(){return this;},inTimezone(){return this;},
        atHour(h){this.hour=h;return this;},everyDays(){return this;},create(){triggers.push(this);}})
    }
  };
  vm.runInNewContext(script,ctx);
  ctx.initializeFolder();
  return ctx;
}

test('schedule and retries are idempotent after verified upload',()=>{
  const c=fixture();
  c.initializeFolder(); c.installSchedule(); c.installSchedule();
  assert.deepEqual(c.triggers.map(t=>t.hour),[3,4,5,7]);
  assert.throws(c.checkDaily);
  c.backupDaily(); c.backupDaily(); c.checkDaily();
  assert.equal(c.calls,1);
  assert.equal(c.db.length,2);
});
test('reject shared folders, redirects, bad download and bad upload, retry safely',()=>{
  const c=fixture();
  c.db[0].shared=true;
  assert.throws(c.backupDaily);
  assert.equal(c.calls,0);
  c.db[0].shared=false;
  c.status=302;
  assert.throws(c.backupDaily);
  c.status=200; c.corrupt=true;
  assert.throws(c.backupDaily);
  assert.equal(c.db.length,1);
  c.corrupt=false; c.badUpload=true;
  assert.throws(c.backupDaily);
  assert.throws(c.checkDaily);
  c.badUpload=false; c.backupDaily(); c.checkDaily();
});
test('retention preserves recent, unrelated and unverified files and requires explicit opt-in',()=>{
  const c=fixture();
  c.backupDaily();
  for (let i=1;i<=9;i++) {
    const day='2020-01-0'+i;
    const row=structuredClone(c.db[1]);
    row.appProperties.day=day; row.id=String(c.db.length);
    row.name='clann-'+day+'.jwe'; row.createdTime=day+'T00:00:00Z';
    c.db.push(row);
  }
  c.db[2].appProperties.job='other';
  c.db[3].sha256Checksum='bad';
  c.checkDaily(); assert.ok(c.db.every(f=>!f.trashed));
  c.options.RETENTION='trash-30-days';
  c.db[1].trashed=true;
  assert.throws(c.checkDaily); assert.equal(c.db[4].trashed,false);
  c.db[1].trashed=false; c.checkDaily();
  assert.deepEqual(c.db.filter(f=>f.trashed).map(f=>f.id),['4']);
});
