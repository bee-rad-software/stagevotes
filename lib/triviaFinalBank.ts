import type { Question } from './musicTrivia';
import type { TriviaPackId } from './triviaGameChoices';

type Entry = [prompt: string, answer: string, aliases?: string[]];

function question([prompt, answer, aliases]: Entry): Question {
  return { prompt, parts: [{ label: 'Answer', answer, aliases }] };
}

function finale(lyrics: Entry[], facts: Entry[]) {
  return {
    lyrics: lyrics.map(([prompt, answer, aliases]) => question([`Complete the lyric: ${prompt}`, answer, aliases])),
    facts: facts.map(question),
  };
}

const americanPie: Entry = ['“Drove my Chevy to the ___”', 'levee'];
const hotelCalifornia: Entry = ['“But you can never ___” (Hotel California)', 'leave'];
const dontStop: Entry = ['“Just a small-town girl, livin’ in a ___ world”', 'lonely'];
const sweetDreams: Entry = ['“Sweet dreams are made of ___”', 'this'];
const livin: Entry = ['“Whoa, we’re halfway ___”', 'there'];
const wonderwall: Entry = ['“You’re gonna be the one that ___ me” (Wonderwall)', 'saves'];
const takeOnMe: Entry = ['“I’ll be gone in a day or ___”', 'two', ['2']];
const ice: Entry = ['“Stop, collaborate and ___”', 'listen'];

