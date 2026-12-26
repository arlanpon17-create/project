import { useState } from 'react';
import { Sparkles } from 'lucide-react';

const mysteries = [
  { word: 'komorebi', language: 'Japanese', answer: 'Sunlight filtering through leaves', choices: ['A warm cup of tea', 'Sunlight filtering through leaves', 'A quiet winter morning'], fact: 'It is written with characters meaning “tree,” “leak through,” and “sunlight.”' },
  { word: 'saudade', language: 'Portuguese', answer: 'A tender longing for someone or something absent', choices: ['A lively street party', 'A tender longing for someone or something absent', 'The first rain after summer'], fact: 'There is no single English word that carries all of its nostalgic feeling.' },
  { word: 'hygge', language: 'Danish', answer: 'A cozy feeling of comfort and togetherness', choices: ['A cozy feeling of comfort and togetherness', 'A quick afternoon nap', 'A long walk by the sea'], fact: 'People often connect it with warm light, good company, and simple comforts.' },
  { word: 'gezellig', language: 'Dutch', answer: 'A cozy, pleasant time with people', choices: ['A cozy, pleasant time with people', 'A clever shortcut', 'A sudden summer storm'], fact: 'It can describe a room, a gathering, or the feeling of being together.' },
  { word: 'sobremesa', language: 'Spanish', answer: 'Time spent chatting at the table after a meal', choices: ['A sweet dessert', 'Time spent chatting at the table after a meal', 'Breakfast before sunrise'], fact: 'The word is built from “sobre” and “mesa,” literally “over the table.”' },
];

export default function LanguageMystery() {
  const day = Math.floor(Date.now() / 86400000);
  const mystery = mysteries[day % mysteries.length];
  const [guess, setGuess] = useState('');
  const correct = guess === mystery.answer;

  return <section className="language-mystery" aria-labelledby="language-mystery-title">
    <p className="eyebrow"><Sparkles size={15} /> Daily language mystery</p>
    <h3 id="language-mystery-title">What does “{mystery.word}” mean?</h3>
    <p className="language-mystery-language">A word from {mystery.language}</p>
    <div className="language-mystery-choices">
      {mystery.choices.map((choice) => <button key={choice} type="button" className={guess === choice ? 'language-mystery-choice language-mystery-choice--selected' : 'language-mystery-choice'} onClick={() => setGuess(choice)}>{choice}</button>)}
    </div>
    {guess && <p className={correct ? 'language-mystery-result language-mystery-result--correct' : 'language-mystery-result'} role="status">
      {correct ? 'Nice guess!' : `The answer is “${mystery.answer}.”`} {mystery.fact}
    </p>}
  </section>;
}
