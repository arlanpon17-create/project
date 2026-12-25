import { useEffect, useState } from 'react';
import { Check, Lock, Star } from 'lucide-react';
import ChessLessonCard from './ChessLessonCard';
import ChessPuzzle from './ChessPuzzle';
import { chessLessonUnits, chessMiniLessons } from '../lib/chessLessonData';
import { saveCloudPlayerField } from '../lib/playerCloudState';

const storageKey = 'language-quest-chess-lessons';
const puzzles = [
  { title: 'Find checkmate', prompt: 'White to move. Can you deliver checkmate in one move?', fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', from: 'g6', to: 'g7', explanation: 'Queen to g7 is checkmate: the king is checked and every escape square is covered.' },
  { title: 'Knight fork', prompt: 'White to move. Find a knight move that checks the king and attacks the queen.', fen: '2q1k3/8/8/5N2/8/8/8/4K3 w - - 0 1', from: 'f5', to: 'd6', explanation: 'The knight on d6 checks the king and attacks the queen at the same time. That is a fork!' },
] as const;

function readCompletedLessons() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as string[];
    return saved.filter((id) => chessMiniLessons.some((lesson) => lesson.id === id));
  } catch {
    return [];
  }
}

export default function ChessLessons({ onStartTrainer, userId }: { onStartTrainer: () => void; userId?: string }) {
  const [completed, setCompleted] = useState<string[]>(readCompletedLessons);
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIndex = chessMiniLessons.findIndex((lesson) => lesson.id === activeId);
  const activeLesson = chessMiniLessons[activeIndex];
  const nextLesson = chessMiniLessons[activeIndex + 1];

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(completed));
    if (userId) void saveCloudPlayerField(userId, 'chess_lesson_ids', completed).catch(() => undefined);
  }, [completed, userId]);

  function isUnlocked(index: number) {
    return index === 0 || completed.includes(chessMiniLessons[index - 1].id);
  }

  function markComplete(id: string) {
    setCompleted((current) => current.includes(id) ? current : [...current, id]);
  }

  function openNextLesson() {
    if (nextLesson) setActiveId(nextLesson.id);
    else setActiveId(null);
  }

  return <div className="chess-lessons">
    <div className="chess-course-intro"><p className="eyebrow">Chess course · 4 units</p><h2>Small lessons. Big chess ideas.</h2><p>Learn a little, answer a quick question, and unlock the next step. Your progress stays saved on this device.</p></div>
    {activeLesson ? <ChessLessonCard key={activeLesson.id} lesson={activeLesson} index={activeIndex + 1} total={chessMiniLessons.length} isComplete={completed.includes(activeLesson.id)} nextTitle={nextLesson?.title} onBack={() => setActiveId(null)} onComplete={() => markComplete(activeLesson.id)} onNext={openNextLesson} /> : <>
      <div className="chess-course-progress"><div><strong><Star size={18} aria-hidden="true" /> {completed.length} / {chessMiniLessons.length} lessons</strong><span>{Math.round((completed.length / chessMiniLessons.length) * 100)}% complete</span></div><span className="chess-course-progress-track"><i style={{ width: `${(completed.length / chessMiniLessons.length) * 100}%` }} /></span></div>
      {chessLessonUnits.map((unit) => {
        const unitLessons = chessMiniLessons.map((lesson, index) => ({ lesson, index })).filter(({ lesson }) => lesson.unit === unit.id);
        const unitComplete = unitLessons.filter(({ lesson }) => completed.includes(lesson.id)).length;
        return <section className="chess-unit" key={unit.id}>
          <header><span className="chess-unit-icon" aria-hidden="true">{unit.icon}</span><div><p className="eyebrow">Unit {unit.id} · {unitComplete}/{unitLessons.length}</p><h3>{unit.title}</h3><p>{unit.description}</p></div></header>
          <div className="chess-lesson-path">{unitLessons.map(({ lesson, index }) => {
            const done = completed.includes(lesson.id);
            const unlocked = isUnlocked(index);
            return <button className={['chess-lesson-node', done ? 'chess-lesson-node--complete' : '', activeId === lesson.id ? 'chess-lesson-node--active' : ''].filter(Boolean).join(' ')} type="button" key={lesson.id} disabled={!unlocked} aria-label={`${lesson.title}${done ? ', completed' : unlocked ? ', unlocked' : ', locked'}`} onClick={() => setActiveId(lesson.id)}>
              {done ? <Check size={20} aria-hidden="true" /> : unlocked ? <Star size={20} aria-hidden="true" /> : <Lock size={18} aria-hidden="true" />}<span>{lesson.title}</span>
            </button>;
          })}</div>
        </section>;
      })}
      {completed.length === chessMiniLessons.length && <div className="chess-course-finish"><Star aria-hidden="true" /><strong>Course complete!</strong><span>You’ve covered the board, special moves, tactics, and endgames.</span></div>}
    </>}
    <section className="chess-puzzle-section"><div><p className="eyebrow">Bonus practice</p><h3>Try a board puzzle</h3><p>Use what you learned: spot checkmate and find a knight fork.</p></div><div className="chess-puzzle-list">{puzzles.map((puzzle) => <ChessPuzzle key={puzzle.title} {...puzzle} />)}</div></section>
    <button type="button" onClick={onStartTrainer}>Practice with trainer</button>
  </div>;
}
