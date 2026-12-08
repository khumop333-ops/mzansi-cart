import test from 'node:test';
import assert from 'node:assert/strict';
import {configured, equal, token, verify, sameOrigin} from '../lib/security.js';
process.env.VAULT_ACCESS_KEY='a'.repeat(40);
process.env.VAULT_SESSION_SECRET='b'.repeat(40);
process.env.SUPABASE_URL='https://example.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY='test';
test('sessions are signed and expire', () => {
  const now=Date.now(), t=token(now+30000);
  assert.equal(configured(),true);
  assert.equal(verify(t,now),true);
  assert.equal(verify(t,now+30001),false);
  assert.equal(verify(t+'x',now),false);
  assert.equal(verify(token(now+9*60*60*1000),now),false);
  assert.equal(verify('bad',now),false);
});
test('constant-time comparison and request origin validation', () => {
 assert.equal(equal('abc','abc'),true); assert.equal(equal('abc','abcd'),false); assert.equal(equal(undefined,'a'),false);
 const make = (host,origin) => ({headers:new Headers({host,origin})});
 assert.equal(sameOrigin(make('vault.example','https://vault.example')),true);
 assert.equal(sameOrigin(make('vault.example','https://evil.example')),false);
});
test('missing configuration fails closed',()=>{
 const prior=process.env.VAULT_ACCESS_KEY; process.env.VAULT_ACCESS_KEY='short';
 assert.equal(configured(),false); assert.equal(verify('anything'),false); process.env.VAULT_ACCESS_KEY=prior;
});
