// Builds src/layouts/khmer-nida.json from the vendored XKB "kh" symbols file and the
// libX11 Compose digraphs. Nothing in the key map is typed by hand: every value comes from
// those two files. Keys that need a human check get "verify": true and a note.
//
// Run: npm run layouts:nida
import { readFileSync, writeFileSync } from 'node:fs';

const XKB_FILE = 'scripts/data/xkb-symbols-kh.txt';
const COMPOSE_FILE = 'scripts/data/libx11-compose-khmer.txt';
const OUT = 'src/layouts/khmer-nida.json';

/** XKB key names -> KeyboardEvent.code (UI Events spec). */
const XKB_TO_CODE = {
  TLDE: 'Backquote',
  AE01: 'Digit1',
  AE02: 'Digit2',
  AE03: 'Digit3',
  AE04: 'Digit4',
  AE05: 'Digit5',
  AE06: 'Digit6',
  AE07: 'Digit7',
  AE08: 'Digit8',
  AE09: 'Digit9',
  AE10: 'Digit0',
  AE11: 'Minus',
  AE12: 'Equal',
  AD01: 'KeyQ',
  AD02: 'KeyW',
  AD03: 'KeyE',
  AD04: 'KeyR',
  AD05: 'KeyT',
  AD06: 'KeyY',
  AD07: 'KeyU',
  AD08: 'KeyI',
  AD09: 'KeyO',
  AD10: 'KeyP',
  AD11: 'BracketLeft',
  AD12: 'BracketRight',
  AC01: 'KeyA',
  AC02: 'KeyS',
  AC03: 'KeyD',
  AC04: 'KeyF',
  AC05: 'KeyG',
  AC06: 'KeyH',
  AC07: 'KeyJ',
  AC08: 'KeyK',
  AC09: 'KeyL',
  AC10: 'Semicolon',
  AC11: 'Quote',
  BKSL: 'Backslash',
  AB01: 'KeyZ',
  AB02: 'KeyX',
  AB03: 'KeyC',
  AB04: 'KeyV',
  AB05: 'KeyB',
  AB06: 'KeyN',
  AB07: 'KeyM',
  AB08: 'Comma',
  AB09: 'Period',
  AB10: 'Slash',
  SPCE: 'Space',
};

/** The X11 keysym names used in the kh file (from X11/keysymdef.h). */
const KEYSYMS = {
  guillemotleft: '\u00AB',
  guillemotright: '\u00BB',
  exclam: '!',
  at: '@',
  quotedbl: '"',
  dollar: '$',
  percent: '%',
  EuroSign: '\u20AC',
  asterisk: '*',
  parenleft: '(',
  parenright: ')',
  braceleft: '{',
  braceright: '}',
  equal: '=',
  backslash: '\\',
  comma: ',',
  period: '.',
  question: '?',
  slash: '/',
  space: ' ',
  nobreakspace: '\u00A0',
  x: 'x',
};

const LEVELS = ['normal', 'shift', 'altgr', 'altgrShift'];

function hex(cp) {
  return 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
}

/** Compose digraphs: placeholder code point -> the text it really types. */
function readCompose() {
  const map = new Map();
  for (const line of readFileSync(COMPOSE_FILE, 'utf8').split('\n')) {
    const m = line.match(/^<U([0-9a-fA-F]{4})>\s*:\s*"([^"]+)"/);
    if (m) map.set(parseInt(m[1], 16), m[2]);
  }
  return map;
}

/** Only the "basic" section: the NiDA layout (not the OLPC variant). */
function readBasicSection() {
  const text = readFileSync(XKB_FILE, 'utf8');
  const start = text.indexOf('xkb_symbols "basic"');
  const end = text.indexOf('xkb_symbols "olpc"');
  if (start < 0 || end < 0) throw new Error('Could not find the "basic" section');
  return text.slice(start, end);
}

