import { useState, useEffect, useCallback } from "react";

// ─── Theme ────────────────────────────────────────────────────────────────────
const SPORT_COLORS = {
  Soccer:     { accent:"#34d399", bg:"rgba(52,211,153,0.10)",  glow:"rgba(52,211,153,0.18)"  },
  Basketball: { accent:"#fbbf24", bg:"rgba(251,191,36,0.10)",  glow:"rgba(251,191,36,0.18)"  },
  Volleyball: { accent:"#38bdf8", bg:"rgba(56,189,248,0.10)",  glow:"rgba(56,189,248,0.18)"  },
  Tennis:     { accent:"#f472b6", bg:"rgba(244,114,182,0.10)", glow:"rgba(244,114,182,0.18)" },
  Esport:     { accent:"#a78bfa", bg:"rgba(167,139,250,0.10)", glow:"rgba(167,139,250,0.18)" },
  default:    { accent:"#818cf8", bg:"rgba(129,140,248,0.10)", glow:"rgba(129,140,248,0.18)" },
};
const sportTheme  = s => SPORT_COLORS[s] || SPORT_COLORS.default;
const sportAccent = s => sportTheme(s).accent;
const SPORT_EMOJI = { Soccer:"⚽", Basketball:"🏀", Volleyball:"🏐", Tennis:"🎾", Esport:"🎮", default:"🏆" };
const sportEmoji  = s => SPORT_EMOJI[s] || SPORT_EMOJI.default;

// ─── Teams catalogue (hardcoded metadata, no match data) ──────────────────────
const TEAMS = [
  // Football
  { id:"tsdb_133701", apiId:"133701", source:"tsdb",      sport:"Soccer",     name:"PSG",                    league:"Ligue 1",                  country:"France",      badge:"https://www.thesportsdb.com/images/media/team/badge/xwpvry1448813197.png" },
  { id:"tsdb_133264", apiId:"133264", source:"tsdb",      sport:"Soccer",     name:"Équipe de France",        league:"International",            country:"France",      badge:"https://www.thesportsdb.com/images/media/team/badge/sqyppq1393766694.png" },
  // Basketball
  { id:"tsdb_133759", apiId:"133759", source:"tsdb",      sport:"Basketball", name:"San Antonio Spurs",       league:"NBA",                      country:"USA",         badge:"https://www.thesportsdb.com/images/media/team/badge/spurs.png" },
  { id:"tsdb_137264", apiId:"137264", source:"tsdb",      sport:"Basketball", name:"France Basketball",       league:"International",            country:"France",      badge:"https://www.thesportsdb.com/images/media/team/badge/france_basketball.png" },
  // Volleyball
  { id:"tsdb_vol_fr", apiId:"search", source:"tsdb",      sport:"Volleyball", name:"France Volleyball",       league:"International",            country:"France",      badge:"https://www.thesportsdb.com/images/media/team/badge/france_volleyball.png", searchQuery:"France Volleyball" },
  // Tennis
  { id:"tsdb_ten_hu", apiId:"search", source:"tsdb",      sport:"Tennis",     name:"Ugo Humbert",             league:"ATP Tour",                 country:"France",      badge:null, searchQuery:"Ugo Humbert" },
  { id:"tsdb_ten_mu", apiId:"search", source:"tsdb",      sport:"Tennis",     name:"Alexandre Müller",        league:"ATP Tour",                 country:"France",      badge:null, searchQuery:"Alexandre Muller" },
  { id:"tsdb_ten_mp", apiId:"search", source:"tsdb",      sport:"Tennis",     name:"Giovanni Mpetshi Perricard",league:"ATP Tour",               country:"France",      badge:null, searchQuery:"Mpetshi Perricard" },
  // Esport
  { id:"ps_gm_valo",  apiId:"gm",     source:"pandascore", sport:"Esport",    name:"Gentle Mates (Valorant)", league:"VCT EMEA",                 country:"France",      badge:"https://cdn.pandascore.co/images/team/image/128695/gentle_mates.png", game:"valorant" },
  { id:"ps_gm_lol",   apiId:"gm",     source:"pandascore", sport:"Esport",    name:"Gentle Mates (LoL)",      league:"LEC",                      country:"France",      badge:"https://cdn.pandascore.co/images/team/image/128695/gentle_mates.png", game:"lol"      },
  { id:"ps_gm_rl",    apiId:"gm",     source:"pandascore", sport:"Esport",    name:"Gentle Mates (RL)",       league:"RLCS",                     country:"France",      badge:"https://cdn.pandascore.co/images/team/image/128695/gentle_mates.png", game:"rl"       },
];

