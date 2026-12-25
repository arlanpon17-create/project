import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lightbulb, Sparkles } from 'lucide-react';
import type { ChessMiniLesson } from '../lib/chessLessonData';

type Props = { lesson: ChessMiniLesson; index: number; total: number; isComplete: boolean; nextTitle?: string; onBack: () => void; onComplete: () => void; onNext: () => void };

export default function ChessLessonCard({ lesson, index, total, isComplete, nextTitle, onBack, onComplete, onNext }: Props) {
  const [answer, setAnswer] = useState('');
  const [solved, setSolved] = useState(isComplete);

  function chooseAnswer(choice: string) {
    if (solved) return;
    setAnswer(choice);
    if (choice === lesson.answer) {
      setSolved(true);
      onComplete();
    }
  }

  return <section className="chess-lesson-card" aria-live="polite">
    <button className="secondary chess-lesson-back" type="button" onClick={onBack}><ArrowLeft size={17} /> Lesson path</button>
    <div className="chess-lesson-progress"><span style={{ width: `${(index / total) * 100}%` }} /></div>
    <p className="eyebrow">Lesson {index} of {total} · Unit {lesson.unit}</p>
    <h3>{lesson.title}</h3>
    <div className="chess-lesson-teach"><Sparkles aria-hidden="true" size={20} /><p>{lesson.teach}</p></div>
    <h4>{lesson.question}</h4>
    <div className="chess-lesson-choices">
      {lesson.choices.map((choice) => {
        const isAnswer = choice === lesson.answer;
        const className = ['chess-lesson-choice', solved && isAnswer ? 'chess-lesson-choice--correct' : '', answer === choice && !isAnswer ? 'chess-lesson-choice--wrong' : ''].filter(Boolean).join(' ');
        return <button className={className} type="button" key={choice} onClick={() => chooseAnswer(choice)} disabled={solved}>{choice}</button>;
      })}
    </div>
    {!solved && answer && <p className="chess-lesson-hint"><Lightbulb size={17} aria-hidden="true" /> {lesson.hint}</p>}
    {solved && <div className="chess-lesson-success"><Check aria-hidden="true" size={20} /><div><strong>Lesson complete!</strong><p>{lesson.takeaway}</p></div></div>}
    {solved && <button type="button" className="chess-lesson-next" onClick={onNext}><span>{nextTitle ? `Next: ${nextTitle}` : 'Back to lessons'}</span><ArrowRight size={18} /></button>}
  </section>;
}
