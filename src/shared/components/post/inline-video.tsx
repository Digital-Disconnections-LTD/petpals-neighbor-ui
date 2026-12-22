import { Component, createRef } from "inferno";
import type { PostView } from "lemmy-js-client";
import "./inline-video.css";

// The original link is the media source. An embed URL may point to a player page.
export function directVideo({ post, community }: PostView, hideMedia: boolean) {
  if (
    hideMedia ||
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
      return post.url;
  } catch {
    // Keep malformed links out of the player.
  }
  return undefined;
}

interface Props {
  src: string;
  title: string;
  poster?: string;
}

export class InlineVideo extends Component<Props> {
  private player = createRef<HTMLVideoElement>();
  private observer?: IntersectionObserver;
  private motion?: MediaQueryList;
  private visible = false;
  private pausedByViewer = false;

  private sync = () => {
    const video = this.player.current;
    if (!video) return;
    if (document.hidden || !this.visible || this.motion?.matches) {
      video.pause();
    } else if (!this.pausedByViewer && video.paused && !video.ended) {
      video.muted = true;
      // Native controls remain available when autoplay is blocked.
      video.play().catch(() => {});
    }
  };

  private onPause = () => {
    if (this.visible && !document.hidden && !this.motion?.matches) {
      this.pausedByViewer = true;
    }
  };

  componentDidMount() {
    const video = this.player.current;
    if (!video || !("IntersectionObserver" in window)) return;
    this.motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.motion.addEventListener("change", this.sync);
    document.addEventListener("visibilitychange", this.sync);
    video.addEventListener("pause", this.onPause);
    this.observer = new IntersectionObserver(
      entries => {
        this.visible = entries[entries.length - 1].intersectionRatio >= 0.5;
        this.sync();
      },
      { threshold: 0.5 },
    );
    this.observer.observe(video);
  }

  componentWillUnmount() {
    this.observer?.disconnect();
    this.motion?.removeEventListener("change", this.sync);
    document.removeEventListener("visibilitychange", this.sync);
    const video = this.player.current;
    video?.removeEventListener("pause", this.onPause);
    video?.pause();
  }

  render() {
    const { src, title, poster } = this.props;
    return (
      <video
        className="pp-inline-video"
        ref={this.player}
        muted
        playsInline
        controls
        preload="none"
        aria-label={title}
        src={src}
        poster={poster}
      />
    );
  }
}
