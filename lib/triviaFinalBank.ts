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
    ['What surname did Freddie Mercury have at birth?', 'Bulsara'],
    ['Which producer co-founded Chic with Bernard Edwards?', 'Nile Rodgers'],
    ['What was the title of Radiohead’s debut studio album?', 'Pablo Honey'],
    ['Which drummer played on Nirvana’s debut album Bleach?', 'Chad Channing'],
  ]),
  '70s': finale([americanPie, hotelCalifornia, ['“We are the champions, my ___”', 'friends'], ['“You’re so vain, you probably think this ___ is about you”', 'song']], [
    ['Which vocalist sang on Pink Floyd’s “The Great Gig in the Sky”?', 'Clare Torry'],
    ['Which Rumours track credits all five Fleetwood Mac members as writers?', 'The Chain', ['Chain']],
    ['Which band recorded “The Logical Song”?', 'Supertramp'],
    ['Which singer released the album Blue in 1971?', 'Joni Mitchell'],
    ['Which 1977 Billy Joel album includes “Scenes from an Italian Restaurant”?', 'The Stranger', ['Stranger']],
    ['What is the title of the Led Zeppelin album that features “Kashmir”?', 'Physical Graffiti'],
    ['What was the title of the Clash’s 1979 double album?', 'London Calling'],
    ['Which singer fronted Faces on their 1971 album A Nod Is as Good as a Wink… to a Blind Horse?', 'Rod Stewart'],
    ['Which former Velvet Underground member released Paris 1919 in 1973?', 'John Cale'],
    ['Which keyboardist played the solo on Yes’s “Roundabout”?', 'Rick Wakeman'],
  ]),
  '80s': finale([sweetDreams, dontStop, takeOnMe, ['“It’s the eye of the ___”', 'tiger']], [
    ['Who was the first artist to release “Tainted Love,” before Soft Cell covered it?', 'Gloria Jones'],
    ['Which former Genesis vocalist released the album So?', 'Peter Gabriel'],
    ['Which singer recorded the duet “Under Pressure” with Queen?', 'David Bowie'],
    ['Which guitarist co-founded The Smiths with Morrissey?', 'Johnny Marr'],
    ['Which guitarist played the solo on Michael Jackson’s “Beat It”?', 'Eddie Van Halen'],
    ['Which Kate Bush album includes “Running Up That Hill”?', 'Hounds of Love'],
    ['Which producer worked with U2 and Brian Eno on The Joshua Tree?', 'Daniel Lanois'],
    ['What was the title of the Cure’s 1989 studio album featuring “Lovesong”?', 'Disintegration'],
    ['Which bassist played the distinctive bass solo on Paul Simon’s “You Can Call Me Al”?', 'Bakithi Kumalo'],
    ['What was the title of Kate Bush’s 1985 studio album featuring “Cloudbusting”?', 'Hounds of Love'],
  ]),
  '90s': finale([wonderwall, ice, ['“With the lights out, it’s less ___”', 'dangerous'], ['“Ain’t nothin’ but a ___” (first “Tell me why” in I Want It That Way)', 'heartache']], [
    ['What was the title of Nirvana’s first studio album?', 'Bleach'],
    ['Which band released the concept album Mellon Collie and the Infinite Sadness?', 'The Smashing Pumpkins', ['Smashing Pumpkins']],
    ['Which Radiohead album features “Paranoid Android”?', 'OK Computer'],
    ['Which artist released the album Baduizm?', 'Erykah Badu'],
    ['Who was the guest vocalist on Santana’s “Smooth”?', 'Rob Thomas'],
    ['Which band released “Black” and “Jeremy” on its debut album Ten?', 'Pearl Jam'],
    ['What was the title of Björk’s 1997 studio album featuring “Jóga”?', 'Homogenic'],
    ['Which producer made Endtroducing….. using samples?', 'DJ Shadow'],
    ['What was the title of OutKast’s 1998 studio album?', 'Aquemini'],
    ['Which band released the 1991 album Loveless?', 'My Bloody Valentine'],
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
    ['Which songwriter wrote Patsy Cline’s “Crazy”?', 'Willie Nelson'],
    ['Which singer joined Emmylou Harris and Dolly Parton on the album Trio?', 'Linda Ronstadt'],
    ['What was the title of Willie Nelson’s 1975 concept album featuring “Blue Eyes Crying in the Rain”?', 'Red Headed Stranger'],
    ['Which songwriter wrote Johnny Cash’s hit “A Boy Named Sue”?', 'Shel Silverstein'],
  ]),
  'bar-favorites': finale([livin, dontStop, hotelCalifornia, ['“Good times never seemed so ___”', 'good']], [
    ['Which band released “Don’t Stop Me Now” on Jazz?', 'Queen'],
    ['What is the title of The Killers’ album that contains both “Mr. Brightside” and “Somebody Told Me”?', 'Hot Fuss'],
    ['Which singer originally recorded “Drift Away” as a 1973 hit?', 'Dobie Gray'],
    ['Which Billy Joel album features “Only the Good Die Young” and “Just the Way You Are”?', 'The Stranger', ['Stranger']],
    ['Which vocalist recorded Bat Out of Hell, the album written by Jim Steinman?', 'Meat Loaf', ['Meatloaf']],
    ['Which band recorded “You Shook Me All Night Long” with Brian Johnson on vocals?', 'AC/DC'],
    ['Which band first recorded “I Love Rock ’n’ Roll” before Joan Jett covered it?', 'Arrows'],
    ['Which songwriter wrote “Blinded by the Light,” later a hit for Manfred Mann’s Earth Band?', 'Bruce Springsteen'],
    ['What was the title of the Killers’ debut studio album?', 'Hot Fuss'],
    ['Which singer wrote and originally recorded “The First Cut Is the Deepest”?', 'Cat Stevens'],
  ]),
  'hair-bands': finale([livin, ['“Every rose has its ___”', 'thorn'], ['“Pour some sugar on ___”', 'me'], ['“Here I go again on my ___”', 'own']], [
    ['Which British band originally recorded “Cum On Feel the Noize,” later covered by Quiet Riot?', 'Slade'],
    ['Which former Mott the Hoople singer first recorded “Once Bitten, Twice Shy”?', 'Ian Hunter'],
    ['Who drummed on Def Leppard’s album Hysteria?', 'Rick Allen'],
    ['Which band’s album New Jersey includes “Bad Medicine”?', 'Bon Jovi'],
    ['Which guitarist played the lead solo on “November Rain”?', 'Slash', ['Saul Hudson']],
    ['Which band released the album Out of the Cellar?', 'Ratt'],
    ['Which guitarist played on David Lee Roth’s 1986 album Eat ’Em and Smile?', 'Steve Vai'],
    ['Who produced Mötley Crüe’s Dr. Feelgood?', 'Bob Rock'],
    ['Which singer replaced Sebastian Bach in Skid Row in 1999?', 'Johnny Solinger'],
    ['Which band featured guitarist Warren DeMartini and singer Stephen Pearcy?', 'Ratt'],
  ]),
  'one-hit-wonders': finale([ice, takeOnMe, ['“I get knocked down, but I get up ___”', 'again'], ['“What is love? Baby don’t hurt ___”', 'me']], [
    ['What was the first music video aired on MTV in the United States?', 'Video Killed the Radio Star'],
    ['Which singer originally recorded “Tainted Love” before Soft Cell?', 'Gloria Jones'],
    ['Which group first recorded “I Want Candy” in 1965, before Bow Wow Wow covered it?', 'The Strangeloves', ['Strangeloves']],
    ['Which Canadian band released “The Safety Dance” on Rhythm of Youth?', 'Men Without Hats'],
    ['Which singer duetted with Gotye on “Somebody That I Used to Know”?', 'Kimbra'],
    ['Which group released the album Maybe You’ve Been Brainwashed Too, featuring “You Get What You Give”?', 'New Radicals', ['The New Radicals']],
    ['Which singer recorded “Pop Muzik” under the name M?', 'Robin Scott'],
    ['Which group released the original “Venus” before Bananarama covered it?', 'Shocking Blue'],
    ['Which singer recorded “Spirit in the Sky” as a 1969 single?', 'Norman Greenbaum'],
    ['Who wrote Vicki Lawrence’s hit “The Night the Lights Went Out in Georgia”?', 'Bobby Russell'],
  ]),
};
