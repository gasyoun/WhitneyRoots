/**
 * @file data.js
 * @description Data loading and schema migration logic
 */

import { updateState } from './state.js';

export async function loadAppData() {
  try {
    const [appResp, freqResp, pidxResp, paraResp, afxResp] = await Promise.all([
      fetch('src/app_data.json'),
      fetch('src/dcs_freq.json').catch(() => null),
      fetch('src/participle_index.json').catch(() => null),
      fetch('src/paradigms.json').catch(() => null),
      fetch('src/affix_data.json').catch(() => null)
    ]);
    const data = await appResp.json();
    const migrated = migrateAppDataSchema(data);

    // Optional DCS corpus enrichment (sidecar; app works without it)
    if (freqResp && freqResp.ok) {
      try {
        const freq = await freqResp.json();
        mergeDcsFreq(migrated, freq);
      } catch (e) {
        console.warn('DCS frequency sidecar present but unreadable:', e);
      }
    }

    // Optional participle -> root lookup index
    if (pidxResp && pidxResp.ok) {
      try {
        const pidx = await pidxResp.json();
        migrated.participleIndex = pidx.index || {};
        migrated.participleLabels = (pidx.metadata && pidx.metadata.labels) || {};
      } catch (e) {
        console.warn('Participle index present but unreadable:', e);
      }
    }

    // Optional vidyut-prakriya generated paradigms (sidecar; app works without it)
    if (paraResp && paraResp.ok) {
      try {
        const para = await paraResp.json();
        mergeParadigms(migrated, para);
      } catch (e) {
        console.warn('Paradigm sidecar present but unreadable:', e);
      }
    }

    // Optional affix-explorer dataset (sidecar; app works without it)
    if (afxResp && afxResp.ok) {
      try {
        migrated.affixes = await afxResp.json();
      } catch (e) {
        console.warn('Affix dataset present but unreadable:', e);
      }
    }

    updateState({ data: migrated, isLoading: false });
  } catch (error) {
    console.error('Failed to load app data:', error);
    updateState({ isLoading: false });
  }
}

export function mergeDcsFreq(data, freq) {
  if (!freq || !freq.entries) return data;
  data.dcsMeta = freq.metadata || null;
  data.lexicon.forEach(item => {
    const d = freq.entries[item.id];
    if (d) item.dcs = d;
  });
  return data;
}

export function mergeParadigms(data, para) {
  if (!para || !para.roots) return data;
  data.paradigmMeta = para._meta || null;
  data.lexicon.forEach(item => {
    const p = para.roots[item.id];
    if (p) item.paradigm = p;   // { root, whitney_class, paradigms: [...] }
  });
  return data;
}

// The published Whitney index uses Warnemyr's filename convention, not the
// legacy transliteration in the reviewed JSON (#38). Derive the link once
// for both list cards and details, leaving the source lexicon untouched.
const WHITNEY_CHARS = {
  ' ': '_', ā: 'aa', ī: 'ii', ū: 'uu', ṛ: '_r', ḷ: '_l', ś: 'z', ṣ: '_s',
  ṭ: '_t', ḍ: '_d', ṇ: '_n', ṅ: '_g', ñ: '_j', ṃ: '_m'
};

function whitneyEntryLink({root, link}) {
  if (typeof root !== 'string' || typeof link !== 'string') return link;
  // Four imported links include a trailing Markdown fragment: ") (?".
  const original = link.replace(/\) \(\?$/, '');
  if (!/^https:\/\/samskrtam\.ru\/whitney-roots\/root_[a-z0-9_]+\.html$/.test(original)) {
    return link;
  }
  const label = root.normalize('NFC');
  if (!/^(?:[1-4] )?[a-zāīūṛḷśṣṭḍṇṅñṃ]+$/.test(label)) return link;

  // The first homonyms of jṛ and dīv have unnumbered filenames in the index.
  const stem = label === '1 jṛ' || label === '1 dīv' ? label.slice(2) : label;
  const slug = Array.from(stem, c => WHITNEY_CHARS[c] ?? c).join('');
  return `https://samskrtam.ru/whitney-roots/root_${slug}.html`;
}

export function migrateAppDataSchema(data) {
  // Logic from Zalizniakiada v17.6
  if (!data.lexicon) data.lexicon = [];
  if (!data.indices) data.indices = { subjects: [], languages: [], names: [] };
  
  // Ensure every item has a unique ID
  data.lexicon.forEach((item, index) => {
    if (!item.id) item.id = `root_${index}`;
    if (item.link) item.link = whitneyEntryLink(item);
  });

  return data;
}
