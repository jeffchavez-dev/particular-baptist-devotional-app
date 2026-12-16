/**
 * Hebrew Old Testament (TAHOT) data library
 *
 * Data source: Translators Amalgamated Hebrew OT — STEPBible.org (CC BY 4.0)
 * Processed by scripts/processTaght.mjs → public/tahot.json
 *
 * Each word record: { w, t, g, s, r, ms }
 *   w  = Hebrew word (with full Masoretic pointing & cantillation)
 *   t  = transliteration
 *   g  = English gloss
 *   s  = disambiguated Strong's number (e.g. "H7225G")
 *   r  = ETCBC morphology code (e.g. "HVqp3ms", "HNcmpa")
 *   ms = manuscript type: L=Leningrad, Q=Qere, R=Restored, X=LXX extra
 */

/* ── Lazy-loaded cache ─────────────────────────────────────────────────── */
let _hebrewData  = null
let _loadPromise = null

export async function loadHebrew() {
  if (_hebrewData) return _hebrewData
  if (_loadPromise) return _loadPromise
  _loadPromise = fetch('/tahot.json')
    .then(r => {
      if (!r.ok) throw new Error(`Hebrew OT data not found (HTTP ${r.status}). Run: npm run process:hebrew`)
      return r.json()
    })
    .then(data => {
      _hebrewData  = data
      _loadPromise = null
      return data
    })
    .catch(err => {
      _loadPromise = null
      throw err
    })
  return _loadPromise
}

/**
 * Get all verses of a Hebrew OT chapter.
 * Returns [{verse: number, words: [{w,t,g,s,r,ms}]}] sorted by verse,
 * or null if not loaded / not found.
 */
export function getHebrewChapter(book, chapter) {
  const chData = _hebrewData?.[book]?.[String(chapter)]
  if (!chData) return null
  return Object.entries(chData)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([v, words]) => ({ verse: parseInt(v), words }))
}

/* ── OT book set ─────────────────────────────────────────────────────── */
const OT_BOOK_ORDER = [
  'Genesis','Exodus','Leviticus','Numbers','Deuteronomy',
  'Joshua','Judges','Ruth','1 Samuel','2 Samuel',
  '1 Kings','2 Kings','1 Chronicles','2 Chronicles',
  'Ezra','Nehemiah','Esther','Job','Psalms','Proverbs',
  'Ecclesiastes','Song of Solomon','Isaiah','Jeremiah',
  'Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos',
  'Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah',
  'Haggai','Zechariah','Malachi',
]

export const OT_BOOKS = new Set([
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
  'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
  '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles',
  'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs',
  'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah',
  'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah',
  'Haggai', 'Zechariah', 'Malachi',
])

/* ── ETCBC morphology parser ─────────────────────────────────────────── */
const POS   = { A:'Adj', C:'Conj', D:'Adv', N:'Noun', P:'Prep', R:'Pron', S:'Suffix', T:'Particle', V:'Verb' }
const STEM  = { q:'Qal', N:'Niphal', p:'Piel', P:'Pual', h:'Hiphil', H:'Hophal', t:'Hithpael', o:'Polel', O:'Polal', r:'Hithpolel', m:'Poel', M:'Poal' }
const ASPCT = { p:'Perfect', i:'Imperfect', w:'Consec. Impf', q:'Seq. Imperfect', h:'Cohortative', j:'Jussive', v:'Imperative', r:'Participle', s:'Pass. Participle', a:'Inf. Absolute', c:'Inf. Construct' }
const NUM   = { s:'Singular', p:'Plural', d:'Dual' }
const GEN   = { m:'Masculine', f:'Feminine', b:'Both' }
const STA   = { a:'Absolute', c:'Construct', d:'Determined' }
const PER   = { '1':'1st', '2':'2nd', '3':'3rd' }

// Short forms for compact inline label
const ASPCT_S = { p:'Perf', i:'Impf', w:'Consec', q:'Seq Impf', h:'Cohort', j:'Jussive', v:'Imper', r:'Part', s:'Part Pass', a:'Inf Abs', c:'Inf Const' }
const NUM_S   = { s:'Sg', p:'Pl', d:'Du' }
const GEN_S   = { m:'Masc', f:'Fem', b:'Both' }
const STA_S   = { a:'Abs', c:'Const', d:'Det' }

/**
 * Convert ETCBC morphology code to a compact readable label.
 * Examples:
 *   "HVqp3ms"   → "Verb · Qal Perf · 3rd Masc Sg"
 *   "HNcmpa"    → "Noun · Masc Sg Abs"
 *   "HR/Ncfsa"  → "Noun · Fem Sg Abs"   (main part after last /)
 *   "HC"        → "Conj"
 */
