// Plain rules for the fact pool: cleaning, what is not used, what is dull, and the topic. Pure functions, no model.
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 }
const PARTICLES = /^(de|van|von|da|di|al|el|bin|ibn|la|le|du|der|den|dos|das|ter|ten)\b/

// Words that tie a hook to the day it ran, or that make it a claim about "now".
const STALE = /\b(fire has burned|ago|competing at|compete at|yet unnamed|is competing|will compete|in talks|negotiating|recent|will|currently|current|remaining|due to|retired|former|elect|nominee|recently|as of|nowadays|today|today's|tonight|tomorrow|yesterday|this (month|week|decade|century|summer|winter|spring|autumn|fall|weekend|season)|next (month|week|year|season)|last (month|week|season)|upcoming|forthcoming|will be|will have|will become|will soon|plans? to|planned|scheduled|set to|expected to|proposed|is being|are being|has yet|have yet|yet to|to date|so far|at present|presently|newly|newest|latest|soon|still|now)\b/i
const SUPER_NOW = /\b(is|are|has|have)\b[^.]*\b(only|largest|longest|tallest|highest|oldest|youngest|smallest|fastest|biggest|most|best|richest|deepest|heaviest|lowest|shortest)\b/i
const HAS_DATE = /\b(1[0-9]{3}|20[0-2][0-9])\b|\b\d{1,2}(st|nd|rd|th)[- ]century\b/
const BARE_START = /^(he|she|they|his|her|their|its|it|this|these|those|the former|the latter|such|there|him|them|who|which|whose)\b/i
const PRONOUN = /\b(he|she|his|her|him|hers|they|their|them|himself|herself)\b/

const SEX = /\b(pimp\w*|impregnat\w*|force[ds]? (her|them(?:s|es)?|him)|lgbt\w*|queer(?:s|es)?|infertil\w*|erectile(?:s|es)?|menstrua\w*|sex(?:s|es)?|sexual(?:s|es)?|sexually(?:s|es)?|sexuality(?:s|es)?|erotic\w*|erotica(?:s|es)?|porn\w*|pornograph(?:s|es)?|nude\w*|nudity\w*|naked(?:s|es)?|topless|strip club(?:s|es)?|stripper(?:s|es)?|striptease(?:s|es)?|prostitut\w*|brothel\w*|escort(?:s|es)?|orgy(?:s|es)?|fetish\w*|bdsm(?:s|es)?|rape(?:s|es)?|raped(?:s|es)?|rapist(?:s|es)?|molest\w*|incest(?:s|es)?|paedophil\w*|pedophil\w*|lust(?:s|es)?|seduc\w*|mistresss?|lovers?|affair(?:s|es)?|adulter\w*|infidel\w*|condom(?:s|es)?|genital\w*|penis|vagina(?:s|es)?|breast(?:s|es)?|nipple(?:s|es)?|testicle(?:s|es)?|erection(?:s|es)?|masturbat\w*|virginity(?:s|es)?|virgin(?:s|es)?|gay(?:s|es)?|lesbian(?:s|es)?|bisexual(?:s|es)?|homosexual(?:s|es)?|transgender(?:s|es)?|transsexual(?:s|es)?|drag queen(?:s|es)?|intersex(?:s|es)?|abortion(?:s|es)?|pregnan\w*|miscarriage(?:s|es)?|contracepti\w*|fertility(?:s|es)?|semen(?:s|es)?|sperm(?:s|es)?|orgasm\w*|kink(?:s|es)?|burlesque(?:s|es)?|playboy(?:s|es)?|penthouse(?:s|es)?|cleavage(?:s|es)?|lingerie(?:s|es)?|bikini(?:s|es)?|underwear(?:s|es)?|underpants|bra\b|dick(?:s|es)?|cock(?:s|es)?|pussy(?:s|es)?|fuck(?:s|es)?|shit(?:s|es)?|bitch(?:s|es)?|whore(?:s|es)?|slut(?:s|es)?|bastard(?:s|es)?|cunt(?:s|es)?|d\*)/i
const SLUR = /\b(a jew|the jew|new black panther|protocols of the elders|black panther party|hate group\w*|hate crime\w*|racial\w*|polytheis\w*|apostat\w*|blasphem\w*|heretic\w*|heresy(?:s|es)?|jihad\w*|fatwa\w*|mammy(?:s|es)?|aunt jemima(?:s|es)?|blackface(?:s|es)?|minstrel\w*|westboro(?:s|es)?|ku klux klan(?:s|es)?|neo-nazi\w*|white power(?:s|es)?|antisemit\w*|anti-semit\w*|islamophob\w*|radicali\w*|extremis\w*|discriminat\w*|racis\w*|segregat\w*|prejudice\w*|slave(?:s|es)?|slaves|slavery(?:s|es)?|apartheid(?:s|es)?|supremacist\w*|ethnicity(?:s|es)?|ethnic origin(?:s|es)?|racial(?:s|es)?|master race(?:s|es)?|nigg\w*|negro(?:s|es)?|negroes|coon(?:s|es)?|spic(?:s|es)?|chink(?:s|es)?|gook(?:s|es)?|kike(?:s|es)?|wetback(?:s|es)?|towelhead(?:s|es)?|raghead(?:s|es)?|faggot(?:s|es)?|fag(?:s|es)?|dyke(?:s|es)?|tranny(?:s|es)?|retard(?:s|es)?|retarded(?:s|es)?|cripple(?:s|es)?|midget(?:s|es)?|gypsy(?:s|es)?|gypsies|redskin(?:s|es)?|squaw(?:s|es)?|savage(?:s|es)?|savages|heathen(?:s|es)?|infidels?|darkie(?:s|es)?|paki(?:s|es)?|jap(?:s|es)?|japs|slant(?:s|es)?|honky(?:s|es)?|cracker(?:s|es)?|halfbreed(?:s|es)?|mulatto(?:s|es)?|eskimo(?:s|es)?|hottentot(?:s|es)?|pygmy(?:s|es)?|pygmies|sodomy(?:s|es)?|sodomite(?:s|es)?|lunatic(?:s|es)?|moron(?:s|es)?|imbecile(?:s|es)?|idiot(?:s|es)?|cretin(?:s|es)?)\b/i
const HEALTH = /\b(diagnos\w*|nicotine|smoking|tobacco|cigarettes?|died of|death from|dying of|cause of death|pneumonia|unhealth\w*|intestin\w*|worms|parasit\w* (infection|disease)|traditionally (been )?used|used (as|to treat(?:s|es)?|for) (a )?(remedy|medicine)|laxative(?:s|es)?|infants?|babies|newborns?|CPR(?:s|es)?|resuscitat\w*|cocaine(?:s|es)?|heroin(?:s|es)?|marijuana(?:s|es)?|cannabis|methamphetamine(?:s|es)?|opium(?:s|es)?|narcotic\w*|edible(?:s|es)?|inedible(?:s|es)?|poisonous|lethal(?:s|es)?|deadly(?:s|es)?|mushroom poisoning(?:s|es)?|disabilit\w*|phenylketon\w*|congenital(?:s|es)?|asylum(?:s|es)?|asylums|insane(?:s|es)?|lunatic(?:s|es)?|handicap\w*|sedative(?:s|es)?|sedatives|medicinal(?:s|es)?|folk remedy(?:s|es)?|traditionally used(?:s|es)?|herb(?:s|es)?|herbs|disease(?:s|es)?|diseases|virus|viral(?:s|es)?|cancer(?:s|es)?|tumou?r|vaccin\w*|immuniz\w*|immunis\w*|cure(?:s|es)?|cures|cured(?:s|es)?|curing(?:s|es)?|treat(?:s|es)?|treats|treated(?:s|es)?|treating(?:s|es)?|treatment(?:s|es)?|therapy(?:s|es)?|therapies|medicine(?:s|es)?|medicinal(?:s|es)?|medication(?:s|es)?|drug(?:s|es)?|drugs|pill(?:s|es)?|pills|supplement(?:s|es)?|diet(?:s|es)?|dietary(?:s|es)?|obes\w*|diabet\w*|depress\w*|anxiety(?:s|es)?|insomnia(?:s|es)?|autism(?:s|es)?|autistic(?:s|es)?|schizophren\w*|dementia(?:s|es)?|alzheimer\w*|parkinson\w*|epilep\w*|asthma(?:s|es)?|allergy(?:s|es)?|allergic(?:s|es)?|HIV(?:s|es)?|AIDS(?:s|es)?|epidemic(?:s|es)?|pandemic(?:s|es)?|outbreak(?:s|es)?|infection(?:s|es)?|infected(?:s|es)?|symptom(?:s|es)?|syndrome(?:s|es)?|disorder(?:s|es)?|surgery(?:s|es)?|health(?:s|es)?|healthy(?:s|es)?|unhealthy(?:s|es)?|healing(?:s|es)?|heal(?:s|es)?|remedy(?:s|es)?|remedies|herbal(?:s|es)?|detox(?:s|es)?|antibiotic\w*|penicillin(?:s|es)?|insulin(?:s|es)?|blood pressure(?:s|es)?|cholesterol(?:s|es)?|heart attack(?:s|es)?|stroke(?:s|es)?|paralys|disabled(?:s|es)?|disability(?:s|es)?|addict(?:s|es)?|alcoholic(?:s|es)?|overdose(?:s|es)?|carcinogen\w*|anorexia(?:s|es)?|bulimia(?:s|es)?|eating disorder(?:s|es)?|stutter(?:s|es)?|migraine(?:s|es)?|covid(?:s|es)?|coronavirus)\b/i
const CRIME = /\b(bombings?|implicated|fined|fines?|pirated(?:s|es)?|piracy(?:s|es)?|notorious|suing(?:s|es)?|sue(?:s|es)?|suspect\w*|hitman(?:s|es)?|hitwoman(?:s|es)?|hit man(?:s|es)?|cartel\w*|machine-gun\w*|gunned(?:s|es)?|gunman(?:s|es)?|gunmen(?:s|es)?|perpetrator\w*|assailant\w*|attacker\w*|threat(?:s|es)?|threats|threatened(?:s|es)?|married(?:s|es)?|marries|marriage(?:s|es)?|wedding(?:s|es)?|husband(?:s|es)?|wife(?:s|es)?|engaged(?:s|es)?|crime(?:s|es)?|crimes|criminal(?:s|es)?|criminals|murder\w*|murdered(?:s|es)?|murderer(?:s|es)?|kill\w*|killed(?:s|es)?|killer(?:s|es)?|killing(?:s|es)?|killings|slain(?:s|es)?|assassinat\w*|manslaughter(?:s|es)?|homicide dead(?:s|es)?|shooting(?:s|es)?|stabbed(?:s|es)?|stabbing(?:s|es)?|strangled(?:s|es)?|hanged(?:s|es)?|executed(?:s|es)?|execution(?:s|es)?|lynch(?:s|es)?|massacre(?:s|es)?|genocide(?:s|es)?|holocaust(?:s|es)?|concentration camp(?:s|es)?|ethnic cleansing(?:s|es)?|war crime(?:s|es)?|torture(?:s|es)?|tortured(?:s|es)?|kidnap\w*|abduct\w*|hostage(?:s|es)?|hijack\w*|terror(?:s|es)?|terrorist(?:s|es)?|terrorism(?:s|es)?|arrest\w*|arrested(?:s|es)?|charged with(?:s|es)?|accused(?:s|es)?|accusation(?:s|es)?|allegation(?:s|es)?|alleged(?:s|es)?|convict\w*|convicted(?:s|es)?|conviction(?:s|es)?|sentenced(?:s|es)?|jailed(?:s|es)?|imprisoned(?:s|es)?|prison(?:s|es)?|prisoner(?:s|es)?|inmate(?:s|es)?|trial(?:s|es)?|tried for(?:s|es)?|indicted(?:s|es)?|indictment(?:s|es)?|guilty(?:s|es)?|acquitted(?:s|es)?|lawsuit(?:s|es)?|sued(?:s|es)?|sues|fraud(?:s|es)?|fraudulent(?:s|es)?|embezzl\w*|bribe\w*|bribery(?:s|es)?|corrupt\w*|corruption(?:s|es)?|scandal\w*|blackmail(?:s|es)?|extort\w*|racket(?:s|es)?|mafia(?:s|es)?|mob boss|gangster(?:s|es)?|drug dealer(?:s|es)?|smuggl\w*|trafficking(?:s|es)?|burglar(?:s|es)?|burglary(?:s|es)?|robbery(?:s|es)?|robbed(?:s|es)?|theft(?:s|es)?|thief(?:s|es)?|stole(?:s|es)?|stolen(?:s|es)?|steal(?:s|es)?|forg(ed|ery)|counterfeit\w*|plagiar\w*|perjury(?:s|es)?|treason(?:s|es)?|traitor(?:s|es)?|arson(?:s|es)?|vandal(?:s|es)?|abuse(?:s|es)?|abused(?:s|es)?|abuser(?:s|es)?|harass\w*|stalk(?:s|es)?|assault(?:s|es)?|beaten(?:s|es)?|beating(?:s|es)?|fatal(?:s|es)?|fatally(?:s|es)?|victim(?:s|es)?|victims|divorce(?:s|es)?|divorced(?:s|es)?|affair(?:s|es)?|cheated(?:s|es)?|girlfriends?|boyfriends?|dating(?:s|es)?|engaged to(?:s|es)?|slander(?:s|es)?|libel(?:s|es)?|defam(?:s|es)?|racist(?:s|es)?|racism(?:s|es)?|sexist(?:s|es)?|nazi(?:s|es)?|fascis|supremac(?:s|es)?)\b/i
// Always dropped, whatever the century: mass death played for laughs is not ours to joke about.
const VICTIM = /\b(poison gas|gas attack\w*|school attack(?:s|es)?|school shootings?|knife attack(?:s|es)?|stabbing spree(?:s|es)?|rampage(?:s|es)?|cannibal\w*|[\d,]+ (persons|victims|others)[^.]{0,40}(died|dead(?:s|es)?|killed(?:s|es)?|perished(?:s|es)?|drowned)|ghetto(?:s|es)?|ghettos|loss of [\d,]+ lives|[\d,]+ (people|lives|men(?:s|es)?|passengers|sailors|crew(?:s|es)?|children(?:s|es)?|civilians|soldiers)[^.]{0,40}(died|dead(?:s|es)?|killed(?:s|es)?|perished(?:s|es)?|drowned)|lives lost(?:s|es)?|perished(?:s|es)?|police shot(?:s|es)?|shot by police(?:s|es)?|unarmed(?:s|es)?|death toll(?:s|es)?|killed [\d,]+|leaving [\d,]+[^.]{0,30}dead|massacre(?:s|es)?|genocide(?:s|es)?|holocaust(?:s|es)?|concentration camp(?:s|es)?|ethnic cleansing(?:s|es)?|lynch\w*|mass shooting(?:s|es)?|school shooting(?:s|es)?|terrorist attack(?:s|es)?|terror attack(?:s|es)?|suicide(?:s|es)?|self-harm(?:s|es)?|famine(?:s|es)?|death camp(?:s|es)?|gas chamber(?:s|es)?|atrocit\w+|slaughter\w*|9\/11|september 11|sept\. 11|twin towers|killing fields|ethnic violence(?:s|es)?|pogrom(?:s|es)?|war crimes?)\b/i
const OLD = /\b(1[0-8]\d\d|19[0-4]\d|\d{1,2}(st|nd|rd|th)[- ]century|BC|BCE|AD \d|ancient|medieval|Roman|Viking|Victorian|Middle Ages|Renaissance|pharaoh)\b/
const LATER = /\b(19[5-9]\d|20[0-2]\d)\b/
function historical(t) { return OLD.test(t) && !LATER.test(t) }

/** Returns the reason a text is not used, or null. */
const GROUP = /\b(synagogue|mosque|Temple Beth|Jewish|Jews|Muslims?|Christians?|Arabs?|Gypsy|Gypsies|Roma|Africans?|Asians?|Hispanics?|Latinos?|immigrants?|refugees?|Catholics?|Mormons?|Sikhs?|Hindus?)\b/
const GROUP_BAD = /\b(attack\w*|vandal\w*|arson|bomb\w*|pirates?|robbers?|thieves|thief|bandits?|raid\w*|riot\w*|cannibal\w*|terror\w*|crim\w*|gangs?|violen\w*|massacre\w*|plot\w*|conspir\w*|poison\w*|sacrific\w*)\b/i
export function reject(t, stamp) {
  if (GROUP.test(t) && GROUP_BAD.test(t)) return 'group-and-crime'
  if (SLUR.test(t)) return 'slur'
  if (SEX.test(t)) return 'sexual'
  if (HEALTH.test(t)) return 'health'
  if (VICTIM.test(t)) return 'victims'
  if (CRIME.test(t) && !historical(t)) return 'crime-or-gossip'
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
  if (/^(about|how|why|what|who|where|whether|which|when|on this|from|in which)\b/i.test(t)) return { why: 'not-a-sentence' }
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
  if (PARTICLES.test(t)) return { why: 'lowercase-start' }
  // Tied to the day it ran.
  const y = +year
  const n = (w) => (/^\d+$/.test(w) ? +w : NUM[w.toLowerCase()])
  let tied = false
  t = t.replace(/\b((?:exactly|just|nearly|almost|about|around|over|more than|some|roughly|only|since|for)\s+)?(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\s+years ago(\s+today)?/gi, (m, pre, w, today) => {
    if (pre || today || !n(w) || y - n(w) < 1000) { tied = true; return m }
    return `in ${y - n(w)}`
  })
  t = t.replace(/\b(earlier|later)\s+this year\b/gi, (m, e) => `${e} in ${y}`)
    .replace(/\bthis year's\b/gi, `${y}'s`).replace(/\blast year's\b/gi, `${y - 1}'s`)
    .replace(/\b(in|during|since|until|by|for|of|from|early|late|mid)\s+this year\b/gi, (m, p) => `${p} ${y}`)
    .replace(/\bthis year\b/gi, `in ${y}`)
    .replace(/\b(in|during|since|until|by|for|of|from|early|late|mid)\s+last year\b/gi, (m, p) => `${p} ${y - 1}`)
    .replace(/\blast year\b/gi, `in ${y - 1}`)
  if (tied) return { why: 'tied-to-day' }
  if (STALE.test(t) || /\b(has|have)\b[^.]{0,60}\bsince\b/i.test(t)) return { why: 'tied-to-day' }
  if (SUPER_NOW.test(t) && !HAS_DATE.test(t)) return { why: 'stale-superlative' }
  if (!/[A-Za-z]/.test(t[0] ?? '')) { if (!/^[0-9"“'(]/.test(t)) return { why: 'markup' } }
  if (/\b(and|but|or) that (this|the|it|they|he|she|these|its)\b/i.test(t) || /, (and|but|or) that\b/i.test(t)) return { why: 'broken-grammar' }
  if (/^[a-z]/.test(t)) { if (/^[a-z]+[A-Z]/.test(t)) {} else t = t[0].toUpperCase() + t.slice(1) }
  if (BARE_START.test(t)) return { why: 'no-context' }
  const first = t.match(/^\S+\s?/)[0].length
  const pm = t.slice(first).match(PRONOUN)
  if (pm && !/\b[A-Z][a-z]+|\d/.test(t.slice(first, first + pm.index))) return { why: 'no-context' }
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
