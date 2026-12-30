import { signIn } from "../../services/petpals-session";
import { safePreviewImage } from "../post/neighbor-links";
export { storyPath } from "../post/neighbor-links";
// PetPals Neighbor, adapted from the December 2026 public story shell.
import { PostView, SortType } from "lemmy-js-client";
import { InfernoNode } from "inferno";
import { UserService } from "../../services";
import { NeighborGames } from "./neighbor-games";
const icons: Record<string, string> = {
  games:
    "M7 6h10q3 0 4 4l1 7q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-7q1-4 4-4ZM6 11h4M8 9v4M15 12h.5M17 10h.5",
  dash: "M2 7h10M4 12h6M1 17h11M15 5l7 7-7 7",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  phone: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4",
  appearance: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 2v20M9 6v12M6.5 9v6",
  up: "M12 3 2.5 13H8v7h8v-7h5.5L12 3Z",
  down: "M12 21 2.5 11H8V4h8v7h5.5L12 21Z",
  Barncats: "M3 20V8l9-6 9 6v12H3ZM9 20v-8h6v8M5 9h14M10 6h4",
  FeralCats:
    "M4 11V4l5 3a10 10 0 0 1 6 0l5-3v7a8 8 0 0 1-16 0M8 12h.5M15.5 12h.5M10 15l2 2 2-2",
  Nature: "M11 20C3 20 1 12 7 8s11-2 14-6c1 14-5 20-10 18ZM3 22l12-11",
  angle: "m9 6 6 6-6 6",
  plus: "M12 4v16M4 12h16",
  save: "M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z",
  share: "M9 13V3m-4 4 4-4 4 4M4 12H2v9h14v-9h-2",
  menu: "M3 6h18M3 12h18M3 18h18",
  out: "M6 18 18 6M7 6h11v11",
  photos: "M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  latest: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3",
  Home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  News: "M5 19V3h16v16q0 2-2 2H5q-3 0-3-3V8 M9 8h8M9 12h8M9 16h4",
  Shelters: "M12 21S2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-10 13-10 13Z",
  Trails: "m2 20 8-16 5 10 3-6 5 12H2M7 10h6",
  Pets: "M7 14c2-1 2-4 5-4s3 3 5 4q6 7-1 7-4-2-8 0-7 0-1-7ZM5 10a1.6 2 0 1 1-3 0 1.6 2 0 1 1 3 0M10 5a1.6 2 0 1 1-3 0 1.6 2 0 1 1 3 0M17 5a1.6 2 0 1 1-3 0 1.6 2 0 1 1 3 0M22 10a1.6 2 0 1 1-3 0 1.6 2 0 1 1 3 0",
  Groomers:
    "M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 8l13 12M8 16 21 4",
  groups:
    "M2 21v-3c0-6 13-6 13 0v3M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q7 3 0 6M18 14q4 1 4 6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  next: "M4 12h16m-7-7 7 7-7 7",
  chat: "M3 3h18v14H9l-6 4zM8 9h8M8 13h4",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
};
const groups = [
  "News",
  "Shelters",
  "Trails",
  "Pets",
  "Groomers",
  "Barncats",
  "FeralCats",
  "Nature",
];
export function glyph(name: string) {
  return (
    <svg
      className="pp-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="21"
      height="21"
    >
      <path d={icons[name] || icons.groups} />
    </svg>
  );
}
export function bubble(name: string) {
  const key = groups.find(g => g.toLowerCase() === name);
  return <span className={`bubble ch-${key}`}>{glyph(key || "groups")}</span>;
}
export function savedUrl() {
  const user = UserService.Instance.myUserInfo;
  return user
    ? "/u/" + user.local_user_view.person.name + "?view=Saved"
    : "/login";
}
const feedRanks: [SortType, string][] = [
  ["Active", "Trending"],
  ["New", "Latest"],
  ["Hot", "Hot"],
  ["TopDay", "Top"],
  ["Controversial", "Controversial"],
];

