import type { DrawingPrompt, TriviaQuestion } from './gameTypes.ts';

export const HOLIDAY_TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 'q01',
    category: 'Christmas History',
    question: "What does the English word 'Christmas' shorten?",
    options: {
      A: "Christ's Star",
      B: "Christ's Mass",
      C: 'Christian Month',
      D: "Christ's Morning",
    },
    correctOption: 'B',
    funFact:
      "The word was first recorded in Old English as 'Cristesmaesse' in 1038 and later as 'Cristes-messe' in 1131.",
  },
  {
    id: 'q02',
    category: 'Christmas History',
    question: "In the abbreviation 'Xmas', what does the letter 'X' actually represent?",
    options: {
      A: 'A Roman numeral for ten',
      B: 'A crossed-out word from early printing presses',
      C: 'The Greek letter chi, the first letter of Christ',
      D: 'The crossroads of Bethlehem',
    },
    correctOption: 'C',
    funFact:
      "The Greek word for Christ is 'Christos', starting with the letter chi (X). Middle English manuscripts used similar shorthand centuries ago.",
  },
  {
    id: 'q03',
    category: 'Christmas History',
    question: 'What did the Anglo-Saxons commonly call Christmas?',
    options: {
      A: 'Midwinter',
      B: 'Frosttide',
      C: 'Snowmass',
      D: 'Solstice Eve',
    },
    correctOption: 'A',
    funFact:
      "They also called the December and January period 'Geola' (Yule), and 'Yule' remained the primary name for Christmastide in Scotland until the modern era.",
  },
  {
    id: 'q04',
    category: 'Christmas History',
    question:
      "The holiday word 'Noel' ultimately comes from the Latin word 'natalis', which means what?",
    options: {
      A: 'Starlight',
      B: 'Joyful song',
      C: 'Winter night',
      D: 'Birth',
    },
    correctOption: 'D',
    funFact:
      "'Noel' (also spelled 'Nowel' or 'Nowell') entered the English language in the late 14th century via Old French.",
  },
  {
    id: 'q05',
    category: 'Christmas History',
    question: "What is the earliest known document to place Jesus's birthday on December 25?",
    options: {
      A: 'The Magna Carta',
      B: 'The Chronograph of 354',
      C: 'The Dead Sea Scrolls',
      D: 'The Domesday Book',
    },
    correctOption: 'B',
    funFact:
      'Also known as the Calendar of Filocalus, that section was written in Rome around AD 336 and also listed December 25 as the birthday of the Roman sun god Sol Invictus.',
  },
  {
    id: 'q06',
    category: 'Christmas History',
    question:
      'On which Gregorian calendar date do most Oriental Orthodox and several Eastern Orthodox churches celebrate Christmas?',
    options: {
      A: 'December 24',
      B: 'January 1',
      C: 'January 7',
      D: 'January 12',
    },
    correctOption: 'C',
    funFact:
      'These churches observe Christmas on December 25 of the older Julian calendar, which currently aligns with January 7 on the Gregorian calendar.',
  },
  {
    id: 'q07',
    category: 'Christmas History',
    question: 'Which famous ruler was crowned Emperor on Christmas Day in the year 800?',
    options: {
      A: 'Charlemagne',
      B: 'Julius Caesar',
      C: 'Alexander the Great',
      D: 'King Arthur',
    },
    correctOption: 'A',
    funFact:
      "Charlemagne's Christmas Day coronation helped boost the prominence of the holiday across medieval Europe.",
  },
  {
    id: 'q08',
    category: 'Christmas History',
    question: 'Which English monarch was crowned on Christmas Day in 1066?',
    options: {
      A: 'King Henry VIII',
      B: 'King Richard the Lionheart',
      C: 'King Edward the Confessor',
      D: 'King William I',
    },
    correctOption: 'D',
    funFact:
      'Earlier in English history, King Edmund the Martyr was also anointed on Christmas Day in 855.',
  },
  {
    id: 'q09',
    category: 'Christmas History',
    question:
      "At King Richard II's lavish 1377 Christmas feast in England, how many sheep were eaten alongside 28 oxen?",
    options: {
      A: '50',
      B: '120',
      C: '300',
      D: '1,000',
    },
    correctOption: 'C',
    funFact:
      'Medieval royal feasts were enormous spectacles, and a roasted Yule boar was also a staple centerpiece on the table.',
  },
  {
    id: 'q10',
    category: 'Christmas History',
    question: 'How was Christmas caroling originally performed during the Middle Ages?',
    options: {
      A: 'By monks chanting silently by candlelight',
      B: 'By a lead singer and a ring of dancers singing the chorus',
      C: 'By town criers shouting from rooftops',
      D: 'By solo harpists inside royal courts',
    },
    correctOption: 'B',
    funFact:
      'Some medieval writers actually condemned early caroling as lewd because it carried over rowdy customs from Saturnalia and Yule.',
  },
  {
    id: 'q11',
    category: 'Christmas History',
    question:
      'Why did the Council of Tours in 567 establish the Twelve Days of Christmas (Christmastide)?',
    options: {
      A: 'To match the twelve months of the year',
      B: 'To give farmers a two-week winter vacation',
      C: 'To coordinate the solar Julian calendar with eastern lunar calendars',
      D: 'To honor twelve medieval kings',
    },
    correctOption: 'C',
    funFact:
      'The council proclaimed the twelve days from Christmas to Epiphany as a sacred and festive season to solve an administrative calendar mismatch in the Roman Empire.',
  },
  {
    id: 'q12',
    category: 'Christmas History',
    question:
      'During the 16th and 17th century Protestant Reformation, Christmas gift-giving shifted from December 6 to what date?',
    options: {
      A: 'Christmas Eve',
      B: "New Year's Day",
      C: 'Thanksgiving',
      D: 'January 6',
    },
    correctOption: 'A',
    funFact:
      "Many Protestants also shifted the traditional gift-bringer from Saint Nicholas to the Christ Child, known as 'Christkindl'.",
  },
  {
    id: 'q13',
    category: 'Christmas History',
    question:
      'In 1882, what term did the Shanghai News during the late Qing dynasty settle on to refer to Christmas?',
    options: {
      A: 'Snow Lantern Festival',
      B: 'Foreign Winter Solstice',
      C: 'Western New Year',
      D: 'Great Evergreen Day',
    },
    correctOption: 'B',
    funFact:
      "By the early 20th century, that phrase was gradually replaced by the modern Chinese name meaning 'Festival of the birth of the Holy One'.",
  },
  {
    id: 'q14',
    category: 'Christmas History',
    question:
      'What retail phenomenon describes stores pushing Christmas shopping and decorations earlier every year?',
    options: {
      A: 'Holiday drift',
      B: 'Tinsel rush',
      C: 'Christmas creep',
      D: 'Festive inflation',
    },
    correctOption: 'C',
    funFact:
      'The trend picked up heavily in the 20th century as retailers realized the holiday season had become one of the biggest economic drivers of the year.',
  },
  {
    id: 'q15',
    category: 'Christmas History',
    question: 'Which church celebrates Christmas on January 6?',
    options: {
      A: 'The Armenian Apostolic Church',
      B: 'The Anglican Church',
      C: 'The Lutheran Church',
      D: 'The Roman Catholic Church',
    },
    correctOption: 'A',
    funFact:
      "In early Eastern Christianity, Jesus's birth was celebrated alongside Epiphany on January 6, a tradition the Armenian Apostolic Church still maintains.",
  },
  {
    id: 'q16',
    category: 'USAA Trivia',
    question: 'In what year was USAA founded?',
    options: {
      A: '1908',
      B: '1922',
      C: '1945',
      D: '1964',
    },
    correctOption: 'B',
    funFact: 'USAA was founded on June 20, 1922, at the Gunter Hotel in San Antonio, Texas.',
  },
  {
    id: 'q17',
    category: 'USAA Trivia',
    question: 'How many U.S. Army officers met in San Antonio to found USAA?',
    options: {
      A: '12',
      B: '25',
      C: '50',
      D: '100',
    },
    correctOption: 'B',
    funFact:
      'They banded together to self-insure their vehicles because traditional auto insurers struggled to cover officers who relocated frequently.',
  },
  {
    id: 'q18',
    category: 'USAA Trivia',
    question: "What was USAA's original name from 1922 to 1924?",
    options: {
      A: 'United Military Insurance Exchange',
      B: 'San Antonio Officers Mutual',
      C: 'United States Army Automobile Association',
      D: 'American Forces Auto Club',
    },
    correctOption: 'C',
    funFact:
      'The name changed to United Services Automobile Association in 1924 when commissioned officers from other U.S. military branches became eligible.',
  },
  {
    id: 'q19',
    category: 'USAA Trivia',
    question: 'Until the late 1960s, how did USAA conduct the vast majority of its business?',
    options: {
      A: 'Through door-to-door insurance agents',
      B: 'By mail',
      C: 'At military base kiosks',
      D: 'Via telegraph offices',
    },
    correctOption: 'B',
    funFact:
      "Retired Air Force Brigadier General Robert F. McDermott led USAA's shift from mail to phone-based service after becoming CEO in 1969, and USAA launched a toll-free number in 1978.",
  },
  {
    id: 'q20',
    category: 'USAA Trivia',
    question: 'In what year did USAA launch Internet sales and service through its website?',
    options: {
      A: '1994',
      B: '1999',
      C: '2003',
      D: '2007',
    },
    correctOption: 'B',
    funFact:
      'USAA launched online sales and service in June 1999 under CEO Robert T. Herres, cementing its early pioneer status in direct digital financial services.',
  },
  {
    id: 'q21',
    category: 'USAA Trivia',
    question:
      'What groundbreaking banking feature did USAA become one of the very first banks to offer in 2009?',
    options: {
      A: 'Cryptocurrency wallets',
      B: 'Voice-activated ATM withdrawals',
      C: 'Mobile check deposit by smartphone',
      D: 'Biometric iris scanning',
    },
    correctOption: 'C',
    funFact:
      'In August 2009, USAA let members deposit checks simply by taking a photo with an iPhone, revolutionizing everyday banking.',
  },
  {
    id: 'q22',
    category: 'USAA Trivia',
    question:
      "While USAA's main headquarters is in San Antonio, where is USAA Federal Savings Bank headquartered?",
    options: {
      A: 'Colorado Springs, Colorado',
      B: 'Tampa, Florida',
      C: 'Phoenix, Arizona',
      D: 'Charlotte, North Carolina',
    },
    correctOption: 'C',
    funFact:
      'USAA Federal Savings Bank is headquartered on a massive 575-acre campus in Phoenix, Arizona.',
  },
  {
    id: 'q23',
    category: 'USAA Trivia',
    question: 'Which trio of international cities hosts USAA offices?',
    options: {
      A: 'Tokyo, Seoul, and Sydney',
      B: 'Dublin, London, and Frankfurt',
      C: 'Paris, Rome, and Madrid',
      D: 'Toronto, Vancouver, and Montreal',
    },
    correctOption: 'B',
    funFact:
      "Those European hubs help support USAA's worldwide membership, alongside U.S. offices in places like Chesapeake, Colorado Springs, Plano, Tampa, and Charlotte.",
  },
  {
    id: 'q24',
    category: 'USAA Trivia',
    question:
      'In what year did USAA expand membership eligibility to enlisted members of the U.S. armed services?',
    options: {
      A: '1973',
      B: '1985',
      C: '1996',
      D: '2008',
    },
    correctOption: 'C',
    funFact:
      'USAA first opened membership to the National Guard and Reserves in 1973, expanded to enlisted service members in 1996, and opened to anyone who served honorably in November 2009.',
  },
  {
    id: 'q25',
    category: 'USAA Trivia',
    question:
      'Since 2009, USAA has been the presenting sponsor of which iconic college football rivalry?',
    options: {
      A: 'The Rose Bowl',
      B: 'The Army-Navy Game',
      C: 'The Red River Rivalry',
      D: 'The Iron Bowl',
    },
    correctOption: 'B',
    funFact:
      'USAA is an official partner of all three NCAA Division I U.S. service academies (Air Force, Army, and Navy) and extended its Army-Navy presenting sponsorship through 2030.',
  },
  {
    id: 'q26',
    category: 'USAA Trivia',
    question: 'What annual NFL honor does USAA sponsor as part of its partnership with the league?',
    options: {
      A: 'The Walter Payton Man of the Year Award',
      B: 'The Comeback Player of the Year Award',
      C: 'The Salute to Service Award',
      D: 'The Offensive Rookie of the Year Award',
    },
    correctOption: 'C',
    funFact:
      'USAA has partnered with the NFL since 2011 to honor the military community, presenting the Salute to Service Award every year at NFL Honors.',
  },
  {
    id: 'q27',
    category: 'USAA Trivia',
    question: "What notable distinction did Wayne Peacock hold when he became USAA's CEO in February 2020?",
    options: {
      A: 'He was the youngest CEO in company history',
      B: 'He was the first USAA CEO who was not a military veteran',
      C: 'He was the grandson of one of the 25 original founders',
      D: "He previously ran the NFL's Salute to Service program",
    },
    correctOption: 'B',
    funFact:
      "Prior to 2020, every CEO in USAA's nearly century-long history had served in the armed forces. Juan C. Andrade succeeded him as President and CEO in April 2025.",
  },
  {
    id: 'q28',
    category: 'Rudolph (1964)',
    question:
      "On which U.S. television network did 'Rudolph the Red-Nosed Reindeer' originally premiere on December 6, 1964?",
    options: {
      A: 'CBS',
      B: 'ABC',
      C: 'NBC',
      D: 'PBS',
    },
    correctOption: 'C',
    funFact:
      'After airing on CBS from 1972 to 2023, Rudolph returned to its original home on NBC in 2024, marking its 60th anniversary.',
  },
  {
    id: 'q29',
    category: 'Rudolph (1964)',
    question:
      "Which major corporation sponsored the original 1964 broadcast of 'Rudolph the Red-Nosed Reindeer'?",
    options: {
      A: 'Coca-Cola',
      B: 'General Electric',
      C: 'Ford Motor Company',
      D: 'Sears',
    },
    correctOption: 'B',
    funFact:
      "It aired under the umbrella title 'The General Electric Fantasy Hour', and GE covered the special's entire $500,000 production budget.",
  },
  {
    id: 'q30',
    category: 'Rudolph (1964)',
    question: "What broadcast record does 'Rudolph the Red-Nosed Reindeer' hold in the United States?",
    options: {
      A: 'Highest-rated TV broadcast of all time',
      B: 'Most expensive animated special ever made',
      C: 'Longest continuously running Christmas TV special',
      D: 'First TV program ever broadcast in color',
    },
    correctOption: 'C',
    funFact:
      'Rudolph has been telecast every single year since 1964, and the U.S. Postal Service even issued a series of Rudolph stamps for its 50th anniversary in 2014.',
  },
  {
    id: 'q31',
    category: 'Rudolph (1964)',
    question: "Where was the stop-motion animation for 'Rudolph the Red-Nosed Reindeer' filmed?",
    options: {
      A: 'Hollywood, California',
      B: 'Toronto, Canada',
      C: 'Tokyo, Japan',
      D: 'London, England',
    },
    correctOption: 'C',
    funFact:
      'The special was a true global collaboration: the concept came from New York City, the animation was filmed in Japan, the music was recorded in England, and most voice actors were Canadian.',
  },
  {
    id: 'q32',
    category: 'Rudolph (1964)',
    question: 'What trademarked name did Rankin/Bass give to its stop-motion puppet animation process?',
    options: {
      A: 'ClayVision',
      B: 'Animagic',
      C: 'StopMotion Pro',
      D: 'PuppetScope',
    },
    correctOption: 'B',
    funFact:
      'Each individual Animagic puppet, including Rudolph and Santa, cost $5,000 to build in 1964.',
  },
  {
    id: 'q33',
    category: 'Rudolph (1964)',
    question: "Why was Rudolph's voice actress, Billie Mae Richards, originally credited as 'Billy Richards'?",
    options: {
      A: 'It was a typo by the Japanese animation studio',
      B: 'She preferred using her nickname on TV',
      C: "The producers didn't want to disclose that a woman voiced Rudolph",
      D: "Her husband actually voiced half of Rudolph's lines",
    },
    correctOption: 'C',
    funFact:
      "Rankin and Bass credited her under her husband's name, Billy Richards, in the original production. She went on to reprise the voice of Rudolph in two sequels.",
  },
  {
    id: 'q34',
    category: 'Rudolph (1964)',
    question: 'What profession does Hermey the misfit elf dream of pursuing instead of making toys?',
    options: {
      A: 'Architect',
      B: 'Dentist',
      C: 'Sleigh mechanic',
      D: 'Pastry chef',
    },
    correctOption: 'B',
    funFact:
      "Hermey's dental skills ultimately save the day when he pulls out the Abominable Snow Monster's teeth to rescue Rudolph's family and Clarice.",
  },
  {
    id: 'q35',
    category: 'Rudolph (1964)',
    question: 'What kind of creature is King Moonracer, the ruler of the Island of Misfit Toys?',
    options: {
      A: 'A polar bear with a crown',
      B: 'A giant wooden nutcracker',
      C: 'A winged lion',
      D: 'A golden reindeer',
    },
    correctOption: 'C',
    funFact:
      'King Moonracer flies around the world at night to collect unloved or unwanted toys and bring them to the island until Santa can find them homes.',
  },
  {
    id: 'q36',
    category: 'Rudolph (1964)',
    question:
      'Before Burl Ives was cast as Sam the Snowman, which cast member originally voiced him?',
    options: {
      A: 'Stan Francis (Santa Claus)',
      B: 'Larry D. Mann (Yukon Cornelius)',
      C: 'Paul Soles (Hermey)',
      D: 'Carl Banas (Head Elf)',
    },
    correctOption: 'B',
    funFact:
      "Larry D. Mann originally recorded Sam the Snowman's lines before producers brought in folk singer Burl Ives to narrate and sing classics like 'A Holly Jolly Christmas'.",
  },
  {
    id: 'q37',
    category: 'Rudolph (1964)',
    question: 'What is the name of the prospector who teams up with Rudolph and Hermey?',
    options: {
      A: 'Klondike Pete',
      B: 'Yukon Cornelius',
      C: 'Alaska Jack',
      D: 'Sourdough Sam',
    },
    correctOption: 'B',
    funFact:
      'A deleted scene from the original 1964 broadcast revealed that Yukon Cornelius was actually searching for a peppermint mine—which is why he kept licking his pickaxe.',
  },
  {
    id: 'q38',
    category: 'Rudolph (1964)',
    question: "In the 1964 special, what is the name of the misfit jack-in-the-box who greets visitors?",
    options: {
      A: 'Charlie-in-the-Box',
      B: 'Benny-in-the-Box',
      C: 'Sammy-in-the-Box',
      D: 'Wally-in-the-Box',
    },
    correctOption: 'A',
    funFact:
      "Charlie-in-the-Box explains that nobody wants a jack-in-the-box named Charlie, making him the unofficial sentry of the Island of Misfit Toys.",
  },
  {
    id: 'q39',
    category: 'Rudolph (1964)',
    question: 'What nickname does Yukon Cornelius give the Abominable Snow Monster of the North?',
    options: {
      A: 'Frosty',
      B: 'Bumble',
      C: 'Yeti',
      D: 'Blizzard',
    },
    correctOption: 'B',
    funFact:
      "After Hermey removes his teeth and Yukon reforms him, the Bumble uses his towering height to place the star atop Santa's Christmas tree without a ladder.",
  },
  {
    id: 'q40',
    category: 'Rudolph (1964)',
    question: 'Who originally created the character of Rudolph the Red-Nosed Reindeer in 1939?',
    options: {
      A: 'Clement Clarke Moore',
      B: 'Robert L. May',
      C: 'Johnny Marks',
      D: 'Dr. Seuss',
    },
    correctOption: 'B',
    funFact:
      'Copywriter Robert L. May wrote the story as a promotional coloring book for Montgomery Ward department stores, and his brother-in-law Johnny Marks later turned it into the famous song.',
  },
  {
    id: 'q41',
    category: 'Holiday Movies',
    question: 'In "Elf", what are the four main food groups according to Buddy?',
    options: {
      A: 'Candy, candy canes, candy corns, and syrup',
      B: 'Cookies, hot cocoa, gingerbread, and frosting',
      C: 'Marshmallows, peppermint, fudge, and eggnog',
      D: 'Gumdrops, sugar plums, frosting, and pancakes',
    },
    correctOption: 'A',
    funFact:
      'Will Ferrell actually ate real maple syrup and candy on spaghetti during filming, saying the sugar rush made it hard to sleep between takes.',
  },
  {
    id: 'q42',
    category: 'Holiday Movies',
    question: 'Where does the McCallister family travel for Christmas in the original "Home Alone"?',
    options: {
      A: 'London',
      B: 'Miami',
      C: 'Rome',
      D: 'Paris',
    },
    correctOption: 'D',
    funFact:
      'In the 1990 classic, the family flies to Paris while Kevin holds down the Chicago house; in the 1992 sequel, they head to Miami while Kevin boards a flight to New York.',
  },
  {
    id: 'q43',
    category: 'Holiday Movies',
    question: 'In "The Polar Express", what is the first gift of Christmas chosen by the young boy?',
    options: {
      A: 'A wooden toy train',
      B: 'A golden pocket watch',
      C: 'A silver sleigh bell',
      D: 'A hand-knitted scarf',
    },
    correctOption: 'C',
    funFact:
      'Tom Hanks played six different roles in the 2004 motion-capture film, including the Hero Boy, the Conductor, Santa Claus, and the Narrator.',
  },
  {
    id: 'q44',
    category: 'Holiday Movies',
    question: 'What is the name of the Grinch’s loyal dog in "How the Grinch Stole Christmas"?',
    options: {
      A: 'Buster',
      B: 'Barnaby',
      C: 'Max',
      D: 'Otis',
    },
    correctOption: 'C',
    funFact:
      'Dr. Seuss published the original book in 1957, and Boris Karloff narrated the beloved 1966 animated TV special directed by Chuck Jones.',
  },
  {
    id: 'q45',
    category: 'Holiday Songs',
    question: 'Which holiday song was the very first song ever broadcast from outer space?',
    options: {
      A: 'Silent Night',
      B: 'White Christmas',
      C: 'Jingle Bells',
      D: 'Deck the Halls',
    },
    correctOption: 'C',
    funFact:
      'On December 16, 1965, Gemini 6 astronauts Tom Stafford and Wally Schirra surprised Mission Control by playing "Jingle Bells" on a smuggled harmonica and sleigh bells.',
  },
  {
    id: 'q46',
    category: 'Holiday Songs',
    question: 'In "The Twelve Days of Christmas", how many total gifts are given across all twelve verses?',
    options: {
      A: '78 gifts',
      B: '144 gifts',
      C: '364 gifts',
      D: '288 gifts',
    },
    correctOption: 'C',
    funFact:
      'Adding every repeated verse from day one through day twelve totals 364 gifts—one for every day of the year except Christmas Day itself.',
  },
  {
    id: 'q47',
    category: 'Holiday Songs',
    question: 'Which legendary crooner recorded the all-time best-selling physical single "White Christmas"?',
    options: {
      A: 'Frank Sinatra',
      B: 'Nat King Cole',
      C: 'Dean Martin',
      D: 'Bing Crosby',
    },
    correctOption: 'D',
    funFact:
      'Written by Irving Berlin for the 1942 film "Holiday Inn", Bing Crosby’s recording has sold over 50 million physical copies worldwide.',
  },
  {
    id: 'q48',
    category: 'Winter Traditions',
    question: 'Which country is credited with starting the Christmas tree decorating tradition in the 16th century?',
    options: {
      A: 'Norway',
      B: 'Switzerland',
      C: 'Germany',
      D: 'Austria',
    },
    correctOption: 'C',
    funFact:
      'Early German trees were adorned with apples, nuts, paper roses, and wafer cookies before glass ornaments became popular in the 1800s.',
  },
  {
    id: 'q49',
    category: 'Global Celebrations',
    question: 'In Japan, what unexpected restaurant meal became a hugely popular Christmas Eve tradition in 1974?',
    options: {
      A: 'Kentucky Fried Chicken',
      B: 'Gold-leaf ramen',
      C: 'Tempura bento',
      D: 'Matcha pancakes',
    },
    correctOption: 'A',
    funFact:
      'Following a wildly successful 1974 "Kurisumasu ni wa Kentakkii!" campaign, millions of Japanese families still pre-order holiday KFC buckets weeks in advance.',
  },
  {
    id: 'q50',
    category: 'Winter Science',
    question: 'How many sides does a classic dendritic snow crystal almost always form?',
    options: {
      A: 'Four sides',
      B: 'Six sides',
      C: 'Eight sides',
      D: 'Twelve sides',
    },
    correctOption: 'B',
    funFact:
      'Water molecules bond into a hexagonal crystal lattice as they freeze, naturally giving snowflakes their iconic six-fold symmetry.',
  },
];

