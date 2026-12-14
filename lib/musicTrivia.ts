import type { TriviaPackId } from './triviaGameChoices';

export type Question = { prompt: string; options?: string[]; parts: { label: string; answer: string; aliases?: string[] }[]; cue?: string };
type Round = { title: string; questions: Question[]; pointsPerAnswer?: number };

const text = (prompt: string, answer: string, aliases?: string[]): Question => ({ prompt, parts: [{ label: 'Answer', answer, aliases }] });
const choice = (prompt: string, answer: string, options: string[]): Question => ({ ...text(prompt, answer), options });
const clip = (n: number, title: string, artist: string, artistAliases?: string[], titleAliases?: string[]): Question => ({
  prompt: `Clip ${n}: Name the song and the artist.`, cue: `${title} — ${artist}`,
  parts: [{ label: 'Song title', answer: title, aliases: titleAliases }, { label: 'Artist', answer: artist, aliases: artistAliases }],
});

export const PUB_TRIVIA: Round[] = [
  { title: 'Warm-up', questions: [
    text('Which band recorded “Bohemian Rhapsody”?', 'Queen'),
    text('Who released the album Thriller?', 'Michael Jackson', ['MJ']),
    text('Which country singer recorded “Jolene”?', 'Dolly Parton', ['Dolly']),
    text('Which duo recorded “Hey Ya!”?', 'OutKast'),
    text('Who sang “Rolling in the Deep”?', 'Adele'),
    text('Which singer released “Born in the U.S.A.” in 1984?', 'Bruce Springsteen', ['Springsteen']),
    text('Which British band recorded “Wonderwall”?', 'Oasis'),
    text('Who released the 2008 hit “Poker Face”?', 'Lady Gaga'),
    text('Which group recorded “No Scrubs”?', 'TLC'),
    text('Which country singer released the hit “Friends in Low Places” on the album No Fences?', 'Garth Brooks'),
  ] },
  { title: 'Name That Tune', questions: [
    clip(1, 'Are You Gonna Be My Girl', 'Jet'),
    clip(2, 'September', 'Earth, Wind & Fire', ['Earth Wind and Fire']),
    clip(3, 'Mr. Brightside', 'The Killers', ['Killers']),
    clip(4, 'Before He Cheats', 'Carrie Underwood'),
    clip(5, 'Since U Been Gone', 'Kelly Clarkson'),
    clip(6, 'Sweet Caroline', 'Neil Diamond'),
    clip(7, 'I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston', [], ['I Wanna Dance with Somebody']),
    clip(8, 'Man! I Feel Like a Woman!', 'Shania Twain'),
    clip(9, 'Crazy in Love', 'Beyoncé featuring Jay-Z', ['Beyoncé', 'Beyoncé feat Jay-Z', 'Beyoncé and Jay-Z']),
    clip(10, 'Tennessee Whiskey', 'Chris Stapleton'),
  ] },
  { title: 'One-Hit Wonders & Signature Hits', questions: [
    choice('Who recorded “Take On Me”?', 'a-ha', ['a-ha', 'Toto', 'A Flock of Seagulls', 'Duran Duran']),
    choice('Who recorded “Come On Eileen”?', 'Dexys Midnight Runners', ['The Proclaimers', 'Dexys Midnight Runners', 'Soft Cell', 'The Knack']),
    choice('Who recorded “My Sharona”?', 'The Knack', ['The Cars', 'Cheap Trick', 'The Knack', 'The Romantics']),
    choice('Who recorded “Mambo No. 5 (A Little Bit of…)”?', 'Lou Bega', ['Ricky Martin', 'Lou Bega', 'Shaggy', 'Las Ketchup']),
    choice('Who recorded “Ice Ice Baby”?', 'Vanilla Ice', ['MC Hammer', 'Sir Mix-a-Lot', 'Snow', 'Vanilla Ice']),
    choice('Who recorded “Tubthumping”?', 'Chumbawamba', ['Blur', 'Chumbawamba', 'Smash Mouth', 'Sugar Ray']),
    choice('Which duo recorded the 1990s hit “Macarena”?', 'Los del Río', ['Los del Río', 'Los Lobos', 'Las Ketchup', 'Gipsy Kings']),
    choice('Who recorded the 1985 hit “Walking on Sunshine”?', 'Katrina and the Waves', ['The Bangles', 'The Go-Go’s', 'Katrina and the Waves', 'The B-52s']),
    choice('Which group recorded “Who Let the Dogs Out”?', 'Baha Men', ['Vengaboys', 'Hanson', 'Aqua', 'Baha Men']),
    choice('Which band recorded the 1997 hit “MMMBop”?', 'Hanson', ['Hanson', 'Backstreet Boys', '98 Degrees', 'All-4-One']),
  ] },
  { title: 'Music Mix', questions: [
    text('Which band released Rumours, the album that includes “Dreams”?', 'Fleetwood Mac'),
    text('Which city is home to the Rock & Roll Hall of Fame?', 'Cleveland', ['Cleveland Ohio', 'Cleveland OH']),
    text('Who wrote and originally recorded “I Will Always Love You”?', 'Dolly Parton', ['Dolly']),
    text('Which Swedish group recorded “Dancing Queen”?', 'ABBA'),
    text('What instrument is Yo-Yo Ma best known for playing?', 'Cello', ['Violoncello']),
    text('What was the name of Prince’s backing band on Purple Rain?', 'The Revolution', ['Revolution']),
    text('Which Tennessee city is home to the Grand Ole Opry?', 'Nashville'),
    text('Who played drums for the Beatles during their first appearance on The Ed Sullivan Show?', 'Ringo Starr', ['Ringo']),
    text('Which rapper released the soundtrack hit “Lose Yourself”?', 'Eminem', ['Marshall Mathers', 'Slim Shady']),
    text('Which band opened its 1987 album Appetite for Destruction with “Welcome to the Jungle”?', 'Guns N’ Roses', ['Guns and Roses', 'GNR']),
  ] },
  { title: 'Tiebreaker', questions: [text('What year was Queen’s “Bohemian Rhapsody” first released? Closest year wins among tied teams.', '1975')] },
];

