import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const boardContext = typeof body?.boardContext === 'string' ? body.boardContext : '';
    const deepMode = Boolean(body?.deepMode);

    if (!prompt) {
      return NextResponse.json({ error: 'חסרה שאלה לאבחון.' }, { status: 400 });
    }

    const systemInstruction = `אתה מהנדס אלקטרוניקה בכיר המתמחה בבקרי מנוע BLDC, שרטוטים חשמליים ו-Reverse-Engineering של לוחות PCB תעשייתיים.
ענה בעברית ברורה, תמציתית ומדויקת עם סימון ברור של סטטוס האימות ([VERIFIED] / [LIKELY] / [TBD] / [FAULT]).
אין להמציא מספרי פינים, ערכי נגדים/קבלים או מק״טים שאינם מאומתים.
כאשר אתה מזכיר צעדי בדיקה, הצג אותם לפי סדר בטיחות (מדידת קצרים בכיבוי לפני חיבור מתח מוגבל זרם).
השתמש ב-Google Search כדי לאמת דפי נתונים (Datasheets) רשמיים של Crouzet, Microchip dsPIC33EP512MU810, TI LM5101/LM5101B, Würth Elektronik 760390014, Toshiba TLP293 ו-ST MRC914/TSV914 כאשר רלוונטי.`;

    const fullInput = boardContext
      ? `הקשר כרטיס פעיל:\n${boardContext}\n\nשאלת המשתמש:\n${prompt}`
      : prompt;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: fullInput,
      system_instruction: systemInstruction,
      tools: [{ type: 'google_search' }],
      generation_config: {
        thinking_level: deepMode ? 'high' : 'medium',
      },
      store: false,
    });

    const sourcesMap = new Map<string, { url: string; title?: string }>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                sourcesMap.set(ann.url, { url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    return NextResponse.json({
      text: interaction.output_text || 'לא התקבל טקסט תשובה מהמודל.',
      sources: Array.from(sourcesMap.values()),
      model: 'gemini-helium',
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'שגיאה בקריאה לשירות האבחון.';
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
