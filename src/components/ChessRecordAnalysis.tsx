import { useMemo } from 'react';
import type { ChessRecord } from '../lib/chessRecords';
import { analyzeChessPgn } from '../lib/chessAnalysis';

export default function ChessRecordAnalysis({ record }: { record: ChessRecord }) {
  const analysis = useMemo(() => analyzeChessPgn(record.pgn), [record.pgn]);
  const playedAt = new Date(record.played_at);
  const dateLabel = Number.isNaN(playedAt.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(playedAt);
  return <article className="chess-history-card">
    <strong>{record.result}</strong>
    <small>{dateLabel} · {record.mode} game</small>
    <span>Capture points — White {record.white_points}, Black {record.black_points}</span>
    <details>
      <summary>Review {analysis.moveCount} half-moves</summary>
      {analysis.error ? <p role="status">{analysis.error}</p> : <>
        <div className="chess-analysis-summary"><span>{analysis.captures} captures</span><span>{analysis.checks} checks</span><span>{analysis.promotions} promotions</span></div>
        <ol className="chess-analysis-moves">{analysis.moves.map((move) => <li key={move.number}><span>{move.number}.</span><span>{move.white ?? '…'}</span><span>{move.black ?? '…'}</span>{move.notes.length > 0 && <small>{move.notes.join(' ')}</small>}</li>)}</ol>
      </>}
    </details>
  </article>;
}
