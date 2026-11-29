const MAP={а:'a',ә:'a',б:'b',в:'v',г:'g',ғ:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',қ:'q',л:'l',м:'m',н:'n',ң:'ng',о:'o',ө:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ұ:'u',ү:'u',ф:'f',х:'h',һ:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',і:'i',ь:'',э:'e',ю:'yu',я:'ya'};
const latin = s => [...s].map(c => { const m = MAP[c.toLowerCase()]; if (m === undefined) return c; return c === c.toLowerCase() ? m : m.charAt(0).toUpperCase() + m.slice(1); }).join('')
  .replace(/[^A-Za-z0-9 .,:;!?+\-\/()]/g, ' ').replace(/\s+/g, ' ').trim();

function buildSos({ lat, lon, people, vehicle, waterL, note }) {
  const missing = Object.entries({ lat, lon, people, vehicle, waterL })
    .filter(([, v]) => v === undefined || v === null || v === '' || Number.isNaN(v)).map(([k]) => k);
  if (missing.length) return { ok: false, missing };
  const la = Number(lat), lo = Number(lon);
  const bad = [];
  if (!(Math.abs(la) <= 90)) bad.push('lat');
  if (!(Math.abs(lo) <= 180)) bad.push('lon');
  if (bad.length) return { ok: false, missing: bad };
  const head = `SOS ${la.toFixed(5)},${lo.toFixed(5)} ppl:${people} car:${latin(vehicle).slice(0, 30)} water:${waterL}L `;
  const full = latin(note || '');
  const text = (head + full).slice(0, 160).trim();
  return { ok: true, text, length: text.length, truncated: head.length + full.length > 160 };
}
module.exports = { buildSos };
