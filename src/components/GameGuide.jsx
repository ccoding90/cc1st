import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { GAMES, GAME_BY_PATH, COFFEE_NOTES } from '../data/gameCatalog';
import { ReadList } from './TestGuide';

export const GameCard = ({ game, as: Title = 'h3' }) => (
  <Link to={game.path} className="game-card">
    {game.img
      ? <img src={game.img} alt="" loading="lazy" width="960" height="537" />
      : <span className="game-card-emoji" aria-hidden="true">{game.emoji}</span>}
    <span className="game-card-body">
      <span className="game-card-tag">{game.tag}</span>
      <Title className="game-card-title">{game.title}</Title>
      <span className="game-card-sum">{game.short}</span>
      <span className="chips">{game.chips.map((c) => <span key={c}>{c}</span>)}</span>
    </span>
  </Link>
);

// 게임 화면 아래 안내: 어떤 게임인지 · 조작 · 요령 · 공략 글 · 다른 게임
export default function GameGuide({ path }) {
  const g = GAME_BY_PATH[path];
  if (!g) return null;
  const others = GAMES.filter((x) => x.path !== path).slice(0, 3);
  return (
    <aside className="page-guide">
      {g.how?.map(([q, a]) => <section key={q}><h2>{q}</h2><p>{a}</p></section>)}
      {g.read.length > 0 && <section><h2>더 알아보기</h2><ReadList paths={g.read} /></section>}
      <section>
        <h2>다른 게임</h2>
        <div className="mini-grid">
          {others.map((o) => (
            <Link key={o.path} to={o.path} className="mini-card">
              <span className="mini-card-emoji" aria-hidden="true">{o.emoji}</span>
              <span><strong>{o.title}</strong><small>{o.tag}</small></span>
            </Link>
          ))}
        </div>
      </section>
    </aside>
  );
}

// 커피내기 개별 게임 화면 아래 안내
export function CoffeeNote({ id }) {
  const { gameId } = useParams();
  const note = COFFEE_NOTES[id || gameId];
  if (!note) return null;
  return (
    <aside className="page-guide">
      <section><h2>이 게임은요</h2><p>{note[0]}</p></section>
      <section><h2>공정한가요</h2><p>{note[1]}</p></section>
      <section><h2>더 알아보기</h2><ReadList paths={['/guide/coffee-bet-fairness']} /></section>
    </aside>
  );
}
