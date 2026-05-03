// api/curiosidades.js — Vercel Serverless Function
// Proxy para a Anthropic API (evita CORS no browser)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const { title, subtitle, date, time, venue, context } = req.body;

  if (!title) {
    res.status(400).json({ error: 'Dados do evento ausentes' });
    return;
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 800,
        messages: [{
          role: 'user',
          content: `Você é um assistente esportivo brasileiro especializado em futebol, NBA e Fórmula 1.
Gere exatamente 5 curiosidades interessantes sobre o evento abaixo, em português brasileiro, focando no momento atual, histórico recente e o que torna o evento especial.

EVENTO: ${title} — ${subtitle}
DATA/LOCAL: ${date} às ${time} em ${venue}
CONTEXTO: ${context}

Responda APENAS com JSON válido, sem markdown, sem texto fora do JSON:
{"curiosidades": ["frase 1", "frase 2", "frase 3", "frase 4", "frase 5"]}`,
        }],
      }),
    });

    const data = await response.json();
    const text = data.content?.find(b => b.type === 'text')?.text || '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    res.status(200).json(parsed);
  } catch (err) {
    res.status(500).json({ error: 'Falha ao gerar curiosidades', detail: err.message });
  }
}
