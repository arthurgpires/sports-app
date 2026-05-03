// api/nba.js — Vercel Serverless Function
// Proxy para a ESPN API (evita CORS no browser)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  try {
    const today    = new Date();
    const tomorrow = new Date(today.getTime() + 86400000);
    const fmt      = d => `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
    const dateRange = `${fmt(today)}-${fmt(tomorrow)}`;

    const url = `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${dateRange}&limit=20`;
    const espnRes = await fetch(url);
    const data    = await espnRes.json();

    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Falha ao buscar dados da ESPN', detail: err.message });
  }
}