const TSDB_BASE = "https://www.thesportsdb.com/api/v1/json/1";
const PS_BASE   = "https://api.pandascore.co";
const PS_KEY    = "Ko6OaIEjRtBtA-ay-UMLrzBmhRToc10WOZ9u3A9-ps6xKNUALWo";

// ─── Date helpers ─────────────────────────────────────────────────────────────
function toDateKey(dateStr) {
  if (!dateStr) return null;
  // Accept ISO strings and YYYY-MM-DD
  const d = new Date(dateStr);
  if (isNaN(d)) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function dayKey(y, m, d) {
  return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}
const fmt  = d => d ? new Date(d).toLocaleDateString("fr-FR", { weekday:"short", day:"numeric", month:"short", year:"numeric" }) : "TBD";
const fmtT = d => { if (!d) return ""; try { return new Date(d).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" }); } catch { return ""; } };

// ─── API fetchers ─────────────────────────────────────────────────────────────
async function fetchTSDB(team) {
  // Teams with a real numeric ID: use eventsnext
  if (team.apiId !== "search") {
    const url = `${TSDB_BASE}/eventsnext.php?id=${team.apiId}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (data.events || []).map(e => ({
      id:       e.idEvent,
      date:     e.dateEvent,
      dateKey:  toDateKey(e.dateEvent),
      time:     e.strTime,
      home:     e.strHomeTeam,
      away:     e.strAwayTeam,
      league:   e.strLeague,
      round:    e.intRound ? `Round ${e.intRound}` : e.strSeason,
      venue:    e.strVenue,
      tv:       e.strTVStation,
      sport:    team.sport,
      teamName: team.name,
      accent:   sportAccent(team.sport),
    }));
  }

  // Search-based teams (volleyball, tennis players)
  const url = `${TSDB_BASE}/searchteams.php?t=${encodeURIComponent(team.searchQuery)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data.teams || !data.teams.length) return [];
  const realId = data.teams[0].idTeam;
  const url2 = `${TSDB_BASE}/eventsnext.php?id=${realId}`;
  const res2 = await fetch(url2);
  if (!res2.ok) throw new Error(`HTTP ${res2.status}`);
  const data2 = await res2.json();
  return (data2.events || []).map(e => ({
    id:       e.idEvent,
    date:     e.dateEvent,
    dateKey:  toDateKey(e.dateEvent),
    time:     e.strTime,
    home:     e.strHomeTeam,
    away:     e.strAwayTeam,
    league:   e.strLeague,
    round:    e.intRound ? `Round ${e.intRound}` : e.strSeason,
    venue:    e.strVenue,
    tv:       e.strTVStation,
    sport:    team.sport,
    teamName: team.name,
    accent:   sportAccent(team.sport),
  }));
}

const PS_GAME_PATH = { valorant:"/valorant", lol:"/lol", rl:"/rl" };
async function fetchPandaScore(team) {
  const path = PS_GAME_PATH[team.game];
  if (!path) return [];
  const url = `${PS_BASE}${path}/matches/upcoming?filter[opponent_id]=127695&page[size]=10`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${PS_KEY}` },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map(m => {
    const opp = (m.opponents || []).find(o => o.opponent?.name !== "Gentle Mates");
    return {
      id:       String(m.id),
      date:     m.scheduled_at,
      dateKey:  toDateKey(m.scheduled_at),
      time:     m.scheduled_at,
      home:     "Gentle Mates",
      away:     opp?.opponent?.name || "TBD",
      league:   m.league?.name || "",
      round:    m.serie?.full_name || m.tournament?.name || "",
      venue:    "",
      tv:       m.streams_list?.[0]?.raw_url || "",
      sport:    "Esport",
      teamName: team.name,
      accent:   sportAccent("Esport"),
    };
  });
}

// ─── useTeamEvents hook ───────────────────────────────────────────────────────
function useTeamEvents(teams) {
  const [results, setResults] = useState({}); // teamId -> { status, events, error }

  useEffect(() => {
    if (!teams.length) return;
    // init loading states
    const init = {};
    teams.forEach(t => { init[t.id] = { status:"loading", events:[], error:null }; });
    setResults(init);

    teams.forEach(async team => {
      try {
        let events;
        if (team.source === "pandascore") {
          events = await fetchPandaScore(team);
        } else {
          events = await fetchTSDB(team);
        }
        setResults(prev => ({ ...prev, [team.id]: { status:"ok", events, error:null } }));
      } catch (err) {
        const isCors = err instanceof TypeError; // fetch network errors are TypeErrors
        setResults(prev => ({
          ...prev,
          [team.id]: {
            status: isCors ? "cors" : "error",
            events: [],
            error: isCors
              ? `Deploy to Vercel to enable live data for ${team.name}`
              : `Erreur : ${err.message}`,
          },
        }));
      }
    });
  }, [teams.map(t=>t.id).join(",")]);

  return results;
}

// ─── Storage helpers ──────────────────────────────────────────────────────────
const ls    = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const lsSet = (k, v)  => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2400); return () => clearTimeout(t); }, [onDone]);
  return (
    <div style={{
      position:"fixed", bottom:96, left:"50%", transform:"translateX(-50%)",
      background:"rgba(15,15,25,0.96)", border:"1px solid rgba(255,255,255,0.10)",
      borderRadius:100, padding:"10px 22px", color:"#fff", fontSize:13,
      fontFamily:"'DM Sans',system-ui,sans-serif", fontWeight:500,
      zIndex:999, whiteSpace:"nowrap", backdropFilter:"blur(20px)",
      animation:"toastIn 0.3s cubic-bezier(0.34,1.56,0.64,1)",
      boxShadow:"0 8px 32px rgba(0,0,0,0.4)",
    }}>{msg}</div>
  );
}

// ─── Match Card ───────────────────────────────────────────────────────────────
function MatchCard({ ev, compact }) {
  const theme = sportTheme(ev.sport);
  const timeStr = ev.time && ev.time.length > 10 ? fmtT(ev.time) : ev.time?.slice(0,5) || "";
  return (
    <div style={{
      background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)",
      borderRadius:16, padding: compact ? "14px 16px" : "18px 20px", marginBottom:10,
      position:"relative", overflow:"hidden", transition:"transform 0.15s,border-color 0.15s",
    }}
      onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.13)";e.currentTarget.style.transform="translateY(-1px)";}}
      onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.07)";e.currentTarget.style.transform="translateY(0)";}}
    >
      <div style={{ position:"absolute", left:0, top:0, bottom:0, width:3, background:theme.accent, borderRadius:"16px 0 0 16px" }}/>
      <div style={{ position:"absolute", left:0, top:0, bottom:0, width:60, background:`linear-gradient(90deg,${theme.glow},transparent)`, pointerEvents:"none" }}/>
      <div style={{ display:"flex", alignItems:"center", gap:14, paddingLeft:8 }}>
        <div style={{ width:42, height:42, borderRadius:12, flexShrink:0, background:theme.bg, border:`1px solid ${theme.accent}30`, display:"grid", placeItems:"center", fontSize:20 }}>
          {sportEmoji(ev.sport)}
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <span style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:theme.accent, fontFamily:"'DM Mono',monospace" }}>{ev.sport}</span>
            {ev.round && <span style={{ fontSize:10, color:"rgba(255,255,255,0.28)" }}>· {ev.round}</span>}
          </div>
          <div style={{ fontSize: compact?13:14, fontWeight:600, color:"#f1f0f5", lineHeight:1.3, marginBottom:5, fontFamily:"'DM Sans',system-ui,sans-serif", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            {ev.home}<span style={{ color:"rgba(255,255,255,0.25)", fontWeight:400, margin:"0 7px", fontSize:12 }}>vs</span>{ev.away}
          </div>
          <div style={{ fontSize:11, color:"rgba(255,255,255,0.38)", fontFamily:"'DM Sans',system-ui,sans-serif", display:"flex", flexWrap:"wrap", gap:"2px 10px" }}>
            <span style={{ color:"rgba(255,255,255,0.55)" }}>{fmt(ev.date)}{timeStr ? ` · ${timeStr}` : ""}</span>
            {ev.league && <span>· {ev.league}</span>}
          </div>
          {!compact && (
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.28)", marginTop:5, display:"flex", gap:12, flexWrap:"wrap", fontFamily:"'DM Sans',system-ui,sans-serif" }}>
              {ev.venue && <span>📍 {ev.venue}</span>}
              {ev.tv    && <span>📺 {ev.tv}</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Error Card ───────────────────────────────────────────────────────────────
function ErrorCard({ team, message, isCors }) {
  const theme = sportTheme(team.sport);
  return (
    <div style={{
      background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)",
      borderLeft:`3px solid ${theme.accent}60`, borderRadius:14, padding:"14px 16px",
      marginBottom:10, paddingLeft:20,
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
        <span style={{ fontSize:16 }}>{isCors ? "🔒" : "⚠️"}</span>
        <span style={{ fontSize:13, fontWeight:600, color:"rgba(255,255,255,0.6)", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{team.name}</span>
      </div>
      <p style={{ fontSize:12, color:"rgba(255,255,255,0.35)", fontFamily:"'DM Sans',system-ui,sans-serif", lineHeight:1.5 }}>{message}</p>
    </div>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:14, padding:"18px 18px", marginBottom:10 }}>
      {[100,70,55].map((w,i) => (
        <div key={i} style={{ width:`${w}%`, height: i===0?14:10, borderRadius:6, background:"rgba(255,255,255,0.06)", marginBottom: i<2?10:0, animation:"pulse 1.6s ease-in-out infinite", animationDelay:`${i*0.1}s` }}/>
      ))}
    </div>
  );
}

// ─── Teams Screen (replaces old Search screen) ────────────────────────────────
function TeamsScreen({ followed, setFollowed, setToast }) {
  const grouped = TEAMS.reduce((acc, t) => {
    (acc[t.sport] = acc[t.sport] || []).push(t);
    return acc;
  }, {});

  const toggle = team => {
    const isIn = followed.includes(team.id);
    const next = isIn ? followed.filter(id => id !== team.id) : [...followed, team.id];
    setFollowed(next); lsSet("followed_v2", next);
    setToast(isIn ? `✕ Retiré : ${team.name}` : `✓ Suivi : ${team.name}`);
  };

  return (
    <div style={{ padding:"0 16px 96px" }}>
      {Object.entries(grouped).map(([sport, teams]) => {
        const theme = sportTheme(sport);
        return (
          <div key={sport} style={{ marginBottom:28 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
              <span style={{ fontSize:18 }}>{sportEmoji(sport)}</span>
              <span style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:theme.accent, fontFamily:"'DM Mono',monospace" }}>{sport}</span>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {teams.map(team => {
                const active = followed.includes(team.id);
                return (
                  <div key={team.id} style={{
                    background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)",
                    borderRadius:14, padding:"12px 14px", display:"flex", alignItems:"center", gap:13,
                    transition:"border-color 0.15s",
                  }}
                    onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(255,255,255,0.12)"}
                    onMouseLeave={e=>e.currentTarget.style.borderColor="rgba(255,255,255,0.07)"}
                  >
                    <div style={{ position:"relative", flexShrink:0 }}>
                      {team.badge
                        ? <img src={team.badge} alt="" style={{ width:44, height:44, objectFit:"contain", borderRadius:10, background:"rgba(255,255,255,0.04)" }} onError={e=>{e.target.style.display="none";}} />
                        : <div style={{ width:44, height:44, borderRadius:10, background:theme.bg, border:`1px solid ${theme.accent}30`, display:"grid", placeItems:"center", fontSize:22 }}>{sportEmoji(sport)}</div>}
                      <div style={{ position:"absolute", bottom:-2, right:-2, width:11, height:11, borderRadius:"50%", background:theme.accent, border:"2px solid #090912" }}/>
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:600, color:"#e8e6f0", fontFamily:"'DM Sans',system-ui,sans-serif", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{team.name}</div>
                      <div style={{ fontSize:11, color:"rgba(255,255,255,0.32)", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{team.league} · {team.country}</div>
                    </div>
                    <button onClick={()=>toggle(team)} style={{
                      background: active ? `${theme.accent}20` : "transparent",
                      border: active ? `1px solid ${theme.accent}50` : "1px solid rgba(255,255,255,0.12)",
                      borderRadius:100, padding:"6px 14px",
                      color: active ? theme.accent : "rgba(255,255,255,0.7)",
                      fontFamily:"'DM Sans',system-ui,sans-serif", fontSize:12, fontWeight:600,
                      cursor:"pointer", transition:"all 0.2s", flexShrink:0,
                    }}>
                      {active ? "✓ Suivi" : "+ Suivre"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Calendar Screen ──────────────────────────────────────────────────────────
function CalendarScreen({ followed }) {
  const followedTeams = TEAMS.filter(t => followed.includes(t.id));
  const allResults    = useTeamEvents(followedTeams);

  const today = new Date();
  const [view,       setView]  = useState("month");
  const [year,       setYear]  = useState(today.getFullYear());
  const [month,      setMonth] = useState(today.getMonth());
  const [weekOffset, setWeekO] = useState(0);
  const [selectedDay,setSel]   = useState(null);

  // Build events-by-date map and collect errors
  const eventsByDate = {};
  const errorEntries = [];
  followedTeams.forEach(team => {
    const r = allResults[team.id];
    if (!r) return;
    if (r.status === "cors" || r.status === "error") {
      errorEntries.push({ team, message: r.error, isCors: r.status === "cors" });
      return;
    }
    (r.events || []).forEach(ev => {
      if (!ev.dateKey) return;
      (eventsByDate[ev.dateKey] = eventsByDate[ev.dateKey] || []).push(ev);
    });
  });

  const loadingTeams = followedTeams.filter(t => allResults[t.id]?.status === "loading");
  const allUpcoming  = Object.entries(eventsByDate).sort(([a],[b])=>a.localeCompare(b)).flatMap(([,evs])=>evs);

  const DAYS   = ["Di","Lu","Ma","Me","Je","Ve","Sa"];
  const MONTHS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const prevMonth   = () => { month===0?(setMonth(11),setYear(y=>y-1)):setMonth(m=>m-1); setSel(null); };
  const nextMonth   = () => { month===11?(setMonth(0),setYear(y=>y+1)):setMonth(m=>m+1); setSel(null); };

  const weekStart = new Date(today);
  weekStart.setHours(0,0,0,0);
  weekStart.setDate(today.getDate() - today.getDay() + weekOffset * 7);
  const weekDays = [...Array(7)].map((_,i)=>{ const d=new Date(weekStart); d.setDate(weekStart.getDate()+i); return d; });

  const selectedEvents = selectedDay ? (eventsByDate[selectedDay] || []) : [];
  const tk = todayKey();

  const GP = ({ children, style={} }) => (
    <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:18, ...style }}>{children}</div>
  );

  return (
    <div style={{ padding:"0 16px 96px" }}>
      {/* View toggle */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <div style={{ display:"flex", gap:2, background:"rgba(255,255,255,0.04)", borderRadius:12, border:"1px solid rgba(255,255,255,0.07)", padding:3 }}>
          {["month","week"].map(v=>(
            <button key={v} onClick={()=>{setView(v);setSel(null);}} style={{ padding:"6px 16px", borderRadius:9, fontFamily:"'DM Sans',system-ui,sans-serif", fontSize:12, fontWeight:600, cursor:"pointer", border:"none", transition:"all 0.2s", background:view===v?"rgba(255,255,255,0.09)":"transparent", color:view===v?"#e8e6f0":"rgba(255,255,255,0.35)" }}>
              {v==="month"?"Mois":"Semaine"}
            </button>
          ))}
        </div>
        <span style={{ fontSize:11, color:"rgba(255,255,255,0.25)", fontFamily:"'DM Mono',monospace" }}>
          {allUpcoming.length} event{allUpcoming.length!==1?"s":""}
        </span>
      </div>

      {/* Month grid */}
      {view==="month" && (
        <GP style={{ padding:18, marginBottom:16 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
            <button onClick={prevMonth} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.35)", fontSize:20, cursor:"pointer", lineHeight:1 }}>‹</button>
            <span style={{ fontWeight:700, fontSize:15, color:"#e8e6f0", fontFamily:"'DM Sans',system-ui,sans-serif", letterSpacing:"-0.01em" }}>{MONTHS[month]} {year}</span>
            <button onClick={nextMonth} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.35)", fontSize:20, cursor:"pointer", lineHeight:1 }}>›</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", marginBottom:10 }}>
            {DAYS.map(d=><div key={d} style={{ textAlign:"center", fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.2)", textTransform:"uppercase", letterSpacing:"0.06em", paddingBottom:8, fontFamily:"'DM Mono',monospace" }}>{d}</div>)}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
            {[...Array(firstDay)].map((_,i)=><div key={"e"+i}/>)}
            {[...Array(daysInMonth)].map((_,i)=>{
              const d  = i+1;
              const k  = dayKey(year,month,d);
              const evs= eventsByDate[k]||[];
              const isToday = k===tk;
              const isSel   = k===selectedDay;
              const colors  = [...new Set(evs.map(e=>e.accent).filter(Boolean))].slice(0,3);
              return (
                <div key={d} onClick={()=>setSel(isSel?null:k)} style={{ aspectRatio:"1", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:10, cursor:"pointer", background:isSel?"rgba(255,255,255,0.12)":isToday?"rgba(255,255,255,0.07)":"transparent", border:isSel?"1px solid rgba(255,255,255,0.2)":isToday?"1px solid rgba(255,255,255,0.12)":"1px solid transparent", transition:"all 0.15s" }}>
                  <span style={{ fontSize:13, lineHeight:1, fontWeight:isToday?700:400, color:isSel?"#fff":isToday?"#fff":"rgba(255,255,255,0.55)", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{d}</span>
                  {colors.length>0 && <div style={{ display:"flex", gap:2, marginTop:3 }}>{colors.map((c,ci)=><div key={ci} style={{ width:4, height:4, borderRadius:"50%", background:c }}/>)}</div>}
                </div>
              );
            })}
          </div>
        </GP>
      )}

      {/* Week grid */}
      {view==="week" && (
        <GP style={{ padding:18, marginBottom:16 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <button onClick={()=>{setWeekO(o=>o-1);setSel(null);}} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.35)", fontSize:20, cursor:"pointer" }}>‹</button>
            <span style={{ fontWeight:600, fontSize:13, color:"#e8e6f0", fontFamily:"'DM Sans',system-ui,sans-serif" }}>
              {weekDays[0].toLocaleDateString("fr-FR",{day:"numeric",month:"short"})} – {weekDays[6].toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"})}
            </span>
            <button onClick={()=>{setWeekO(o=>o+1);setSel(null);}} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.35)", fontSize:20, cursor:"pointer" }}>›</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
            {weekDays.map((d,i)=>{
              const k   = dayKey(d.getFullYear(),d.getMonth(),d.getDate());
              const evs = eventsByDate[k]||[];
              const isToday = d.toDateString()===today.toDateString();
              const isSel   = k===selectedDay;
              const colors  = [...new Set(evs.map(e=>e.accent).filter(Boolean))].slice(0,3);
              return (
                <div key={i} onClick={()=>setSel(isSel?null:k)} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, padding:"12px 4px", borderRadius:12, cursor:"pointer", background:isSel?"rgba(255,255,255,0.1)":isToday?"rgba(255,255,255,0.06)":"transparent", border:isSel?"1px solid rgba(255,255,255,0.18)":isToday?"1px solid rgba(255,255,255,0.1)":"1px solid transparent", transition:"all 0.15s" }}>
                  <span style={{ fontSize:10, color:"rgba(255,255,255,0.28)", fontWeight:700, textTransform:"uppercase", fontFamily:"'DM Mono',monospace" }}>{DAYS[d.getDay()]}</span>
                  <span style={{ fontSize:16, fontWeight:isToday?700:500, color:isSel?"#fff":isToday?"#fff":"rgba(255,255,255,0.65)", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{d.getDate()}</span>
                  <div style={{ display:"flex", gap:2, minHeight:6 }}>{colors.map((c,ci)=><div key={ci} style={{ width:4, height:4, borderRadius:"50%", background:c }}/>)}</div>
                </div>
              );
            })}
          </div>
        </GP>
      )}

      {/* Empty state */}
      {followedTeams.length===0 && (
        <div style={{ textAlign:"center", padding:"40px 20px" }}>
          <div style={{ fontSize:44, marginBottom:12 }}>📅</div>
          <p style={{ color:"rgba(255,255,255,0.3)", fontSize:14, fontFamily:"'DM Sans',system-ui,sans-serif", lineHeight:1.6 }}>
            Suis des équipes dans l'onglet<br/>Teams pour voir leur calendrier.
          </p>
        </div>
      )}

      {/* API errors / CORS notices */}
      {errorEntries.length > 0 && (
        <div style={{ marginBottom:16 }}>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, marginBottom:12, fontFamily:"'DM Mono',monospace" }}>Infos API</p>
          {errorEntries.map((e,i)=><ErrorCard key={i} {...e}/>)}
        </div>
      )}

      {/* Selected day */}
      {selectedDay && (
        <div style={{ marginBottom:16 }}>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, marginBottom:12, fontFamily:"'DM Mono',monospace" }}>{fmt(selectedDay)}</p>
          {selectedEvents.length===0
            ? <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:14, padding:"20px", textAlign:"center" }}>
                <p style={{ color:"rgba(255,255,255,0.25)", fontSize:13, fontFamily:"'DM Sans',system-ui,sans-serif" }}>Aucun match ce jour pour tes équipes</p>
              </div>
            : selectedEvents.map((ev,i)=><MatchCard key={i} ev={ev}/>)
          }
        </div>
      )}

      {/* Loading skeletons */}
      {!selectedDay && loadingTeams.length > 0 && (
        <div style={{ marginBottom:16 }}>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, marginBottom:12, fontFamily:"'DM Mono',monospace" }}>
            Chargement… ({loadingTeams.map(t=>t.name).join(", ")})
          </p>
          {loadingTeams.slice(0,3).map((_,i)=><Skeleton key={i}/>)}
        </div>
      )}

      {/* Upcoming list */}
      {!selectedDay && allUpcoming.length > 0 && (
        <div>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, marginBottom:12, fontFamily:"'DM Mono',monospace" }}>Prochains matchs</p>
          {allUpcoming.slice(0,25).map((ev,i)=><MatchCard key={i} ev={ev} compact/>)}
        </div>
      )}
    </div>
  );
}

// ─── Settings Screen ──────────────────────────────────────────────────────────
function SettingsScreen({ followed, setFollowed }) {
  const clear = () => { setFollowed([]); lsSet("followed_v2",[]); };
  const remove = id => { const n=followed.filter(x=>x!==id); setFollowed(n); lsSet("followed_v2",n); };
  const followedTeams = TEAMS.filter(t=>followed.includes(t.id));
  return (
    <div style={{ padding:"0 16px 96px" }}>
      <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:18, overflow:"hidden", marginBottom:16 }}>
        <div style={{ padding:"14px 16px 12px", borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.25)", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, fontFamily:"'DM Mono',monospace" }}>
            Équipes suivies · {followedTeams.length}
          </p>
        </div>
        {followedTeams.length===0 && (
          <div style={{ padding:"24px 16px", textAlign:"center" }}>
            <p style={{ color:"rgba(255,255,255,0.25)", fontSize:13, fontFamily:"'DM Sans',system-ui,sans-serif" }}>Aucune équipe suivie.</p>
          </div>
        )}
        {followedTeams.map((t,i)=>{
          const color = sportAccent(t.sport);
          return (
            <div key={t.id} style={{ display:"flex", alignItems:"center", gap:13, padding:"12px 16px", borderBottom:i<followedTeams.length-1?"1px solid rgba(255,255,255,0.05)":"none" }}>
              <div style={{ width:36, height:36, borderRadius:10, background:`${color}18`, border:`1px solid ${color}30`, display:"grid", placeItems:"center", fontSize:16, flexShrink:0 }}>{sportEmoji(t.sport)}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:600, color:"#e8e6f0", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{t.name}</div>
                <div style={{ fontSize:11, color:"rgba(255,255,255,0.3)", fontFamily:"'DM Sans',system-ui,sans-serif" }}>{t.sport} · {t.league}</div>
              </div>
              <button onClick={()=>remove(t.id)} style={{ background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.18)", borderRadius:100, padding:"6px 14px", color:"#f87171", fontFamily:"'DM Sans',system-ui,sans-serif", fontSize:12, fontWeight:600, cursor:"pointer" }}>Retirer</button>
            </div>
          );
        })}
      </div>
      {followedTeams.length>0&&(
        <button onClick={clear} style={{ width:"100%", padding:14, borderRadius:14, background:"rgba(239,68,68,0.06)", border:"1px solid rgba(239,68,68,0.16)", color:"#f87171", fontFamily:"'DM Sans',system-ui,sans-serif", fontSize:14, fontWeight:600, cursor:"pointer" }}>
          Tout retirer
        </button>
      )}
      <div style={{ marginTop:36, textAlign:"center" }}>
        <p style={{ fontSize:11, color:"rgba(255,255,255,0.15)", lineHeight:2, fontFamily:"'DM Sans',system-ui,sans-serif" }}>
          Données : TheSportsDB (libre) + PandaScore<br/>
          Préférences stockées en local · Déployer sur Vercel pour l'accès live
        </p>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,      setTab]      = useState("teams");
  const [followed, setFollowed] = useState(()=>ls("followed_v2",[]));
  const [toast,    setToast]    = useState(null);

  const NAV = [
    { id:"teams",    icon:"🏟", label:"Équipes" },
    { id:"calendar", icon:"📅", label:"Calendrier" },
    { id:"settings", icon:"⚙️", label:"Réglages" },
  ];

  return (
    <div style={{ minHeight:"100vh", background:"#090912", color:"#e8e6f0", fontFamily:"'DM Sans',system-ui,sans-serif", position:"relative", overflowX:"hidden" }}>
      {/* Orbs */}
      <div style={{ position:"fixed", top:-120, left:-80, width:360, height:360, borderRadius:"50%", background:"radial-gradient(circle,rgba(99,102,241,0.07) 0%,transparent 70%)", pointerEvents:"none" }}/>
      <div style={{ position:"fixed", top:60, right:-100, width:280, height:280, borderRadius:"50%", background:"radial-gradient(circle,rgba(52,211,153,0.05) 0%,transparent 70%)", pointerEvents:"none" }}/>
      <div style={{ position:"fixed", bottom:80, left:-60, width:240, height:240, borderRadius:"50%", background:"radial-gradient(circle,rgba(168,85,247,0.05) 0%,transparent 70%)", pointerEvents:"none" }}/>

      {/* Header */}
      <div style={{ padding:"54px 20px 18px", display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
        <div>
          <p style={{ fontSize:10, color:"rgba(255,255,255,0.2)", textTransform:"uppercase", letterSpacing:"0.14em", fontWeight:700, marginBottom:4, fontFamily:"'DM Mono',monospace" }}>SportsTrack</p>
          <h1 style={{ fontSize:28, fontWeight:800, color:"#f1f0f5", letterSpacing:"-0.6px", lineHeight:1, fontFamily:"'DM Sans',system-ui,sans-serif" }}>
            {tab==="teams"?"Équipes":tab==="calendar"?"Calendrier":"Réglages"}
          </h1>
        </div>
        {tab==="calendar" && followed.length>0 && (
          <div style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:100, padding:"5px 12px" }}>
            <span style={{ fontSize:11, color:"rgba(255,255,255,0.4)", fontFamily:"'DM Mono',monospace" }}>{followed.length} suivis</span>
          </div>
        )}
      </div>

      {tab==="teams"    && <TeamsScreen    followed={followed} setFollowed={setFollowed} setToast={setToast}/>}
      {tab==="calendar" && <CalendarScreen followed={followed}/>}
      {tab==="settings" && <SettingsScreen followed={followed} setFollowed={setFollowed}/>}

      {/* Bottom nav */}
      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"rgba(9,9,18,0.9)", backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", borderTop:"1px solid rgba(255,255,255,0.06)", display:"flex", padding:"10px 0 28px" }}>
        {NAV.map(n=>{
          const active = tab===n.id;
          return (
            <button key={n.id} onClick={()=>setTab(n.id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4, background:"none", border:"none", cursor:"pointer", padding:"4px 0", transition:"all 0.2s" }}>
              <div style={{ width:42, height:32, borderRadius:10, display:"grid", placeItems:"center", background:active?"rgba(255,255,255,0.09)":"transparent", transition:"background 0.2s" }}>
                <span style={{ fontSize:18, filter:active?"none":"grayscale(1) opacity(0.35)", transition:"filter 0.2s" }}>{n.icon}</span>
              </div>
              <span style={{ fontSize:10, fontWeight:600, letterSpacing:"0.04em", color:active?"#e8e6f0":"rgba(255,255,255,0.28)", fontFamily:"'DM Sans',system-ui,sans-serif", transition:"color 0.2s" }}>{n.label}</span>
            </button>
          );
        })}
      </div>

      {toast && <Toast msg={toast} onDone={()=>setToast(null)}/>}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&family=DM+Mono:wght@400;500;700&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
        ::-webkit-scrollbar { display:none; }
        @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(8px) scale(0.95)} to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)} }
      `}</style>
    </div>
  );
}