export const HOLIDAY_DRAWING_PROMPTS: DrawingPrompt[] = [
  {
    id: 'd01',
    prompt: 'Snowman',
    acceptedAliases: ['frosty', 'frosty the snowman'],
  },
  {
    id: 'd02',
    prompt: 'Candy Cane',
    acceptedAliases: ['candycane', 'candy canes'],
  },
  {
    id: 'd03',
    prompt: 'Elf',
    acceptedAliases: ['christmas elf', 'hermey', 'santas elf'],
  },
  {
    id: 'd04',
    prompt: 'Sleigh',
    acceptedAliases: ['santas sleigh', 'sled'],
  },
  {
    id: 'd05',
    prompt: 'Gingerbread Man',
    acceptedAliases: ['gingerbread', 'gingerbread cookie'],
  },
  {
    id: 'd06',
    prompt: 'Mistletoe',
    acceptedAliases: ['mistle toe'],
  },
  {
    id: 'd07',
    prompt: 'Chimney',
    acceptedAliases: ['fireplace chimney'],
  },
  {
    id: 'd08',
    prompt: 'Reindeer',
    acceptedAliases: ['rudolph', 'deer'],
  },
  {
    id: 'd09',
    prompt: 'Stocking',
    acceptedAliases: ['christmas stocking', 'sock', 'stockings'],
  },
  {
    id: 'd10',
    prompt: 'Snowflake',
    acceptedAliases: ['snow', 'snow flake'],
  },
  {
    id: 'd11',
    prompt: 'Present',
    acceptedAliases: ['gift', 'christmas present', 'christmas gift', 'box'],
  },
  {
    id: 'd12',
    prompt: 'Wreath',
    acceptedAliases: ['christmas wreath', 'holiday wreath'],
  },
  {
    id: 'd13',
    prompt: 'Santa Claus',
    acceptedAliases: ['santa', 'st nick', 'father christmas'],
  },
  {
    id: 'd14',
    prompt: 'Ornament',
    acceptedAliases: ['christmas ornament', 'bauble', 'tree ornament'],
  },
  {
    id: 'd15',
    prompt: 'Coal',
    acceptedAliases: ['lump of coal', 'charcoal'],
  },
  {
    id: 'd16',
    prompt: 'Christmas Tree',
    acceptedAliases: ['tree', 'pine tree', 'evergreen'],
  },
  {
    id: 'd17',
    prompt: 'Mittens',
    acceptedAliases: ['mitten', 'gloves', 'winter gloves'],
  },
  {
    id: 'd18',
    prompt: 'Nutcracker',
    acceptedAliases: ['nut cracker', 'toy soldier'],
  },
  {
    id: 'd19',
    prompt: 'Bell',
    acceptedAliases: ['jingle bell', 'jingle bells', 'sleigh bell', 'bells'],
  },
  {
    id: 'd20',
    prompt: 'Fireplace',
    acceptedAliases: ['fire place', 'hearth'],
  },
  {
    id: 'd21',
    prompt: 'Snowball',
    acceptedAliases: ['snow ball', 'snowball fight'],
  },
  {
    id: 'd22',
    prompt: 'Star',
    acceptedAliases: ['christmas star', 'tree topper', 'gold star'],
  },
  {
    id: 'd23',
    prompt: 'Scarf',
    acceptedAliases: ['winter scarf'],
  },
  {
    id: 'd24',
    prompt: 'Eggnog',
    acceptedAliases: ['egg nog'],
  },
  {
    id: 'd25',
    prompt: 'Sled',
    acceptedAliases: ['toboggan', 'sledding'],
  },
];

export function getTriviaById(
  id: string | null,
  bank?: Record<string, TriviaQuestion>
): TriviaQuestion | null {
  if (!id) return null;
  if (bank && bank[id]) return bank[id];
  return HOLIDAY_TRIVIA_QUESTIONS.find((q) => q.id === id) ?? null;
}

export function getDrawingPromptById(
  id: string | null,
  bank?: Record<string, DrawingPrompt>
): DrawingPrompt | null {
  if (!id) return null;
  if (bank && bank[id]) return bank[id];
  return HOLIDAY_DRAWING_PROMPTS.find((p) => p.id === id) ?? null;
}
