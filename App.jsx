import { useState, useEffect } from "react";

// ── EVENTOS FIXOS (Flu + F1) ──────────────────────────────────────────────
const STATIC_EVENTS = [
  {
    id: "flu-inter", type: "futebol", emoji: "⚽",
    title: "Inter x Fluminense", subtitle: "Brasileirão · 14ª Rodada",
    date: "03/05", time: "18h30", channel: "SporTV · Premiere",
    venue: "Beira-Rio, Porto Alegre", tag: "HOJE",
    context: "Jogo hoje 03/05/2026 às 18h30 no Beira-Rio. 100º confronto histórico entre os clubes. Flu em 3º (26pts), Inter em 16º (14pts) beirando o Z4. Flu ganhou 3 dos últimos 4 duelos. John Kennedy lidera artilharia com 6 gols. Em 2023 o Flu eliminou o Inter na semi da Libertadores no Beira-Rio.",
  },
  {
    id: "flu-rivadavia", type: "futebol", emoji: "⚽",
    title: "Rivadavia x Fluminense", subtitle: "Libertadores · Fase de Grupos",
    date: "06/05", time: "21h30", channel: "ESPN · Star+",
    venue: "Mendoza, Argentina", tag: null,
    context: "Jogo em 06/05/2026 às 21h30 em Mendoza, Argentina (altitude ~1.040m). Libertadores 2026, Grupo H. Flu é atual campeão da Libertadores (2023). Rivadavia voltou recentemente à elite argentina.",
  },
  {
    id: "flu-vitoria", type: "futebol", emoji: "⚽",
    title: "Fluminense x Vitória", subtitle: "Brasileirão · 15ª Rodada",
    date: "09/05", time: "18h", channel: "Globo · SporTV · Premiere",
    venue: "Maracanã, Rio de Janeiro", tag: null,
    context: "Jogo em 09/05/2026 às 18h no Maracanã. Vitória luta contra rebaixamento. Flu em 3º lugar buscando manter G-4. Técnico Zubeldía com mais de 60% de aproveitamento.",
  },
  {
    id: "f1-miami", type: "f1", emoji: "🏎️",
    title: "GP de Miami", subtitle: "Fórmula 1 2026",
    date: "03/05", time: "14h ⚠️", channel: "SporTV3 · Globoplay",
    venue: "Autódromo Internacional de Miami", tag: "HOJE",
    context: "Corrida hoje 03/05/2026 antecipada para 14h (Brasília) por previsão de tempestade. Grid: Antonelli pole, Verstappen 2º, Leclerc 3º. Bortoleto larga em 22º. Previsão de 84% de chuva a partir das 17h. Formato Sprint.",
  },
  {
    id: "f1-canada", type: "f1", emoji: "🏎️",
    title: "GP do Canadá ⚡", subtitle: "Fórmula 1 2026 · Sprint",
    date: "24/05", time: "17h", channel: "SporTV · Globoplay",
    venue: "Circuit Gilles-Villeneuve, Montreal", tag: null,
    context: "GP do Canadá em 24/05/2026. Primeiro Sprint no Canadá. Circuito numa ilha artificial no Rio St. Lawrence. Famoso Muro dos Campeões. Bortoleto (Sauber/Audi) é o brasileiro da temporada.",
  },
  {
    id: "f1-monaco", type: "f1", emoji: "🏎️",
    title: "GP de Mônaco", subtitle: "Fórmula 1 2026",
    date: "07/06", time: "10h", channel: "Globo · SporTV · Globoplay",
    venue: "Monte Carlo, Mônaco", tag: null,
    context: "GP de Mônaco em 07/06/2026. Circuito de 3,337km nas ruas de Monte Carlo. Senna venceu 6 vezes. Pole quase garante vitória. Transmissão na Globo aberta.",
  },
];

