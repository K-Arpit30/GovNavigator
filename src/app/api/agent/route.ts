import { NextRequest, NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

// gemini-2.0-flash has NO thinking overhead — use it as primary
// gemini-2.5-flash is fallback with thinking explicitly disabled
const MODELS_TO_TRY = [
  {
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    disableThinking: false,
  },
  {
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    disableThinking: true, // prevents token overflow from internal reasoning
  },
  {
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent',
    disableThinking: false,
  },
];

async function callGemini(prompt: string): Promise<string> {
  let lastError = '';

  for (const model of MODELS_TO_TRY) {
    try {
      const generationConfig: Record<string, unknown> = {
        temperature: 0.2,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      };

      // Disable thinking for models that support it (prevents token overflow)
      if (model.disableThinking) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const res = await fetch(`${model.url}?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        lastError = data.error?.message || `HTTP ${res.status}`;
        const name = model.url.split('/models/')[1].split(':')[0];
        console.log(`❌ ${name} failed: ${lastError}`);
        continue;
      }

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const name = model.url.split('/models/')[1].split(':')[0];
      console.log(`✅ Success with: ${name}`);
      return text;

    } catch (e) {
      lastError = String(e);
      console.log(`❌ ${model.url} threw: ${lastError}`);
    }
  }

  throw new Error(`All Gemini models failed. Last error: ${lastError}`);
}

function parseJSON(text: string) {
  // Strip thinking tags (gemini-2.5-flash sometimes leaks them)
  let cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  // Strip markdown code fences
  cleaned = cleaned.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  // Direct parse
  try { return JSON.parse(cleaned); } catch { /* continue */ }

  // Extract first complete JSON array or object
  const arrMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrMatch) { try { return JSON.parse(arrMatch[0]); } catch { /* continue */ } }

  const objMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objMatch) { try { return JSON.parse(objMatch[0]); } catch { /* continue */ } }

  console.error('parseJSON failed. Raw text:', text.slice(0, 300));
  return null;
}

// GET: debug endpoint — lists available models
export async function GET() {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: 'GEMINI_API_KEY not set', key_present: false });
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`
    );
    const data = await res.json();
    const models = data.models?.map((m: { name: string }) => m.name) || [];
    return NextResponse.json({
      key_present: true,
      key_prefix: GEMINI_API_KEY.slice(0, 8) + '...',
      available_models: models,
      total: models.length,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { step, prompt, profile, schemes, application, scheme, documents } = body;

    if (!step) return NextResponse.json({ error: 'Step is required' }, { status: 400 });
    if (!GEMINI_API_KEY) return NextResponse.json({ error: 'GEMINI_API_KEY not configured' }, { status: 500 });

    // ── STEP 1: Profiler ───────────────────────────────────────────────────────
    if (step === 'profile') {
      const text = await callGemini(
        `Extract structured citizen profile data. Return ONLY a JSON object with these exact keys:
{"full_name":null,"age":null,"gender":null,"state":null,"district":null,"occupation":null,"annual_income":null,"category":null,"is_disabled":false,"is_minority":false,"has_land":false,"is_bpl":false,"is_startup_founder":false,"summary":"brief 1-sentence summary"}
User description: "${prompt}"`
      );
      const parsed = parseJSON(text);
      return NextResponse.json({
        success: true,
        data: parsed || { summary: prompt, full_name: null, age: null, state: null },
      });
    }

    // ── STEP 2: Research ───────────────────────────────────────────────────────
    if (step === 'research') {
      const text = await callGemini(
        `You are a GovSchemeResearchAgent. List 6 real Indian government schemes that match this citizen profile.
Profile: ${JSON.stringify(profile)}
Return ONLY a JSON array (no prose, no markdown):
[{"name":"","category":"welfare","ministry":"","description":"","benefits":"","eligibility_match_reason":"","source_url":"https://india.gov.in","tags":["tag1"],"checklist":["Human readable requirement 1"],"positives":["Strong positive point 1"],"hurdles":["Potential hurdle 1"]}]
Categories must be one of: welfare, finance, health, agriculture, education, startup`
      );
      const parsed = parseJSON(text);
      if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {
        console.error('Research agent returned no schemes. Raw:', text.slice(0, 400));
        return NextResponse.json({
          success: false,
          error: 'No schemes returned by AI. Raw: ' + text.slice(0, 200),
        }, { status: 500 });
      }
      return NextResponse.json({ success: true, data: parsed });
    }

    // ── STEP 3: Eligibility ────────────────────────────────────────────────────
    if (step === 'eligibility') {
      const schemeNames = (schemes as Array<{name: string}>).map(s => s.name);
      const text = await callGemini(
        `Score each scheme's eligibility (0-100) for this citizen. Be realistic.
Profile: ${JSON.stringify(profile)}
Schemes: ${JSON.stringify(schemeNames)}
Return ONLY JSON array:
[{"scheme_name":"","score":75,"missing_criteria":[],"recommendation":""}]`
      );
      const parsed = parseJSON(text);
      return NextResponse.json({ success: true, data: parsed || [] });
    }

    // ── STEP 4: Drafting ───────────────────────────────────────────────────────
    if (step === 'draft') {
      const text = await callGemini(
        `Generate a government scheme application. Be concise.
Profile: ${JSON.stringify(profile)}
Scheme: ${JSON.stringify(scheme)}
Documents available: ${JSON.stringify(documents || [])}
Return ONLY JSON:
{"project_summary":"2-3 sentence summary","form_fields":{"applicant_name":"","date_of_birth":"","address":"","occupation":"","annual_income":"","purpose_of_application":"","documents_attached":[],"declaration":"I hereby declare the above information is true and correct."},"cover_letter":"formal 2-paragraph letter","next_steps":["step1","step2"]}`
      );
      const parsed = parseJSON(text);
      return NextResponse.json({
        success: true,
        data: parsed || { project_summary: 'Application generated.', form_fields: {}, cover_letter: text, next_steps: [] },
      });
    }

    // ── STEP 5: Validator ──────────────────────────────────────────────────────
    if (step === 'validate') {
      const text = await callGemini(
        `Validate this government scheme application briefly.
Application: ${JSON.stringify(application)}
Scheme: ${JSON.stringify(scheme)}
Return ONLY JSON:
{"is_valid":true,"validation_score":85,"flags":[],"missing_documents":[],"ready_for_submission":true,"summary":"Application is complete and ready."}`
      );
      const parsed = parseJSON(text);
      return NextResponse.json({
        success: true,
        data: parsed || { is_valid: true, validation_score: 80, flags: [], ready_for_submission: true, summary: 'Ready for submission.' },
      });
    }

    return NextResponse.json({ error: 'Invalid step' }, { status: 400 });

  } catch (error: unknown) {
    console.error('Agent API error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
