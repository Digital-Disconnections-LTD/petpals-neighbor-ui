import { Component, createPortal, createRef } from "inferno";
import type { PostView } from "lemmy-js-client";
import "./neighbor-games.scss";

const catalog = [
  { postId: 32, slug: "paw", name: "Paw Crush" },
  { postId: 31, slug: "haven", name: "Haven Hills" },
  { postId: 29, slug: "lost", name: "Lantern Trails" },
  { postId: 28, slug: "mail", name: "RescuePets Mailroom" },
  { postId: 30, slug: "dash", name: "Zoomies" },
];
type Game = (typeof catalog)[number];

export function NeighborGames() {
  return (
    <details open className="pp-game-list">
      <summary>Games on Neighbor</summary>
      {catalog.map(game => (
        <a key={game.slug} href={"/post/" + game.postId}>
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

// A matching title or a member-submitted URL alone never creates a launcher.
export function gameForPost({
  post,
  community,
  hidden,
  creator_blocked,
}: PostView) {
  if (
    !community.local ||
    community.id !== 16 ||
    post.creator_id !== 2 ||
    community.name !== "games" ||
    !post.local ||
    hidden ||
    creator_blocked ||
    post.deleted ||
    post.removed ||
    post.nsfw ||
    community.deleted ||
    community.removed ||
    community.nsfw
  )
    return;
  return catalog.find(game => game.postId === post.id);
}

export class GameLauncher extends Component<
  { game: Game },
  { playing: boolean }
> {
  state = { playing: false };
  render() {
    const { game } = this.props;
    return (
      <div className="pp-game-launcher">
        <a
          href={"/games/" + game.slug}
          aria-label={"Play " + game.name}
          aria-haspopup="dialog"
          onClick={event => {
            if (
              event.defaultPrevented ||
              event.button !== 0 ||
              event.metaKey ||
              event.altKey ||
              event.ctrlKey ||
              event.shiftKey ||
              typeof HTMLDialogElement === "undefined" ||
              !HTMLDialogElement.prototype.showModal
            )
              return;
            event.preventDefault();
            this.setState({ playing: true });
          }}
        >
          <img src={"/assets/games/" + game.slug + "-cover.webp"} alt="" />
          <span>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z"
                fill="currentColor"
              />
            </svg>
            Play now
          </span>
        </a>
        {this.state.playing &&
          createPortal(
            <GameDialog
              game={game}
              dismiss={() => this.setState({ playing: false })}
            />,
            document.body,
          )}
      </div>
    );
  }
}

export class GameDialog extends Component<
  { game: Game; dismiss: () => void },
  { expanded: boolean }
> {
  state = { expanded: false };
  private modal = createRef<HTMLDialogElement>();
  private frame = createRef<HTMLIFrameElement>();
  private frameDoc: Document | null = null;
  private hasEntry = false;
  private opener: HTMLElement | null = null;

  componentDidMount() {
    this.opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    this.modal.current?.showModal();
    // Preserve the feed URL and the router's existing key and scroll position.
    try {
      history.pushState({ ...history.state, ppGame: this.props.game.slug }, "");
      this.hasEntry = true;
    } catch {
      // The dialog controls still work when history is restricted.
    }
    window.addEventListener("popstate", this.onBack);
    window.addEventListener("pagehide", this.onBack);
  }

  componentWillUnmount() {
    window.removeEventListener("popstate", this.onBack);
    window.removeEventListener("pagehide", this.onBack);
    this.frameDoc?.removeEventListener("keydown", this.onFrameKey);
    this.modal.current?.close();
    this.opener?.focus({ preventScroll: true });
  }

  private onBack = () => this.props.dismiss();

  private close = () => {
    if (this.hasEntry && history.state?.ppGame === this.props.game.slug)
      history.back();
    this.props.dismiss();
  };

  private onFrameKey = (event: KeyboardEvent) => {
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !this.frameDoc?.querySelector("dialog[open]") &&
      !this.frameDoc?.fullscreenElement
    ) {
      event.preventDefault();
      this.close();
    }
  };

  private onLoad = () => {
    this.frameDoc?.removeEventListener("keydown", this.onFrameKey);
    this.frameDoc = this.frame.current?.contentDocument ?? null;
    this.frameDoc?.addEventListener("keydown", this.onFrameKey);
  };

  render() {
    const { name, slug } = this.props.game;
    const { expanded } = this.state;
    return (
      <dialog
        ref={this.modal}
        className={"pp-game-dialog" + (expanded ? " pp-game-expanded" : "")}
        aria-label={name}
        onCancel={event => {
          event.preventDefault();
          this.close();
        }}
      >
        <div className="pp-game-bar">
          <img
            width="30"
            height="30"
            alt=""
            src={"/assets/games/" + slug + ".webp"}
          />
          <strong>{name}</strong>
          <button
            type="button"
            aria-label={expanded ? "Restore size" : "Expand game"}
            onClick={() => this.setState({ expanded: !expanded })}
          >
            <svg className="pp-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  expanded
                    ? "M4 10h6V4m10 10h-6v6M10 10 3 3m11 11 7 7"
                    : "M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6"
                }
              />
            </svg>
          </button>
          <button type="button" aria-label="Close game" onClick={this.close}>
            <svg className="pp-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>
        <iframe
          ref={this.frame}
          title={name}
          src={"/games/" + slug + "?embed=1"}
          allow="autoplay"
          allowFullScreen
          onLoad={this.onLoad}
        />
      </dialog>
    );
  }
}