type TextEntry = [prompt: string, answer: string, aliases?: string[]];
type ClipEntry = [title: string, artist: string, artistAliases?: string[], titleAliases?: string[]];

function writtenRound(title: string, entries: TextEntry[]): Round {
  return { title, questions: entries.map(entry => text(...entry)) };
}

function audioRound(entries: ClipEntry[]): Round {
  return { title: 'Name That Tune', questions: entries.map((entry, index) => clip(index + 1, ...entry)) };
}

function tiebreaker(prompt: string, year: string): Round {
  return { title: 'Tiebreaker', questions: [text(`${prompt} Closest year wins among tied teams.`, year)] };
}

const EIGHTIES: Round[] = [
  writtenRound('MTV Era', [
    ['Who recorded “Girls Just Want to Have Fun”?', 'Cyndi Lauper'],
    ['Which singer recorded “Like a Virgin”?', 'Madonna'],
    ['Which band performed “Hungry Like the Wolf”?', 'Duran Duran'],
    ['Who released “Never Gonna Give You Up”?', 'Rick Astley'],
    ['Which duo recorded “Sweet Dreams (Are Made of This)”?', 'Eurythmics', ['The Eurythmics']],
    ['Who recorded “I Think We’re Alone Now” on her 1987 debut album?', 'Tiffany'],
    ['Which singer released “Straight Up”?', 'Paula Abdul'],
    ['Which band recorded “Everybody Wants to Rule the World”?', 'Tears for Fears'],
    ['Who sang lead vocals on “Faith” from the album of the same name?', 'George Michael'],
    ['Which Australian band recorded “Need You Tonight”?', 'INXS'],
  ]),
  audioRound([
    ['Take On Me', 'a-ha'],
    ['Africa', 'Toto'],
    ['Livin’ on a Prayer', 'Bon Jovi'],
    ['Beat It', 'Michael Jackson', ['MJ']],
    ['Wake Me Up Before You Go-Go', 'Wham!'],
    ['Don’t You Want Me', 'The Human League', ['Human League']],
    ['Don’t You (Forget About Me)', 'Simple Minds', [], ['Don’t You Forget About Me']],
    ['The Final Countdown', 'Europe', [], ['Final Countdown']],
    ['Summer of ’69', 'Bryan Adams'],
    ['Time After Time', 'Cyndi Lauper'],
  ]),
  writtenRound('Movie Music', [
    ['Who sang the title song from the 1984 film Footloose?', 'Kenny Loggins'],
    ['Who recorded the title song from the original Ghostbusters?', 'Ray Parker Jr.', ['Ray Parker']],
    ['Which band recorded “Eye of the Tiger” for Rocky III?', 'Survivor'],
    ['Which band recorded “Take My Breath Away” for Top Gun?', 'Berlin'],
    ['What 1987 film featured “(I’ve Had) The Time of My Life” in its final dance scene?', 'Dirty Dancing'],
    ['In which 1985 movie did Marty McFly perform “Johnny B. Goode”?', 'Back to the Future'],
    ['Who sang “Flashdance... What a Feeling”?', 'Irene Cara'],
    ['Which band recorded the title song from the 1985 Bond film A View to a Kill?', 'Duran Duran'],
    ['Who sang “The Power of Love” with the News for Back to the Future?', 'Huey Lewis', ['Huey Lewis and the News']],
    ['Who sang “9 to 5” for the film of the same name?', 'Dolly Parton'],
  ]),
  writtenRound('Rock & Pop Albums', [
    ['Which Prince album contains “When Doves Cry” and “Let’s Go Crazy”?', 'Purple Rain'],
    ['Which U2 album contains “With or Without You”?', 'The Joshua Tree', ['Joshua Tree']],
    ['Which Australian band released Back in Black?', 'AC/DC'],
    ['What is the title of the 1987 Guns N’ Roses debut album?', 'Appetite for Destruction'],
    ['Which band released the album Hysteria, home to “Pour Some Sugar on Me”?', 'Def Leppard'],
    ['Which singer released the album Private Dancer?', 'Tina Turner'],
    ['Which band released the album Synchronicity?', 'The Police', ['Police']],
    ['Which singer’s 1984 album contains “Dancing in the Dark”?', 'Bruce Springsteen', ['Springsteen']],
    ['Which singer released the 1985 debut album featuring “Saving All My Love for You”?', 'Whitney Houston', ['Whitney']],
    ['Which band released the album 1984, featuring “Jump”?', 'Van Halen'],
  ]),
  tiebreaker('In what year was Michael Jackson’s Thriller album first released?', '1982'),
];

