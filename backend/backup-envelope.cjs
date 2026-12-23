// Compact JWE, RSA-OAEP-256 + A256GCM. stdin and stdout are pipes, never files.
// The web process uses only seal. open is for an offline, isolated recovery host.
const crypto = require('node:crypto');
const fs = require('node:fs');
const read = () => fs.readFileSync(0);
const b64 = data => data.toString('base64url');
const header = b64(Buffer.from(JSON.stringify({alg:'RSA-OAEP-256', enc:'A256GCM'})));
const options = key => ({key, oaepHash:'sha256', padding:crypto.constants.RSA_PKCS1_OAEP_PADDING});

function seal(data) {
  const der = Buffer.from(process.env.CLANN_RECIPIENT, 'base64');
  const key = crypto.createPublicKey({key:der, format:'der', type:'spki'});
  if (key.asymmetricKeyType !== 'rsa' || key.asymmetricKeyDetails.modulusLength < 3072)
    throw Error('Invalid recipient');
  const cek = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', cek, iv);
  cipher.setAAD(Buffer.from(header));
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return [header, b64(crypto.publicEncrypt(options(key), cek)), b64(iv),
          b64(body), b64(cipher.getAuthTag())].join('.');
}

function open(data) {
  const fields = data.toString('utf8').split('.');
  if (fields.length !== 5 || fields.shift() !== header) throw Error();
  const [wrapped, iv, body, tag] = fields.map(value => {
    const bytes = Buffer.from(value, 'base64url');
    if (!bytes.length || b64(bytes) !== value) throw Error();
    return bytes;
  });
  if (iv.length !== 12 || tag.length !== 16) throw Error();
  const key = crypto.createPrivateKey({
    key:fs.readFileSync(process.argv[3]), passphrase:process.env.CLANN_PASSPHRASE
  });
  const cek = crypto.privateDecrypt(options(key), wrapped);
  const cipher = crypto.createDecipheriv('aes-256-gcm', cek, iv);
  cipher.setAAD(Buffer.from(header));
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(body), cipher.final()]);
}

try {
  switch (process.argv[2]) {
    case 'seal': process.stdout.write(seal(read())); break;
    case 'open': process.stdout.write(open(read())); break;
    case 'keygen': {
      const passphrase = process.env.CLANN_PASSPHRASE;
      if (!passphrase || passphrase.length < 20) throw Error();
      const pair = crypto.generateKeyPairSync('rsa', {
        modulusLength:3072,
        publicKeyEncoding:{type:'spki', format:'der'},
        privateKeyEncoding:{type:'pkcs8', format:'pem', cipher:'aes-256-cbc', passphrase}
      });
      fs.writeFileSync(process.argv[3], pair.privateKey, {flag:'wx', mode:0o600});
      process.stdout.write(pair.publicKey.toString('base64'));
      break;
    }
    default: throw Error();
  }
} catch {
  process.stderr.write('Backup key or envelope operation failed.\n');
  process.exitCode = 1;
}