export const TRIVIA_FINAL_BANKS: Record<TriviaPackId, ReturnType<typeof finale>> = {
  'music-mix': finale([americanPie, dontStop, ice, wonderwall], [
    ['Who wrote “Nothing Compares 2 U,” later made famous by Sinéad O’Connor?', 'Prince'],
    ['Which Stevie Wonder album includes “Sir Duke”?', 'Songs in the Key of Life'],
    ['Which guitarist played the solo on Michael Jackson’s “Beat It”?', 'Eddie Van Halen'],
    ['What was the name of Amy Winehouse’s first studio album?', 'Frank'],
    ['Which band first recorded “Hurt” before Johnny Cash covered it?', 'Nine Inch Nails', ['NIN']],
    ['Which artist released the album The Rise and Fall of Ziggy Stardust and the Spiders from Mars?', 'David Bowie'],
  ]),
  '70s': finale([americanPie, hotelCalifornia, ['“We are the champions, my ___”', 'friends'], ['“You’re so vain, you probably think this ___ is about you”', 'song']], [
    ['Which vocalist sang on Pink Floyd’s “The Great Gig in the Sky”?', 'Clare Torry'],
    ['Which Rumours track credits all five Fleetwood Mac members as writers?', 'The Chain', ['Chain']],
    ['Which band recorded “The Logical Song”?', 'Supertramp'],
    ['Which singer released the album Blue in 1971?', 'Joni Mitchell'],
    ['Which 1977 Billy Joel album includes “Scenes from an Italian Restaurant”?', 'The Stranger', ['Stranger']],
    ['What is the title of the Led Zeppelin album that features “Kashmir”?', 'Physical Graffiti'],
  ]),
  '80s': finale([sweetDreams, dontStop, takeOnMe, ['“It’s the eye of the ___”', 'tiger']], [
    ['Who was the first artist to release “Tainted Love,” before Soft Cell covered it?', 'Gloria Jones'],
    ['Which former Genesis vocalist released the album So?', 'Peter Gabriel'],
    ['Which singer recorded the duet “Under Pressure” with Queen?', 'David Bowie'],
    ['Which guitarist co-founded The Smiths with Morrissey?', 'Johnny Marr'],
    ['Which guitarist played the solo on Michael Jackson’s “Beat It”?', 'Eddie Van Halen'],
    ['Which Kate Bush album includes “Running Up That Hill”?', 'Hounds of Love'],
  ]),
  '90s': finale([wonderwall, ice, ['“With the lights out, it’s less ___”', 'dangerous'], ['“Ain’t nothin’ but a ___” (first “Tell me why” in I Want It That Way)', 'heartache']], [
    ['What was the title of Nirvana’s first studio album?', 'Bleach'],
    ['Which band released the concept album Mellon Collie and the Infinite Sadness?', 'The Smashing Pumpkins', ['Smashing Pumpkins']],
    ['Which Radiohead album features “Paranoid Android”?', 'OK Computer'],
    ['Which artist released the album Baduizm?', 'Erykah Badu'],
    ['Who was the guest vocalist on Santana’s “Smooth”?', 'Rob Thomas'],
    ['Which band released “Black” and “Jeremy” on its debut album Ten?', 'Pearl Jam'],
  ]),
  country: finale([
    ['“Blame it all on my ___”', 'roots'],
    ['“You’re still the one I run ___”', 'to'],
    ['“Just can’t wait to get on the road ___”', 'again'],
    ['“Jolene, please don’t take my ___”', 'man'],
  ], [
    ['Which TV and touring partner did Dolly Parton write “I Will Always Love You” about leaving?', 'Porter Wagoner'],
    ['Which country songwriter wrote Patsy Cline’s recording of “Crazy”?', 'Willie Nelson'],
    ['Which outlaw country singer released the album Red Headed Stranger?', 'Willie Nelson'],
    ['Which artist recorded “The Dance” on his self-titled debut album?', 'Garth Brooks'],
    ['Which singer recorded “The House That Built Me” on Revolution?', 'Miranda Lambert'],
    ['Which artist released the album Traveller in 2015?', 'Chris Stapleton'],
  ]),
  'bar-favorites': finale([livin, dontStop, hotelCalifornia, ['“Good times never seemed so ___”', 'good']], [
    ['Which band released “Don’t Stop Me Now” on Jazz?', 'Queen'],
    ['What is the title of The Killers’ album that contains both “Mr. Brightside” and “Somebody Told Me”?', 'Hot Fuss'],
    ['Which singer originally recorded “Drift Away” as a 1973 hit?', 'Dobie Gray'],
    ['Which Billy Joel album features “Only the Good Die Young” and “Just the Way You Are”?', 'The Stranger', ['Stranger']],
    ['Which vocalist recorded Bat Out of Hell, the album written by Jim Steinman?', 'Meat Loaf', ['Meatloaf']],
    ['Which band recorded “You Shook Me All Night Long” with Brian Johnson on vocals?', 'AC/DC'],
  ]),
  'hair-bands': finale([livin, ['“Every rose has its ___”', 'thorn'], ['“Pour some sugar on ___”', 'me'], ['“Here I go again on my ___”', 'own']], [
    ['Which British band originally recorded “Cum On Feel the Noize,” later covered by Quiet Riot?', 'Slade'],
    ['Which former Mott the Hoople singer first recorded “Once Bitten, Twice Shy”?', 'Ian Hunter'],
    ['Who drummed on Def Leppard’s album Hysteria?', 'Rick Allen'],
    ['Which band’s album New Jersey includes “Bad Medicine”?', 'Bon Jovi'],
    ['Which guitarist played the lead solo on “November Rain”?', 'Slash', ['Saul Hudson']],
    ['Which band released the album Out of the Cellar?', 'Ratt'],
  ]),
  'one-hit-wonders': finale([ice, takeOnMe, ['“I get knocked down, but I get up ___”', 'again'], ['“What is love? Baby don’t hurt ___”', 'me']], [
    ['What was the first music video aired on MTV in the United States?', 'Video Killed the Radio Star'],
    ['Which singer originally recorded “Tainted Love” before Soft Cell?', 'Gloria Jones'],
    ['Which group first recorded “I Want Candy” in 1965, before Bow Wow Wow covered it?', 'The Strangeloves', ['Strangeloves']],
    ['Which Canadian band released “The Safety Dance” on Rhythm of Youth?', 'Men Without Hats'],
    ['Which singer duetted with Gotye on “Somebody That I Used to Know”?', 'Kimbra'],
    ['Which group released the album Maybe You’ve Been Brainwashed Too, featuring “You Get What You Give”?', 'New Radicals', ['The New Radicals']],
  ]),
};