const COUNTRY: Round[] = [
  writtenRound('Country Legends', [
    ['Who sang “The Gambler”?', 'Kenny Rogers'],
    ['Which singer wrote and first recorded “Coat of Many Colors”?', 'Dolly Parton'],
    ['Who recorded “On the Road Again” for the movie Honeysuckle Rose?', 'Willie Nelson'],
    ['Who recorded “A Boy Named Sue” live at San Quentin?', 'Johnny Cash'],
    ['Which singer recorded “Crazy,” written by Willie Nelson?', 'Patsy Cline'],
    ['Who recorded “Coal Miner’s Daughter”?', 'Loretta Lynn'],
    ['Which country singer was nicknamed the Possum?', 'George Jones'],
    ['Who recorded “Mama Tried”?', 'Merle Haggard'],
    ['Who recorded the country hit “Stand by Your Man”?', 'Tammy Wynette'],
    ['Who recorded “King of the Road”?', 'Roger Miller'],
  ]),
  audioRound([
    ['Friends in Low Places', 'Garth Brooks'],
    ['Chattahoochee', 'Alan Jackson'],
    ['Amarillo by Morning', 'George Strait'],
    ['Fancy', 'Reba McEntire', ['Reba']],
    ['Man! I Feel Like a Woman!', 'Shania Twain'],
    ['Before He Cheats', 'Carrie Underwood'],
    ['Tennessee Whiskey', 'Chris Stapleton'],
    ['Save a Horse (Ride a Cowboy)', 'Big & Rich', ['Big and Rich'], ['Save a Horse', 'Ride a Cowboy']],
    ['Need You Now', 'Lady A', ['Lady Antebellum']],
    ['Wagon Wheel', 'Darius Rucker'],
  ]),
  writtenRound('’90s Country', [
    ['Which duo released “Boot Scootin’ Boogie”?', 'Brooks & Dunn'],
    ['Who recorded “Heads Carolina, Tails California”?', 'Jo Dee Messina'],
    ['Which singer released “Independence Day” on The Way That I Am?', 'Martina McBride'],
    ['Which trio recorded “Wide Open Spaces”?', 'The Chicks', ['Dixie Chicks', 'The Dixie Chicks', 'Chicks']],
    ['Who recorded “Achy Breaky Heart”?', 'Billy Ray Cyrus'],
    ['Who sang “Strawberry Wine” on the album Did I Shave My Legs for This?', 'Deana Carter'],
    ['Which singer recorded “Any Man of Mine”?', 'Shania Twain'],
    ['Who first recorded “I Like It, I Love It”?', 'Tim McGraw'],
    ['Which country singer recorded “Watermelon Crawl”?', 'Tracy Byrd'],
    ['Which singer recorded “The Night the Lights Went Out in Georgia” on For My Broken Heart?', 'Reba McEntire', ['Reba']],
  ]),
  writtenRound('Modern Country', [
    ['Who released the country song “Follow Your Arrow”?', 'Kacey Musgraves'],
    ['Which country group recorded “Girl Crush”?', 'Little Big Town'],
    ['Who released “Springsteen” on the album Chief?', 'Eric Church'],
    ['Which country singer released “Buy Dirt” as a duet with Luke Bryan?', 'Jordan Davis'],
    ['Who recorded “If I Didn’t Love You” with Jason Aldean?', 'Carrie Underwood'],
    ['Which singer released “Fast Car” on his album Gettin’ Old?', 'Luke Combs'],
    ['Who released “I Remember Everything” with Kacey Musgraves?', 'Zach Bryan'],
    ['Which country singer recorded “The House That Built Me”?', 'Miranda Lambert'],
    ['Which duo recorded “Tequila” on their self-titled third album?', 'Dan + Shay', ['Dan and Shay']],
    ['Who recorded “Somebody Like You” on the album Golden Road?', 'Keith Urban'],
  ]),
  tiebreaker('In what year did Taylor Swift release her self-titled debut album?', '2006'),
];

const BAR_FAVORITES: Round[] = [
  writtenRound('Pub Singalongs', [
    ['Which musician recorded “Piano Man”?', 'Billy Joel'],
    ['Who recorded “Margaritaville”?', 'Jimmy Buffett'],
    ['Which band originally recorded “American Girl” on its debut album?', 'Tom Petty and the Heartbreakers', ['Tom Petty', 'Tom Petty & the Heartbreakers']],
    ['Which singer recorded “Brown Eyed Girl”?', 'Van Morrison'],
    ['Which band released “Come Sail Away”?', 'Styx'],
    ['Which artist recorded “All Summer Long,” which draws on “Sweet Home Alabama” and “Werewolves of London”?', 'Kid Rock'],
    ['Which band recorded “We Are the Champions”?', 'Queen'],
    ['Which country singer released “Red Solo Cup”?', 'Toby Keith'],
    ['Who recorded “Closing Time” on the album Feeling Strangely Fine?', 'Semisonic'],
    ['Which duo recorded “I’m Gonna Be (500 Miles)”?', 'The Proclaimers', ['Proclaimers']],
  ]),
  audioRound([
    ['Sweet Caroline', 'Neil Diamond'],
    ['Mr. Brightside', 'The Killers', ['Killers']],
    ['Don’t Stop Believin’', 'Journey', [], ['Don’t Stop Believing']],
    ['Sweet Home Alabama', 'Lynyrd Skynyrd'],
    ['You Shook Me All Night Long', 'AC/DC'],
    ['I Love Rock ’n Roll', 'Joan Jett & the Blackhearts', ['Joan Jett', 'Joan Jett and the Blackhearts'], ['I Love Rock and Roll']],
    ['Jessie’s Girl', 'Rick Springfield'],
    ['Should I Stay or Should I Go', 'The Clash', ['Clash']],
    ['Are You Gonna Be My Girl', 'Jet'],
    ['Santeria', 'Sublime'],
  ]),
  writtenRound('Karaoke Crowd-Pleasers', [
    ['Which singer recorded “I Will Survive”?', 'Gloria Gaynor'],
    ['Which singer released “Since U Been Gone” on Breakaway?', 'Kelly Clarkson'],
    ['Who recorded “Total Eclipse of the Heart”?', 'Bonnie Tyler'],
    ['Which musical movie gave us “You’re the One That I Want”?', 'Grease'],
    ['Which artist recorded “Believe” on her 1998 album of the same name?', 'Cher'],
    ['Which singer recorded “Hit Me with Your Best Shot”?', 'Pat Benatar'],
    ['Which all-female group released the hit “Wannabe”?', 'Spice Girls', ['The Spice Girls']],
    ['Which duo had a dance hit with “It’s Raining Men”?', 'The Weather Girls', ['Weather Girls']],
    ['Which singer recorded “Shake It Off” on the album 1989?', 'Taylor Swift'],
    ['Who recorded the song “What’s Up?” on Bigger, Better, Faster, More!', '4 Non Blondes', ['Four Non Blondes']],
  ]),
  writtenRound('Jukebox Rock', [
    ['Which band recorded “Song 2” on its self-titled 1997 album?', 'Blur'],
    ['Which band released “Basket Case” on Dookie?', 'Green Day'],
    ['Which band released “All the Small Things” on Enema of the State?', 'Blink-182', ['Blink One Eighty Two']],
    ['Which band recorded “Seven Nation Army”?', 'The White Stripes', ['White Stripes']],
    ['Which band recorded “Learn to Fly”?', 'Foo Fighters', ['The Foo Fighters']],
    ['Which band recorded “Under the Bridge” on Blood Sugar Sex Magik?', 'Red Hot Chili Peppers', ['RHCP', 'The Red Hot Chili Peppers']],
    ['Who recorded “Werewolves of London”?', 'Warren Zevon'],
    ['Who recorded “Rebel Yell” on the album of the same name?', 'Billy Idol'],
    ['Which band recorded “I Want You to Want Me” on Live at Budokan?', 'Cheap Trick'],
    ['Which band released “Smells Like Teen Spirit”?', 'Nirvana'],
  ]),
  tiebreaker('In what year was Journey’s album Escape, featuring “Don’t Stop Believin’,” first released?', '1981'),
];

