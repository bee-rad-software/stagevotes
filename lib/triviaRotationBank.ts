import type { TriviaPackId } from './triviaGameChoices';
import type { Question } from './musicTrivia';
import type { RotationBank } from './triviaRotation';

type Recording = [title: string, artist: string, artistAliases?: string[], titleAliases?: string[]];
type YearQuestion = [prompt: string, year: string];

function bank(written: Recording[], audio: Recording[], years: YearQuestion[]): RotationBank {
  return {
    written: written.map(([title, artist, aliases], index) => {
      // Keep artist-to-song and song-to-artist questions in the rotation.
      const guessSong = index % 3 === 2 && !title.endsWith(')') && !artist.includes(' featuring ')
        && !written.slice(0, index).some(([, previousArtist]) => previousArtist === artist);
      const correct = guessSong ? title : artist;
      const otherTracks = [...written.slice(index + 1), ...written.slice(0, index)];
      const distractors = [...new Set(otherTracks
        .filter(([, otherArtist]) => otherArtist !== artist)
        .map(([otherTitle, otherArtist]) => guessSong ? otherTitle : otherArtist)
        .filter(option => option !== correct))].slice(0, 3);
      distractors.splice(index % 4, 0, correct);
      const prompt = guessSong ? `Which song did ${artist} record?` : `Who recorded “${title}”?`;
      return { prompt, parts: [{ label: 'Answer', answer: correct, aliases: guessSong ? undefined : aliases }], options: distractors };
    }),
    audio: audio.map(([title, artist, artistAliases, titleAliases]) => ({
      prompt: 'Name the song and the artist.',
      cue: `${title} — ${artist}`,
      parts: [{ label: 'Song title', answer: title, aliases: titleAliases }, { label: 'Artist', answer: artist, aliases: artistAliases }],
    })),
    tiebreakers: years.map(([prompt, year]) => ({
      prompt: `${prompt} Closest year wins among tied teams.`, parts: [{ label: 'Answer', answer: year }],
    })),
  };
}

