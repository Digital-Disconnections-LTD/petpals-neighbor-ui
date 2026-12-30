// The Hosting page and the forum share this origin and tab. Keep the
// destination here, including filters and fragments, throughout sign-in.
const checked = "neighbor.checked";
const attempted = "neighbor.attempted";
const linked = "neighbor.linked";
const afterLogin = "neighbor.afterLogin";

export async function needsFinderProfile(response: Response) {
  if (response.status !== 403) return false;
  const result = await response.json().catch(() => null);
  return result?.error === "account_required";
}

export function localPath(path: string) {
  if (
    !path.startsWith("/") ||
    /^\/(?:[\/\\]|%2f|%5c)/i.test(path) ||
    /[\r\n\t]/.test(path)
  )
    return "/";
  const url = new URL(path, location.origin);
  if (
    url.origin !== location.origin ||
    /^\/(login|signup|petpals-session)(\/|$)/i.test(url.pathname) ||
    url.pathname.startsWith("//")
  )
    return "/";
  return url.pathname + url.search + url.hash;
}

export function currentPath() {
  return location.pathname + location.search + location.hash;
}

export function openSession(
  mode: "signin" | "signout" | "check",
  path = currentPath(),
) {
  try {
    if (mode === "check" && sessionStorage.getItem(checked)) return;
    markChecked();
    if (mode === "signin") sessionStorage.removeItem(attempted);
    if (mode === "signout") sessionStorage.setItem("petpals.signOut", "1");
    const viaLogin = mode === "signin" && location.pathname === "/login";
    if (!viaLogin) sessionStorage.removeItem(afterLogin);
    sessionStorage.setItem(
      "petpals.returnTo",
      viaLogin ? "/login" : localPath(path),
    );
    location.replace("/petpals-session?mode=" + mode);
  } catch {
    // Guests can still read the forum with browser storage disabled.
    if (mode !== "check") throw new Error("Browser storage unavailable");
  }
}

export function signIn(event: MouseEvent, path = currentPath()) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  try {
    openSession("signin", path);
  } catch {
    window.alert("Allow site storage to sign in with PetPals.");
  }
}

export function canCheck(url: URL, agent: string) {
  return (
    url.origin === "https://petpalsneighbors.com" &&
    url.searchParams.get("native") !== "1" &&
    !/^\/(admin|setup|registration_applications|password_change|verify_email|petpals-session)(\/|$)/i.test(
      url.pathname,
    ) &&
    !/bot|crawler|spider|slurp|facebookexternalhit|preview|headless/i.test(
      agent,
    )
  );
}

export function linkedAccount(sub?: number) {
  if (sub === undefined) return;
  const prefix = sub + ":";
  try {
    const value = localStorage.getItem(linked);
    return value?.startsWith(prefix) ? value.slice(prefix.length) : undefined;
  } catch {
    // A legacy forum login must still be able to sign out.
    return undefined;
  }
}

export function linkAccount(sub: number, uid: string) {
  localStorage.setItem(linked, sub + ":" + uid);
  // A later sign-in from another tab may use this same account.
  sessionStorage.removeItem(attempted);
}

export function beginExchange(uid: string) {
  if (sessionStorage.getItem(attempted) === uid) return false;
  sessionStorage.setItem(attempted, uid);
  markChecked();
  return true;
}

// Set by the shared sign-in page. Older Firebase sessions have no marker.
export const webSessionKey = "petpals.webSession";
export function sessionId(uid: string) {
  const raw = localStorage.getItem(webSessionKey);
  if (!raw) return undefined;
  const marker = JSON.parse(raw);
  return marker?.uid === uid &&
    typeof marker.id === "string" &&
    /^[a-zA-Z0-9_-]{43}$/.test(marker.id)
    ? (marker.id as string)
    : undefined;
}

export function markChecked() {
  sessionStorage.setItem(checked, "1");
}

// Previously published articles link to /login?prev=… and do not run the
// forum client. Return via /login to finish the exchange before the article.
export function articleLogin(signedIn: boolean) {
  if (location.pathname !== "/login") return false;
  const prev = new URLSearchParams(location.search).get("prev");
  if (!prev) return false;
  history.replaceState(history.state, "", "/login");
  const destination = localPath(prev);
  if (signedIn) {
    location.replace(destination);
    return true;
  }
  try {
    sessionStorage.setItem(afterLogin, destination);
    openSession("signin");
    return true;
  } catch {
    return false;
  }
}

export function finishLogin() {
  if (location.pathname === "/login") {
    const destination = sessionStorage.getItem(afterLogin);
    sessionStorage.removeItem(afterLogin);
    location.replace(localPath(destination ?? "/"));
  } else {
    location.reload();
  }
}
