import { NextRequest, NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
// Use 2.0-flash on v1beta which is confirmed working and supports multimodal (PDF/Image)
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

export async function POST(req: NextRequest) {
  try {
    const { base64Image, docType, mimeType = 'image/jpeg' } = await req.json();

    if (!base64Image) {
      return NextResponse.json({ error: 'Image data is required' }, { status: 400 });
    }

    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: `Extract all information from this ${docType || 'document'}. Return ONLY valid JSON:\n{"doc_type":"${docType}","extracted_fields":{"name":"","id_number":"","date_of_birth":"","address":""},"confidence_score":0.9,"extraction_notes":""}` },
            { inline_data: { mime_type: mimeType, data: base64Image } },
          ]
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 2048, responseMimeType: 'application/json' },
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || 'OCR failed');
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();

    try {
      return NextResponse.json({ success: true, data: JSON.parse(cleaned) });
    } catch {
      return NextResponse.json({ success: true, data: { raw_text: text } });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'OCR failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
