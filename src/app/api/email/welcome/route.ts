import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }
    const { email, name } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const BREVO_API_KEY = process.env.BREVO_API_KEY;

    if (!BREVO_API_KEY) {
      console.warn('BREVO_API_KEY is not set. Skipping welcome email.');
      return NextResponse.json({ success: true, message: 'Skipped (No API Key)' });
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h2 style="color: #4f46e5;">Welcome to GovNavigator! 🏛️</h2>
        <p>Hi ${name || 'there'},</p>
        <p>Thank you for signing up for GovNavigator. We are thrilled to have you on board!</p>
        <p>With your new account, you can:</p>
        <ul>
          <li>Find government schemes you are eligible for</li>
          <li>Automatically fill and draft complex application forms</li>
          <li>Track the status of your applications in real-time</li>
        </ul>
        <p>Get started right away by visiting your dashboard.</p>
        <div style="margin-top: 30px; margin-bottom: 30px;">
          <a href="https://govnavigator.app" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Go to Dashboard</a>
        </div>
        <p style="font-size: 12px; color: #6b7280;">If you didn't create an account, you can safely ignore this email.</p>
      </div>
    `;

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: {
          name: 'GovNavigator Team',
          email: 'welcome@govnavigator.app' // Change to verified Brevo sender email
        },
        to: [
          {
            email: email,
            name: name || 'GovNavigator User'
          }
        ],
        subject: 'Welcome to GovNavigator! 🎉',
        htmlContent: htmlContent
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Brevo API Error:', errorData);
      return NextResponse.json({ error: 'Failed to send email via Brevo' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json({ success: true, messageId: data.messageId });

  } catch (error: any) {
    console.error('Email API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
