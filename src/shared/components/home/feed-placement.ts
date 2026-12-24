import type { PostView } from "lemmy-js-client";

export type Placement = { client: string; slot: string; layoutKey: string };

export function placement(value: unknown): Placement | undefined {
  const config = (value as { neighborFeed?: Placement } | null)?.neighborFeed;
  if (
    config &&
    typeof config.client === "string" &&
    /^ca-pub-\d{16}$/.test(config.client) &&
    typeof config.slot === "string" &&
    /^\d{1,20}$/.test(config.slot) &&
    typeof config.layoutKey === "string" &&
    /^[a-zA-Z0-9+-]{1,100}$/.test(config.layoutKey)
  ) {
    return config;
  }
  return undefined;
}

const urgent =
  /\b(?:lost|missing|urgent|urgently|emergency|emergencies|stolen|amber alert|help find|found (?:a |my )?(?:dog|cat|pet)|last seen)\b/i;

export function insertionIndex(rows: PostView[]) {
  // Keep restricted feeds ad-free. On public feeds exclude distress calls
  // and their immediate neighbors without suppressing unrelated page sections.
  if (
    rows.some(
      ({ post, community }) =>
        community.visibility !== "Public" ||
        community.hidden ||
        community.nsfw ||
        post.nsfw,
    )
  )
    return -1;
  const distress = ({ post, community }: PostView) =>
    urgent.test(
      [
        community.name,
        community.title,
        post.name,
        post.body,
        post.embed_title,
        post.embed_description,
        post.alt_text,
      ]
        .join(" ")
        .replace(/[_-]/g, " "),
    );
  const ordinary = ({
    post,
    community,
    creator,
    hidden,
    creator_blocked,
    creator_banned_from_community,
  }: PostView) =>
    post.local &&
    community.local &&
    !post.deleted &&
    !post.removed &&
    !post.featured_local &&
    !post.featured_community &&
    !community.deleted &&
    !community.removed &&
    community.id !== 16 &&
    community.name?.toLowerCase() !== "games" &&
    !/\/games(?:[/?#]|$)/i.test(post.url ?? "") &&
    !creator.deleted &&
    !creator.banned &&
    !creator_banned_from_community &&
    !hidden &&
    !creator_blocked;
  let count = 0;
  for (let i = 0; i < rows.length - 1; i++) {
    if (!ordinary(rows[i]) || distress(rows[i])) continue;
    if (
      ++count >= 10 &&
      ordinary(rows[i + 1]) &&
      !rows.slice(i - 1, i + 3).some(distress)
    )
      return i;
  }
  return -1;
}

// Let the provider handle consent on Home. Wait until the reader is within
// one screen of the gap before inserting the single manual in-feed unit.
export function nearFeedSlot(slot: HTMLElement, insert: () => void) {
  let stopped = false;
  let observer: IntersectionObserver | undefined;
  let observedHeight: number | undefined;
  function stop() {
    stopped = true;
    observer?.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", check);
    document.removeEventListener("visibilitychange", check);
    document.removeEventListener("close", check, true);
  }
  function check() {
    if (
      stopped ||
      !slot.isConnected ||
      !slot.clientWidth ||
      document.visibilityState !== "visible" ||
      location.pathname !== "/" ||
      document.querySelector(".pp-game-dialog[open]")
    )
      return;
    const top = slot.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 2) return;
    stop();
    insert();
  }
  function resize() {
    if (stopped) return;
    // The observer freezes its pixel margin when created. After a fold or
    // rotation it can cross the old edge too early and never fire again.
    if (
      typeof IntersectionObserver !== "undefined" &&
      observedHeight !== window.innerHeight
    ) {
      observer?.disconnect();
      observedHeight = window.innerHeight;
      observer = new IntersectionObserver(check, {
        rootMargin: "0px 0px " + observedHeight + "px 0px",
      });
      observer.observe(slot);
    }
    check();
  }
  if (typeof IntersectionObserver === "undefined")
    window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", check);
  document.addEventListener("close", check, true);
  resize();
  return stop;
}
