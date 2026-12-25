// Plain rules for the fact pool: cleaning, what is not used, what is dull, and the topic. Pure functions, no model.
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 }
const PARTICLES = /^(de|van|von|da|di|al|el|bin|ibn|la|le|du|der|den|dos|das|ter|ten)\b/

// Words that tie a hook to the day it ran. Only phrases that say so: a bare "former" or "will" is not enough.
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const STALE = new RegExp(String.raw`\b(currently|the current|is current|as of|nowadays|tonight|tomorrow|yesterday|this (month|week|decade|summer|winter|spring|autumn|fall|weekend|season|morning|evening|afternoon)|next (month|week|year|season)|last (month|week|season|night|weekend|summer|winter|spring|autumn|fall|${MONTHS})|earlier this|upcoming|forthcoming|will (be|have|become|soon|open|take|begin|start|host|release|premiere|face|play|appear|air|run|feature|include|compete|join|leave|return|mark)|plans? to|planned for|scheduled (to|for)|set to|expected to|is being|are being|has yet|have yet|yet to|yet unnamed|to date|so far|at present|presently|newly|newest|latest|in talks|negotiating|recent|recently|a recent|in recent|fire has burned|is competing|will compete|(a|one|two|three|four|five|six|(?<![\d,.])\d+) (days?|weeks?|months?|years?|decades?) ago|right now|is now the|are now the|is to (trial|be|open|begin|start|build|get|receive|host|launch|release|face|hold))\b`, 'i')
const WILL = /(?<!free |ill |good |last |strong |Free |Ill |Good |Last )\bwill (?!and |power|be buried)[a-z]+/
const TODAY = /(?<!USA |The )\btoday(?!')\b|\btoday's\b/
const SUPER_NOW = /\b(is|are|has|have)\b[^.]{0,60}\b(largest|longest|tallest|highest|oldest|youngest|smallest|fastest|biggest|richest|deepest|heaviest|lowest|shortest|first|only)\b[^.]{0,40}\b(ever|on record|in history|to date|so far|of all time)\b/i
const HAS_DATE = /\b(1[0-9]{3}|20[0-2][0-9])\b|\b\d{1,2}(st|nd|rd|th)[- ]century\b/
const BARE_START = /^(he|she|they|his|her|their|this|these|those|such|its|him|them|who|which|whose|the (former|latter)\b(?=,| and | is | was | has | had | were ))\b/i
const PRONOUN = /\b(he|she|his|her|him|hers|himself|herself)\b/

// Not used, by what the fact SAYS. Who or what a fact is about (a faith, a people, a sexuality, a disability) is never a reason.
// Explicit sexual detail and profanity.
const SEX = /\b(bastards?|sexual (abuse|assault|harassment|violence|exploitation|misconduct|intercourse|acts?|scandal)|sex (scene|act|tape|worker|workers|trade|toy|toys|offender|offenders|slave|slaves|crime|crimes|scandal)|erotic\w*|porn\w*|nudity|nude|topless|striptease|stripper\w*|strip club\w*|prostitut\w*|brothel\w*|orgy|orgies|fetish\w*|bdsm|rape\w*|rapist\w*|molest\w*|incest\w*|paedophil\w*|pedophil\w*|genital\w*|penis|vagina|testicle\w*|erection\w*|orgasm\w*|masturbat\w*|semen|pimp\w*|impregnat\w*|fuck\w*|shit|bitch\w*|whore\w*|slut\w*|cunt\w*|pussy|nipple\w*)\b/i
// Slurs, and a few named pieces of hatred, not the groups they target.
const SLUR = /\b(nigger\w*|nigga\w*|niggaz|spics?|chinks?|gooks?|kikes?|wetbacks?|towelheads?|ragheads?|faggots?|trannies|tranny|retards?|retarded|midgets|redskins?|squaws?|darkies|darkie|pakis?|japs?|honkys?|honkies|halfbreeds?|hottentots?|mammy|aunt jemima|blackface|white power|master race|protocols of the elders|a jew holding)\b/i
// Health advice or claims someone could act on: cures, treatments, vaccines, diets, what is safe to eat.
const HEALTH = /\b(drug interactions?|antioxidants?|polyphenols?|immune (system|support|function|health)|poisoned|poisonous|mushroom poisoning|cure[sd]?|curing|treat(s|ed|ing|ment|ments) (for|of|with|by)|can be treated|used to treat|treatments?|therap(y|ies)|medicine|medicines|medicinal|medication\w*|remed(y|ies)|folk remedy|vaccin\w*|immuniz\w*|immunis\w*|antibiotic\w*|insulin|painkiller\w*|dosage|supplements?|dietary|diets?|detox\w*|herbal|laxative\w*|sedatives?|traditionally (been )?used|prevents? (disease|cancer|illness)|reduces? the risk|lowers? the risk|edible|inedible|safe to eat|eaten raw|miracle cure|healing powers?|health benefits?|boosts? (the )?immune)\b/i
// Accusations and gossip: only when the person could be alive (see historical()).
const CRIME = /\b(shot and killed|killing of|killed by (a )?(police|deputy|officer)|fatally shot|serial killers?|accused|accusations?|allegations? (of|that)|charged with|arrested|convicted|convictions?|sentenced|jailed|imprisoned|indicted|indictments?|guilty|acquitted|lawsuits?|sued|suing|prime suspect|suspected (of|in)|suspects (in|of)|fraud\w*|embezzl\w*|bribe\w*|bribery|corrupt\w*|plagiar\w*|perjury|blackmail\w*|extort\w*|abuse[ds]?|abuser\w*|harass\w*|stalk\w*|scandal\w*|extramarital|(love|an) affair|affair with|divorce[ds]?|disgrace\w*|murder\w*|assassinat\w*|manslaughter|homicide\w*|shot dead|stabb\w*|strangl\w*|kidnap\w*|abduct\w*|hostages?|hijack\w*|hitm[ae]n|hitwoman|hit man|cartels?|machine-gun\w*|gunman|gunmen|perpetrators?|bombings?|implicated|tortur\w*|slander\w*|libel\w*|defam\w*)\b/i
// Mass death and atrocity: not ours to joke about.
const VICTIM = /\b(fatal\w* (stampede|crush)|stampede|mass rape|gang[- ]rape|dead bod(y|ies)|corpses? of (a|the) (child|boy|girl)|claimed the lives|fast(ing)? to death|sallekhana|seppuku|hara-kiri|self-immolat\w*|ritual suicide|massacres?|genocide\w*|holocaust|concentration camps?|ethnic cleansing|lynch\w*|mass shootings?|school shootings?|school attacks?|knife attacks?|stabbing spree|terrorist attacks?|terror attacks?|suicide\w*|self-harm|death camps?|gas chambers?|atrocit\w+|pogroms?|9\/11|september 11|sept\. 11|twin towers|killing fields|war crimes?|ghettos?|police shot|shot by police|unarmed|death toll|poison gas|gas attacks?|loss of [\d,]+ lives|lives lost|perished|[\d,]+ (people|persons|victims|lives|men|passengers|sailors|crew|children|civilians|soldiers|others)[^.]{0,40}(died|dead|killed|perished|drowned)|killed [\d,]+|leaving [\d,]+[^.]{0,30}dead)\b/i
const OLD = /\b(1[0-8]\d\d|19[0-4]\d|\d{1,2}(st|nd|rd|th)[- ]century|BC|BCE|AD \d|ancient|medieval|Roman|Viking|Victorian|Middle Ages|Renaissance|pharaoh)\b/
const LATER = /\b(19[5-9]\d|20[0-2]\d)\b/
function historical(t) { return OLD.test(t) && !LATER.test(t) }

/** Returns the reason a text is not used, or null. */
export function reject(t) {
  if (SLUR.test(t)) return 'hate'
  if (SEX.test(t)) return 'sexual-detail'
  if (HEALTH.test(t)) return 'health-claim'
  if (VICTIM.test(t)) return 'victims'
  if (CRIME.test(t) && !historical(t)) return 'accusation-or-gossip'
  return null
}

const DULL = [
  /\b(F\.C\.|football club|footballer|association football|rugby|cricketer|cricket|baseball|basketball|ice hockey|National Hockey League|NFL|NBA|MLB|NCAA|Premier League|Football League|league|Olympic|Paralympic|Grand Prix|goalkeeper|striker|midfielder|quarterback|pitcher|batsman|bowler|played for|head coach|manager of|Hall of Fame)\b/i,
  /\b(railway station|railroad station|train station|metro station|bus station|railway line|station opened|opened in)\b/i,
  /\b(is a species of|species of|genus|subspecies|endemic|native to|moth|beetle|snail|orchid|shrub|fern|flowering plant)\b/i,
  /\b(album|single|studio album|soundtrack|debut|Billboard|Grammy|sitcom|episode|TV series|television series|sequel|novel|film)\b/i,
  /\b(politician|congressman|senator|member of Parliament|MP for|elected|mayor|governor|legislat|constituency|election|councillor|minister of|ambassador|bishop|diocese|parish|village in|town in|municipality|county|district|township|census|unincorporated|neighborhood|neighbourhood)\b/i,
  /\b(university|college|school|professor|academic|alumn|thesis|journal|lawyer|attorney|judge|company|corporation|brand|founded in|headquartered)\b/i,
]
const CUES = /\b(despite|although|even though|instead|only|accidentally|mistakenly|unexpectedly|nearly|almost|survived|escaped|stole|stolen|smuggled|disguised|fake|forged|hoax|cipher|secret|spy|spies|bizarre|unusual|strange|banned|illegal|fined|ate|eaten|exploded|explosion|sank|disappeared|vanished|invented|million|billion|never|without|rather than|by mistake|named after|paid|sold|tonnes|ghost|haunted|cursed|mummy|pirate|treasure|shipwreck|submarine|rocket|moon|asteroid|volcano|earthquake|meteor|assassin|duel|heist|impostor|imposter|lottery|record|world's|mystery|myth|legend|alien|UFO|dinosaur|fossil|venom|glow|bioluminescent|parasite|castaway|hermit|prank|bet|wager|patent|accident|first|oldest|largest|smallest|tallest|longest|only known|unique|rare|surprising|peculiar|curious|odd|weird|absurd|bizarrely|ironically|wrongly|failed|forgot|forgotten|lost|found|discovered|mistook|mistaken|confused)\b/gi
export function dullness(t) {
  let s = 0
  const m = t.match(CUES); if (m) s += Math.min(3, new Set(m.map((x) => x.toLowerCase())).size)
  if (/\b\d{1,3}(,\d{3})+\b|\b\d+(\.\d+)? (million|billion|tonnes|feet|metres|miles|years|days|kilometres|km|kg)\b/.test(t)) s += 1
  for (const r of DULL) if (r.test(t)) s -= 2
  if (/^(The )?(American|British|English|Canadian|Australian|Irish|German|French|Italian|Indian|Scottish|Welsh)\b[^,]{0,40}\b(player|politician|actor|actress|singer|businessman|footballer|writer|poet|artist|painter)\b/.test(t)) s -= 1
  return s
}

/** Turn one dataset hook into a plain standalone sentence, or return {why} for the reason it cannot be. */
export function clean(raw, year) {
  let t = String(raw).replace(/\s+/g, ' ').trim()
  t = t.replace(/^\.{2,}\s*/, '').replace(/^that\b[\s,]+/i, '')
  if (/^(about|how|why|what|who|where|whether|which|on this|in which)\b/i.test(t)) return { why: 'not-a-sentence' }
  const q = t.indexOf('?')
  if (q < 0) return { why: 'not-a-sentence' }
  if (t.slice(q + 1).trim()) return { why: 'not-a-sentence' }
  t = t.slice(0, q).trim()
  t = t.replace(/'''?([^'\n]+?)'''?/g, '$1').replace(/''([^'\n]+?)''/g, '$1')
  if (/[{}\[\]|<>*_]|&\w+;|''/.test(t)) return { why: 'markup' }
  t = t.replace(/\s*\((?:[^()]*\b(?:pictured|shown|listen|depicted|portrayed|inset|at left|at right|on left|on right|left|right|top|bottom|centre|center|above|below|illustrated|seen)\b[^()]*)\)/gi, '')
  t = t.replace(/\s*,\s*(pictured|shown|seen|depicted)\s*,/gi, ',').replace(/\s*\((?:pictured|shown)\)/gi, '')
  if (/\b(pictured|shown here|seen here|at right|at left|on the left|on the right|in the image|in the photo|this article|this page|this list|this image)\b/i.test(t)) return { why: 'refers-to-picture' }
  t = t.replace(/\s*—\s*/g, ', ').replace(/\s+([,.;:!])/g, '$1').replace(/,\s*,/g, ',').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+/g, ' ').replace(/^[,;:\s]+/, '').trim()
  if ((t.match(/"/g) || []).length % 2) return { why: 'markup' }
  if ((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length) return { why: 'markup' }
  // Tied to the day it ran.
  const y = +year
  const n = (w) => (/^\d+$/.test(w) ? +w : NUM[w.toLowerCase()])
  let tied = false
  const NW = '\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety'
  t = t.replace(new RegExp(String.raw`\b(exactly |just |nearly |almost |about |around |over |more than |some |roughly |only |since |for )?(?<![\\d,.])(${NW}) years ago( today)?`, 'gi'), (m, pre, w, today) => {
    const yr = y - n(w)
    if (today || !n(w) || yr < 1000) { tied = true; return m }
    const p = (pre || '').trim().toLowerCase()
    if (p === '') return `in ${yr}`
    if (p === 'exactly' || p === 'just') return `in ${yr}`
    if (['about', 'around', 'some', 'roughly', 'nearly', 'almost'].includes(p)) return `around ${yr}`
    if (p === 'over' || p === 'more than') return `before ${yr}`
    tied = true; return m
  })
  t = t.replace(/\b(earlier|later)\s+this year\b/gi, (m, e) => `${e} in ${y}`)
    .replace(/\bthis year's\b/gi, `${y}'s`).replace(/\blast year's\b/gi, `${y - 1}'s`)
    .replace(/\b(in|during|since|until|by|for|of|from|early|late|mid)\s+this year\b/gi, (m, p) => `${p} ${y}`)
    .replace(/\bthis year\b/gi, `in ${y}`)
    .replace(/\b(in|during|since|until|by|for|of|from|early|late|mid)\s+last year\b/gi, (m, p) => `${p} ${y - 1}`)
    .replace(/\blast year\b/gi, `in ${y - 1}`)
  if (tied) return { why: 'tied-to-day' }
  if (STALE.test(t) || TODAY.test(t) || WILL.test(t)) return { why: 'tied-to-day' }
  if (SUPER_NOW.test(t) && !HAS_DATE.test(t)) return { why: 'stale-superlative' }
  if (!/[A-Za-z]/.test(t[0] ?? '')) { if (!/^[0-9"“'(]/.test(t)) return { why: 'markup' } }
  const cut = t.search(/,?\s+(and|but|or) that\s/i)
  if (cut > 0) { t = t.slice(0, cut).replace(/[,;:\s]+$/, ''); if (t.length < 40) return { why: 'broken-grammar' } }
  if (/^[a-z]/.test(t)) { if (/^[a-z]+[A-Z]/.test(t)) {} else t = t[0].toUpperCase() + t.slice(1) }
  if (BARE_START.test(t)) return { why: 'no-context' }
  if (/^it\b/i.test(t) && !/\b[A-Z][a-z]+|\d/.test(t.slice(2))) return { why: 'no-context' }
  if (PRONOUN.test(t) && !/\b[A-Z][a-zÀ-ÿ]+|\d/.test(t.replace(/^\S+\s?/, ''))) return { why: 'no-context' }
  if (!/[.!"')]$/.test(t) || /[")]$/.test(t)) t += '.'
  t = t.replace(/\.\.$/, '.')
  if (t.length < 40) return { why: 'too-short' }
  if (t.length > 500) return { why: 'too-long' }
  return { text: t }
}

const TOPIC = [
  ['chess', /\b(chess|grandmaster|checkmate|Kasparov|Karpov|Capablanca|Morphy)\b/i],
  ['sport', /\b(football|soccer|F\.C\.|cricket|rugby|baseball|basketball|hockey|tennis|golf|Olympic|Paralympic|marathon|boxer|boxing|wrestl|athlete|athletics|sprinter|cyclist|Tour de France|swimmer|gymnast|skier|skating|champion|championship|tournament|league|goalkeeper|striker|quarterback|NFL|NBA|MLB|Grand Prix|racing driver|jockey|Formula One|medal|referee|stadium)\b/i],
  ['music', /\b(album|song|songs|single|band|singer|vocalist|concert|opera|symphony|composer|guitar|guitarist|pianist|violin|orchestra|rapper|hip hop|musician|music|jazz|rock and roll|Billboard|record label|lyrics|choir|hymn|musical)\b/i],
  ['spies', /\b(spy|spies|espionage|intelligence agency|CIA|KGB|MI5|MI6|codebreak|cipher|double agent|Enigma|secret agent|defector|undercover|resistance fighter)\b/i],
  ['space', /\b(planet|asteroid|comet|moon|lunar|Mars|Venus|Jupiter|Saturn|Mercury|galaxy|star|stars|nebula|NASA|astronaut|cosmonaut|spacecraft|satellite|rocket|orbit|telescope|solar system|meteor|exoplanet|supernova|astronom|cosmic|space)\b/i],
  ['sea', /\b(ship|ships|shipwreck|sailor|submarine|ocean|lighthouse|navy|naval|harbour|harbor|pirate|reef|fleet|frigate|battleship|steamship|steamer|ferry|sank|voyage|sea|HMS|USS|schooner|yacht|canal)\b/i],
  ['air', /\b(aircraft|airplane|aeroplane|pilot|airline|airship|balloon|aviation|airport|helicopter|flight|Zeppelin|glider|bomber|jet|flew|squadron|air force|airfield|Boeing|Airbus)\b/i],
  ['war', /\b(war|wars|battle|army|soldier|soldiers|siege|regiment|invasion|troops|general|military|wartime|rebellion|mutiny|artillery|weapon|commander|veteran|rifle|tank|cannon|garrison|fort|fortress|campaign|admiral|colonel|captain|brigade|medal of honor|Victoria Cross)\b/i],
  ['crime', /\b(crime|criminal|robbery|heist|theft|stolen|stole|thief|prison|jail|escaped from|forger|fraud|hoax|conman|con artist|bandit|outlaw|counterfeit\w*|burglar|gang|kidnap\w*|bootleg|smuggl\w*|trial|court|police|detective)\b/i],
  ['food', /\b(food|dish|cheese|bread|wine|beer|whisky|whiskey|tea|coffee|chocolate|sausage|pie|cake|soup|restaurant|recipe|cook|chef|sauce|candy|sugar|fruit|vegetable|spice|pizza|noodle|brewery|cider|meal|dessert|cuisine|apple|potato|rice|grape|cocktail|vodka|rum|gin|pub|bar)\b/i],
  ['animals', /\b(dog|dogs|cat|cats|horse|horses|bird|birds|fish|shark|whale|bear|wolf|lion|tiger|snake|spider|insect|bee|bees|ant|ants|frog|owl|parrot|elephant|monkey|ape|rat|mouse|bat|dinosaur|fossil|animal|animals|mammal|reptile|crocodile|crab|octopus|squid|pigeon|crow|beetle|butterfly|moth|lizard|turtle|deer|cow|pig|sheep|goat|duck|goose|rabbit|hare|species|zoo|pet|wildlife|predator)\b/i],
  ['body', /\b(brain|heart|bone|bones|skeleton|blood|skin|muscle|tooth|teeth|eye|eyes|ear|hair|organ|anatomy|DNA|gene|genes|cell|cells|human body|fingers|nose|tongue|skull|lungs)\b/i],
  ['science', /\b(physics|chemistry|chemical|element|atom|molecule|equation|theorem|mathemat|scientist|experiment|laboratory|invent|invented|inventor|patent|engine|electric|battery|laser|radio|computer|algorithm|software|physicist|chemist|biolog|geolog|mineral|crystal|metal|machine|prime number|discover|technology|internet|robot|video game|telephone|telegraph|mathematic)\b/i],
  ['art', /\b(painting|painter|artist|sculpt|museum|gallery|poet|poem|novel|author|writer|statue|mural|illustrat|architect|cathedral|palace|castle|manuscript|library|theatre|theater|play|playwright|film|director|actor|actress|television|cartoon|comic|photograph|sculptor|fresco|book|newspaper|magazine|church|temple|mosque|building)\b/i],
  ['places', /\b(city|town|village|river|mountain|lake|desert|valley|bridge|tunnel|tower|island|border|capital|street|road|dam|park|cave|volcano|glacier|forest|national park|railway|monument|region|province|county|state|country|nation|district|suburb|harbour|coast|beach|highway|station)\b/i],
  ['history', /\b(king|queen|emperor|empress|dynasty|medieval|ancient|Roman|Greek|Viking|empire|century|revolution|duke|prince|princess|pharaoh|monarch|colony|colonial|republic|treaty|pope|saint|crusade|noble|baron|earl|tsar|sultan|shah|khan|president|parliament|government|prime minister)\b/i],
  ['people', /\b(he|she|his|her|him|born|married|daughter|son|father|mother|brother|sister|wife|husband|widow|nicknamed|known as|known for|called|named)\b/i],
]
export function topicOf(t) {
  for (const [k, re] of TOPIC) if (re.test(t)) return k
  return 'odd'
}
export const TOPICS = ['space', 'war', 'spies', 'crime', 'food', 'animals', 'science', 'history', 'chess', 'places', 'art', 'sea', 'air', 'body', 'people', 'sport', 'music', 'odd']
