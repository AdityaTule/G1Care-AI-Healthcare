export const HELPLINES = [
  { n: 'National Emergency', num: '112' }, { n: 'Ambulance', num: '108' },
  { n: 'Ambulance (alt.)', num: '102' }, { n: 'Police', num: '100' },
  { n: 'Fire', num: '101' }, { n: 'Women Helpline', num: '1091' }, { n: 'Child Helpline', num: '1098' } ];
export const FIRST_AID: Record<string, { title: string; steps: string[] }> = {
  cpr: { title: 'CPR (adult)', steps: ['Call 112 / ask someone to.', 'Push hard and fast in the centre of the chest, 100–120 per minute, about 5 cm deep.', 'Let the chest rise fully between pushes.', 'Continue until help arrives or the person responds.'] },
  bleeding: { title: 'Severe bleeding', steps: ['Press firmly with a clean cloth.', 'Do not remove soaked cloth; add more on top.', 'Raise the limb if possible.', 'Call 112.'] },
  burn: { title: 'Burns', steps: ['Cool under running water for 20 minutes.', 'Remove rings/watches before swelling.', 'Cover loosely with clean cloth.', 'No ice, butter or toothpaste.'] },
  choking: { title: 'Choking', steps: ['Encourage coughing.', 'Give 5 back blows between the shoulder blades.', 'Then 5 abdominal thrusts.', 'Repeat; call 112 if not cleared.'] },
  snake: { title: 'Snake bite', steps: ['Keep the person calm and still.', 'Keep the bitten limb below heart level.', 'Do not cut, suck or tie tightly.', 'Go to the nearest hospital now (call 108).'] } };
// On-device intent recognition (works offline, no network). Cloud AI (Gemini) is separate.
export type Intent = { kind: 'firstaid'; key: string } | { kind: 'hospital' } | { kind: 'sos' } | { kind: 'call'; num: string } | { kind: 'none' };
const KW: [string, string[]][] = [['cpr', ['cpr', 'not breathing', 'cardiac', 'heart attack', 'सीपीआर']], ['bleeding', ['bleed', 'blood loss', 'खून', 'रक्तस्राव']],
  ['burn', ['burn', 'जल', 'भाजल']], ['choking', ['chok', 'गला', 'अडकल']], ['snake', ['snake', 'सांप', 'साप']]];
export function detectIntent(t: string): Intent {
  const s = t.toLowerCase();
  if (/(sos|emergency|help me|बचाओ|आपातकाल)/.test(s)) return { kind: 'sos' };
  if (/ambulance|एम्बुलेंस|रुग्णवाहिका/.test(s)) return { kind: 'call', num: '108' };
  if (/hospital|pharmacy|clinic|अस्पताल|रुग्णालय/.test(s)) return { kind: 'hospital' };
  for (const [key, words] of KW) if (words.some(w => s.includes(w))) return { kind: 'firstaid', key };
  return { kind: 'none' };
}
