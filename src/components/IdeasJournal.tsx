import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  Copy, 
  Check, 
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { IdeaEntry } from '../types';

interface IdeasJournalProps {
  ideas: IdeaEntry[];
  onAddIdea: (idea: Omit<IdeaEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateIdea: (id: string, partial: Partial<IdeaEntry>) => void;
  onDeleteIdea: (id: string) => void;
  onTogglePin?: (id: string) => void;
  onNavigateToDay?: (date: string) => void;
}

interface HistoricalQuote {
  id: string;
  author: string;
  titleOrEra: string;
  avatar: string;
  quote: string;
}

const HISTORICAL_QUOTES: HistoricalQuote[] = [
  {
    id: 'hq-1',
    author: 'Albert Einstein',
    titleOrEra: 'Theoretical Physicist',
    avatar: '🔬',
    quote: 'In the middle of difficulty lies opportunity.',
  },
  {
    id: 'hq-2',
    author: 'Winston Churchill',
    titleOrEra: 'Prime Minister & Statesman',
    avatar: '🏛️',
    quote: 'Success is not final, failure is not fatal: it is the courage to continue that counts.',
  },
  {
    id: 'hq-3',
    author: 'Marcus Aurelius',
    titleOrEra: 'Roman Emperor & Stoic Philosopher',
    avatar: '📜',
    quote: 'You have power over your mind - not outside events. Realize this, and you will find strength.',
  },
  {
    id: 'hq-4',
    author: 'Oscar Wilde',
    titleOrEra: 'Poet & Dramatist',
    avatar: '✨',
    quote: 'Be yourself; everyone else is already taken.',
  },
  {
    id: 'hq-5',
    author: 'Albert Einstein',
    titleOrEra: 'Theoretical Physicist',
    avatar: '🔬',
    quote: 'Life is like riding a bicycle. To keep your balance, you must keep moving.',
  },
  {
    id: 'hq-6',
    author: 'Winston Churchill',
    titleOrEra: 'Prime Minister & Statesman',
    avatar: '🏛️',
    quote: 'If you are going through hell, keep going.',
  },
  {
    id: 'hq-7',
    author: 'Eleanor Roosevelt',
    titleOrEra: 'Diplomat & Activist',
    avatar: '🕊️',
    quote: 'The future belongs to those who believe in the beauty of their dreams.',
  },
  {
    id: 'hq-8',
    author: 'Mark Twain',
    titleOrEra: 'Novelist & Humorist',
    avatar: '🖋️',
    quote: 'The secret of getting ahead is getting started.',
  },
  {
    id: 'hq-9',
    author: 'Seneca',
    titleOrEra: 'Stoic Philosopher & Statesman',
    avatar: '🏛️',
    quote: 'Luck is what happens when preparation meets opportunity.',
  },
  {
    id: 'hq-10',
    author: 'Aristotle',
    titleOrEra: 'Ancient Greek Philosopher',
    avatar: '🏺',
    quote: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
  },
  {
    id: 'hq-11',
    author: 'Marie Curie',
    titleOrEra: 'Physicist & Nobel Laureate',
    avatar: '⚗️',
    quote: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
  },
  {
    id: 'hq-12',
    author: 'Steve Jobs',
    titleOrEra: 'Innovator & Entrepreneur',
    avatar: '💡',
    quote: 'Your time is limited, so dont waste it living someone elses life.',
  },
  {
    id: 'hq-13',
    author: 'Ralph Waldo Emerson',
    titleOrEra: 'Essayist & Philosopher',
    avatar: '🌲',
    quote: 'What lies behind us and what lies before us are tiny matters compared to what lies within us.',
  },
  {
    id: 'hq-14',
    author: 'Winston Churchill',
    titleOrEra: 'Prime Minister & Statesman',
    avatar: '🏛️',
    quote: 'To improve is to change; to be perfect is to change often.',
  },
  {
    id: 'hq-15',
    author: 'Marcus Aurelius',
    titleOrEra: 'Roman Emperor & Stoic Philosopher',
    avatar: '📜',
    quote: 'The happiness of your life depends upon the quality of your thoughts.',
  },
  {
    id: 'hq-16',
    author: 'Leonardo da Vinci',
    titleOrEra: 'Polymath & Artist',
    avatar: '🎨',
    quote: 'Simplicity is the ultimate sophistication.',
  },
  {
    id: 'hq-17',
    author: 'Mark Twain',
    titleOrEra: 'Novelist & Humorist',
    avatar: '🖋️',
    quote: 'Courage is resistance to fear, mastery of fear - not absence of fear.',
  },
  {
    id: 'hq-18',
    author: 'Confucius',
    titleOrEra: 'Philosopher & Teacher',
    avatar: '🎋',
    quote: 'It does not matter how slowly you go as long as you do not stop.',
  },
  {
    id: 'hq-19',
    author: 'Albert Einstein',
    titleOrEra: 'Theoretical Physicist',
    avatar: '🔬',
    quote: 'A person who never made a mistake never tried anything new.',
  },
  {
    id: 'hq-20',
    author: 'Maya Angelou',
    titleOrEra: 'Poet & Civil Rights Leader',
    avatar: '📖',
    quote: 'You may encounter many defeats, but you must not be defeated.',
  },
  {
    id: 'hq-21',
    author: 'Rabbi Nachman of Breslov',
    titleOrEra: 'Chassidic Master & Teacher',
    avatar: '🕯️',
    quote: 'Know that everything in your life happens through Divine Providence — even the smallest step is guided with love.',
  },
  {
    id: 'hq-22',
    author: 'King David (Psalms 55:23)',
    titleOrEra: 'Psalmist & King of Israel',
    avatar: '👑',
    quote: 'Cast your burden upon Hashem, and He will sustain you; He will never let the faithful falter.',
  },
  {
    id: 'hq-23',
    author: 'Rabbi Akiva',
    titleOrEra: 'Tanna & Sage',
    avatar: '🌿',
    quote: 'Everything that the Merciful One does is for the good — even before the blessing is visible to the eye.',
  },
  {
    id: 'hq-24',
    author: 'Baal Shem Tov',
    titleOrEra: 'Founder of Chassidut',
    avatar: '🕊️',
    quote: 'Where a person’s thoughts are, there is their entire soul — anchor your heart in goodness, joy, and Emunah.',
  },
  {
    id: 'hq-25',
    author: 'Chovot HaLevavot',
    titleOrEra: 'Duties of the Heart',
    avatar: '💎',
    quote: 'True serenity belongs to the one who trusts whole-heartedly in the Creator’s loving wisdom and timing.',
  },
  {
    id: 'hq-26',
    author: 'Lubavitcher Rebbe',
    titleOrEra: 'Jewish Leader & Sage',
    avatar: '✨',
    quote: 'A little bit of light dispels a great deal of darkness — never underestimate one quiet act of goodness.',
  },
  {
    id: 'hq-27',
    author: 'Pirkei Avot',
    titleOrEra: 'Ethics of the Fathers',
    avatar: '📜',
    quote: 'Who is truly rich? The one who rejoices in their portion and recognizes the blessings already in their hands.',
  },
  {
    id: 'hq-28',
    author: 'Rabbi Nachman of Breslov',
    titleOrEra: 'Chassidic Master & Teacher',
    avatar: '🌷',
    quote: 'If you believe it is possible to break, believe just as strongly that Hashem can mend and renew everything.',
  },
  {
    id: 'hq-29',
    author: 'Eleanor Roosevelt',
    titleOrEra: 'Diplomat & Author',
    avatar: '💎',
    quote: 'No one can make you feel inferior without your consent — your worth is yours to guard with grace.',
  },
  {
    id: 'hq-30',
    author: 'Seneca',
    titleOrEra: 'Stoic Philosopher',
    avatar: '🏛️',
    quote: 'Treat yourself with the same quiet respect and patience you so freely offer to the people you love.',
  },
];

interface FortuneCookieItem {
  id: string;
  fortune: string;
  luckyNumbers: number[];
}

const FORTUNE_COOKIES: FortuneCookieItem[] = [
  {
    id: 'fc-1',
    fortune: 'An unexpected path will soon reveal a breathtaking shortcut to your ambition.',
    luckyNumbers: [7, 14, 21, 33],
  },
  {
    id: 'fc-2',
    fortune: 'A brilliant idea you dismissed yesterday will prove its genius tomorrow.',
    luckyNumbers: [3, 9, 18, 27],
  },
  {
    id: 'fc-3',
    fortune: 'Your sharp intuition is your highest intelligence — trust it without hesitation.',
    luckyNumbers: [5, 12, 25, 40],
  },
  {
    id: 'fc-4',
    fortune: 'A delightfully productive breakthrough will arrive when you least expect it.',
    luckyNumbers: [2, 11, 22, 36],
  },
  {
    id: 'fc-5',
    fortune: 'Elegance is refusal — say no to distractions and your true work will flourish.',
    luckyNumbers: [8, 16, 24, 32],
  },
  {
    id: 'fc-6',
    fortune: 'Someone is quietly admiring your poise, tenacity, and quiet confidence.',
    luckyNumbers: [6, 13, 29, 45],
  },
  {
    id: 'fc-7',
    fortune: 'The energy you invest in mastering your craft will return tenfold this season.',
    luckyNumbers: [4, 15, 28, 37],
  },
  {
    id: 'fc-8',
    fortune: 'Great journeys begin not with a leap, but with steady, unhurried footsteps.',
    luckyNumbers: [1, 10, 19, 42],
  },
  {
    id: 'fc-9',
    fortune: 'Fortune favors the bold, but tranquility belongs to the focused mind.',
    luckyNumbers: [17, 23, 31, 48],
  },
  {
    id: 'fc-10',
    fortune: 'A charming conversation will soon unlock a door you thought was closed.',
    luckyNumbers: [9, 18, 30, 44],
  },
  {
    id: 'fc-11',
    fortune: 'Clarity arrives in moments of quiet reflection, not in the rush of urgency.',
    luckyNumbers: [11, 20, 35, 49],
  },
  {
    id: 'fc-12',
    fortune: 'A disciplined morning creates a triumphant day.',
    luckyNumbers: [8, 12, 34, 46],
  },
  {
    id: 'fc-13',
    fortune: 'What is truly meant for your soul will find you with open heavens, good mazal, and a peaceful heart.',
    luckyNumbers: [7, 18, 26, 39],
  },
  {
    id: 'fc-14',
    fortune: 'Hashem has a quiet way of turning hidden detours into your sweetest blessings and truest mazal.',
    luckyNumbers: [3, 18, 36, 54],
  },
  {
    id: 'fc-15',
    fortune: 'A wave of good mazal and unexpected siyatta d’shmaya is already making its way into your week.',
    luckyNumbers: [5, 13, 21, 38],
  },
  {
    id: 'fc-16',
    fortune: 'Your sincere tefillah never returns empty — watch how the right doors open with surprising grace.',
    luckyNumbers: [4, 10, 18, 28],
  },
  {
    id: 'fc-17',
    fortune: 'Trust the timing from Above: nothing meant for your blessing can ever arrive a moment too late.',
    luckyNumbers: [1, 7, 12, 24],
  },
  {
    id: 'fc-18',
    fortune: 'When one door closes, Hashem is gently guiding your steps toward a brighter mazal and deeper joy.',
    luckyNumbers: [6, 14, 22, 41],
  },
  {
    id: 'fc-19',
    fortune: 'Good fortune meets the heart that stays hopeful, grateful, and anchored in pure Emunah.',
    luckyNumbers: [9, 17, 26, 33],
  },
  {
    id: 'fc-20',
    fortune: 'A bright turning point in your mazal is closer than it looks — keep walking forward with faith and calm.',
    luckyNumbers: [2, 18, 29, 43],
  },
  {
    id: 'fc-21',
    fortune: 'Every quiet effort you make with sincerity draws down blessing, clarity, and unexpected good news.',
    luckyNumbers: [11, 18, 27, 45],
  },
  {
    id: 'fc-22',
    fortune: 'Your worth is untouched by yesterday’s rush; Hashem gave you a unique spark nobody else can carry.',
    luckyNumbers: [8, 15, 23, 37],
  },
];

const LIKED_BOOST_STORAGE_KEY = 'liked_boost_ids_v1';

type HeartVibeId = 'emunah' | 'mazal' | 'worth' | 'courage' | 'joy';

interface HeartSparkItem {
  id: string;
  vibe: HeartVibeId;
  title: string;
  message: string;
}

const HEART_VIBES: { id: HeartVibeId; emoji: string; label: string }[] = [
  { id: 'emunah', emoji: '🕊️', label: 'Emunah & Peace' },
  { id: 'mazal', emoji: '🌟', label: 'Mazal & Blessing' },
  { id: 'worth', emoji: '🌷', label: 'Self-Worth' },
  { id: 'courage', emoji: '🔥', label: 'Strength & Focus' },
  { id: 'joy', emoji: '☀️', label: 'Joy & Gratitude' },
];

const HEART_MOOD_SPARKS: HeartSparkItem[] = [
  {
    id: 'hs-1',
    vibe: 'emunah',
    title: 'Held by Hashgachah Pratit',
    message: 'You do not have to carry tomorrow on today’s shoulders. Hashem sees every quiet detail of your path and arranges your steps with love.',
  },
  {
    id: 'hs-2',
    vibe: 'emunah',
    title: 'Bitachon Brings Calm',
    message: 'When you place your outcome gently in Hashem’s hands, your mind clears and your heart finds room to breathe again.',
  },
  {
    id: 'hs-3',
    vibe: 'emunah',
    title: 'Even Hidden Steps Count',
    message: 'Every tefillah whispered in a busy moment reaches straight to Heaven — nothing sincere is ever lost.',
  },
  {
    id: 'hs-4',
    vibe: 'mazal',
    title: 'Open Doors & Good Mazal',
    message: 'May your week carry unexpected siyatta d’shmaya, gentle surprises, and people who brighten your road with kindness.',
  },
  {
    id: 'hs-5',
    vibe: 'mazal',
    title: 'Right Place, Right Time',
    message: 'What belongs to your berachah cannot miss you — walk calmly, keep your heart hopeful, and watch good mazal unfold.',
  },
  {
    id: 'hs-6',
    vibe: 'mazal',
    title: 'Hidden Blessing in Motion',
    message: 'Sometimes a small delay is simply Hashem lining up an even sweeter timing for your blessing.',
  },
  {
    id: 'hs-7',
    vibe: 'worth',
    title: 'Your Unrepeatable Spark',
    message: 'Hashem placed a light inside your soul that nobody else in the world carries. You do not need perfection to be deeply valuable.',
  },
  {
    id: 'hs-8',
    vibe: 'worth',
    title: 'Quiet Dignity',
    message: 'Your worth is not measured by how much you crossed off a list today — speak to yourself with the tenderness you give a dear friend.',
  },
  {
    id: 'hs-9',
    vibe: 'worth',
    title: 'Growing at Your Own Pace',
    message: 'A flower never competes with the flower next to it; it simply opens when its season arrives.',
  },
  {
    id: 'hs-10',
    vibe: 'courage',
    title: 'One Calm Step Forward',
    message: 'You do not need the entire staircase lit up — take the next honest, steady step and strength will meet you there.',
  },
  {
    id: 'hs-11',
    vibe: 'courage',
    title: 'Clear & Steady Mind',
    message: 'Choose one thing that truly matters right now, let the noise wait outside, and give it ten peaceful minutes.',
  },
  {
    id: 'hs-12',
    vibe: 'joy',
    title: 'Notice One Sweet Detail',
    message: 'Simchah begins when we pause to thank Hashem for one ordinary gift: warm light, good health, a smile, or a quiet cup of tea.',
  },
  {
    id: 'hs-13',
    vibe: 'joy',
    title: 'Light Attracts Light',
    message: 'A grateful heart turns an ordinary Tuesday into a day worth remembering.',
  },
  {
    id: 'hs-14',
    vibe: 'emunah',
    title: 'Always Accompanied',
    message: 'You are never walking blindly through this week — Hashem goes right beside you, smoothing hidden stones before you arrive.',
  },
  {
    id: 'hs-15',
    vibe: 'mazal',
    title: 'Sweet Siyatta D’Shmaya',
    message: 'A quiet door of good mazal can open in a single afternoon and rearrange everything with grace.',
  },
  {
    id: 'hs-16',
    vibe: 'worth',
    title: 'Enough Right Now',
    message: 'Even on low-energy days, your kindness, warmth, and presence matter more than any checklist could ever measure.',
  },
  {
    id: 'hs-17',
    vibe: 'courage',
    title: 'Gentle Persistence',
    message: 'Small steady wins build quiet confidence. Start softly for five minutes — momentum will carry the rest.',
  },
  {
    id: 'hs-18',
    vibe: 'joy',
    title: 'Simple Goodness',
    message: 'Notice what already went right today — one kind word, one calm breath, one moment that made you smile.',
  },
];

interface BlessingCardItem {
  id: string;
  blessing: string;
  gentleAction: string;
}

const DAILY_BLESSING_CARDS: BlessingCardItem[] = [
  {
    id: 'bc-1',
    blessing: 'May Hashem fill your day with settled peace, sweet clarity, and quiet joy in every small moment.',
    gentleAction: 'Take three unhurried breaths before your next task.',
  },
  {
    id: 'bc-2',
    blessing: 'May your efforts today be crowned with siyatta d’shmaya, good mazal, and unexpected ease.',
    gentleAction: 'Pick one simple win you can finish cleanly in 15 minutes.',
  },
  {
    id: 'bc-3',
    blessing: 'May you feel deeply held, gently guided, and reminded of how worthy and loved you are.',
    gentleAction: 'Send a warm message or smile to someone you appreciate.',
  },
  {
    id: 'bc-4',
    blessing: 'May good news, kind words, and calm confidence meet you right where you are standing today.',
    gentleAction: 'Drink a fresh glass of water and step into natural light for a minute.',
  },
  {
    id: 'bc-5',
    blessing: 'May every door meant for your highest good open softly, and every worry melt into trust.',
    gentleAction: 'Write down one small thing you are grateful for right now.',
  },
  {
    id: 'bc-6',
    blessing: 'May your mind feel light, your heart stay hopeful, and your home overflow with berachah.',
    gentleAction: 'Allow yourself five guilt-free minutes to pause and reset.',
  },
];

export const IdeasJournal: React.FC<IdeasJournalProps> = () => {
  // Fortune Cookie state
  const [cookieState, setCookieState] = useState<'closed' | 'cracking' | 'opened'>('closed');
  const [currentCookieIndex, setCurrentCookieIndex] = useState(() =>
    Math.floor(Math.random() * FORTUNE_COOKIES.length)
  );
  const [cookiesCrackedCount, setCookiesCrackedCount] = useState(0);

  // Wisdom Cube state (Rolling historical quote)
  const [cubeState, setCubeState] = useState<'ready' | 'rolling' | 'revealed'>('ready');
  const [wisdomIndex, setWisdomIndex] = useState(() =>
    Math.floor(Math.random() * HISTORICAL_QUOTES.length)
  );
  const [rollCount, setRollCount] = useState(0);

  // Persistent filled-heart likes directly on cookies & wisdom quotes
  const [likedBoostIds, setLikedBoostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LIKED_BOOST_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LIKED_BOOST_STORAGE_KEY, JSON.stringify(likedBoostIds));
    } catch {}
  }, [likedBoostIds]);

  // Toast / feedback states
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Station 3: Heart & Emunah Spark state (click-to-draw, pure random across all sparks)
  const [sparkState, setSparkState] = useState<'ready' | 'drawing' | 'revealed'>('ready');
  const [activeSparkId, setActiveSparkId] = useState<string>(() => HEART_MOOD_SPARKS[0].id);
  const [sparksDrawnCount, setSparksDrawnCount] = useState(0);

  // Station 4: Today's Blessing Card state
  const [blessingState, setBlessingState] = useState<'sealed' | 'revealed'>('sealed');
  const [blessingIndex, setBlessingIndex] = useState(() =>
    Math.floor(Math.random() * DAILY_BLESSING_CARDS.length)
  );

  const activeCookie = FORTUNE_COOKIES[currentCookieIndex];
  const activeWisdom = HISTORICAL_QUOTES[wisdomIndex];
  const activeVibeSpark =
    HEART_MOOD_SPARKS.find((s) => s.id === activeSparkId) || HEART_MOOD_SPARKS[0];
  const activeSparkVibeMeta = HEART_VIBES.find((v) => v.id === activeVibeSpark.vibe);
  const activeBlessing = DAILY_BLESSING_CARDS[blessingIndex];

  const isCookieLiked = likedBoostIds.includes(activeCookie.id);
  const isWisdomLiked = likedBoostIds.includes(activeWisdom.id);
  const isVibeLiked = likedBoostIds.includes(activeVibeSpark.id);
  const isBlessingLiked = likedBoostIds.includes(activeBlessing.id);

  // Play audio chime for cookie cracking / cube rolling
  const playChime = (freq1 = 587.33, freq2 = 880) => {
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq1, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq2, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {}
  };

  // Crack Fortune Cookie
  const handleCrackCookie = () => {
    if (cookieState === 'cracking') return;
    setCookieState('cracking');
    playChime(523.25, 783.99);

    setTimeout(() => {
      setCookieState('opened');
      setCookiesCrackedCount((prev) => prev + 1);
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.55 },
        colors: ['#f59e0b', '#fbbf24', '#f43f5e', '#ec4899', '#fbcfe8'],
      });
    }, 420);
  };

  const handleCrackAnotherCookie = () => {
    let next = Math.floor(Math.random() * FORTUNE_COOKIES.length);
    if (next === currentCookieIndex && FORTUNE_COOKIES.length > 1) {
      next = (next + 1) % FORTUNE_COOKIES.length;
    }
    setCurrentCookieIndex(next);
    setCookieState('closed');
  };

  // Roll Wisdom Cube
  const handleRollWisdomCube = () => {
    if (cubeState === 'rolling') return;
    setCubeState('rolling');
    playChime(440, 659.25);

    setTimeout(() => {
      let next = Math.floor(Math.random() * HISTORICAL_QUOTES.length);
      if (next === wisdomIndex && HISTORICAL_QUOTES.length > 1) {
        next = (next + 1) % HISTORICAL_QUOTES.length;
      }
      setWisdomIndex(next);
      setCubeState('revealed');
      setRollCount((prev) => prev + 1);
      confetti({
        particleCount: 35,
        spread: 55,
        origin: { y: 0.55 },
        colors: ['#a855f7', '#8b5cf6', '#ec4899', '#fbcfe8'],
      });
    }, 440);
  };

  const handleRollAnotherCube = () => {
    let next = Math.floor(Math.random() * HISTORICAL_QUOTES.length);
    if (next === wisdomIndex && HISTORICAL_QUOTES.length > 1) {
      next = (next + 1) % HISTORICAL_QUOTES.length;
    }
    setWisdomIndex(next);
    setCubeState('ready');
  };

  // Toggle filled heart directly on any revealed card
  const handleToggleLike = (itemId: string) => {
    setLikedBoostIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Draw random Heart & Emunah Spark across all topics
  const handleDrawHeartSpark = () => {
    if (sparkState === 'drawing') return;
    setSparkState('drawing');
    playChime(554.37, 830.61);

    setTimeout(() => {
      const candidates =
        HEART_MOOD_SPARKS.length > 1
          ? HEART_MOOD_SPARKS.filter((s) => s.id !== activeSparkId)
          : HEART_MOOD_SPARKS;
      const picked = candidates[Math.floor(Math.random() * candidates.length)] || HEART_MOOD_SPARKS[0];
      setActiveSparkId(picked.id);
      setSparkState('revealed');
      setSparksDrawnCount((prev) => prev + 1);
      confetti({
        particleCount: 30,
        spread: 55,
        origin: { y: 0.72 },
        colors: ['#ec4899', '#f472b6', '#fb7185', '#fbcfe8'],
      });
    }, 380);
  };

  const handleResetHeartSpark = () => {
    setSparkState('ready');
  };

  const handleRevealBlessing = () => {
    playChime(587.33, 987.77);
    setBlessingState('revealed');
    confetti({
      particleCount: 28,
      spread: 50,
      origin: { y: 0.75 },
      colors: ['#f472b6', '#fb7185', '#fbbf24', '#fbcfe8'],
    });
  };

  // Return to sealed envelope state (💌) ready for a fresh random blessing
  const handleDrawAnotherBlessing = () => {
    let next = Math.floor(Math.random() * DAILY_BLESSING_CARDS.length);
    if (next === blessingIndex && DAILY_BLESSING_CARDS.length > 1) {
      next = (next + 1) % DAILY_BLESSING_CARDS.length;
    }
    setBlessingIndex(next);
    setBlessingState('sealed');
  };

  return (
    <div className="relative max-w-4xl mx-auto rounded-3xl bg-[#fffbfc] p-3 sm:p-7 shadow-xs border border-pink-200/80 animate-in fade-in-50 duration-300">
      {/* Decorative Ribbon Bows (Matches Daily Planner, Daily Gems & Personal Tracker) */}
      <div className="absolute -top-3.5 left-6 text-2xl select-none">🎀</div>
      <div className="absolute -top-3.5 right-6 text-2xl select-none">🎀</div>

      {/* ========================================================
          PAGE HEADER (Matches Daily Planner, Daily Gems & Personal Tracker)
         ======================================================== */}
      <div className="text-center pb-4 mb-5 border-b border-pink-200/80">
        <p className="text-xs text-pink-500 font-script tracking-widest uppercase mb-0.5">
          ✦ THE WISDOM &amp; EMUNAH STUDIO ✦
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-pink-950 tracking-tight my-1">
          DAILY BOOST <span className="font-script text-pink-500 italic font-normal text-4xl sm:text-5xl">&amp; Fortune Cookies</span>
        </h1>
        <p className="text-xs text-pink-700/80 max-w-lg mx-auto leading-relaxed">
          Crack your fortune cookie, roll timeless wisdom, and draw a gentle spark of Emunah &amp; blessing ♡
        </p>
      </div>

      {/* ========================================================
          TOP ROW:
          1. FORTUNE COOKIE 🥠
          2. WISDOM CUBE 🎲
          (Uniform min-height prevents layout jumping on click)
         ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-3.5">
        
        {/* STATION 1: FORTUNE COOKIE 🥠 */}
        <div className="p-4 rounded-2xl bg-white border border-pink-200/90 shadow-2xs flex flex-col text-center min-h-[295px]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-pink-100 shrink-0">
            <h3 className="text-xs font-bold text-pink-950 uppercase tracking-wider flex items-center gap-1.5">
              <span>🥠</span>
              <span>Fortune Cookie</span>
            </h3>
            <span className="text-[10.5px] font-medium text-pink-600 tabular-nums">
              Cracked: {cookiesCrackedCount}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center py-2">
            {cookieState === 'closed' && (
              <div 
                onClick={handleCrackCookie}
                className="group cursor-pointer inline-flex flex-col items-center transition transform hover:scale-105 active:scale-95"
                title="Click to crack open the fortune cookie!"
              >
                <div className="text-6xl select-none filter drop-shadow-sm group-hover:rotate-6 transition-all duration-300">
                  🥠
                </div>
                <p className="text-xs font-bold text-pink-950 mt-3">
                  Crack your fortune cookie
                </p>
                <p className="text-[11px] text-pink-700/75 mt-0.5">
                  Click to reveal today&apos;s auspicious fortune
                </p>
              </div>
            )}

            {cookieState === 'cracking' && (
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="relative w-20 h-16 flex items-center justify-center select-none">
                  <div className="animate-slip-peek px-2.5 py-1 rounded bg-[#fffef7] border border-pink-200 shadow-xs text-[9px] text-pink-600 font-semibold z-0">
                    ✦ ✦
                  </div>
                  <span
                    className="absolute inset-0 flex items-center justify-center text-6xl animate-cookie-left z-10"
                    style={{ clipPath: 'inset(0 50% 0 0)' }}
                  >
                    🥠
                  </span>
                  <span
                    className="absolute inset-0 flex items-center justify-center text-6xl animate-cookie-right z-10"
                    style={{ clipPath: 'inset(0 0 0 50%)' }}
                  >
                    🥠
                  </span>
                </div>
                <p className="text-xs font-semibold text-pink-900">Cracking your cookie...</p>
              </div>
            )}

            {cookieState === 'opened' && (
              <div className="w-full space-y-3 animate-in zoom-in-95 duration-300">
                <div className={`p-3.5 bg-[#fffafc] border rounded-xl shadow-2xs text-left transition-colors ${isCookieLiked ? 'border-pink-300 bg-pink-50/40' : 'border-pink-200/80'}`}>
                  <div className="flex items-center justify-between text-[10px] text-pink-500 font-medium mb-1">
                    <span>Today&apos;s Fortune</span>
                    {isCookieLiked && (
                      <span className="text-pink-500 text-xs leading-none select-none" title="Marked with filled heart">♥</span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-pink-950 leading-relaxed">
                    {activeCookie.fortune}
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-pink-100 flex items-center justify-between text-[10.5px] text-pink-800">
                    <span className="font-medium">Lucky Numbers:</span>
                    <div className="flex items-center gap-1 font-semibold tabular-nums">
                      {activeCookie.luckyNumbers.map((num) => (
                        <span key={num} className="w-5 h-5 rounded-full bg-pink-50 flex items-center justify-center text-[10px] border border-pink-200 text-pink-900">
                          {num}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={handleCrackAnotherCookie}
                    className="px-3.5 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-semibold text-xs shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Crack Another 🥠</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(activeCookie.id)}
                      className={`p-1.5 px-2.5 rounded-xl border text-xs shadow-2xs transition cursor-pointer flex items-center gap-1 ${
                        isCookieLiked
                          ? 'bg-pink-50 border-pink-300 text-pink-600 font-semibold'
                          : 'bg-white hover:bg-pink-50 border-pink-200 text-pink-500'
                      }`}
                      title={isCookieLiked ? 'Remove heart' : 'Mark with filled heart'}
                      aria-label={isCookieLiked ? 'Remove heart' : 'Mark with filled heart'}
                    >
                      <Heart className={`w-3.5 h-3.5 text-pink-500 transition-transform ${isCookieLiked ? 'fill-pink-500 scale-110' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(activeCookie.fortune, activeCookie.id)}
                      className="p-1.5 px-2 rounded-xl bg-white hover:bg-pink-50 text-pink-800 border border-pink-200 text-xs shadow-2xs transition cursor-pointer flex items-center gap-1"
                      title="Copy fortune"
                    >
                      {copiedId === activeCookie.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* STATION 2: THE WISDOM CUBE 🎲 */}
        <div className="p-4 rounded-2xl bg-white border border-pink-200/90 shadow-2xs flex flex-col text-center min-h-[295px]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-pink-100 shrink-0">
            <h3 className="text-xs font-bold text-pink-950 uppercase tracking-wider flex items-center gap-1.5">
              <span>🎲</span>
              <span>Wisdom Cube</span>
            </h3>
            <span className="text-[10.5px] font-medium text-pink-600 tabular-nums">
              {rollCount > 0 ? `Rolled: ${rollCount}` : 'Ready to roll'}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center py-2">
            {cubeState === 'ready' && (
              <div 
                onClick={handleRollWisdomCube}
                className="group cursor-pointer inline-flex flex-col items-center transition transform hover:scale-105 active:scale-95"
                title="Click to roll the Wisdom Cube!"
              >
                <div className="text-6xl select-none filter drop-shadow-sm group-hover:rotate-12 transition-all duration-300">
                  🎲
                </div>
                <p className="text-xs font-bold text-pink-950 mt-3">
                  Roll the Wisdom Cube
                </p>
                <p className="text-[11px] text-pink-700/75 mt-0.5">
                  Click for timeless wisdom from sages &amp; thinkers
                </p>
              </div>
            )}

            {cubeState === 'rolling' && (
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="text-6xl select-none animate-dice-tumble">
                  🎲
                </div>
                <p className="text-xs font-semibold text-pink-900">Rolling timeless wisdom...</p>
              </div>
            )}

            {cubeState === 'revealed' && (
              <div className="w-full space-y-3 animate-in zoom-in-95 duration-300 text-left">
                <div className={`p-3.5 bg-[#fffafc] rounded-xl border shadow-2xs transition-colors ${isWisdomLiked ? 'border-pink-300 bg-pink-50/40' : 'border-pink-200/80'}`}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-pink-50 text-pink-900 flex items-center justify-center text-sm border border-pink-200 shrink-0">
                        {activeWisdom.avatar}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-pink-950 leading-tight truncate">
                          {activeWisdom.author}
                        </h4>
                        <p className="text-[10px] text-pink-700/75 truncate">
                          {activeWisdom.titleOrEra}
                        </p>
                      </div>
                    </div>
                    {isWisdomLiked && (
                      <span className="text-pink-500 text-xs leading-none select-none shrink-0" title="Marked with filled heart">♥</span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm font-medium text-pink-950 leading-relaxed">
                    {activeWisdom.quote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={handleRollAnotherCube}
                    className="px-3.5 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-semibold text-xs shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                    title="Click to roll again"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Roll Again 🎲</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(activeWisdom.id)}
                      className={`p-1.5 px-2.5 rounded-xl border text-xs shadow-2xs transition cursor-pointer flex items-center gap-1 ${
                        isWisdomLiked
                          ? 'bg-pink-50 border-pink-300 text-pink-600 font-semibold'
                          : 'bg-white hover:bg-pink-50 border-pink-200 text-pink-500'
                      }`}
                      title={isWisdomLiked ? 'Remove heart' : 'Mark with filled heart'}
                      aria-label={isWisdomLiked ? 'Remove heart' : 'Mark with filled heart'}
                    >
                      <Heart className={`w-3.5 h-3.5 text-pink-500 transition-transform ${isWisdomLiked ? 'fill-pink-500 scale-110' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(`${activeWisdom.quote} — ${activeWisdom.author}`, activeWisdom.id)}
                      className="p-1.5 px-2 rounded-xl bg-white hover:bg-pink-50 text-pink-800 border border-pink-200 text-xs shadow-2xs transition cursor-pointer flex items-center gap-1"
                      title="Copy quote"
                    >
                      {copiedId === activeWisdom.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ========================================================
          SECOND ROW:
          3. HEART & EMUNAH SPARK 💖 (Random mix, no topic selector)
          4. DAILY BLESSING CARD 💌 (Returns to envelope on New Blessing)
         ======================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">

        {/* STATION 3: HEART & EMUNAH SPARK 🕊️ */}
        <div className="p-4 rounded-2xl bg-white border border-pink-200/90 shadow-2xs flex flex-col text-center min-h-[295px]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-pink-100 shrink-0">
            <h3 className="text-xs font-bold text-pink-950 uppercase tracking-wider flex items-center gap-1.5">
              <span>🕊️</span>
              <span>Heart &amp; Emunah Spark</span>
            </h3>
            <span className="text-[10.5px] font-medium text-pink-600 tabular-nums">
              {sparksDrawnCount > 0 ? `Drawn: ${sparksDrawnCount}` : 'Random spark'}
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center py-2">
            {sparkState === 'ready' && (
              <div
                onClick={handleDrawHeartSpark}
                className="group cursor-pointer inline-flex flex-col items-center transition transform hover:scale-105 active:scale-95"
                title="Click to draw a random Heart & Emunah spark!"
              >
                <div className="text-6xl select-none filter drop-shadow-sm group-hover:scale-110 transition-all duration-300">
                  💖
                </div>
                <p className="text-xs font-bold text-pink-950 mt-3">
                  Draw a Heart Spark
                </p>
                <p className="text-[11px] text-pink-700/75 mt-0.5">
                  Click for a random spark of Emunah, Mazal &amp; joy
                </p>
              </div>
            )}

            {sparkState === 'drawing' && (
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="text-6xl select-none animate-heart-flutter">
                  💖
                </div>
                <p className="text-xs font-semibold text-pink-900">Drawing a spark for your heart...</p>
              </div>
            )}

            {sparkState === 'revealed' && (
              <div className="w-full space-y-3 animate-in zoom-in-95 duration-300 text-left">
                <div className={`p-3.5 rounded-xl border bg-[#fffafc] shadow-2xs transition-colors ${isVibeLiked ? 'border-pink-300 bg-pink-50/40' : 'border-pink-200/80'}`}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-semibold text-pink-700 bg-pink-50 px-2 py-0.5 rounded-full border border-pink-200/80 inline-flex items-center gap-1">
                      <span>{activeSparkVibeMeta?.emoji}</span>
                      <span>{activeSparkVibeMeta?.label}</span>
                    </span>
                    {isVibeLiked && (
                      <span className="text-pink-500 text-xs leading-none select-none" title="Marked with filled heart">♥</span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-pink-950 mb-1">
                    {activeVibeSpark.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-pink-950/90 leading-relaxed">
                    {activeVibeSpark.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetHeartSpark}
                    className="px-3.5 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-semibold text-xs shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>New Spark 💖</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(activeVibeSpark.id)}
                      className={`p-1.5 px-2.5 rounded-xl border text-xs shadow-2xs transition cursor-pointer flex items-center gap-1 ${
                        isVibeLiked
                          ? 'bg-pink-50 border-pink-300 text-pink-600 font-semibold'
                          : 'bg-white hover:bg-pink-50 border-pink-200 text-pink-500'
                      }`}
                      title={isVibeLiked ? 'Remove heart' : 'Mark with filled heart'}
                    >
                      <Heart className={`w-3.5 h-3.5 text-pink-500 transition-transform ${isVibeLiked ? 'fill-pink-500 scale-110' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(activeVibeSpark.message, activeVibeSpark.id)}
                      className="p-1.5 px-2 rounded-xl bg-white hover:bg-pink-50 text-pink-800 border border-pink-200 text-xs shadow-2xs transition cursor-pointer flex items-center gap-1"
                      title="Copy spark"
                    >
                      {copiedId === activeVibeSpark.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* STATION 4: DAILY BLESSING CARD 💌 */}
        <div className="p-4 rounded-2xl bg-white border border-pink-200/90 shadow-2xs flex flex-col text-center min-h-[295px]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-pink-100 shrink-0">
            <h3 className="text-xs font-bold text-pink-950 uppercase tracking-wider flex items-center gap-1.5">
              <span>✨</span>
              <span>Daily Blessing Card</span>
            </h3>
            <span className="text-[10.5px] font-medium text-pink-600">
              Berachah &amp; intention
            </span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center py-2">
            {blessingState === 'sealed' ? (
              <div
                onClick={handleRevealBlessing}
                className="group cursor-pointer inline-flex flex-col items-center transition transform hover:scale-105 active:scale-95"
                title="Click to open today's blessing card"
              >
                <div className="text-6xl select-none filter drop-shadow-sm group-hover:-rotate-6 transition-all duration-300">
                  💌
                </div>
                <p className="text-xs font-bold text-pink-950 mt-3">
                  Open Today&apos;s Blessing
                </p>
                <p className="text-[11px] text-pink-700/75 mt-0.5">
                  A gentle berachah &amp; one calm intention for your day
                </p>
              </div>
            ) : (
              <div className="w-full space-y-3 animate-in zoom-in-95 duration-300 text-left">
                <div className={`p-3.5 rounded-xl border bg-[#fffafc] shadow-2xs transition-colors ${isBlessingLiked ? 'border-pink-300 bg-pink-50/40' : 'border-pink-200/80'}`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-600">
                      Today&apos;s Berachah
                    </span>
                    {isBlessingLiked && (
                      <span className="text-pink-500 text-xs leading-none select-none" title="Marked with filled heart">♥</span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-pink-950 leading-relaxed">
                    {activeBlessing.blessing}
                  </p>
                  <div className="mt-2 pt-2 border-t border-pink-100 text-[11px] text-pink-800 flex items-start gap-1.5">
                    <span className="shrink-0">🌸</span>
                    <span>
                      <strong className="font-semibold">Gentle step:</strong> {activeBlessing.gentleAction}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={handleDrawAnotherBlessing}
                    className="px-3.5 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-semibold text-xs shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>New Blessing ✨</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(activeBlessing.id)}
                      className={`p-1.5 px-2.5 rounded-xl border text-xs shadow-2xs transition cursor-pointer flex items-center gap-1 ${
                        isBlessingLiked
                          ? 'bg-pink-50 border-pink-300 text-pink-600 font-semibold'
                          : 'bg-white hover:bg-pink-50 border-pink-200 text-pink-500'
                      }`}
                      title={isBlessingLiked ? 'Remove heart' : 'Mark with filled heart'}
                    >
                      <Heart className={`w-3.5 h-3.5 text-pink-500 transition-transform ${isBlessingLiked ? 'fill-pink-500 scale-110' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(`${activeBlessing.blessing} (${activeBlessing.gentleAction})`, activeBlessing.id)}
                      className="p-1.5 px-2 rounded-xl bg-white hover:bg-pink-50 text-pink-800 border border-pink-200 text-xs shadow-2xs transition cursor-pointer flex items-center gap-1"
                      title="Copy blessing"
                    >
                      {copiedId === activeBlessing.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bottom Quote Ribbon (Matches Daily Planner & Personal Tracker) */}
      <div className="text-center mt-5 pt-3 border-t border-pink-100 text-xs font-script text-pink-600 tracking-wide">
        ♥ Trust the journey — every step is guided with goodness. ♥
      </div>
    </div>
  );
};