export function parseHebrewMorph(code) {
  if (!code) return ''
  const stripped = code.startsWith('H') ? code.slice(1) : code
  const main     = stripped.split('/').pop() || stripped

  const posCode = main[0].toUpperCase()
  const pos     = POS[posCode] || main[0]

  if (posCode === 'V') {
    const stem   = STEM[main[1]]    || main[1]  || ''
    const aspect = ASPCT_S[main[2]] || main[2]  || ''
    const per    = PER[main[3]]     || ''
    const gen    = GEN_S[main[4]]   || ''
    const num    = NUM_S[main[5]]   || ''
    return ['Verb', [stem, aspect].filter(Boolean).join(' '), [per, gen, num].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
  }

  if (posCode === 'N' || posCode === 'A') {
    const gen   = GEN_S[main[2]] || ''
    const num   = NUM_S[main[3]] || ''
    const state = STA_S[main[4]] || ''
    const detail = [gen, num, state].filter(Boolean).join(' ')
    return detail ? `${pos} · ${detail}` : pos
  }

  if (posCode === 'R' || posCode === 'S') {
    // ETCBC suffix format: S + 'p' (pronominal type marker) + person + gender + number
    const off = (main[1] === 'p' || main[1] === 'P') ? 1 : 0
    const per = PER[main[1 + off]] || ''
    const gen = GEN_S[main[2 + off]] || ''
    const num = NUM_S[main[3 + off]] || ''
    const detail = [per, gen, num].filter(Boolean).join(' ')
    return detail ? `${pos} · ${detail}` : pos
  }

  return pos
}

/**
 * Parse an ETCBC code into a structured label list for detailed display.
 * Returns { pos: string, items: [{label, value}] } or null.
 */
function _parsePart(main) {
  const posCode = main[0].toUpperCase()
  const pos     = POS[posCode] || main[0]
  const items   = []
  if (posCode === 'V') {
    const stem   = STEM[main[1]]
    const aspect = ASPCT[main[2]]
    const per    = PER[main[3]]
    const gen    = GEN[main[4]]
    const num    = NUM[main[5]]
    if (stem)   items.push({ label:'Stem',   value: stem   })
    if (aspect) items.push({ label:'Aspect', value: aspect })
    if (per)    items.push({ label:'Person', value: per    })
    if (gen)    items.push({ label:'Gender', value: gen    })
    if (num)    items.push({ label:'Number', value: num    })
  } else if (posCode === 'N' || posCode === 'A') {
    const gen   = GEN[main[2]]
    const num   = NUM[main[3]]
    const state = STA[main[4]]
    if (gen)   items.push({ label:'Gender', value: gen   })
    if (num)   items.push({ label:'Number', value: num   })
    if (state) items.push({ label:'State',  value: state })
  } else if (posCode === 'R' || posCode === 'S') {
    const off = (main[1] === 'p' || main[1] === 'P') ? 1 : 0
    const per = PER[main[1 + off]]
    const gen = GEN[main[2 + off]]
    const num = NUM[main[3 + off]]
    if (per) items.push({ label:'Person', value: per })
    if (gen) items.push({ label:'Gender', value: gen })
    if (num) items.push({ label:'Number', value: num })
  }
  return { pos, items }
}

// Codes that function as prefix particles (carry no standalone detail)
const PREFIX_POS = new Set(['C', 'P', 'D', 'T'])

function _isPrefix(partStr, isOnly) {
  const c = partStr[0].toUpperCase()
  if (PREFIX_POS.has(c)) return true
  // R (inseparable prep marker in TAHOT) acts as prefix only when not the sole part
  if (c === 'R' && !isOnly) return true
  return false
}

export function parseHebrewMorphDetails(code) {
  if (!code) return null
  const stripped = code.startsWith('H') ? code.slice(1) : code
  const parts    = stripped.split('/')
  const isOnly   = parts.length === 1

  // Find the first substantive part — skip leading prefix codes
  const mainIdx  = parts.findIndex((p, i) => !_isPrefix(p, isOnly && i === 0))
  const mainPart = mainIdx >= 0 ? parts[mainIdx] : parts[0]
  const primary  = _parsePart(mainPart)

  // Collect leading prefix labels (e.g. Prep, Conj, Article)
  const prefixEnd = mainIdx >= 0 ? mainIdx : 0
  // In TAHOT, R as a prefix encodes inseparable prepositions (בְּ כְּ לְ), not a pronoun
  const prefixes  = parts.slice(0, prefixEnd).map(p => {
    const u = p[0].toUpperCase()
    if (u === 'R') return 'Prep'
    return POS[u] || p[0]
  }).filter(Boolean)
  if (prefixes.length) primary.prefix = prefixes.join(' + ')

  // Suffix: last segment when it's an S code and distinct from main
  const lastPart   = parts[parts.length - 1]
  const suffixPart = parts.length > 1 && lastPart !== mainPart ? _parsePart(lastPart) : null
  const suffix     = suffixPart?.pos === 'Suffix' ? suffixPart : null

  return { ...primary, suffix }
}

/**
 * Determine manuscript variant marker for display.
 * Returns null for the standard Leningrad/Masoretic text (no marker needed).
 * Q = Qere scribal correction
 * R = Restored text (from parallel passage)
 * X = Extra word from LXX
 */
export function getHebMsMarker(msType) {
  if (!msType || msType === 'L') return null
  if (msType === 'Q') return 'Q'
  if (msType === 'R') return 'R'
  if (msType === 'X') return 'X'
  return null
}

/**
 * Search all Hebrew OT words for a given Strong's ID.
 * Returns { results:[{book,chapter,verse,w,t,g}], total, capped }
 * One result per verse (first matching word), canonical order, capped at maxResults.
 */
export function searchHebrewByStrongs(strongsId, maxResults = 300, onlyBook = null) {
  if (!_hebrewData || !strongsId) return { results: [], total: 0, capped: false }
  const targetNum = parseInt(
    strongsId.replace(/^[GgHh]/, '').replace(/[A-Za-z]+$/, ''),
    10
  )
  if (isNaN(targetNum)) return { results: [], total: 0, capped: false }

  const results = []
  let total = 0
  const books = onlyBook ? [onlyBook] : OT_BOOK_ORDER
  const cap   = onlyBook ? Infinity : maxResults

  for (const book of books) {
    const bookData = _hebrewData[book]
    if (!bookData) continue
    const chs = Object.keys(bookData).map(Number).sort((a, b) => a - b)
    for (const ch of chs) {
      const verses = bookData[String(ch)]
      if (!verses) continue
      // Use parseInt (not Number) so split-verse keys like "18(2" parse correctly
      const vs = Object.keys(verses).sort((a, b) => parseInt(a) - parseInt(b))
      for (const vKey of vs) {
        const words = verses[vKey]
        if (!Array.isArray(words)) continue
        const vNum = parseInt(vKey)
        for (let wi = 0; wi < words.length; wi++) {
          const wd = words[wi]
          const n = parseInt(
            (wd.s || '').replace(/^[GgHh]/, '').replace(/[A-Za-z]+$/, ''), 10
          )
          if (n === targetNum) {
            total++
            if (results.length < cap) {
              const lo = Math.max(0, wi - 2)
              const hi = Math.min(words.length - 1, wi + 2)
              const context = words.slice(lo, hi + 1).map((cw, ci) => ({
                w: cw.w, matched: lo + ci === wi,
              }))
              results.push({ book, chapter: ch, verse: vNum, w: wd.w, t: wd.t, g: wd.g, context })
            }
            break // one entry per verse
          }
        }
      }
    }
  }
  return { results, total, capped: !onlyBook && total > maxResults }
}

/**
 * Search all Hebrew OT words for a given morphological profile.
 * criteria = [{label, value}] — same shape as parseHebrewMorphDetails items,
 *   plus optionally {label:'Part of Speech', value:'Verb'}.
 * Returns { results:[{book,chapter,verse,w,t,g,morph}], total }
 * Capped at maxResults (default 300).
 */
export function searchHebrewByMorph(criteria, maxResults = 300, onlyStrongsId = null) {
  if (!_hebrewData || !criteria?.length) return { results: [], total: 0 }
  const targetNum = onlyStrongsId
    ? parseInt(onlyStrongsId.replace(/^[GgHh]/, '').replace(/[A-Za-z]+$/, ''), 10)
    : null

  const results = []
  let total = 0

  for (const book of OT_BOOK_ORDER) {
    const bookData = _hebrewData[book]
    if (!bookData) continue
    const chs = Object.keys(bookData).map(Number).sort((a, b) => a - b)
    for (const ch of chs) {
      const verses = bookData[String(ch)]
      if (!verses) continue
      const vs = Object.keys(verses).sort((a, b) => parseInt(a) - parseInt(b))
      for (const vKey of vs) {
        const words = verses[vKey]
        if (!Array.isArray(words)) continue
        const vNum = parseInt(vKey)
        for (const wd of words) {
          const parsed = parseHebrewMorphDetails(wd.r)
          if (!parsed) continue
          if (targetNum !== null) {
            const wNum = parseInt((wd.s || '').replace(/^[GgHh]/, '').replace(/[A-Za-z]+$/, ''), 10)
            if (wNum !== targetNum) continue
          }
          const matches = criteria.every(crit => {
            if (crit.label === 'Part of Speech') return parsed.pos === crit.value
            return parsed.items.some(it => it.label === crit.label && it.value === crit.value)
          })
          if (matches) {
            total++
            if (results.length < maxResults) {
              results.push({ book, chapter: ch, verse: vNum, w: wd.w, t: wd.t, g: wd.g, morph: wd.r })
            }
            break // one per verse
          }
        }
      }
    }
  }
  return { results, total, capped: total > maxResults }
}
