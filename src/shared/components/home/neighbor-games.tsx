import { catalog } from "../../neighbor-games";
import "./neighbor-games.scss";

export function NeighborGames() {
  return (
    <details open className="pp-game-list">
      <summary>Games on Neighbor</summary>
      {catalog.map(game => (
        <a key={game.slug} href={"/games/" + game.slug}>
          <img
            src={"/assets/games/" + game.slug + ".webp"}
            alt=""
            width="32"
            height="32"
          />
          <span>
            {game.name}
            {game.slug === "paw" && <small>Match treats and rescue pets</small>}
          </span>
        </a>
      ))}
      <a href="/games" className="pp-game-more">
        Discover more <span aria-hidden="true">→</span>
      </a>
    </details>
  );
}