type RecordingEntry = [song: string, artist: string, aliases?: string[], context?: string];

function recordingRound(title: string, entries: RecordingEntry[]): Round {
  return writtenRound(title, entries.map(([song, artist, aliases, context]) =>
    [`Who recorded “${song}”${context ? ` ${context}` : ''}?`, artist, aliases]));
}

const SEVENTIES: Round[] = [
  recordingRound('Disco & Dance Floors', [
    ['Stayin’ Alive', 'Bee Gees', ['The Bee Gees']],
    ['Le Freak', 'Chic'],
    ['Hot Stuff', 'Donna Summer'],
    ['I Will Survive', 'Gloria Gaynor'],
    ['Y.M.C.A.', 'Village People', ['The Village People']],
    ['Disco Inferno', 'The Trammps', ['Trammps']],
    ['We Are Family', 'Sister Sledge'],
    ['Boogie Wonderland', 'Earth, Wind & Fire with The Emotions', ['Earth Wind & Fire', 'Earth Wind & Fire and The Emotions']],
    ['Shake Your Groove Thing', 'Peaches & Herb'],
    ['Get Down Tonight', 'KC and the Sunshine Band', ['KC & the Sunshine Band']],
  ]),
  audioRound([
    ['September', 'Earth, Wind & Fire', ['Earth Wind and Fire']],
    ['Dancing Queen', 'ABBA'],
    ['Superstition', 'Stevie Wonder'],
    ['Bennie and the Jets', 'Elton John'],
    ['Go Your Own Way', 'Fleetwood Mac'],
    ['Hotel California', 'Eagles', ['The Eagles']],
    ['Take Me Home, Country Roads', 'John Denver', [], ['Country Roads', 'Take Me Home Country Roads']],
    ['Play That Funky Music', 'Wild Cherry'],
    ['Dream On', 'Aerosmith'],
    ['Heart of Glass', 'Blondie'],
  ]),
  recordingRound('AM Radio Favorites', [
    ['You’re So Vain', 'Carly Simon'],
    ['Me and Bobby McGee', 'Janis Joplin'],
    ['Lean on Me', 'Bill Withers'],
    ['Let’s Stay Together', 'Al Green'],
    ['Bridge Over Troubled Water', 'Simon & Garfunkel'],
    ['You Are the Sunshine of My Life', 'Stevie Wonder'],
    ['It’s Too Late', 'Carole King'],
    ['American Pie', 'Don McLean'],
    ['Killing Me Softly with His Song', 'Roberta Flack', [], 'as a 1973 hit'],
    ['Midnight Train to Georgia', 'Gladys Knight & the Pips', ['Gladys Knight', 'Gladys Knight and the Pips']],
  ]),
  writtenRound('Classic Albums & Cuts', [
    ['Which band released The Dark Side of the Moon?', 'Pink Floyd'],
    ['What Fleetwood Mac album includes “Dreams” and “The Chain”?', 'Rumours', ['Rumors']],
    ['Which rock band released Who’s Next?', 'The Who', ['Who']],
    ['Which band recorded “Stairway to Heaven”?', 'Led Zeppelin'],
    ['Which band released A Night at the Opera, featuring “Bohemian Rhapsody”?', 'Queen'],
    ['What rock band released the 1976 album Boston?', 'Boston'],
    ['Which artist released the album Born to Run?', 'Bruce Springsteen', ['Springsteen']],
    ['Which band released Breakfast in America?', 'Supertramp'],
    ['Which singer released Tapestry?', 'Carole King'],
    ['Which singer recorded “Imagine” on his solo album of the same name?', 'John Lennon'],
  ]),
  tiebreaker('In what year was Fleetwood Mac’s album Rumours first released?', '1977'),
];