function build() {
  const compose = readCompose();
  const keys = {};
  const keyLine = /key\s+<(\w+)>\s*\{\s*\[([^\]]*)\]\s*\}/g;
  for (const [, xkbName, body] of readBasicSection().matchAll(keyLine)) {
    const code = XKB_TO_CODE[xkbName];
    if (!code) throw new Error(`Unknown XKB key <${xkbName}>`);
    const symbols = body.split(',').map((s) => s.trim());
    const entry = { xkb: xkbName };
    const notes = [];
    symbols.forEach((sym, i) => {
      const level = LEVELS[i];
      if (!level || sym === 'none') return;
      let value;
      const u = sym.match(/^U([0-9a-fA-F]{4,6})$/);
      if (u) {
        const cp = parseInt(u[1], 16);
        if (compose.has(cp)) {
          value = compose.get(cp);
          notes.push(
            `${level}: XKB sends placeholder ${hex(cp)} (unassigned in Unicode); libX11 Compose ` +
              `expands it to ${[...value].map((c) => hex(c.codePointAt(0))).join(' + ')}.`,
          );
          entry.verify = true;
        } else {
          value = String.fromCodePoint(cp);
        }
      } else if (sym in KEYSYMS) {
        value = KEYSYMS[sym];
      } else {
        throw new Error(`Unknown keysym "${sym}" on <${xkbName}>`);
      }
      entry[level] = value;
    });
    if (!entry.normal || !entry.shift) throw new Error(`<${xkbName}> lacks a normal/shift value`);
    if (notes.length) entry.note = notes.join(' ');
    keys[code] = entry;
  }
  return keys;
}

/** Stable field order, so the JSON is easy to read and diff. */
function ordered(entry) {
  const out = {};
  for (const f of ['xkb', ...LEVELS, 'verify', 'note']) if (f in entry) out[f] = entry[f];
  return out;
}

/**
 * Keys flagged for the owner's check against Windows Khmer NiDA, beyond the digraph keys.
 * These are not changed: the values stay exactly as XKB has them.
 */
const EXTRA_VERIFY = {
  Backquote: 'XKB types « and » here. Check Windows NiDA types the same on this key.',
  Minus: 'XKB has a Latin "x" on AltGr here, which looks unusual. Check Windows NiDA.',
  Space:
    'XKB: Space = U+200B zero-width space, Shift+Space = visible space, AltGr+Space = ' +
    'no-break space. Check Windows NiDA does the same.',
};

const keys = build();
for (const [code, note] of Object.entries(EXTRA_VERIFY)) {
  const k = keys[code];
  k.verify = true;
  k.note = k.note ? `${k.note} ${note}` : note;
}

const out = {
  name: 'Khmer (NiDA)',
  generatedBy: 'scripts/build-nida.mjs — do not edit by hand; edit the script or sources.',
  sources: {
    xkb: {
      file: XKB_FILE,
      url: 'https://gitlab.freedesktop.org/xkeyboard-config/xkeyboard-config/-/blob/cd594101c63e6b3134dfe11bd3f773a963d96ee4/symbols/kh',
      commit: 'cd594101c63e6b3134dfe11bd3f773a963d96ee4',
      section: 'xkb_symbols "basic"',
    },
    compose: {
      file: COMPOSE_FILE,
      url: 'https://gitlab.freedesktop.org/xorg/lib/libx11/-/blob/be137dffa6f0b7640ce80b4266539009544bb045/nls/en_US.UTF-8/Compose.pre',
      commit: 'be137dffa6f0b7640ce80b4266539009544bb045',
    },
  },
  notes: [
    'Levels: normal, shift, altgr (right Alt), altgrShift (Shift + right Alt).',
    'Values that type two code points come from the libX11 Compose digraphs.',
    'The AltGr layers come from XKB but are not used in lessons; check them against Windows too.',
  ],
  keys: Object.fromEntries(Object.entries(keys).map(([c, k]) => [c, ordered(k)])),
};

writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
const verify = Object.entries(keys)
  .filter(([, k]) => k.verify)
  .map(([c]) => c);
console.log(
  `Wrote ${OUT}: ${Object.keys(keys).length} keys, ${verify.length} to verify: ${verify.join(', ')}`,
);