const TYPE_COLORS = {
  futebol: { accent: "#22c55e", dim: "#14532d", label: "⚽ Fluminense" },
  nba:     { accent: "#f87171", dim: "#7f1d1d", label: "🏀 NBA Playoffs" },
  f1:      { accent: "#f59e0b", dim: "#78350f", label: "🏎️ Fórmula 1" },
};

const TAG_COLORS = {
  "HOJE":    { bg: "#ef444420", color: "#f87171", border: "#ef444440" },
  "AMANHÃ":  { bg: "#a78bfa20", color: "#a78bfa", border: "#a78bfa40" },
  "AO VIVO": { bg: "#22c55e20", color: "#22c55e", border: "#22c55e40" },
};

function formatDate(iso) {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2,"0")}/${String(d.getUTCMonth()+1).padStart(2,"0")}`;
}

function formatTime(iso, status) {
  if (status === "STATUS_IN_PROGRESS") return "🔴 AO VIVO";
  if (status === "STATUS_FINAL") return "Encerrado";
  const d = new Date(iso);
  const brt = new Date(d.getTime() - 3 * 3600000);
  const h = String(brt.getUTCHours()).padStart(2,"0");
  const m = String(brt.getUTCMinutes()).padStart(2,"0");
  return m === "00" ? `${h}h` : `${h}h${m}`;
}

function getTag(iso, status) {
  if (status === "STATUS_IN_PROGRESS") return "AO VIVO";
  const now = new Date();
  const diff = Math.floor((new Date(new Date(iso).toDateString()) - new Date(now.toDateString())) / 86400000);
  if (diff === 0) return "HOJE";
  if (diff === 1) return "AMANHÃ";
  return null;
}

function getScore(comp) {
  const s = comp?.status?.type?.name;
  if (s !== "STATUS_FINAL" && s !== "STATUS_IN_PROGRESS") return "";
  const [a, b] = (comp?.competitors || []).sort(x => x.homeAway === "home" ? 1 : -1);
  return `${a?.team?.abbreviation} ${a?.score} · ${b?.score} ${b?.team?.abbreviation}`;
}

function espnToEvent(e) {
  const comp   = e.competitions?.[0];
  const status = comp?.status?.type?.name || "";
  const comps  = comp?.competitors || [];
  const home   = comps.find(c => c.homeAway === "home");
  const away   = comps.find(c => c.homeAway === "away");
  const series = comp?.series;
  const seriesText = series?.competitors
    ? `${series.competitors[0]?.abbreviation} ${series.competitors[0]?.wins}-${series.competitors[1]?.wins} ${series.competitors[1]?.abbreviation}`
    : "";
  const round = e.name?.match(/Game \d+/i)?.[0] || "";
  const tag   = getTag(e.date, status);

  return {
    id:       `nba-${e.id}`,
    type:     "nba",
    emoji:    "🏀",
    title:    `${away?.team?.shortDisplayName || "?"} x ${home?.team?.shortDisplayName || "?"}`,
    subtitle: `NBA Playoffs · ${round}${seriesText ? " · " + seriesText : ""}`,
    date:     formatDate(e.date),
    time:     formatTime(e.date, status),
    channel:  "ESPN · NBA League Pass",
    venue:    comp?.venue?.fullName || "NBA",
    tag,
    score:    getScore(comp),
    context:  `Jogo de playoffs NBA: ${away?.team?.displayName} x ${home?.team?.displayName}. ${round}. ${seriesText ? "Série: " + seriesText + "." : ""} Local: ${comp?.venue?.fullName || "NBA"}.`,
  };
}

// ── Componentes ───────────────────────────────────────────────────────────

function EventCard({ event, selected, onSelect }) {
  const color    = TYPE_COLORS[event.type];
  const isActive = selected === event.id;
  const tagStyle = event.tag ? TAG_COLORS[event.tag] : null;

  return (
    <button onClick={() => onSelect(isActive ? null : event.id)} style={{
      background: isActive ? `linear-gradient(135deg, ${color.dim}77, #111)` : "#111",
      border: isActive ? `1px solid ${color.accent}55` : "1px solid #1c1c1c",
      borderRadius: 12, padding: "13px 14px",
      cursor: "pointer", textAlign: "left",
      transition: "all 0.2s", position: "relative",
      overflow: "hidden", width: "100%",
    }}>
      {tagStyle && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${tagStyle.color}, transparent)` }} />}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: 9, background: `${color.accent}15`, border: `1px solid ${color.accent}25`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
          {event.emoji}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2, flexWrap: "wrap" }}>
            <span style={{ fontSize: 14, fontWeight: "bold", color: "#f0f0f0", letterSpacing: -0.3 }}>{event.title}</span>
            {tagStyle && <span style={{ fontSize: 9, fontFamily: "monospace", letterSpacing: 2, background: tagStyle.bg, color: tagStyle.color, border: `1px solid ${tagStyle.border}`, borderRadius: 4, padding: "1px 5px", flexShrink: 0 }}>{event.tag}</span>}
          </div>
          <div style={{ fontSize: 11, color: "#555", marginBottom: 4 }}>{event.subtitle}</div>
          {event.score && <div style={{ fontSize: 12, color: color.accent, fontFamily: "monospace", marginBottom: 3 }}>{event.score}</div>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 10, color: "#3a3a3a", fontFamily: "monospace" }}>
            <span>🕐 {event.time}</span>
            <span>📺 {event.channel}</span>
          </div>
        </div>
        <div style={{ color: isActive ? color.accent : "#2a2a2a", fontSize: 18, transition: "transform 0.2s", transform: isActive ? "rotate(90deg)" : "none", flexShrink: 0 }}>›</div>
      </div>
    </button>
  );
}

function Section({ type, events, selected, onSelect, loading }) {
  const color = TYPE_COLORS[type];
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 10, letterSpacing: 4, color: color.accent, fontFamily: "monospace", textTransform: "uppercase", marginBottom: 8, paddingLeft: 2, display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 16, height: 1, background: color.accent, opacity: 0.4 }} />
        {color.label}
        {loading && <span style={{ opacity: 0.4, fontSize: 9 }}>carregando...</span>}
        <div style={{ flex: 1, height: 1, background: color.accent, opacity: 0.1 }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {!loading && events.length === 0 && (
          <div style={{ fontSize: 12, color: "#333", fontFamily: "monospace", padding: "8px 4px" }}>Nenhum jogo hoje ou amanhã.</div>
        )}
        {events.map(e => <EventCard key={e.id} event={e} selected={selected} onSelect={onSelect} />)}
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [selected,   setSelected]   = useState(null);
  const [aiLoading,  setAiLoading]  = useState(false);
  const [cache,      setCache]      = useState({});
  const [aiError,    setAiError]    = useState(null);
  const [nbaEvents,  setNbaEvents]  = useState([]);
  const [nbaLoading, setNbaLoading] = useState(true);

  useEffect(() => {
    async function fetchNBA() {
      setNbaLoading(true);
      try {
        const res  = await fetch("/api/nba");
        const data = await res.json();
        const events = (data.events || [])
          .map(espnToEvent)
          .filter(e => e.tag !== null);
        setNbaEvents(events);
      } catch (err) {
        console.error("NBA fetch error:", err);
      } finally {
        setNbaLoading(false);
      }
    }
    fetchNBA();
  }, []);

  const allEvents    = [...STATIC_EVENTS, ...nbaEvents];
  const activeEvent  = allEvents.find(e => e.id === selected);
  const activeColor  = activeEvent ? TYPE_COLORS[activeEvent.type] : null;

  async function handleSelect(id) {
    if (selected === id) { setSelected(null); return; }
    setSelected(id);
    setAiError(null);
    if (cache[id]) return;

    const event = allEvents.find(e => e.id === id);
    if (!event) return;
    setAiLoading(true);

    try {
      const res = await fetch("/api/curiosidades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:    event.title,
          subtitle: event.subtitle,
          date:     event.date,
          time:     event.time,
          venue:    event.venue,
          context:  event.context,
        }),
      });
      const data = await res.json();
      setCache(prev => ({ ...prev, [id]: data.curiosidades }));
    } catch (e) {
      setAiError("Não foi possível carregar. Tente novamente.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", fontFamily: "'Georgia', 'Times New Roman', serif", color: "#e5e5e5", padding: "24px 16px 48px" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 10, letterSpacing: 6, color: "#444", textTransform: "uppercase", marginBottom: 8, fontFamily: "monospace" }}>sports · ao vivo</div>
        <h1 style={{ fontSize: 26, fontWeight: "normal", margin: 0, color: "#f0f0f0", letterSpacing: -0.5 }}>Próximos Eventos</h1>
        <div style={{ width: 40, height: 2, background: "linear-gradient(90deg, #22c55e, #f87171, #f59e0b)", margin: "10px auto 0", borderRadius: 2 }} />
      </div>

      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <Section type="futebol" events={STATIC_EVENTS.filter(e => e.type === "futebol")} selected={selected} onSelect={handleSelect} />
        <Section type="nba"     events={nbaEvents} selected={selected} onSelect={handleSelect} loading={nbaLoading} />
        <Section type="f1"      events={STATIC_EVENTS.filter(e => e.type === "f1")}      selected={selected} onSelect={handleSelect} />

        {selected && activeEvent && (
          <div style={{ marginTop: 8, background: "#0f0f0f", border: `1px solid ${activeColor.accent}33`, borderRadius: 14, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: `1px solid ${activeColor.accent}22`, background: `${activeColor.dim}55`, display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: activeColor.accent, boxShadow: `0 0 8px ${activeColor.accent}` }} />
              <span style={{ fontSize: 10, letterSpacing: 3, textTransform: "uppercase", color: activeColor.accent, fontFamily: "monospace" }}>
                Curiosidades · {activeEvent.title}
              </span>
            </div>
            <div style={{ padding: "16px" }}>
              {aiLoading && (
                <div style={{ textAlign: "center", padding: "24px 0" }}>
                  <div style={{ display: "inline-block", width: 22, height: 22, border: `2px solid ${activeColor.accent}33`, borderTop: `2px solid ${activeColor.accent}`, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  <div style={{ marginTop: 10, fontSize: 11, color: "#444", fontFamily: "monospace" }}>gerando curiosidades...</div>
                </div>
              )}
              {aiError && !aiLoading && (
                <div style={{ color: "#ef4444", fontSize: 13, textAlign: "center", padding: "12px 0" }}>
                  {aiError}<br />
                  <button onClick={() => { setCache(c => { const n={...c}; delete n[selected]; return n; }); handleSelect(selected); }}
                    style={{ marginTop: 10, background: "none", border: "1px solid #ef4444", color: "#ef4444", borderRadius: 6, padding: "4px 12px", cursor: "pointer", fontSize: 11, fontFamily: "monospace" }}>
                    tentar novamente
                  </button>
                </div>
              )}
              {!aiLoading && !aiError && cache[selected] && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {cache[selected].map((c, i) => (
                    <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <span style={{ fontSize: 10, fontFamily: "monospace", color: activeColor.accent, minWidth: 20, paddingTop: 3, opacity: 0.6 }}>{String(i+1).padStart(2,"0")}</span>
                      <p style={{ margin: 0, fontSize: 14, color: "#bbb", lineHeight: 1.65 }}>{c}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {!selected && <p style={{ textAlign: "center", color: "#2a2a2a", fontSize: 11, fontFamily: "monospace", marginTop: 8, letterSpacing: 1 }}>toque em um evento para ver as curiosidades</p>}
      </div>
    </div>
  );
}