const HAIR_BANDS: Round[] = [
  recordingRound('Big Hair, Big Hooks', [
    ['Talk Dirty to Me', 'Poison'],
    ['Girls, Girls, Girls', 'Mötley Crüe'],
    ['Round and Round', 'Ratt'],
    ['Cum On Feel the Noize', 'Quiet Riot', [], 'as a 1983 cover'],
    ['Rock You Like a Hurricane', 'Scorpions', ['The Scorpions']],
    ['We’re Not Gonna Take It', 'Twisted Sister'],
    ['Cherry Pie', 'Warrant'],
    ['Youth Gone Wild', 'Skid Row'],
    ['Unskinny Bop', 'Poison'],
    ['Bad Medicine', 'Bon Jovi'],
  ]),
  audioRound([
    ['Livin’ on a Prayer', 'Bon Jovi'],
    ['Pour Some Sugar on Me', 'Def Leppard'],
    ['Here I Go Again', 'Whitesnake'],
    ['Kickstart My Heart', 'Mötley Crüe'],
    ['Welcome to the Jungle', 'Guns N’ Roses', ['Guns and Roses', 'GNR']],
    ['Nothin’ but a Good Time', 'Poison', [], ['Nothing but a Good Time']],
    ['Turn Up the Radio', 'Autograph'],
    ['Once Bitten, Twice Shy', 'Great White'],
    ['Up All Night', 'Slaughter'],
    ['Monkey Business', 'Skid Row'],
  ]),
  recordingRound('Power Ballads', [
    ['Every Rose Has Its Thorn', 'Poison'],
    ['Home Sweet Home', 'Mötley Crüe'],
    ['I Remember You', 'Skid Row'],
    ['Heaven', 'Warrant', [], 'on Dirty Rotten Filthy Stinking Rich'],
    ['Love Bites', 'Def Leppard', [], 'on Hysteria'],
    ['When I See You Smile', 'Bad English'],
    ['Don’t Know What You Got (Till It’s Gone)', 'Cinderella'],
    ['To Be with You', 'Mr. Big'],
    ['More Than Words', 'Extreme'],
    ['Sister Christian', 'Night Ranger'],
  ]),
  writtenRound('Behind the Hair', [
    ['Who was the lead singer of Poison on Look What the Cat Dragged In?', 'Bret Michaels'],
    ['Who was the lead singer of Twisted Sister on Stay Hungry?', 'Dee Snider'],
    ['Which Bon Jovi guitarist co-wrote “Wanted Dead or Alive” with Jon Bon Jovi?', 'Richie Sambora'],
    ['What instrument did Tommy Lee play in Mötley Crüe?', 'Drums', ['Drum kit', 'Drum set']],
    ['Who sang lead on Def Leppard’s Pyromania?', 'Joe Elliott'],
    ['Which band released the album Night Songs?', 'Cinderella'],
    ['What band released the album Open Up and Say… Ahh!?', 'Poison'],
    ['Who fronted Skid Row on Slave to the Grind?', 'Sebastian Bach'],
    ['Which band released the album Metal Health?', 'Quiet Riot'],
    ['What instrument did Slash play in Guns N’ Roses?', 'Guitar', ['Lead guitar', 'Electric guitar']],
  ]),
  tiebreaker('In what year was Bon Jovi’s album Slippery When Wet first released?', '1986'),
];

const NINETIES: Round[] = [
  recordingRound('Alternative Radio', [
    ['Losing My Religion', 'R.E.M.'],
    ['Black Hole Sun', 'Soundgarden'],
    ['Come as You Are', 'Nirvana'],
    ['1979', 'The Smashing Pumpkins', ['Smashing Pumpkins']],
    ['Creep', 'Radiohead', [], 'on Pablo Honey'],
    ['Everlong', 'Foo Fighters', ['The Foo Fighters']],
    ['Zombie', 'The Cranberries', ['Cranberries'], 'on No Need to Argue'],
    ['No Rain', 'Blind Melon'],
    ['Buddy Holly', 'Weezer'],
    ['Semi-Charmed Life', 'Third Eye Blind'],
  ]),
  audioRound([
    ['Wannabe', 'Spice Girls', ['The Spice Girls']],
    ['No Scrubs', 'TLC'],
    ['Wonderwall', 'Oasis'],
    ['Believe', 'Cher'],
    ['I Want It That Way', 'Backstreet Boys', ['The Backstreet Boys']],
    ['All Star', 'Smash Mouth'],
    ['…Baby One More Time', 'Britney Spears'],
    ['No Diggity', 'Blackstreet featuring Dr. Dre and Queen Pen', ['Blackstreet']],
    ['Killing Me Softly', 'Fugees', ['The Fugees'], ['Killing Me Softly with His Song']],
    ['Smells Like Teen Spirit', 'Nirvana'],
  ]),
  recordingRound('Hip-Hop & R&B', [
    ['Gin and Juice', 'Snoop Doggy Dogg', ['Snoop Dogg']],
    ['Juicy', 'The Notorious B.I.G.', ['Notorious BIG', 'Biggie', 'Biggie Smalls'], 'on Ready to Die'],
    ['Doo Wop (That Thing)', 'Lauryn Hill', ['Ms. Lauryn Hill']],
    ['U Can’t Touch This', 'MC Hammer'],
    ['Regulate', 'Warren G featuring Nate Dogg', ['Warren G', 'Warren G and Nate Dogg']],
    ['This Is How We Do It', 'Montell Jordan'],
    ['On & On', 'Erykah Badu', [], 'on Baduizm'],
    ['End of the Road', 'Boyz II Men', ['Boyz 2 Men', 'Boyz to Men']],
    ['Are You That Somebody?', 'Aaliyah'],
    ['Gettin’ Jiggy wit It', 'Will Smith'],
  ]),
  writtenRound('CDs, Movies & TV', [
    ['Which singer’s album Jagged Little Pill includes “You Oughta Know”?', 'Alanis Morissette'],
    ['Which singer recorded “My Heart Will Go On” for Titanic?', 'Celine Dion'],
    ['Which band recorded the Friends theme “I’ll Be There for You”?', 'The Rembrandts', ['Rembrandts']],
    ['Which band released the album Dookie?', 'Green Day'],
    ['What 1992 movie starred Whitney Houston and featured her version of “I Will Always Love You”?', 'The Bodyguard', ['Bodyguard']],
    ['Which band released (What’s the Story) Morning Glory?', 'Oasis'],
    ['Which singer released the movie hit “Streets of Philadelphia”?', 'Bruce Springsteen', ['Springsteen']],
    ['Which band’s “Bohemian Rhapsody” returned to the US charts after its appearance in Wayne’s World?', 'Queen'],
    ['Which group, featuring Lauryn Hill, released The Score?', 'Fugees', ['The Fugees']],
    ['Which singer released the album Ray of Light?', 'Madonna'],
  ]),
  tiebreaker('In what year was Nirvana’s album Nevermind first released?', '1991'),
];

