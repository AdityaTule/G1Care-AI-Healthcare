import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Linking, Alert, StyleSheet, useColorScheme, ActivityIndicator, Share, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import * as SMS from 'expo-sms';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HELPLINES, FIRST_AID, detectIntent } from './src/data';

const API = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
type Tab = 'Home' | 'Explore' | 'SOS' | 'AI' | 'Profile';
type Prof = { name: string; blood: string; allergies: string; conditions: string; contacts: string };
const EMPTY: Prof = { name: '', blood: '', allergies: '', conditions: '', contacts: '' };
const call = (n: string) => Linking.openURL(`tel:${n}`);
async function getLoc() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (p.status !== 'granted') throw new Error('Location permission denied');
  return (await Location.getCurrentPositionAsync({})).coords;
}
const dist = (a: number, b: number, c: number, d: number) => { const R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

export default function App() {
  const dark = useColorScheme() === 'dark';
  const C = dark ? { bg: '#0A1628', card: '#12233D', tx: '#fff', sub: '#9FB3C8' } : { bg: '#F2F8F9', card: '#fff', tx: '#0B2545', sub: '#5B6B7B' };
  const [tab, setTab] = useState<Tab>('Home');
  const [prof, setProf] = useState<Prof>(EMPTY);
  const [onboard, setOnboard] = useState(false);
  useEffect(() => { (async () => {
    const p = await AsyncStorage.getItem('prof'); if (p) setProf(JSON.parse(p));
    setOnboard((await AsyncStorage.getItem('seen')) !== '1'); })(); }, []);
  const save = async (p: Prof) => { setProf(p); await AsyncStorage.setItem('prof', JSON.stringify(p)); };
  const S = styles(C);
  if (onboard) return (
    <View style={[S.page, { justifyContent: 'center', padding: 28 }]}><StatusBar style="auto" />
      <Text style={S.logo}>G1Care</Text><Text style={S.h1}>Your Health. Your Safety. One Tap Away.</Text>
      <Text style={S.sub}>• One-tap SOS with location sharing{'\n'}• Nearby hospitals & pharmacies{'\n'}• AI health guidance (EN/HI/MR){'\n'}• Offline first-aid & Medical ID{'\n\n'}G1Care gives information only. It does not replace a doctor and never contacts emergency services for you: it opens your dialer/SMS and you confirm.</Text>
      <TouchableOpacity style={S.btn} onPress={async () => { await AsyncStorage.setItem('seen', '1'); setOnboard(false); }}><Text style={S.btnT}>Get started</Text></TouchableOpacity></View>);
  return (
    <View style={S.page}><StatusBar style="auto" />
      <View style={{ flex: 1 }}>
        {tab === 'Home' && <Home S={S} go={setTab} prof={prof} />}
        {tab === 'Explore' && <Explore S={S} />}
        {tab === 'SOS' && <SOS S={S} prof={prof} />}
        {tab === 'AI' && <Assistant S={S} go={setTab} />}
        {tab === 'Profile' && <Profile S={S} prof={prof} save={save} />}
      </View>
      <View style={S.nav}>{(['Home', 'Explore', 'SOS', 'AI', 'Profile'] as Tab[]).map(t => (
        <TouchableOpacity key={t} style={S.navI} onPress={() => setTab(t)}>
          <Text style={[S.navT, tab === t && { color: '#0FA3A3', fontWeight: '800' }, t === 'SOS' && { color: '#E5383B', fontWeight: '800' }]}>
            {({ Home: '🏠', Explore: '🧭', SOS: '🆘', AI: '🤖', Profile: '👤' })[t]}{'\n'}{t === 'AI' ? 'Assistant' : t}</Text></TouchableOpacity>))}</View></View>);
}

function Home({ S, go, prof }: any) {
  const [open, setOpen] = useState<string | null>(null);
  return <ScrollView contentContainerStyle={{ padding: 18 }}>
    <View style={S.hero}><Text style={S.heroT}>Hello{prof.name ? `, ${prof.name}` : ''} 👋</Text><Text style={{ color: '#CFF' }}>Your Health. Your Safety. One Tap Away.</Text></View>
    <View style={S.row}>{[['🆘 SOS', 'SOS'], ['🏥 Nearby', 'Explore'], ['🤖 Ask AI', 'AI'], ['🪪 Medical ID', 'Profile']].map(([l, t]) =>
      <TouchableOpacity key={l} style={S.tile} onPress={() => go(t)}><Text style={S.tileT}>{l}</Text></TouchableOpacity>)}</View>
    <Text style={S.h2}>Offline first-aid <Text style={S.badge}> works without internet </Text></Text>
    {Object.entries(FIRST_AID).map(([k, v]) => <TouchableOpacity key={k} style={S.card} onPress={() => setOpen(open === k ? null : k)}>
      <Text style={S.cardT}>{v.title}</Text>{open === k && v.steps.map((s, i) => <Text key={i} style={S.sub}>{i + 1}. {s}</Text>)}</TouchableOpacity>)}
    <Text style={S.h2}>Emergency helplines</Text>
    {HELPLINES.map(h => <TouchableOpacity key={h.num} style={[S.card, S.rowB]} onPress={() => call(h.num)}><Text style={S.cardT}>{h.n}</Text><Text style={{ color: '#0FA3A3', fontWeight: '800' }}>📞 {h.num}</Text></TouchableOpacity>)}
  </ScrollView>;
}

function SOS({ S, prof }: any) {
  const [n, setN] = useState<number | null>(null); const [msg, setMsg] = useState('');
  const timer = useRef<any>(null);
  useEffect(() => { if (n === null) return; if (n === 0) { setN(null); fire(); return; }
    timer.current = setTimeout(() => setN(n - 1), 1000); return () => clearTimeout(timer.current); }, [n]);
  async function fire() {
    let link = 'Location unavailable';
    try { const c = await getLoc(); link = `https://maps.google.com/?q=${c.latitude},${c.longitude}`; } catch (e: any) { setMsg(e.message); }
    const nums = prof.contacts.split(',').map((x: string) => x.trim()).filter(Boolean);
    const body = `EMERGENCY: ${prof.name || 'I'} need help. Location: ${link}. Blood group: ${prof.blood || 'n/a'}`;
    if (nums.length && await SMS.isAvailableAsync()) { await SMS.sendSMSAsync(nums, body); setMsg('SMS composer opened. Please press send. Nothing has been sent automatically.'); }
    else if (!nums.length) setMsg('No emergency contacts saved. Add them in Profile.');
    Alert.alert('Call 112?', 'This opens your dialer. G1Care does not contact emergency services itself.', [{ text: 'Cancel' }, { text: 'Open dialer', onPress: () => call('112') }]);
  }
  return <View style={[S.page, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
    <TouchableOpacity style={S.sos} onPress={() => setN(5)}><Text style={S.sosT}>{n === null ? 'SOS' : n}</Text></TouchableOpacity>
    <Text style={S.sub}>{n === null ? 'Tap to start a 5-second countdown' : 'Sending in ' + n + 's…'}</Text>
    {n !== null && <TouchableOpacity style={[S.btn, { backgroundColor: '#555' }]} onPress={() => { setN(null); setMsg('Cancelled'); }}><Text style={S.btnT}>Cancel (accidental press)</Text></TouchableOpacity>}
    {!!msg && <Text style={[S.sub, { marginTop: 16, textAlign: 'center' }]}>{msg}</Text>}
  </View>;
}

const TYPES: Record<string, string> = { hospital: 'amenity=hospital', pharmacy: 'amenity=pharmacy', clinic: 'amenity=clinic', 'blood bank': 'amenity=blood_donation' };
function Explore({ S }: any) {
  const [type, setType] = useState('hospital'); const [items, setItems] = useState<any[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function load(t = type) {
    setBusy(true); setErr('');
    try { const c = await getLoc(); const [k, v] = TYPES[t].split('=');
      const q = `[out:json][timeout:20];nwr["${k}"="${v}"](around:5000,${c.latitude},${c.longitude});out center 25;`;
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q) });
      const j = await r.json();
      setItems(j.elements.map((e: any) => { const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
        return { id: e.id, name: e.tags?.name || `Unnamed ${t}`, phone: e.tags?.phone || e.tags?.['contact:phone'], la, lo, d: dist(c.latitude, c.longitude, la, lo) }; }).sort((a: any, b: any) => a.d - b.d));
    } catch (e: any) { setErr(e.message || 'Failed. Check internet/GPS.'); } setBusy(false); }
  useEffect(() => { load(); }, []);
  return <ScrollView contentContainerStyle={{ padding: 18 }}><Text style={S.h1}>Nearby care</Text>
    <Text style={S.sub}>Data: OpenStreetMap (community-sourced; may be incomplete)</Text>
    <View style={S.row}>{Object.keys(TYPES).map(t => <TouchableOpacity key={t} style={[S.chip, type === t && { backgroundColor: '#0FA3A3' }]} onPress={() => { setType(t); load(t); }}><Text style={{ color: type === t ? '#fff' : '#0FA3A3' }}>{t}</Text></TouchableOpacity>)}</View>
    {busy && <ActivityIndicator size="large" color="#0FA3A3" style={{ margin: 20 }} />}
    {!!err && <Text style={{ color: '#E5383B' }}>{err}</Text>}
    {!busy && !err && !items.length && <Text style={S.sub}>Nothing found within 5 km.</Text>}
    {items.map(i => <View key={i.id} style={S.card}><Text style={S.cardT}>{i.name}</Text><Text style={S.sub}>{i.d.toFixed(1)} km{i.phone ? ' • ' + i.phone : ''}</Text>
      <View style={S.row}><TouchableOpacity onPress={() => Linking.openURL(`geo:${i.la},${i.lo}?q=${i.la},${i.lo}(${encodeURIComponent(i.name)})`)}><Text style={S.link}>🧭 Navigate</Text></TouchableOpacity>
        {i.phone && <TouchableOpacity onPress={() => call(i.phone)}><Text style={S.link}>  📞 Call</Text></TouchableOpacity>}</View></View>)}
  </ScrollView>;
}

function Assistant({ S, go }: any) {
  const [lang, setLang] = useState('en'); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<{ me: boolean; t: string; src?: string }[]>([{ me: false, t: 'Hi! I share general health info and first-aid tips. I cannot diagnose or prescribe. In an emergency call 112.', src: 'built-in' }]);
  const TTS: any = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
  async function send() {
    const t = text.trim(); if (!t) return; setText(''); setLog(l => [...l, { me: true, t }]);
    const it = detectIntent(t); // on-device, offline
    if (it.kind === 'firstaid') { const f = FIRST_AID[it.key]; return setLog(l => [...l, { me: false, t: f.title + ':\n' + f.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'), src: 'On-device AI (offline)' }]); }
    if (it.kind === 'hospital') { go('Explore'); return; }
    if (it.kind === 'sos') { Alert.alert('Open SOS screen?', '', [{ text: 'No' }, { text: 'Yes', onPress: () => go('SOS') }]); return; }
    if (it.kind === 'call') { Alert.alert(`Call ${it.num}?`, '', [{ text: 'No' }, { text: 'Call', onPress: () => call(it.num) }]); return; }
    setBusy(true);
    try { const r = await fetch(API + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: t, lang }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error); setLog(l => [...l, { me: false, t: j.reply, src: 'Cloud AI (Gemini)' }]);
    } catch (e: any) { setLog(l => [...l, { me: false, t: 'Cloud AI unavailable (' + e.message + '). Offline first-aid is on the Home tab. For emergencies call 112.', src: 'error' }]); }
    setBusy(false); }
  return <View style={{ flex: 1 }}><View style={[S.row, { padding: 12 }]}>{['en', 'hi', 'mr'].map(l => <TouchableOpacity key={l} style={[S.chip, lang === l && { backgroundColor: '#0FA3A3' }]} onPress={() => setLang(l)}><Text style={{ color: lang === l ? '#fff' : '#0FA3A3' }}>{l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'मराठी'}</Text></TouchableOpacity>)}</View>
    <ScrollView contentContainerStyle={{ padding: 14 }}>{log.map((m, i) => <View key={i} style={[S.bub, m.me ? S.me : S.bot]}>
      <Text style={{ color: m.me ? '#fff' : S.cardT.color }}>{m.t}</Text>
      {!m.me && <TouchableOpacity onPress={() => Speech.speak(m.t, { language: TTS[lang] })}><Text style={S.small}>🔊 {m.src}</Text></TouchableOpacity>}</View>)}
      {busy && <ActivityIndicator color="#0FA3A3" />}</ScrollView>
    <View style={S.input}><TextInput style={S.field} value={text} onChangeText={setText} placeholder="Describe a symptom or ask for first aid…" placeholderTextColor="#889" onSubmitEditing={send} />
      <TouchableOpacity style={S.send} onPress={send}><Text style={S.btnT}>Send</Text></TouchableOpacity></View></View>;
}

function Profile({ S, prof, save }: any) {
  const [p, setP] = useState<Prof>(prof); useEffect(() => setP(prof), [prof]);
  const F = (k: keyof Prof, l: string) => <View key={k}><Text style={S.sub}>{l}</Text><TextInput style={S.field2} value={p[k]} onChangeText={v => setP({ ...p, [k]: v })} placeholderTextColor="#889" /></View>;
  return <ScrollView contentContainerStyle={{ padding: 18 }}><Text style={S.h1}>Digital Medical ID</Text>
    <Text style={S.sub}>Stored only on this device (AsyncStorage). Cloud sync/auth is not enabled in this MVP.</Text>
    {F('name', 'Name')}{F('blood', 'Blood group (e.g. B+)')}{F('allergies', 'Allergies')}{F('conditions', 'Medical conditions')}{F('contacts', 'Emergency contact numbers (comma separated)')}
    <TouchableOpacity style={S.btn} onPress={async () => { await save(p); Alert.alert('Saved'); }}><Text style={S.btnT}>Save</Text></TouchableOpacity>
    <TouchableOpacity style={[S.btn, { backgroundColor: '#0B2545' }]} onPress={() => Share.share({ message: `MEDICAL ID\nName: ${p.name}\nBlood: ${p.blood}\nAllergies: ${p.allergies}\nConditions: ${p.conditions}\nContacts: ${p.contacts}` })}><Text style={S.btnT}>Share Medical ID (text)</Text></TouchableOpacity>
  </ScrollView>;
}

const styles = (C: any) => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? 36 : 54 },
  logo: { fontSize: 40, fontWeight: '900', color: '#0FA3A3' }, h1: { fontSize: 24, fontWeight: '800', color: C.tx, marginVertical: 8 },
  h2: { fontSize: 18, fontWeight: '700', color: C.tx, marginTop: 18, marginBottom: 8 }, sub: { color: C.sub, lineHeight: 21, marginVertical: 3 },
  btn: { backgroundColor: '#0FA3A3', padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 14 }, btnT: { color: '#fff', fontWeight: '700' },
  hero: { backgroundColor: '#0B6E7F', padding: 22, borderRadius: 22, marginBottom: 14 }, heroT: { color: '#fff', fontSize: 22, fontWeight: '800' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, rowB: { flexDirection: 'row', justifyContent: 'space-between' },
  tile: { width: '48%', backgroundColor: C.card, padding: 22, borderRadius: 18, elevation: 2 }, tileT: { color: C.tx, fontWeight: '700' },
  card: { backgroundColor: C.card, padding: 14, borderRadius: 14, marginBottom: 8, elevation: 1 }, cardT: { color: C.tx, fontWeight: '700' },
  badge: { fontSize: 11, color: '#0FA3A3' }, chip: { borderWidth: 1, borderColor: '#0FA3A3', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  link: { color: '#0FA3A3', fontWeight: '700', marginTop: 6 },
  sos: { width: 190, height: 190, borderRadius: 95, backgroundColor: '#E5383B', alignItems: 'center', justifyContent: 'center', elevation: 12, marginBottom: 20 }, sosT: { color: '#fff', fontSize: 52, fontWeight: '900' },
  nav: { flexDirection: 'row', backgroundColor: C.card, paddingVertical: 8, elevation: 10 }, navI: { flex: 1, alignItems: 'center' }, navT: { textAlign: 'center', fontSize: 11, color: C.sub },
  bub: { padding: 12, borderRadius: 14, marginBottom: 8, maxWidth: '88%' }, me: { backgroundColor: '#0FA3A3', alignSelf: 'flex-end' }, bot: { backgroundColor: C.card, alignSelf: 'flex-start' }, small: { fontSize: 11, color: C.sub, marginTop: 6 },
  input: { flexDirection: 'row', padding: 10, gap: 8 }, field: { flex: 1, backgroundColor: C.card, borderRadius: 12, padding: 10, color: C.tx }, send: { backgroundColor: '#0FA3A3', borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  field2: { backgroundColor: C.card, borderRadius: 10, padding: 10, color: C.tx, marginBottom: 8 } });
