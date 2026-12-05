// Shared gamification rules for the student dashboard, sidebar and profile.

export const ranks = [
  { min: 0, title: 'Letter Rookie', icon: '🌱' },
  { min: 20, title: 'Sound Seeker', icon: '🔎' },
  { min: 40, title: 'Phonics Explorer', icon: '🧭' },
  { min: 60, title: 'Word Builder', icon: '🧱' },
  { min: 80, title: 'Reading Hero', icon: '🦸' },
  { min: 100, title: 'Phonics Champion', icon: '👑' },
];

export const getRank = (progress) => [...ranks].reverse().find((rank) => progress >= rank.min) || ranks[0];

export const getNextRank = (progress) => ranks.find((rank) => rank.min > progress) || null;

export const getLevel = (progress) => Math.min(Math.floor(progress / 20) + 1, 6);

// Progress (0-100) through the current level, for XP bars.
export const getXpInLevel = (progress) => (progress >= 100 ? 100 : ((progress % 20) / 20) * 100);

export const getStars = (progress) => {
  if (progress >= 100) return 3;
  if (progress >= 67) return 2;
  if (progress >= 34) return 1;
  return 0;
};

// Badges a student collects as they progress. Shared by Home, Profile and the mobile Progress screen.
export const getBadges = ({ overall = 0, alphabet = 0, vowels = 0, consonants = 0, cvc = 0 }) => [
  { key: 'start', icon: '🚀', title: 'First Steps', detail: 'Start your adventure', earned: overall > 0 },
  { key: 'alphabet', icon: '🔤', title: 'Alphabet Ace', detail: 'Finish Letter Land', earned: alphabet >= 100 },
  { key: 'vowels', icon: '🎵', title: 'Vowel Voyager', detail: 'Finish Vowel Valley', earned: vowels >= 100 },
  { key: 'half', icon: '⚡', title: 'Halfway Hero', detail: 'Reach 50% overall', earned: overall >= 50 },
  { key: 'consonants', icon: '🧩', title: 'Consonant Crusher', detail: 'Finish Consonant Canyon', earned: consonants >= 100 },
  { key: 'cvc', icon: '🏆', title: 'Word Wizard', detail: 'Finish Word Kingdom', earned: cvc >= 100 },
];
