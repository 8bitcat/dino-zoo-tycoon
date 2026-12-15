// Skapar en ny appversion i App Store Connect: node app/tools/asc-ny-version.mjs 1.1 (går först när förra versionen är klar hos Apple)
import fs from 'fs'; import crypto from 'crypto';
const src = fs.readFileSync('D:/GamesProjects/hollowmere-motel-night-desk/app/tools/asc-gamecenter.mjs', 'utf8');
const ISS = src.match(/ISS = '([^']+)'/)[1], KID = src.match(/KID = '([^']+)'/)[1];
const key = fs.readFileSync(`C:/Users/palss/Downloads/AuthKey_${KID}.p8`, 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1100, aud: 'appstoreconnect-v1' });
const jwt = `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
const r = await fetch('https://api.appstoreconnect.apple.com/v1/appStoreVersions', { method: 'POST', headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: process.argv[2] || '1.1', releaseType: 'AFTER_APPROVAL' }, relationships: { app: { data: { type: 'apps', id: '6846996020' } } } } }) });
const t = await r.text(); console.log(r.status, t.slice(0, 500));
