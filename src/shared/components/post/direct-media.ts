import type { PostView } from "lemmy-js-client";
import { safeLocalVideo, safePreviewImage } from "./neighbor-links";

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
  const video = safeLocalVideo(post.url);
  if (video) return { video };
  const image = detail && safePreviewImage(post.url);
  if (image) return { image };
  return undefined;
}