const ONE_HIT_WONDERS: Round[] = [
  recordingRound('Instantly Recognizable', [
    ['Come On Eileen', 'Dexys Midnight Runners'],
    ['My Sharona', 'The Knack', ['Knack']],
    ['867-5309/Jenny', 'Tommy Tutone'],
    ['Tainted Love', 'Soft Cell', [], 'as a 1981 synth-pop cover'],
    ['Video Killed the Radio Star', 'The Buggles', ['Buggles']],
    ['I Melt with You', 'Modern English'],
    ['Turning Japanese', 'The Vapors', ['Vapors']],
    ['Cars', 'Gary Numan', [], 'on The Pleasure Principle'],
    ['The Safety Dance', 'Men Without Hats'],
    ['Our House', 'Madness', [], 'on The Rise & Fall'],
  ]),
  audioRound([
    ['Take On Me', 'a-ha'],
    ['Tubthumping', 'Chumbawamba'],
    ['Macarena', 'Los del Río'],
    ['Who Let the Dogs Out', 'Baha Men', ['The Baha Men']],
    ['Mambo No. 5 (A Little Bit of…)', 'Lou Bega', [], ['Mambo No. 5', 'Mambo Number Five', 'Mambo Number 5']],
    ['Walking on Sunshine', 'Katrina and the Waves', ['Katrina & the Waves']],
    ['Ice Ice Baby', 'Vanilla Ice'],
    ['What Is Love', 'Haddaway'],
    ['Somebody That I Used to Know', 'Gotye featuring Kimbra', ['Gotye', 'Gotye feat Kimbra']],
    ['You Get What You Give', 'New Radicals', ['The New Radicals']],
  ]),
  recordingRound('The ’90s and Beyond', [
    ['Steal My Sunshine', 'Len'],
    ['How Bizarre', 'OMC'],
    ['Around the World (La La La La La)', 'ATC', ['A Touch of Class']],
    ['Blue (Da Ba Dee)', 'Eiffel 65', ['Eiffel Sixty Five']],
    ['Bitch', 'Meredith Brooks', [], 'on Blurring the Edges'],
    ['Breakfast at Tiffany’s', 'Deep Blue Something'],
    ['Absolutely (Story of a Girl)', 'Nine Days', ['9 Days']],
    ['The Middle', 'Jimmy Eat World', [], 'on Bleed American'],
    ['Bad Day', 'Daniel Powter', [], 'on his self-titled album'],
    ['Hey There Delilah', 'Plain White T’s', ['The Plain White Ts']],
  ]),
  writtenRound('More Signature Hits', [
    ['Which band’s “The Final Countdown” shares its title with their 1986 album?', 'Europe'],
    ['Which band released the original recording of “Surfin’ Bird”?', 'The Trashmen', ['Trashmen']],
    ['Which band recorded “In-A-Gadda-Da-Vida”?', 'Iron Butterfly'],
    ['Which band recorded the dance-floor hit “Funkytown” in its original version?', 'Lipps Inc.', ['Lipps Incorporated']],
    ['Who sang the hit “Convoy,” which inspired the movie of the same name?', 'C.W. McCall'],
    ['Which group recorded “I’m Too Sexy”?', 'Right Said Fred'],
    ['Which group recorded “Pass the Dutchie”?', 'Musical Youth'],
    ['Which artist released the 1989 hit “Just a Friend”?', 'Biz Markie'],
    ['Which singer, previously the frontman of Kajagoogoo, sang the title theme from The NeverEnding Story?', 'Limahl', ['Limahl and Beth Anderson']],
    ['Which artist recorded “Kung Fu Fighting” in the 1970s?', 'Carl Douglas'],
  ]),
  tiebreaker('In what year was a-ha’s debut album Hunting High and Low first released?', '1985'),
];

const TRIVIA_PACKS: Record<TriviaPackId, Round[]> = {
  'music-mix': PUB_TRIVIA,
  '70s': SEVENTIES,
  '80s': EIGHTIES,
  '90s': NINETIES,
  'hair-bands': HAIR_BANDS,
  'one-hit-wonders': ONE_HIT_WONDERS,
  country: COUNTRY,
  'bar-favorites': BAR_FAVORITES,
};

