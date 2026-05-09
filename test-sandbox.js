const fs = require('fs');
const envStr = fs.readFileSync('.env.local', 'utf8');
const processEnv = envStr.split('\n').reduce((acc, line) => {
  const [key, val] = line.split('=');
  if (key && val) acc[key.trim()] = val.trim();
  return acc;
}, {});

const API_KEY = processEnv.SANDBOX_API_KEY;
const API_SECRET = processEnv.SANDBOX_API_SECRET;


const AADHAAR = '123412341234';

async function testSandbox() {
  console.log('Authenticating...');
  const authRes = await fetch('https://api.sandbox.co.in/authenticate', {
    method: 'POST',
    headers: {
      'x-api-key': API_KEY,
      'x-api-secret': API_SECRET,
      'x-api-version': '1.0',
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  });
  
  const authText = await authRes.text();
  console.log('Auth status:', authRes.status, authText);
  if (!authRes.ok) return;

  const token = JSON.parse(authText).access_token;
  console.log('Token received.');

  const endpoints = [
    { url: 'https://api.sandbox.co.in/kyc/aadhaar/okyc/otp', method: 'POST', body: { "@entity": "in.co.sandbox.kyc.aadhaar.okyc.request", aadhaar_number: AADHAAR, consent: "y", reason: "Test" } },
    { url: 'https://api.sandbox.co.in/kyc/aadhaar/advance', method: 'POST', body: { "@entity": "in.co.sandbox.kyc.aadhaar.advance.request", aadhaar_number: AADHAAR, consent: "y", reason: "Test" } },
    { url: 'https://api.sandbox.co.in/kyc/aadhaar/verification/advance', method: 'POST', body: { aadhaar_number: AADHAAR, consent: "Y", reason: "Test" } },
    { url: 'https://api.sandbox.co.in/bank/kyc/aadhaar/okyc/otp', method: 'POST', body: { aadhaar_number: AADHAAR, consent: "y", reason: "Test" } }
  ];

  for (let ep of endpoints) {
    console.log('\nTrying', ep.url);
    const res = await fetch(ep.url, {
      method: ep.method,
      headers: {
        'x-api-key': API_KEY,
        'Authorization': token,
        'x-api-version': '1.0',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(ep.body)
    });
    console.log(res.status, await res.text());
  }
}

testSandbox();
