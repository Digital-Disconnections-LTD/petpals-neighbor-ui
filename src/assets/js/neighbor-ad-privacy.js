// SPDX-License-Identifier: AGPL-3.0-or-later
/* global window, document, navigator, localStorage, location, Event */
// One AdSense tag per document. A game iframe owns its own H5 tag.
// https://developers.google.com/funding-choices/fc-api-docs
// https://support.google.com/adsense/answer/7670312
const key = "petpals.ads.choice.v1";
const event = "petpals:ads-choice";
const loader = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
let session;

function privacySignal() {
  return (
    navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(
      v => v === "1" || v === "yes",
    )
  );
}

function blocked() {
  try {
    return (
      privacySignal() || ![null, "allow"].includes(localStorage.getItem(key))
    );
  } catch {
    return true;
  }
}

function observe(callback) {
  const events = [event, "storage", "offline", "pageshow", "focus", "online"];
  for (const name of events) window.addEventListener(name, callback);
  return () => {
    for (const name of events) window.removeEventListener(name, callback);
  };
}

function monitorGoogle(state) {
  const fc = (window.googlefc ||= {});
  const queue = (fc.callbackQueue ||= []);
  // These two signals may arrive in either order. Never drop the opt-out
  // result if the provider hasn't installed the GPP callback yet.
  let callable = false;
  let usReady = false;
  let listening = false;
  queue.push({
    CONSENT_API_READY: () => {
      callable = true;
      window.__tcfapi?.("addEventListener", 2, (tc, ok) => {
        state.euClear =
          ok && tc?.gdprApplies === false && tc.cmpStatus !== "error";
        state.euApplies = ok && tc?.gdprApplies === true;
        state.sync();
      });
      watchUs();
    },
  });
  queue.push({
    INITIAL_US_STATES_OPT_OUT_DATA_READY: () => {
      usReady = true;
      watchUs();
    },
  });
  function watchUs() {
    if (!callable || !usReady || listening) return;
    const us = fc.usstatesoptout;
    const status = us?.getInitialUsStatesOptOutStatus?.();
    const values = us?.InitialUsStatesOptOutStatusEnum;
    if (!values || !Number.isInteger(status)) return;
    if (status === values.DOES_NOT_APPLY) {
      state.usClear = true;
      state.sync();
    } else if (status === values.NOT_OPTED_OUT) {
      // The initial status is a snapshot. Stop on a GPP change, including a
      // withdrawal. Never reuse the old decision to restart on this document.
      listening = true;
      window.__gpp?.("addEventListener", (message, ok) => {
        if (
          !ok ||
          !message ||
          message.eventName === "sectionChange" ||
          message.pingData?.cmpStatus === "error"
        )
          state.revoked = true;
        state.usClear =
          !!ok &&
          message?.pingData?.signalStatus === "ready" &&
          message?.pingData?.cmpDisplayStatus !== "visible";
        state.sync();
      });
    }
  }
}

function initialize(client, mode, test) {
  const subscribers = new Set();
  const ads = (window.adsbygoogle ||= []);
  ads.pauseAdRequests = 1;
  ads.requestNonPersonalizedAds = 1;
  const state = {
    mode,
    client,
    subscribers,
    loaded: false,
    euClear: test,
    euApplies: false,
    usClear: test,
    revoked: false,
    allowed: false,
    sync() {
      const allowed = !!(
        subscribers.size &&
        state.loaded &&
        state.euClear &&
        state.usClear &&
        !state.revoked &&
        navigator.onLine &&
        !blocked()
      );
      if (allowed === state.allowed) return;
      state.allowed = allowed;
      window.adsbygoogle.pauseAdRequests = allowed ? 0 : 1;
      for (const notify of subscribers) notify(allowed);
    },
  };
  if (!test) monitorGoogle(state);
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = loader + "?client=" + client;
  script.dataset.privacyTreatments = "disablePersonalization";
  const nonce = document.querySelector("script[nonce]")?.nonce;
  if (nonce && nonce !== "undefined") script.nonce = nonce;
  if (mode === "games") {
    if (test) script.dataset.adbreakTest = "on";
    window.adBreak = window.adConfig = options =>
      window.adsbygoogle.push(options);
  }
  script.onload = () => {
    state.loaded = true;
    state.sync();
  };
  script.onerror = () => {
    state.revoked = true;
    state.sync();
  };
  observe(state.sync);
  document.head.append(script);
  return state;
}

// Only call after the surface's approval/config check and, on games, its opt-in.
export function startAds({ client, mode, onChange }) {
  const test =
    mode === "games" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const production = location.origin === "https://petpalsneighbors.com";
  if (
    !(test || production) ||
    !["games", "feed"].includes(mode) ||
    (mode === "feed" && (location.pathname !== "/" || window.top !== window)) ||
    (mode === "games" && !/^\/games(?:\/|$)/.test(location.pathname)) ||
    typeof client !== "string" ||
    !/^ca-pub-\d{16}$/.test(client) ||
    blocked() ||
    !navigator.onLine ||
    (!session && document.querySelector('script[src^="' + loader + '"]'))
  ) {
    onChange(false);
    return () => {};
  }
  session ||= initialize(client, mode, test);
  if (session.mode !== mode || session.client !== client) {
    onChange(false);
    return () => {};
  }
  const state = session;
  state.subscribers.add(onChange);
  const alreadyAllowed = state.allowed;
  state.sync();
  if (alreadyAllowed && state.allowed) onChange(true);
  return () => {
    state.subscribers.delete(onChange);
    state.sync();
  };
}

export function mountPrivacy(element) {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Ad privacy";
  const copy = document.createElement("p");
  const choice = document.createElement("button");
  choice.type = "button";
  choice.className = "btn btn-outline-secondary";
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "btn btn-link";
  settings.textContent = "Google consent settings";
  settings.onclick = () => window.googlefc?.showRevocationMessage?.();
  const update = () => {
    const off = blocked();
    copy.textContent = off
      ? "Google ads are off in this browser. You can still choose PetPals promos in games."
      : "Google may use cookies for non-personalized ads, frequency limits and measurement. This setting covers Google ads on Neighbor and in games.";
    choice.textContent = off
      ? "Allow non-personalized ads"
      : "Turn off Google ads";
    try {
      choice.disabled =
        privacySignal() || (off && localStorage.getItem(key) !== "decline");
    } catch {
      choice.disabled = true;
    }
    settings.hidden =
      !session?.euApplies ||
      typeof window.googlefc?.showRevocationMessage !== "function";
  };
  choice.onclick = () => {
    try {
      localStorage.setItem(key, blocked() ? "allow" : "decline");
      window.dispatchEvent(new Event(event));
    } catch {
      choice.disabled = true;
      copy.textContent = "This browser cannot save your choice.";
    }
  };
  details.ontoggle = update;
  details.append(summary, copy, choice, settings);
  element.append(details);
  update();
  const stop = observe(update);
  return () => {
    stop();
    details.remove();
  };
}
