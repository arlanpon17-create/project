import type { Quest, Language } from './questTypes';

type Vocabulary = {
  language: Exclude<Language, 'All'>;
  world: string;
  words: [english: string, translation: string][];
};

const vocabularies: Vocabulary[] = [
  { language: 'Croatian', world: 'Adriatic Trail', words: [['hello', 'bok'], ['thank you', 'hvala'], ['water', 'voda'], ['friend', 'prijatelj'], ['book', 'knjiga'], ['house', 'kuća']] },
  { language: 'Hungarian', world: 'Danube Trail', words: [['hello', 'szia'], ['thank you', 'köszönöm'], ['water', 'víz'], ['friend', 'barát'], ['book', 'könyv'], ['house', 'ház']] },
  { language: 'Icelandic', world: 'Iceland Trail', words: [['hello', 'halló'], ['thank you', 'takk'], ['water', 'vatn'], ['friend', 'vinur'], ['book', 'bók'], ['house', 'hús']] },
  { language: 'Irish', world: 'Emerald Trail', words: [['hello', 'dia dhuit'], ['thank you', 'go raibh maith agat'], ['water', 'uisce'], ['friend', 'cara'], ['book', 'leabhar'], ['house', 'teach']] },
  { language: 'Catalan', world: 'Catalan Trail', words: [['hello', 'hola'], ['thank you', 'gràcies'], ['water', 'aigua'], ['friend', 'amic'], ['book', 'llibre'], ['house', 'casa']] },
  { language: 'Serbian', world: 'Danube Trail', words: [['hello', 'zdravo'], ['thank you', 'hvala'], ['water', 'voda'], ['friend', 'prijatelj'], ['book', 'knjiga'], ['house', 'kuća']] },
  { language: 'Esperanto', world: 'Green Star Trail', words: [['hello', 'saluton'], ['thank you', 'dankon'], ['water', 'akvo'], ['friend', 'amiko'], ['book', 'libro'], ['house', 'domo']] },
  { language: 'Latin', world: 'Roman Trail', words: [['hello', 'salve'], ['thank you', 'gratias'], ['water', 'aqua'], ['friend', 'amicus'], ['book', 'liber'], ['house', 'domus']] },
];

export const beginnerLanguageQuests: Quest[] = vocabularies.flatMap(({ language, world, words }) =>
  words.map(([english, translation], index) => ({
    language,
    world,
    prompt: `Translate “${english}” into ${language}.`,
    answer: translation,
    options: [translation, ...words.filter((_, wordIndex) => wordIndex !== index).slice(0, 3).map(([, word]) => word)],
    hint: `A useful ${language} word for beginners.`,
  })),
);