export function feedToolbar(
  sort: SortType,
  change: (sort: SortType) => void,
  filters: InfernoNode,
  listing?: string,
) {
  const following = listing === "Subscribed";
  const scopeUrl = (scope: string) =>
    "/?" + new URLSearchParams({ listingType: scope, sort });
  return (
    <div className="pp-feed-controls">
      {listing !== undefined && (
        <nav aria-label="Choose feed" className="pp-feed-scope">
          <a
            aria-current={!following ? "page" : undefined}
            href={scopeUrl("All")}
          >
            For You
          </a>
          <a
            onClick={
              UserService.Instance.myUserInfo
                ? undefined
                : event => signIn(event, scopeUrl("Subscribed"))
            }
            aria-current={following ? "page" : undefined}
            href={
              UserService.Instance.myUserInfo
                ? scopeUrl("Subscribed")
                : "/login"
            }
          >
            Following
          </a>
          <a
            href="/games"
            className="ms-auto d-inline-flex align-items-center gap-1"
          >
            {glyph("games")}Games
          </a>
        </nav>
      )}
      <nav className="pp-tools pp-ranks" aria-label="Post order">
        <div className="pp-rank-choices">
          {feedRanks.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={
                value === sort || (value === "TopDay" && sort.startsWith("Top"))
              }
              onClick={() => change(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className="pp-rank-mobile"
          aria-label="Sort posts"
          value={sort}
          onChange={event =>
            change((event.target as HTMLSelectElement).value as SortType)
          }
        >
          {feedRanks.map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
          {!feedRanks.some(([value]) => value === sort) && (
            <option value={sort}>{sort}</option>
          )}
        </select>
        <a
          href={savedUrl()}
          onClick={
            UserService.Instance.myUserInfo ? undefined : event => signIn(event)
          }
          className="pp-saved"
        >
          {glyph("save")}Saved
        </a>
        <details className="pp-filter">
          <summary aria-label="More feed options">Filters</summary>
          {filters}
        </details>
      </nav>
    </div>
  );
}

export function rail(active = "") {
  const user = UserService.Instance.myUserInfo;
  return (
    <nav className="pp-sections" aria-label="Explore groups">
      <a href="/" aria-current={active === "home" ? "page" : undefined}>
        {glyph("Home")}Home
      </a>
      <a href="/communities">{glyph("groups")}Explore groups</a>
      <a href="/stories/">{glyph("News")}Story archive</a>
      <a href="/communities?listingType=Local">{glyph("pin")}Nearby</a>
      <a
        href={savedUrl()}
        onClick={
          UserService.Instance.myUserInfo ? undefined : event => signIn(event)
        }
      >
        {glyph("save")}Saved
      </a>
      <a href="https://app.petpalsfinder.com/neighbor">
        {glyph("phone")}Open Neighbor app
      </a>
      <a href="https://apps.apple.com/us/app/petpals-neighbor/id6849741117">
        {glyph("phone")}Get on the App Store
      </a>
      <a href="https://play.google.com/store/apps/details?id=com.petpals.neighbor">
        {glyph("download")}Get on Google Play
      </a>
      <NeighborGames />
      {user && (
        <>
          <h2>My groups</h2>
          {user.follows.map(({ community: c }) => (
            <a key={c.id} href={"/c/" + c.name}>
              {bubble(c.name)}p/{c.title}
            </a>
          ))}
          <a href="/?listingType=Subscribed">{glyph("groups")}My feed</a>
        </>
      )}
      <h2>Communities</h2>
      {groups.map(g => (
        <a
          key={g}
          href={"/c/" + g.toLowerCase()}
          aria-current={active === g.toLowerCase() ? "page" : undefined}
        >
          {bubble(g.toLowerCase())}p/{g}
        </a>
      ))}
      <a href="/search?q=pro_&type=Communities">{glyph("lock")}Professionals</a>
      <div className="products">
        <a href="https://petpalsfinder.com/">
          <img src="/assets/finder-paw.jpg" alt="" width="28" height="28" />
          PetPals Finder
        </a>
        <a href="https://app.petpalsfinder.com/finder/feed">
          {glyph("Home")}Open Finder app
        </a>
        <a href="https://friendsofpetpals.com/">
          <img src="/assets/friends-paw.png" alt="" width="28" height="28" />
          Friends of PetPals
        </a>
        <a href="https://app.petpalsfinder.com/friends/open">
          {glyph("phone")}Open Friends app
        </a>
      </div>
    </nav>
  );
}
export function moreStories(posts: PostView[]) {
  const picks = posts
    .slice(1)
    .filter(
      ({ post: p, community: c }) =>
        safePreviewImage(p.thumbnail_url) &&
        !p.nsfw &&
        !c.nsfw &&
        !p.removed &&
        !p.deleted,
    )
    .slice(0, 3);
  return (
    <aside className="pp-more" aria-label="More from Neighbor">
      {picks.length > 0 && (
        <section>
          <h2>More stories</h2>
          {picks.map(view => {
            const { post: p, community: c } = view;
            return (
              <a href={`/post/${p.id}`} key={p.id} className="pick">
                <span>
                  <small>p/{c.title}</small>
                  {p.name}
                </span>
                <img alt="" src={safePreviewImage(p.thumbnail_url)} />
              </a>
            );
          })}
        </section>
      )}
      <section>
        <h2>Find your group</h2>
        <a href="/communities?listingType=Local">
          {glyph("pin")}Nearby groups {glyph("angle")}
        </a>
        <a href="/search?q=pro_&type=Communities">
          {glyph("lock")}Professional groups {glyph("angle")}
        </a>
        <a
          onClick={
            UserService.Instance.myUserInfo
              ? undefined
              : event => signIn(event, "/communities?listingType=Subscribed")
          }
          href={
            UserService.Instance.myUserInfo
              ? "/communities?listingType=Subscribed"
              : "/login"
          }
        >
          {glyph("groups")}My groups {glyph("angle")}
        </a>
      </section>
      <div className="pp-legal">
        <a href="https://petpalsfinder.com/neighbor/safety">Community rules</a>
        <a href="https://petpalsfinder.com/neighbor/privacy">Privacy</a>
        <a href="https://petpalsfinder.com/neighbor/support">Support</a>
      </div>
    </aside>
  );
}
