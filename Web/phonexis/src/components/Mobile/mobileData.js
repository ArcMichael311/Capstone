// Shared data for the student mobile screens.

export const mobileModules = [
  {
    key: 'alphabet',
    icon: '🔤',
    title: 'Alphabet Recognition',
    world: 'Letter Land',
    description: 'Meet every letter with fun pictures and sounds',
    color: '#3b82f6',
    dark: '#1d4ed8',
    soft: '#dbeafe',
    sections: [
      { key: 'easy', label: 'Easy', icon: '🟢' },
      { key: 'medium', label: 'Medium', icon: '🟡' },
      { key: 'hard', label: 'Hard', icon: '🔴' },
      { key: 'frywords', label: 'Fry Words', icon: '📖' },
      { key: 'alphaquest', label: 'AlphaQuest', icon: '⚔️', isGame: true },
    ],
  },
  {
    key: 'vowels',
    icon: '🗣️',
    title: 'Vowels',
    world: 'Vowel Valley',
    description: 'Sing and say the vowel sounds',
    color: '#8b5cf6',
    dark: '#6d28d9',
    soft: '#ede9fe',
    sections: [
      { key: 'learning', label: 'Videos', icon: '🎬' },
      { key: 'lesson', label: 'Basics of Vowels', icon: '📘' },
      { key: 'vowelrush', label: 'VowelRush', icon: '🚀', isGame: true },
    ],
  },
  {
    key: 'consonants',
    icon: '🧩',
    title: 'Consonants',
    world: 'Consonant Canyon',
    description: 'Explore consonant sounds one by one',
    color: '#10b981',
    dark: '#047857',
    soft: '#d1fae5',
    sections: [
      { key: 'learning', label: 'Videos', icon: '🎬' },
      { key: 'explore', label: 'Explore Consonants', icon: '🔍' },
      { key: 'wordblast', label: 'WordBlast', icon: '💥', isGame: true },
    ],
  },
  {
    key: 'cvc',
    icon: '🏗️',
    title: 'CVC Words',
    world: 'Word Kingdom',
    description: 'Build little words like c-a-t',
    color: '#f97316',
    dark: '#c2410c',
    soft: '#ffedd5',
    sections: [
      { key: 'learning', label: 'Videos', icon: '🎬' },
      { key: 'families', label: 'Simpler CVC Words', icon: '👪' },
      { key: 'selection', label: 'Word Selection', icon: '✅' },
      { key: 'building', label: 'Balloon Pop', icon: '🎈', isGame: true },
    ],
  },
];

export const getDisplayName = (user) => [user?.firstname || user?.user_metadata?.firstname, user?.lastname || user?.user_metadata?.lastname]
  .filter(Boolean)
  .join(' ')
  || user?.user_metadata?.name
  || user?.email?.split('@')[0]
  || 'Learner';