type Team = { paper?: boolean; id: string; name: string; secret: string; sheets: Record<number, string[]>; overrides: Record<number, Record<number, boolean>>; answerOrder?: Record<number, Record<number, number>> };
export type GameState = {
  round: number; question: number; releasedQuestion: number; phase: 'lobby' | 'open' | 'locked' | 'answers' | 'standings' | 'finished';
  teams: Team[]; rounds: Round[]; rotationVenueLocked?: boolean; answerPage?: number; speedBonus?: number; submissionSequence?: number; packId?: TriviaPackId; run?: number; deleted?: boolean;
};
export const initialTrivia = (pack: TriviaPackId = 'music-mix'): GameState => ({ round: 0, question: 0, releasedQuestion: 0, phase: 'lobby', teams: [], rounds: TRIVIA_PACKS[pack] });
export const parts = (round: Round) => round.questions.flatMap(q => q.parts);
const normalize = (s: string) => s.normalize('NFKD').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
type AnswerPart = Question['parts'][number];
export const correct = (part: AnswerPart, value = '') => !!normalize(value) && [part.answer, ...part.aliases || []].some(answer => normalize(value) === normalize(answer));
export const marks = (game: GameState, team: Team, index: number) => parts(game.rounds[index]).map(
  (part, i) => team.overrides[index]?.[i] ?? correct(part, team.sheets[index]?.[i]),
);
const ANSWER_PAGE_SIZE = 4;
const fail = (message: string): never => { throw new Error(message); };

function registerTeam(game: GameState, rawName: unknown, uuid: () => string, paper = false) {
  if (game.phase === 'finished') fail('Team registration is closed.');
  if (typeof rawName !== 'string') return fail('Enter a team name.');
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) fail('Enter a team name of up to 40 characters.');
  if (game.teams.length >= 40) fail('This game already has 40 teams.');
  if (game.teams.some(team => team.name.toLowerCase() === name.toLowerCase())) fail('That team name is taken.');
  const secret = uuid();
  game.teams.push({ id: uuid(), secret, name, sheets: {}, overrides: {}, ...(paper ? { paper: true } : {}) });
  return secret;
}

export function applyTriviaAction(game: GameState, action: Record<string, unknown>, host: boolean, teamSecret: string, uuid: () => string) {
  const next = structuredClone(game);
  const { phase, round, question } = game;
  const questions = game.rounds[round].questions;
  if (host) {
    switch (action.type) {
      case 'add-paper-team':
        registerTeam(next, action.name, uuid, true);
        break;
      case 'paper-tiebreaker': {
        const team = next.teams.find(item => item.paper && item.id === action.teamId);
        if (phase !== 'locked' || round !== game.rounds.length - 1 || !team) return fail('This paper tiebreaker cannot be changed.');
        if (typeof action.year !== 'string' || !/^(\d{4})?$/.test(action.year.trim())) return fail('Enter a four-digit year.');
        const year = action.year.trim();
        if (year) team.sheets[round] = [year];
        else delete team.sheets[round];
        break;
      }
      case 'restart':
        return { next: {
          ...next, phase: 'lobby' as const, round: 0, question: 0, releasedQuestion: 0, answerPage: 0,
          teams: [], submissionSequence: 0, run: (game.run ?? 0) + 1,
        } };
      case 'delete':
        next.deleted = true;
        break;
      case 'start':
        if (phase !== 'lobby') fail('The game has already started.');
        next.phase = 'open'; break;
      case 'question':
        if (phase !== 'open' || (action.step !== 1 && action.step !== -1)) fail('Questions can only be changed during an open round.');
        next.question = Math.min(questions.length - 1, Math.max(0, question + (action.step as number)));
        next.releasedQuestion = Math.max(game.releasedQuestion, next.question); break;
      case 'lock':
        if (phase !== 'open' || question !== questions.length - 1) fail('Show every question before locking the round.');
        next.phase = 'locked'; break;
      case 'reopen':
        if (phase !== 'locked') fail('Only a locked round can be reopened.');
        next.phase = 'open'; break;
      case 'mark': {
        const team = next.teams.find(t => t.id === action.teamId);
        const index = Number(action.part);
        if (phase !== 'locked' || round === game.rounds.length - 1 || !team || !Number.isInteger(index) ||
            index < 0 || index >= parts(game.rounds[round]).length || typeof action.correct !== 'boolean') fail('This answer cannot be changed.');
        const checked = team!;
        (checked.overrides[round] ??= {})[index] = action.correct as boolean;
        break;
      }
      case 'answers':
        if (phase !== 'locked') fail('Lock the round before revealing answers.');
        next.phase = 'answers';
        next.answerPage = 0;
        break;
      case 'answer-page': {
        if (phase !== 'answers' || (action.step !== 1 && action.step !== -1)) fail('Answer pages can only be changed during the reveal.');
        const page = (game.answerPage ?? 0) + (action.step as number);
        if (page < 0 || page >= Math.ceil(questions.length / ANSWER_PAGE_SIZE)) fail('That answer page is unavailable.');
        next.answerPage = page;
        break;
      }
      case 'standings':
        if (phase !== 'answers') fail('Reveal the answers first.');
        next.phase = 'standings'; break;
      case 'next':
        if (phase !== 'standings') fail('Show standings before moving on.');
        if (round < game.rounds.length - 1) { next.round++; next.question = 0; next.releasedQuestion = 0; next.phase = 'open'; }
        else next.phase = 'finished';
        break;
      case 'finish':
        if (phase !== 'standings' || round < game.rounds.length - 2) fail('Finish the four scored rounds first.');
        next.phase = 'finished'; break;
      default: fail('Unknown host action.');
    }
    return { next };
  }
  if (action.type === 'join') {
    if (game.teams.some(t => t.secret === teamSecret)) fail('This phone has already joined a team.');
    const secret = registerTeam(next, action.name, uuid);
    return { next, secret };
  }
  const team = next.teams.find(t => !t.paper && t.secret === teamSecret);
  if (!team || action.type !== 'submit') return fail('Join your team on this phone before submitting.');
  if (phase !== 'open' || action.round !== round) fail('This round is no longer accepting answers.');
  if (!Array.isArray(action.answers)) return fail('Invalid answer sheet.');
  const submitted = action.answers;
  const released = questions.slice(0, game.releasedQuestion + 1).flatMap(q => q.parts).length;
  if (submitted.length > released || submitted.some(a => typeof a !== 'string' || a.length > 100)) fail('Invalid answer sheet.');
  const answers = parts(game.rounds[round]).map((_, i) => submitted[i]?.trim() || '');
  if (game.speedBonus && round < game.rounds.length - 1) {
    next.submissionSequence = (game.submissionSequence ?? 0) + 1;
    const order = ((team.answerOrder ??= {})[round] ??= {});
    const previous = team.sheets[round] ?? [];
    let offset = 0;
    questions.forEach((question, index) => {
      const start = offset;
      offset += question.parts.length;
      const fields = answers.slice(start, offset);
      if (!fields.every(answer => normalize(answer))) {
        delete order[index];
      } else if (order[index] === undefined || fields.some((answer, i) => normalize(answer) !== normalize(previous[start + i] ?? ''))) {
        order[index] = next.submissionSequence!;
      }
    });
  }
  team.sheets[round] = answers;
  return { next };
}

