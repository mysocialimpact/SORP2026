import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPair,SignJWT} from "jose";
import {providerIdentity} from "../../src/lib/sorp-auth/provider-token.ts";
const {publicKey,privateKey} = await generateKeyPair("RS256");
for(const [provider,iss] of [["google","https://accounts.google.com"],["apple","https://appleid.apple.com"]]) {
  test(provider+" accepts an identity-bound signed token and rejects incorrect claims",async()=>{
    const sign = (changes={}) => new SignJWT({iss,aud:"client",sub:"subject",nonce:"browser-nonce",email:"MEMBER@example.org",email_verified:true,...changes})
      .setProtectedHeader({alg:"RS256"}).setIssuedAt().setExpirationTime("5m").sign(privateKey);
    const read = token => providerIdentity(provider,token,"browser-nonce","client",async()=>publicKey);
    assert.equal((await read(await sign())).email,"member@example.org");
    for(const changed of [{nonce:"expired-flow"},{iss:"another-issuer"},{aud:"other-client"},{azp:"other-client"},{email_verified:false}]) {
      await assert.rejects(read(await sign(changed)));
    }
  });
}
