import type { Community, GetSiteResponse, PostView } from "lemmy-js-client";

const origin = "https://petpalsneighbors.com";

export function publicLink(value?: string): URL | undefined {
  if (typeof value !== "string" || !value) return;
  try {
    const url = new URL(value);
    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password &&
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z][a-z0-9-]*$/i.test(url.hostname) &&
      !url.hostname.endsWith(".local")
    ) {
      return url;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

// Only the publisher's static images and the server's approved image outputs.
// No custom paths, query strings, redirects or arbitrary remote resources.
export function safePreviewImage(value?: string): string | undefined {
  if (typeof value !== "string" || !value) return;
  const match = value.match(
    /^(?:https:\/\/petpalsneighbors\.com)?\/(?:images|pictrs\/image)\/[\w.-]+\.(?:jpe?g|png|webp|avif|gif)$/i,
  );
  if (match) return value.startsWith("/") ? origin + value : value;
  return undefined;
}

export function safeLocalVideo(value?: string): string | undefined {
  return value?.match(
    /^(?:https:\/\/petpalsneighbors\.com)?\/pictrs\/image\/[\w.-]+\.(?:mp4|webm|m4v|mov|ogv)$/i,
  )
    ? value.startsWith("/")
      ? origin + value
      : value
    : undefined;
}

export function previewTitle(metadataTitle: string | undefined, link: URL) {
  const title =
    typeof metadataTitle === "string"
      ? metadataTitle.trim().replace(/\s+/g, " ").slice(0, 200)
      : undefined;
  return title && title.length >= 3 ? title : link.hostname.slice(0, 200);
}

export function pastedLink(text: string) {
  // Babel in this UI assumes spread operands are arrays; matchAll returns an iterator.
  const matches = Array.from(text.matchAll(/https?:\/\/[^\s<>]+/gi));
  if (matches.length !== 1) return;
  const candidate = matches[0];
  const url = publicLink(candidate[0]);
  if (!url || candidate.index === undefined) return;
  return {
    url: candidate[0],
    caption: (
      text.slice(0, candidate.index) +
      text.slice(candidate.index + candidate[0].length)
    ).trim(),
  };
}

export function publicCommunity(community: Community, site?: GetSiteResponse) {
  return (
    site?.site_view?.local_site?.private_instance === false &&
    community?.local === true &&
    community.visibility === "Public" &&
    community.deleted === false &&
    community.removed === false &&
    community.hidden === false
  );
}

export function publicPostLink(view: PostView, site?: GetSiteResponse) {
  const { post, community, creator } = view;
  if (
    !post ||
    !creator ||
    !publicCommunity(community, site) ||
    post.local !== true ||
    post.deleted !== false ||
    post.removed !== false ||
    creator.deleted !== false ||
    view.hidden !== false ||
    view.creator_blocked !== false ||
    !Number.isSafeInteger(post.id) ||
    post.id <= 0 ||
    typeof post.name !== "string" ||
    !post.name.trim() ||
    post.ap_id !== origin + "/post/" + post.id
  )
    return;
  return origin + "/post/" + post.id;
}

export function storyPath({ post, creator }: PostView) {
  if (
    creator.local !== true ||
    creator.name !== "petpals_neighbor" ||
    post.deleted ||
    post.removed ||
    typeof post.url !== "string"
  )
    return undefined;
  return post.url.match(
    /^https:\/\/petpalsneighbors\.com(\/story\/[a-z0-9-]+\/)$/,
  )?.[1];
}

export function publicShareLink(view: PostView, site?: GetSiteResponse) {
  const permalink = publicPostLink(view, site);
  if (!permalink) return;
  const story = storyPath(view);
  return story ? origin + story : permalink;
}

export function redditDraft(view: PostView, site?: GetSiteResponse) {
  const url = publicShareLink(view, site);
  if (url) {
    return (
      "https://www.reddit.com/submit?" +
      new URLSearchParams({ url, title: view.post.name }).toString()
    );
  }
  return undefined;
}
