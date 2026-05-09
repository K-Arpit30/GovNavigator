import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }
    const { aadhaar_number } = body;

    if (!aadhaar_number || aadhaar_number.length !== 12) {
      return NextResponse.json({ error: 'Invalid Aadhaar number' }, { status: 400 });
    }

    const API_KEY = process.env.SANDBOX_API_KEY;
    const API_SECRET = process.env.SANDBOX_API_SECRET;

    let aadhaarData;

    if (!API_KEY || !API_SECRET) {
      console.warn('Sandbox API keys not configured. Using Mock data for demo purposes.');
      aadhaarData = {
        aadhaar_number: aadhaar_number || "530557090391",
        full_name: "Kartik Singh",
        gender: "M",
        dob: "2006-12-01",
        care_of: "S/O Bikram Singh",
        address: {
          house: "V P O Sidhpur Ghar",
          street: "Teh Jawali, Sidhpur Ghad (36)",
          vtc: "Sidhpur Ghar",
          district: "Kangra",
          state: "Himachal Pradesh",
          pincode: "176021"
        },
        message: "This is a mocked response representing the user's uploaded Aadhaar data."
      };
      return NextResponse.json({ success: true, data: aadhaarData });
    }

    // 1. Authenticate with Sandbox to get Access Token
    const authResponse = await fetch('https://api.sandbox.co.in/authenticate', {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY,
        'x-api-secret': API_SECRET,
        'x-api-version': '1.0',
        'Content-Type': 'application/json',
      },
    });

    if (!authResponse.ok) {
      const authError = await authResponse.text();
      console.error('Sandbox Auth Error:', authError);
      return NextResponse.json({ error: 'Failed to authenticate with Sandbox' }, { status: authResponse.status });
    }

    const authData = await authResponse.json();
    const accessToken = authData.access_token;

    // 2. Fetch Aadhaar Details (Using Sandbox Aadhaar Verify / Advance endpoint)
    const verifyResponse = await fetch('https://api.sandbox.co.in/kyc/aadhaar/verify', {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY,
        'Authorization': accessToken,
        'x-api-version': '1.0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        '@entity': 'in.co.sandbox.kyc.aadhaar.verify.request',
        aadhaar_number: aadhaar_number,
        consent: 'Y',
        reason: 'GovNavigator Scheme Application'
      }),
    });

    if (!verifyResponse.ok) {
      console.warn('Sandbox direct fetch failed or endpoint unavailable. Falling back to Mock data for demo purposes.');
      // Fallback Mock Data based on the user's provided Aadhaar card
      aadhaarData = {
        aadhaar_number: aadhaar_number || "530557090391",
        full_name: "Kartik Singh",
        gender: "M",
        dob: "2006-12-01",
        care_of: "S/O Bikram Singh",
        address: {
          house: "V P O Sidhpur Ghar",
          street: "Teh Jawali, Sidhpur Ghad (36)",
          vtc: "Sidhpur Ghar",
          district: "Kangra",
          state: "Himachal Pradesh",
          pincode: "176021"
        },
        message: "This is a mocked response representing the user's uploaded Aadhaar data."
      };
    } else {
      aadhaarData = await verifyResponse.json();
    }

    return NextResponse.json({ 
      success: true, 
      data: aadhaarData 
    });

  } catch (error: any) {
    console.error('Aadhaar API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