export const TRIVIA_ROTATION_BANKS: Record<TriviaPackId, RotationBank> = {
  'music-mix': bank([
    ['Toxic', 'Britney Spears'], ['Just Dance', 'Lady Gaga'], ['Paper Planes', 'M.I.A.'],
    ['Yellow', 'Coldplay'], ['Crazy', 'Gnarls Barkley'], ['Waterfalls', 'TLC'],
    ['Velvet Elvis', 'Kacey Musgraves'], ['Rehab', 'Amy Winehouse'], ['Uptown Girl', 'Billy Joel'],
    ['Firework', 'Katy Perry'], ['Lose Control', 'Missy Elliott'], ['(Sittin’ On) The Dock of the Bay', 'Otis Redding'],
    ['Call Me', 'Blondie'], ['You Oughta Know', 'Alanis Morissette'], ['Beautiful Day', 'U2'],
    ['Dog Days Are Over', 'Florence + the Machine'], ['Feel Good Inc.', 'Gorillaz'], ['Fast Car', 'Tracy Chapman'],
    ['Royals', 'Lorde'], ['Mr. Jones', 'Counting Crows'], ['Since I Don’t Have You (1959 hit)', 'The Skyliners'],
    ['Bad Romance', 'Lady Gaga'], ['No One', 'Alicia Keys'], ['Umbrella', 'Rihanna'],
    ['Get Lucky', 'Daft Punk'], ['Happy', 'Pharrell Williams'], ['Complicated', 'Avril Lavigne'],
    ['We Found Love', 'Rihanna'], ['The Climb', 'Miley Cyrus'], ['Beautiful', 'Christina Aguilera'],
    ['Clocks', 'Coldplay'], ['Good as Hell', 'Lizzo'], ['I’m Yours', 'Jason Mraz'],
  ], [
    ['A Thousand Miles', 'Vanessa Carlton'], ['All Star', 'Smash Mouth'], ['Africa', 'Toto'],
    ['Take On Me', 'a-ha'], ['I Will Survive', 'Gloria Gaynor'], ['Wonderwall', 'Oasis'],
    ['Never Gonna Give You Up', 'Rick Astley'], ['Go Your Own Way', 'Fleetwood Mac'],
    ['Just a Girl', 'No Doubt'], ['Hey Jealousy', 'Gin Blossoms'],
    ['The Middle', 'Jimmy Eat World'], ['Dreams', 'The Cranberries', ['Cranberries']],
  ], [
    ['In what year was Prince’s Purple Rain album first released?', '1984'],
    ['In what year did Adele first release the album 21?', '2011'],
  ]),
  '70s': bank([
    ['Bad Girls', 'Donna Summer'], ['Best of My Love (1977 disco hit)', 'The Emotions'],
    ['Car Wash', 'Rose Royce'], ['Ring My Bell', 'Anita Ward'], ['Don’t Leave Me This Way (1976 US hit)', 'Thelma Houston'],
    ['Turn the Beat Around (1976 version)', 'Vicki Sue Robinson'], ['I Want Your Love', 'Chic'],
    ['Got to Give It Up', 'Marvin Gaye'], ['Brick House', 'Commodores'], ['Hollywood Swinging', 'Kool & the Gang'],
    ['Get Up Offa That Thing', 'James Brown'], ['You Make Me Feel (Mighty Real)', 'Sylvester'],
    ['I Can See Clearly Now (1972 original)', 'Johnny Nash'], ['I Shot the Sheriff (1974 hit cover)', 'Eric Clapton'],
    ['I Can’t Stand the Rain (1973 original)', 'Ann Peebles'], ['Slip Slidin’ Away', 'Paul Simon'],
    ['Maggie May', 'Rod Stewart'], ['Sundown', 'Gordon Lightfoot'], ['The First Cut Is the Deepest (1977 hit)', 'Rod Stewart'],
    ['Rich Girl', 'Daryl Hall & John Oates'], ['Lido Shuffle', 'Boz Scaggs'], ['Baby Come Back', 'Player'],
    ['Ventura Highway', 'America'], ['Hold the Line', 'Toto'], ['Telephone Line', 'Electric Light Orchestra'],
    ['Come and Get Your Love', 'Redbone'], ['Never Been Any Reason', 'Head East'],
    ['American Woman (1970 original)', 'The Guess Who'], ['School’s Out', 'Alice Cooper'],
    ['Black Dog', 'Led Zeppelin'], ['Carry On Wayward Son', 'Kansas'], ['Feels Like the First Time', 'Foreigner'],
    ['Surrender', 'Cheap Trick'],
  ], [
    ['Don’t Stop ’Til You Get Enough', 'Michael Jackson'], ['Night Fever', 'Bee Gees', ['The Bee Gees']],
    ['Da Ya Think I’m Sexy?', 'Rod Stewart', [], ['Do Ya Think I’m Sexy']],
    ['Rocket Man', 'Elton John', [], ['Rocket Man I Think It’s Going to Be a Long Long Time']],
    ['Piano Man', 'Billy Joel'], ['Dreams', 'Fleetwood Mac'], ['Tiny Dancer', 'Elton John'],
    ['You Ain’t Seen Nothing Yet', 'Bachman-Turner Overdrive', ['BTO']],
    ['Sweet Home Alabama', 'Lynyrd Skynyrd'], ['More Than a Feeling', 'Boston'],
    ['Bohemian Rhapsody', 'Queen'], ['All Right Now', 'Free'],
  ], [
    ['In what year was Pink Floyd’s The Dark Side of the Moon first released?', '1973'],
    ['In what year was the Eagles’ album Hotel California first released?', '1976'],
  ]),
  '80s': bank([
    ['Material Girl', 'Madonna'], ['True Colors', 'Cyndi Lauper'], ['Cold Hearted', 'Paula Abdul'],
    ['Dress You Up', 'Madonna'], ['Rhythm Nation', 'Janet Jackson'], ['How Will I Know', 'Whitney Houston'],
    ['Nasty', 'Janet Jackson'], ['Man in the Mirror', 'Michael Jackson'], ['Freedom (1984 Wham! recording)', 'Wham!'],
    ['Caribbean Queen', 'Billy Ocean'], ['Sign Your Name', 'Terence Trent D’Arby'], ['Smooth Operator', 'Sade'],
    ['I Ran (So Far Away)', 'A Flock of Seagulls'], ['Space Age Love Song', 'A Flock of Seagulls'],
    ['If You Leave', 'Orchestral Manoeuvres in the Dark'], ['Major Tom (Coming Home)', 'Peter Schilling'],
    ['Just Like Heaven', 'The Cure'], ['Bizarre Love Triangle', 'New Order'], ['Personal Jesus', 'Depeche Mode'],
    ['West End Girls', 'Pet Shop Boys'], ['Don’t Dream It’s Over', 'Crowded House'],
    ['Every Little Thing She Does Is Magic', 'The Police'], ['Burning Down the House', 'Talking Heads'],
    ['Don’t Forget Me (When I’m Gone)', 'Glass Tiger'], ['Sunglasses at Night', 'Corey Hart'],
    ['Amanda', 'Boston'], ['Crazy Crazy Nights', 'Kiss'], ['Heaven Is a Place on Earth', 'Belinda Carlisle'],
    ['Heat of the Moment', 'Asia'], ['Owner of a Lonely Heart', 'Yes'],
    ['Addicted to Love', 'Robert Palmer'], ['Missing You (1984 hit)', 'John Waite'], ['You Might Think', 'The Cars'],
  ], [
    ['Billie Jean', 'Michael Jackson', ['MJ']], ['Like a Prayer', 'Madonna'],
    ['I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston', [], ['I Wanna Dance with Somebody']],
    ['Together Forever', 'Rick Astley'], ['Here Comes the Rain Again', 'Eurythmics', ['The Eurythmics']],
    ['Shout', 'Tears for Fears'], ['Jump', 'Van Halen'],
    ['You Give Love a Bad Name', 'Bon Jovi'], ['Take It on the Run', 'REO Speedwagon'],
    ['Danger Zone', 'Kenny Loggins'], ['Don’t Stop Believin’', 'Journey', [], ['Don’t Stop Believing']],
    ['Our House', 'Madness'],
  ], [
    ['In what year was Madonna’s album Like a Virgin first released?', '1984'],
    ['In what year was U2’s album The Joshua Tree first released?', '1987'],
  ]),
  '90s': bank([
    ['Give It Away', 'Red Hot Chili Peppers'], ['Tonight, Tonight', 'The Smashing Pumpkins'], ['Daughter', 'Pearl Jam'],
    ['Interstate Love Song', 'Stone Temple Pilots'], ['Man in the Box', 'Alice in Chains'], ['Hunger Strike', 'Temple of the Dog'],
    ['Would?', 'Alice in Chains'], ['Santa Monica', 'Everclear'], ['Popular', 'Nada Surf'],
    ['You Get What You Give', 'New Radicals'], ['Lump', 'The Presidents of the United States of America'],
    ['Bound for the Floor', 'Local H'], ['Connection', 'Elastica'], ['Song 2', 'Blur'],
    ['Bitter Sweet Symphony', 'The Verve'], ['Kiss Me', 'Sixpence None the Richer'], ['Stay (I Missed You)', 'Lisa Loeb'],
    ['Sunny Came Home', 'Shawn Colvin'], ['Building a Mystery', 'Sarah McLachlan'], ['Torn (1997 cover)', 'Natalie Imbruglia'],
    ['All That She Wants', 'Ace of Base'], ['I Swear (1994 R&B cover)', 'All-4-One'], ['Water Runs Dry', 'Boyz II Men'],
    ['Pony', 'Ginuwine'], ['Return of the Mack', 'Mark Morrison'], ['Poison (1990 R&B hit)', 'Bell Biv DeVoe'],
    ['Motownphilly', 'Boyz II Men'], ['Hypnotize', 'The Notorious B.I.G.'], ['California Love', '2Pac featuring Dr. Dre and Roger Troutman'],
    ['Jump (1992 hip-hop hit)', 'Kris Kross'], ['Shoop', 'Salt-N-Pepa'], ['Push It (1998 rock single)', 'Garbage'],
    ['My Own Worst Enemy', 'Lit'],
  ], [
    ['Say My Name', 'Destiny’s Child'], ['Genie in a Bottle', 'Christina Aguilera'],
    ['Smooth', 'Santana featuring Rob Thomas', ['Santana', 'Santana and Rob Thomas']],
    ['Ironic', 'Alanis Morissette'], ['Don’t Speak', 'No Doubt'], ['The Sign', 'Ace of Base'],
    ['Everybody Hurts', 'R.E.M.'], ['When I Come Around', 'Green Day'],
    ['The Boy Is Mine', 'Brandy & Monica'], ['Tubthumping', 'Chumbawamba'],
    ['Jumper', 'Third Eye Blind'], ['Inside Out', 'Eve 6'],
  ], [
    ['In what year was Green Day’s album Dookie first released?', '1994'],
    ['In what year was Alanis Morissette’s Jagged Little Pill first released?', '1995'],
  ]),
  country: bank([
    ['Hello Darlin’', 'Conway Twitty'], ['I Fall to Pieces', 'Patsy Cline'], ['I’m So Lonesome I Could Cry', 'Hank Williams'],
    ['Your Cheatin’ Heart', 'Hank Williams'], ['Folsom Prison Blues', 'Johnny Cash'], ['Good Hearted Woman', 'Waylon Jennings'],
    ['Blue Eyes Crying in the Rain', 'Willie Nelson'], ['Two More Bottles of Wine', 'Emmylou Harris'],
    ['Queen of Hearts', 'Juice Newton'], ['Mountain Music', 'Alabama'], ['Smoky Mountain Rain', 'Ronnie Milsap'],
    ['Seven Year Ache', 'Rosanne Cash'], ['Highwayman', 'The Highwaymen'], ['Fishin’ in the Dark', 'Nitty Gritty Dirt Band'],
    ['Should’ve Been a Cowboy', 'Toby Keith'], ['Sold (The Grundy County Auction Incident)', 'John Michael Montgomery'],
    ['She’s in Love with the Boy', 'Trisha Yearwood'], ['Killin’ Time', 'Clint Black'],
    ['Gone Country', 'Alan Jackson'], ['Carrying Your Love with Me', 'George Strait'],
    ['She Thinks My Tractor’s Sexy', 'Kenny Chesney'], ['Live Like You Were Dying', 'Tim McGraw'],
    ['Redneck Woman', 'Gretchen Wilson'], ['Online', 'Brad Paisley'],
    ['Chicken Fried', 'Zac Brown Band'], ['Stupid Boy', 'Keith Urban'], ['White Horse (2023 country single)', 'Chris Stapleton'],
    ['Body Like a Back Road', 'Sam Hunt'], ['Blue Ain’t Your Color', 'Keith Urban'],
    ['Burning House', 'Cam'], ['Tin Man (2017 single)', 'Miranda Lambert'],
    ['Thought You Should Know', 'Morgan Wallen'], ['Heart Like a Truck', 'Lainey Wilson'],
  ], [
    ['9 to 5', 'Dolly Parton', ['Dolly']], ['A Broken Wing', 'Martina McBride'],
    ['We Danced Anyway', 'Deana Carter'], ['Neon Moon', 'Brooks & Dunn'],
    ['You’re Still the One', 'Shania Twain'], ['Check Yes or No', 'George Strait'],
    ['I Hope You Dance', 'Lee Ann Womack', ['Lee Ann Womack and Sons of the Desert']],
    ['Cowboy Take Me Away', 'The Chicks', ['Dixie Chicks', 'The Dixie Chicks', 'Chicks']],
    ['Cruise', 'Florida Georgia Line'], ['Beer Never Broke My Heart', 'Luke Combs'],
    ['Pontoon', 'Little Big Town'], ['Rock and a Hard Place', 'Bailey Zimmerman'],
  ], [
    ['In what year was Garth Brooks’s album No Fences first released?', '1990'],
    ['In what year was Shania Twain’s album Come On Over first released?', '1997'],
  ]),
  'bar-favorites': bank([
    ['Old Time Rock & Roll', 'Bob Seger'], ['Summer of ’69', 'Bryan Adams'], ['Little Red Corvette', 'Prince'],
    ['Bad to the Bone', 'George Thorogood & the Destroyers'], ['Start Me Up', 'The Rolling Stones'],
    ['Epic', 'Faith No More'],
    ['You’re the Voice', 'John Farnham'], ['Boys of Summer (1984 original)', 'Don Henley'],
    ['The Joker', 'Steve Miller Band'], ['Take It Easy (1972 Eagles single)', 'Eagles'],
    ['All Right Now', 'Free'], ['Hold On Loosely', '38 Special'],
    ['Don’t Bring Me Down', 'Electric Light Orchestra'], ['Ballroom Blitz', 'Sweet'],
    ['Barracuda', 'Heart'], ['Do You Love Me (1962 original)', 'The Contours'],
    ['Don’t Stop Me Now', 'Queen'], ['Hey Ya!', 'OutKast'], ['Oops!… I Did It Again', 'Britney Spears'],
    ['I’m a Believer (1966 hit)', 'The Monkees'], ['Build Me Up Buttercup', 'The Foundations'],
    ['You Never Can Tell', 'Chuck Berry'], ['Runaround Sue', 'Dion'],
    ['Hooked on a Feeling (1974 US hit)', 'Blue Swede'], ['Come and Get Your Love', 'Redbone'],
    ['Ain’t No Mountain High Enough (1967 duet)', 'Marvin Gaye & Tammi Terrell'],
    ['What I Like About You', 'The Romantics'], ['Good Riddance (Time of Your Life)', 'Green Day'],
    ['Hey, Soul Sister', 'Train'], ['Use Somebody', 'Kings of Leon'], ['Sex on Fire', 'Kings of Leon'],
    ['Hey There Delilah', 'Plain White T’s'], ['Hella Good', 'No Doubt'],
  ], [
    ['Livin’ on a Prayer', 'Bon Jovi'], ['Friends in Low Places', 'Garth Brooks'],
    ['Man! I Feel Like a Woman!', 'Shania Twain'], ['Bohemian Rhapsody', 'Queen'],
    ['I Want It That Way', 'Backstreet Boys', ['The Backstreet Boys']], ['Come On Eileen', 'Dexys Midnight Runners'],
    ['I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston', [], ['I Wanna Dance with Somebody']],
    ['I Believe in a Thing Called Love', 'The Darkness', ['Darkness']],
    ['Mr. Jones', 'Counting Crows'], ['Flagpole Sitta', 'Harvey Danger'],
    ['Tubthumping', 'Chumbawamba'], ['Blister in the Sun', 'Violent Femmes'],
  ], [
    ['In what year was The Killers’ debut album Hot Fuss first released?', '2004'],
    ['In what year was AC/DC’s album Back in Black first released?', '1980'],
  ]),
  'hair-bands': bank([
    ['Lay It Down', 'Ratt'], ['You’re in Love', 'Ratt'], ['Wanted Man', 'Ratt'], ['Body Talk', 'Ratt'],
    ['Look What the Cat Dragged In', 'Poison'], ['Fallen Angel', 'Poison'], ['Something to Believe In', 'Poison'],
    ['Live Wire', 'Mötley Crüe'], ['Too Young to Fall in Love', 'Mötley Crüe'], ['Wild Side', 'Mötley Crüe'],
    ['Photograph (1983 rock single)', 'Def Leppard'], ['Animal (1987 single)', 'Def Leppard'], ['Foolin’', 'Def Leppard'],
    ['Still of the Night', 'Whitesnake'], ['Slow an’ Easy', 'Whitesnake'], ['Slide It In', 'Whitesnake'],
    ['18 and Life', 'Skid Row'], ['Piece of Me (from Skid Row)', 'Skid Row'], ['In a Darkened Room', 'Skid Row'],
    ['Gypsy Road', 'Cinderella'], ['Nobody’s Fool', 'Cinderella'], ['Shake Me', 'Cinderella'],
    ['The Ballad of Jayne', 'L.A. Guns'], ['Never Enough (from Cocked & Loaded)', 'L.A. Guns'],
    ['Smooth Up in Ya', 'BulletBoys'], ['Bathroom Wall', 'Faster Pussycat'], ['House of Pain (1989 single)', 'Faster Pussycat'],
    ['I Wanna Be Somebody', 'W.A.S.P.'], ['Fly to the Angels', 'Slaughter'], ['Love of a Lifetime', 'FireHouse'],
    ['Bang Your Head (Metal Health)', 'Quiet Riot'], ['Seventeen (from Winger)', 'Winger'], ['Madalaine', 'Winger'],
  ], [
    ['You Give Love a Bad Name', 'Bon Jovi'], ['Dr. Feelgood', 'Mötley Crüe'],
    ['Rock of Ages', 'Def Leppard'], ['Is This Love', 'Whitesnake'],
    ['I Wanna Rock', 'Twisted Sister'], ['No One Like You', 'Scorpions', ['The Scorpions']],
    ['Down Boys', 'Warrant'], ['Lick It Up', 'Kiss'], ['Save Your Love', 'Great White'],
    ['Don’t Treat Me Bad', 'FireHouse'], ['Wait', 'White Lion'], ['I Saw Red', 'Warrant'],
  ], [
    ['In what year was Def Leppard’s Hysteria first released?', '1987'],
    ['In what year was Mötley Crüe’s Dr. Feelgood first released?', '1989'],
  ]),
  'one-hit-wonders': bank([
    ['Pop Muzik', 'M'], ['Mickey', 'Toni Basil'], ['Der Kommissar (1982 English-language cover)', 'After the Fire'],
    ['Obsession (1984 synth-pop recording)', 'Animotion'], ['Somebody’s Watching Me', 'Rockwell'],
    ['Funkytown (1986 Australian cover)', 'Pseudo Echo'], ['I Know What Boys Like', 'The Waitresses'],
    ['Don’t Worry, Be Happy', 'Bobby McFerrin'], ['I Want Candy (1982 cover)', 'Bow Wow Wow'],
    ['Break My Stride', 'Matthew Wilder'], ['I Can Dream About You', 'Dan Hartman'],
    ['Tarzan Boy', 'Baltimora'], ['Send Me an Angel (1983 synth-pop song)', 'Real Life'],
    ['Puttin’ on the Ritz (1982 cover)', 'Taco'], ['Electric Avenue', 'Eddy Grant'],
    ['Ain’t Gonna Bump No More (With No Big Fat Woman)', 'Joe Tex'], ['Float On (1977 soul single)', 'The Floaters'],
    ['In the Meantime', 'Spacehog'], ['Your Woman', 'White Town'], ['One of Us', 'Joan Osborne'],
    ['Barbie Girl', 'Aqua'], ['I Love You Always Forever', 'Donna Lewis'], ['Jump Around', 'House of Pain'],
    ['Jump, Jive an’ Wail (1998 cover)', 'The Brian Setzer Orchestra'], ['Connected (1992 single)', 'Stereo MC’s'],
    ['Do You Sleep?', 'Lisa Loeb'], ['A Girl Like You', 'Edwyn Collins'],
    ['Standing Outside a Broken Phone Booth with Money in My Hand', 'Primitive Radio Gods'],
    ['Sex and Candy', 'Marcy Playground'], ['Mmm Mmm Mmm Mmm', 'Crash Test Dummies'],
    ['The Freshmen', 'The Verve Pipe'], ['Here Comes the Hotstepper', 'Ini Kamoze'], ['Crazy for This Girl', 'Evan and Jaron'],
  ], [
    ['99 Luftballons', 'Nena', [], ['99 Red Balloons']], ['Come and Get Your Love', 'Redbone'],
    ['Hooked on a Feeling', 'Blue Swede'], ['Play That Funky Music', 'Wild Cherry'],
    ['Spirit in the Sky', 'Norman Greenbaum'], ['Stacy’s Mom', 'Fountains of Wayne'],
    ['A Thousand Miles', 'Vanessa Carlton'], ['The Ketchup Song (Aserejé)', 'Las Ketchup', [], ['The Ketchup Song', 'Asereje']],
    ['Bitter Sweet Symphony', 'The Verve'], ['Teenage Dirtbag', 'Wheatus'],
    ['Fireflies', 'Owl City'], ['Call Me Maybe', 'Carly Rae Jepsen'],
  ], [
    ['In what year did Gotye first release his album Making Mirrors?', '2011'],
    ['In what year was Fountains of Wayne’s album Welcome Interstate Managers first released?', '2003'],
  ]),
};
