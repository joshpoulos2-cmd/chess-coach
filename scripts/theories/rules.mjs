// Format and banned-subject rules for the theory pool. Shared by build.mjs and tests/theories.test.ts.
export const TOPICS = ['ufo', 'space', 'spies', 'coverup', 'assassination', 'ancient', 'cryptid', 'ghosts', 'societies', 'technology', 'disappearances', 'hoax', 'legend', 'money', 'media', 'end-times', 'odd']
// Round 2 (2026-12-25): governments, agencies, armies, past companies, banks as institutions, Nazi-era secrets and long-dead public figures are allowed; bankers, cabals, elites, peoples, faiths, health claims and living people stay out.
// "Not used at all" (SPEC12): peoples and religions, coded stand-ins, denial of attacks, health claims, crimes by living people or companies.
export const BANNED = /\b(?:Jews?|Jewish|Judaism|Zionis\w*|Israel\w*|Muslims?|Islam\w*|Arabs?|Christian\w*|Catholic\w*|Protestant\w*|Churches|Church|Pope|Vatican|Mormon\w*|Hindu\w*|Buddhis\w*|Sikh\w*|Bible|Biblical|Quran|Koran|Allah|Jesus|Christ|Satan\w*|demon\w*|devil\w*|God|gods|religio\w*|heretic\w*|crusade\w*|Holocaust|genocide|concentration camps?|massacres?|war crimes?|ethnic\w*|racis\w*|slaves?|slavery|bankers?|Rothschild|elites?|globalis\w*|bloodlines?|New World Order|Illuminati|Bilderberg|Trilateral|oligarch\w*|billionaires?|vaccin\w*|diseases?|illness\w*|cancer|virus\w*|pandemic|epidemic|plague|AIDS|HIV|COVID|cures?|cured|medicines?|medical|toxic|fluorid\w*|chemtrails?|diet|health|therapy|rape[sd]?|sexual\w*|sex|abus\w*|pedophil\w*|traffick\w*|prostitut\w*|nude|naked|9\/11|September 11|shootings?|shooters?|terroris\w*|Sandy Hook|Columbine|Trump|Biden|Obama|Clinton|Putin|Epstein|Soros|Musk|Zuckerberg|Bezos|Rockefeller)\b/i
const HEDGE = /\b(?:believers?|legend|story goes|said to|claimed?|claims?|alleg\w+|rumou?rs?|witnesses|theorists?|researchers insist|insist\w*|supposedly|reputedly|purportedly|reportedly|according to|some say|some people|many people|tradition|folklore|locals?|swear|maintain\w*|suspect\w*|suggest\w*|speculat\w*|reported|reports|sightings?|thought to|believed|think|say|theory|theories|conspiracy|hypothesis|argu\w*|proponents|ufologists|concluded|described|mysterious|purported|it is said|said that|some took|ghostly|haunted|cursed|curse)\b/i
export function check(e) {
  const t = e.text
  if (typeof t !== 'string') return 'shape'
  if (t.length < 60) return 'short'
  if (t.length > 320) return 'long'
  if (!/^[A-Z0-9"'“‘(].*[.!"')”]$/.test(t)) return 'punctuation'
  if (/[{}\[\]|<>]|&\w+;|''|—|–/.test(t)) return 'markup'
  if (/\b(?:he|she|him|his|her|hers|himself|herself)\b/i.test(t)) return 'pronoun'
  if (!TOPICS.includes(e.topic)) return 'topic'
  if (!e.page || !e.page.length) return 'page'
  if (BANNED.test(t) || BANNED.test(e.page)) return 'banned'
  if (!HEDGE.test(t)) return 'not-a-claim'
  return ''
}
