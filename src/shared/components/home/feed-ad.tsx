import { Component, createRef } from "inferno";
import { placement, type Placement } from "./feed-placement";
import "./feed-ad.scss";

type Privacy = {
  startAds(options: {
    client: string;
    mode: "feed";
    onChange: (allowed: boolean) => void;
  }): () => void;
  mountPrivacy(parent: HTMLElement): () => void;
};
type AdsWindow = Window & { adsbygoogle?: { push: (value: object) => void } };

const privacyPath = "/assets/js/neighbor-ad-privacy.js";
const settings = async () => {
  if (
    process.env.NODE_ENV !== "production" ||
    location.origin !== "https://petpalsneighbors.com" ||
    location.pathname !== "/" ||
    window.top !== window ||
    !navigator.onLine
  )
    return;
  const response = await fetch("/ad-placements.json", {
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
  });
  if (!response.ok) return;
  const config = placement(await response.json());
  if (!config) return;
  const privacy: Privacy = await import(/* webpackIgnore: true */ privacyPath);
  return { config, privacy };
};

// The footer and the slot use the same config read while Home mounts.
let pending: ReturnType<typeof settings> | undefined;
function load() {
  return (pending ??= settings()
    .catch(() => undefined)
    .finally(() => {
      pending = undefined;
    }));
}

export class FeedPrivacy extends Component {
  private parent = createRef<HTMLDivElement>();
  private stop?: () => void;
  componentDidMount() {
    void load().then(result => {
      const element = this.parent.current;
      if (result && element?.isConnected)
        this.stop = result.privacy.mountPrivacy(element);
    });
  }
  componentWillUnmount() {
    this.stop?.();
  }
  render() {
    return <div className="pp-ad-privacy" ref={this.parent} />;
  }
}

// One manual slot for this document. Sorting or returning to Home must not
// refresh a served unit, even if it was unfilled.
let requested = false;
export class FeedAd extends Component {
  private parent = createRef<HTMLDivElement>();
  private stop?: () => void;
  componentDidMount() {
    if (requested) return;
    void load().then(result => {
      const element = this.parent.current;
      if (
        !result ||
        !element?.isConnected ||
        requested ||
        document.querySelector(".pp-game-dialog[open]")
      )
        return;
      const { config, privacy } = result;
      this.stop = privacy.startAds({
        client: config.client,
        mode: "feed",
        onChange: allowed => {
          if (!allowed) element.replaceChildren();
          else if (
            !requested &&
            element.isConnected &&
            element.clientWidth > 0 &&
            !document.querySelector(".pp-game-dialog[open]") &&
            location.pathname === "/"
          )
            this.insert(element, config);
        },
      });
    });
  }
  private insert(parent: HTMLElement, config: Placement) {
    const queue = (window as AdsWindow).adsbygoogle;
    if (!queue) return;
    requested = true;
    const unit = document.createElement("ins");
    unit.className = "adsbygoogle";
    unit.style.display = "block";
    unit.dataset.adFormat = "fluid";
    unit.dataset.adLayoutKey = config.layoutKey;
    unit.dataset.adClient = config.client;
    unit.dataset.adSlot = config.slot;
    parent.append(unit);
    try {
      queue.push({});
    } catch {
      unit.remove();
    }
  }
  componentWillUnmount() {
    this.stop?.();
  }
  render() {
    return <div className="pp-feed-ad" ref={this.parent} />;
  }
}
