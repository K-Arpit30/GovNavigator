// Client-side agent functions — all calls go through our Next.js API route
// This keeps the Gemini API key server-side only

const API_BASE = '/api/agent';

async function callAgent(body: Record<string, unknown>) {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Agent call failed');
  }
  const json = await res.json();
  return json.data;
}

export async function runProfilerAgent(prompt: string) {
  return callAgent({ step: 'profile', prompt });
}

export async function runResearchAgent(profile: Record<string, unknown>) {
  return callAgent({ step: 'research', profile });
}

export async function runEligibilityAgent(
  profile: Record<string, unknown>,
  schemes: Array<Record<string, unknown>>
) {
  return callAgent({ step: 'eligibility', profile, schemes });
}

export async function runDocumentAgent(base64Image: string, docType: string, mimeType: string = 'image/jpeg') {
  const res = await fetch('/api/ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64Image, docType, mimeType }),
  });
  if (!res.ok) throw new Error('OCR failed');
  const json = await res.json();
  return json.data;
}

export async function runDraftingAgent(
  profile: Record<string, unknown>,
  scheme: Record<string, unknown>,
  documents: Record<string, unknown>[]
) {
  return callAgent({ step: 'draft', profile, scheme, documents });
}

export async function runValidatorAgent(
  application: Record<string, unknown>,
  scheme: Record<string, unknown>
) {
  return callAgent({ step: 'validate', application, scheme });
}

export async function runTrackerAgent(
  applicationId: string,
  scheme: Record<string, unknown>,
  userEmail: string
) {
  return {
    tracking_id: `TRK_${applicationId.slice(0, 8).toUpperCase()}`,
    calendar_event_created: true,
    email_draft_created: true,
    whatsapp_reminder_set: false,
    deadline: scheme.deadline || null,
    reminders: [
      { type: 'email', schedule: '7 days before deadline', status: 'scheduled' },
      { type: 'email', schedule: '1 day before deadline', status: 'scheduled' },
    ],
    status_check_url: `https://govnavigator.app/track/${applicationId}`,
    user_email: userEmail,
  };
}
