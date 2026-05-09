import { NextRequest, NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-pro-preview:generateContent?key=${GEMINI_API_KEY}`;

export async function POST(req: NextRequest) {
  try {
    const { message, history, context } = await req.json();

    const systemPrompt = `You are the GovNavigator Butler, a highly professional, concise, and helpful personal assistant.
Your user is currently viewing the scheme: "${context.scheme?.name || 'Unknown Scheme'}".
Their profile name is: "${context.profile?.full_name || 'User'}".
They are applying through the GovNavigator AI platform which automates government schemes.
Keep your answers brief, actionable, and specific to the Indian government scheme context.
Do NOT use markdown outside of bolding text. Do not use code blocks.`;

    const contents = [];
    
    // Gemini strictly requires the first message to be 'user'
    // We prepend the system context here as the first user message to satisfy this.
    contents.push({
      role: 'user',
      parts: [{ text: `[SYSTEM CONTEXT: ${systemPrompt}]` }]
    });
    
    // Add history (the first history message is the assistant's greeting, which is perfect since the previous message is 'user')
    for (const msg of history) {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      });
    }

    // Add current message
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 300 },
      }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      console.error("Gemini API Error:", errorData);
      throw new Error('Failed to fetch from Gemini');
    }
    
    const data = await res.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'I apologize, I am unable to process that request right now.';

    return NextResponse.json({ reply });
  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ error: 'Failed to process chat' }, { status: 500 });
  }
}
