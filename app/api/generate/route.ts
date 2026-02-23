import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(req: NextRequest) {
    try {
        const { prompt } = await req.json();

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt ist erforderlich.' }, { status: 400 });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return NextResponse.json({
                error: 'GEMINI_API_KEY ist nicht konfiguriert. Bitte in .env.local setzen.',
                content: '⚠️ AI ist nicht konfiguriert.\n\nBitte füge einen GEMINI_API_KEY in die .env.local Datei ein, um die AI-Generierung zu nutzen.',
            }, { status: 200 });
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

        const systemPrompt = `Du bist ein Lerninhalt-Generator für eine Schweizer Lernplattform (Sekundarstufe, Alter 12-16).
Erstelle hochwertige, altersgerechte Lerninhalte auf Deutsch.
Wenn Multiple-Choice-Fragen angefordert werden, formatiere sie als JSON-Array mit der Struktur:
[{"prompt": "Frage", "options": ["A", "B", "C", "D"], "correct": "Richtige Antwort", "explanation": "Erklärung"}]
Antworte immer auf Deutsch.`;

        const result = await model.generateContent([systemPrompt, prompt]);
        const text = result.response.text();

        return NextResponse.json({ content: text });
    } catch (error) {
        console.error('AI generation error:', error);
        return NextResponse.json({ error: 'Fehler bei der AI-Generierung.' }, { status: 500 });
    }
}
