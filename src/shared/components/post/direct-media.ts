import type { PostView } from "lemmy-js-client";

// The original link is the media source. An embed URL may point to a player page.
export function directMedia(
  { post, community, hidden, creator_blocked }: PostView,
  hideMedia: boolean,
  detail: boolean,
) {
  if (
    hideMedia ||
    hidden ||
    creator_blocked ||
    !post.url ||
    post.removed ||
    post.deleted ||
    post.nsfw ||
    community.nsfw ||
    community.removed ||
    community.deleted
  )
    return;
  try {
    const url = new URL(post.url);
    if (url.protocol !== "https:" || url.username || url.password) return;
    if (
      /\.(mp4|webm|m4v|mov|ogv)$/i.test(url.pathname) ||
      /^video\//i.test(post.url_content_type || "")
    )
      return { video: post.url };
    // Match the path, not image filenames embedded in unrelated page queries.
    if (
      detail &&
      (/\.(jpe?g|png|webp|avif|gif)$/i.test(url.pathname) ||
        /^image\/(jpeg|png|webp|avif|gif)(?:;|$)/i.test(
          post.url_content_type || "",
        ))
    )
      return { image: post.url };
  } catch {
    // Keep malformed links out of the player.
  }
  return undefined;
}