function triviaScores(game: GameState) {
  const scores = game.teams.map(() => ({ points: 0, speedPoints: 0 }));
  const firstRound = game.phase === 'standings' ? game.round : 0;
  const rounds = game.rounds.slice(firstRound, Math.min(game.round + 1, game.rounds.length - 1));

  rounds.forEach((round, index) => {
    const ri = firstRound + index;
    const teamMarks = game.teams.map(team => marks(game, team, ri));
    teamMarks.forEach((marks, index) => {
      scores[index].points += marks.filter(Boolean).length * (round.pointsPerAnswer ?? 1);
    });
    if (!game.speedBonus) return;

    let offset = 0;
    round.questions.forEach((question, qi) => {
      const start = offset;
      offset += question.parts.length;
      let earliest = Infinity;
      let winner = -1;
      game.teams.forEach((team, ti) => {
        const order = team.answerOrder?.[ri]?.[qi];
        if (order !== undefined && order < earliest && teamMarks[ti].slice(start, offset).every(Boolean)) {
          earliest = order;
          winner = ti;
        }
      });
      if (winner >= 0) {
        scores[winner].points += game.speedBonus!;
        scores[winner].speedPoints += game.speedBonus!;
      }
    });
  });
  return scores;
}

export function triviaView(game: GameState, secret = '') {
  const { round, question, phase } = game;
  const current = game.rounds[round];
  const team = secret ? game.teams.find(t => !t.paper && t.secret === secret) : undefined;
  const showAnswers = ['answers', 'standings', 'finished'].includes(phase);
  const showStandings = ['standings', 'finished'].includes(phase);
  const last = game.rounds.length - 1;
  const tieAnswer = Number(game.rounds[last].questions[0].parts[0].answer);
  const distance = (answer = '') => /^\d{4}$/.test(answer) ? Math.abs(Number(answer) - tieAnswer) : Infinity;
  const scores = showStandings ? triviaScores(game) : [];
  const ranked = showStandings ? game.teams.map((t, index) => ({
    name: t.name,
    ...scores[index],
    distance: round === last ? distance(t.sheets[last]?.[0]) : Infinity,
  })).sort((a, b) => b.points - a.points || a.distance - b.distance || a.name.localeCompare(b.name)) : [];
  return {
    run: game.run ?? 0, round, question, phase, roundTitle: current.title, questionCount: current.questions.length, teamCount: game.teams.length,
    pointsPerAnswer: round === last ? 0 : current.pointsPerAnswer ?? 1,
    speedBonus: round === last ? 0 : game.speedBonus ?? 0,
    answerPage: phase === 'answers' ? game.answerPage ?? 0 : 0,
    answerPageSize: ANSWER_PAGE_SIZE,
    team: team ? { name: team.name, answers: team.sheets[round] || null } : null,
    questions: phase === 'lobby' ? [] : current.questions.slice(0, showAnswers ? undefined : game.releasedQuestion + 1).map(q => ({
      prompt: q.prompt, options: q.options,
      parts: q.parts.map(p => ({ label: p.label, answer: showAnswers ? p.answer : undefined })),
    })),
    standings: showStandings ? ranked.map(entry => ({
      name: entry.name, points: entry.points,
      ...(game.speedBonus ? { speedPoints: entry.speedPoints } : {}),
      rank: ranked.findIndex(other => other.points === entry.points && other.distance === entry.distance) + 1,
    })) : [],
  };
}

export function triviaHostView(game: GameState) {
  const questions = game.rounds[game.round].questions;
  const current = questions[game.question];
  const answerOffset = questions.slice(0, game.question).reduce((count, question) => count + question.parts.length, 0);
  const phoneTeams = game.teams.filter(team => !team.paper);
  const questionSubmittedCount = phoneTeams.filter(team =>
    current.parts.every((_, index) => Boolean(team.sheets[game.round]?.[answerOffset + index]?.trim())),
  ).length;

  return {
    ...triviaView(game),
    packet: game.rounds,
    cue: current.cue,
    questionSubmittedCount,
    paperTeamCount: game.teams.length - phoneTeams.length,
    review: game.phase === 'locked' ? game.teams.map(t => ({
      id: t.id, name: t.name, paper: !!t.paper, submitted: !!t.sheets[game.round],
      answers: t.sheets[game.round] || [], marks: marks(game, t, game.round),
    })) : [],
    answerKey: game.phase === 'locked' ? parts(game.rounds[game.round]).map(p => p.answer) : [],
    submittedCount: phoneTeams.filter(t => !!t.sheets[game.round]).length,
  };
}
