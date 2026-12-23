# CLANN encrypted backups to personal Google Drive

The route is absent by default. Merging these files does not configure Atlas,
Google Drive, service secrets or schedules. Use an isolated staging
database and a private test script before approval to enable production. This
does not depend on an always-on PC, an additional cloud vendor or a paid scheduler.
Existing quotas and available Drive storage still apply.

## What is protected

- The standalone Apps Script signs a POST to the configured Render service.
  No Atlas credentials go to Google. The script stores a dedicated trigger secret.
  It never receives the decryption key. Do not share the script or deploy it as a web app.
- The app identity atomically claims one request per five minutes using a single
  timestamp in _clann_backup_clock. Requests expire after 90 seconds either side
  of server time. No data is returned on authentication failure. Keep clocks in sync.
- A separate read-only Atlas identity reads one database in a snapshot session.
  The catalogue is compared before and after the read. Normal collections, original
  BSON values and supported indexes are included. User sessions, the backup clock
  and system collections are excluded. Users must sign in again after recovery.
  Atlas configuration, credentials, roles, network rules, provider settings, search
  indexes, external assets and source code are outside this archive.
- Unsupported collection options, views and unsupported index definitions stop
  the export. Snapshot reads require a compatible replica set. Never silently
  switch to inconsistent reads. Limits are 24 MiB uncompressed including metadata,
  8 MiB encrypted, and 50 seconds for the database operations. Revisit before growth.
- Node uses built-in crypto for compact JWE (RSA-OAEP-256, A256GCM) after gzip.
  The plaintext stays in process memory during export. Google checksums verify
  storage integrity, not the identity of the archive creator or recoverability.
  Keep a separately protected record of expected digests for incident recovery.
  Restrict Google access, enable MFA and treat even encrypted backups as sensitive.

## Local verification

From the checkout root in the backend test environment with Node 24 and a trusted
MongoDB 8 server executable, run:

    python -B backend/backup_drill.py "<absolute path to mongod>"
    node --test tests/drive-backup.test.cjs
    python -B -m pytest -n 0 -p no:cacheprovider -q backend/tests/test_backup.py

Use a clean environment without backend/.env or live secrets. For FastAPI 0.110 TestClient use httpx 0.27.2. The first
exercise verifies an encrypted round trip using two disposable instances and
temporary keys. It does not contact Atlas. The second simulates Google services.

## Staging procedure following owner approval

1. On a trusted recovery computer, outside any synchronized folder, generate a
   separate encrypted private key. Use an encrypted volume with owner-only access.
   Save the long random passphrase separately and maintain a second offline key
   copy. The command refuses to overwrite an existing key.

       python -B backend/backup_recover.py keygen "<absolute offline path>/clann.pem"

   Only the printed public recipient goes to Render. Never paste private material
   into chat or CI. Use different keys, folders and secrets for staging and production.
2. Verify that the **actual Render Python runtime** can execute Node 24, includes
   backup-envelope.cjs, and runs the reviewed backend with the correct DB_NAME.
   Use a dedicated application database containing only CLANN collections. Confirm
   the target Atlas tier supports snapshot sessions and the catalogue operations.
3. Create a separate SCRAM user named clann_backup with read on just the target
   database, restricted to the same cluster. Keep the Render network allowlist.
   Do not add Google IP ranges. Verify the actual granted role in Atlas. The code
   checks the identity and host but cannot certify the grants. The existing app
   user needs write access only for the clock within its usual application database.
4. Add private service settings only after approval. CLANN_BACKUP_URI is the new
   Atlas URI for clann_backup with properly encoded credentials. Use the actual
   Atlas hostname from MONGO_URL and the same DB_NAME as the service. Keep
   MONGO_URL unchanged. CLANN_BACKUP_PUBLIC_KEY is the single-line public value
   from step 1. CLANN_BACKUP_SECRET is a unique random 64-character lowercase hex
   string (32 random bytes) generated in a password manager. Never reuse the admin
   secret. Set CLANN_BACKUP_ENABLED to 1 only on the approved service. Do not log
   these values or put them in Git. Confirm the existing application still works.
5. Create a private standalone project at https://script.google.com/ with your
   existing account. Show the manifest in Project Settings. Copy appsscript.json
   and Code.gs from this folder. Confirm Advanced Drive v3 is enabled. Set script
   properties ORIGIN (actual https Render service origin without trailing slash)
   and SIGNING_SECRET (same trigger secret). Keep RETENTION unset. Never grant
   general Drive access. Authorize as the intended owner. The manifest requests
   drive.file, outbound requests and trigger management only.
6. Run initializeFolder once, then backupDaily and checkDaily manually. Confirm
   a private .jwe file, correct owner, date and SHA-256. Retrying an already
   verified day should create no additional export. Verify an actual recovery
   below before installing triggers. Exercise a failed run in staging and confirm
   Google trigger failure email delivery. Check Apps Script Executions for errors.
7. After scheduling approval, run installSchedule once as that same owner.
   Daily attempts run in the 03, 04 and 05 IST hours. A separate 07 IST trigger
   checks today's Drive metadata. Timings vary inside each hour. The monitor uses
   the same Google account and cannot detect its own suspension. Check the
   folder independently. Cold starts, quotas, missed triggers, free service
   suspension or a full Drive can interrupt backups. Do not promise a 24-hour
   recovery point until service behavior is measured.
8. Only after retention approval, set RETENTION to trash-30-days to move verified
   files older than 30 days to Trash after a successful daily check. Preserve
   at least seven distinct backup dates. No permanent deletion is performed by
   this script. Trash may consume quota. Monitor usage and confirm retention
   matches privacy and deletion commitments.

## Recover without writing to production

Use an isolated, trusted machine with local MongoDB, Python backend dependencies
and Node. Verify the archive source and expected SHA-256. Download a private copy
to encrypted storage. Run in an interactive terminal with a new directory:

    python -B backend/backup_recover.py restore "<private key>" "<archive.jwe>" "<mongod executable>" "<new directory>" --sha256 "<expected digest>"

The command launches an isolated loopback MongoDB and stops it after restoration.
Its new data directory contains plaintext. Restrict local access. Treat failed
directories as incomplete. Reopen locally with a compatible mongod and verify the
printed database, counts, sample events, links, indexes, expiry and application
behavior with reminders disabled. Reapply missing session indexes before sign-in.
Reconcile deletion requests and changes made since export. Record restore time,
archive timestamp and loss window. Never switch live traffic without a separate
review. Dispose of temporary plaintext securely.

## Pause or roll back

Remove the four Apps Script triggers and disable CLANN_BACKUP_ENABLED on Render
after approval. Revoke the reader and signing secret if needed. Leave the app URI,
archives, offline keys and unrelated triggers untouched. Rotate secrets separately
per environment. Keep old recovery keys for every archive still retained.
