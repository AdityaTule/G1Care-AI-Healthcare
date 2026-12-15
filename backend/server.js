require('dotenv').config();
const express = require('express'), cors = require('cors');
const app = express(); app.use(cors()); app.use(express.json({ limit: '2mb' }));
const KEY = process.env.GEMINI_API_KEY, MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const SAFETY = 'You are G1Care, a health information assistant for India. Give general info, warning signs and first-aid steps only. Never diagnose or prescribe. For emergencies tell the user to call 112 immediately. Be brief and simple.';
async function gemini(system, text) {
  if (!KEY) { const e = new Error('GEMINI_API_KEY not set'); e.status = 503; throw e; }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text }] }] }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'Gemini error');
  return j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
}
const LANG = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
app.get('/api/health', (_, res) => res.json({ ok: true, ai: !!KEY }));
app.post('/api/chat', async (req, res) => {
  try { const { message, lang = 'en' } = req.body; if (!message) return res.status(400).json({ error: 'message required' });
    res.json({ reply: await gemini(`${SAFETY} Reply in ${LANG[lang] || 'English'}.`, message) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); } });
app.post('/api/explain-report', async (req, res) => {
  try { const { text, lang = 'en' } = req.body; if (!text) return res.status(400).json({ error: 'text required' });
    res.json({ explanation: await gemini(`${SAFETY} Explain the medical terms in this report in simple ${LANG[lang] || 'English'}. Do not diagnose; suggest discussing with a doctor.`, text) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); } });
app.listen(process.env.PORT || 4000, () => console.log('G1Care API up'));
