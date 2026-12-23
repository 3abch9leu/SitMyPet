// Jeton de test, en attendant user-service : node --env-file=.env scripts/jeton.mjs <id> <role>
import { createHmac } from 'node:crypto';

const [id = '1', role = 'OWNER'] = process.argv.slice(2);
const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET manque : voir README');
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const body = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: id, role, iat: now, exp: now + 3600 })}`;
console.log(`${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`);
