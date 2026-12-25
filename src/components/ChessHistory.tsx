import { useEffect, useState } from 'react';
import { loadChessRecords, type ChessRecord } from '../lib/chessRecords';
import ChessRecordAnalysis from './ChessRecordAnalysis';

export default function ChessHistory() {
  const [records, setRecords] = useState<ChessRecord[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void loadChessRecords().then(setRecords).catch(() => setError('Could not load chess history. Check your connection and database setup.'));
  }, []);

  return (
    <section className="chess-history" aria-label="Chess game history">
      <h3>Game history & analysis</h3>
      <p>Open a game to review its moves, captures, checks, and pawn promotions.</p>
      {error && <p role="alert">{error}</p>}
      {!error && records.length === 0 && <p>Finish a game to see its analysis here.</p>}
      <div className="chess-history-list">
        {records.map((record) => <ChessRecordAnalysis key={record.id} record={record} />)}
      </div>
    </section>
  );
}
