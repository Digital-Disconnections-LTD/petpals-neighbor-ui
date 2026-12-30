import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut, type User } from "firebase/auth";
import { UserService } from "./UserService";
import { toast } from "../toast";
import {
  beginExchange,
  finishLogin,
  linkAccount,
  linkedAccount,
  markChecked,
  needsFinderProfile,
  openSession,
  sessionId,
  webSessionKey,
} from "./petpals-session";

// Same default app and browser persistence as /petpals-session.
const auth = getAuth(
  initializeApp({
    apiKey: "AIzaSyDYY_jh06RMRs1CRY_5qoL0JbuYSitjf9U",
    authDomain: "app.petpalsfinder.com",
    projectId: "petpals-44638",
    storageBucket: "petpals-44638.firebasestorage.app",
    messagingSenderId: "34971996304",
    appId: "1:34971996304:web:5e4744159d80d94443c815",
  }),
);

async function exchange(user: User) {
  const forum = UserService.Instance;
  // Another tab may already have finished the exchange while we waited.
  if (auth.currentUser !== user || forum.auth()) return;
  if (forum.hasSessionCookie()) {
    finishLogin();
    return;
  }
  if (!beginExchange(user.uid)) return;
  const response = await fetch("/v1/neighbor/web-session", {
    method: "POST",
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
  });
  const needsProfile = await needsFinderProfile(response);
  if (auth.currentUser !== user || forum.auth()) return;
  if (needsProfile) {
    toast(
      "Neighbor needs an active PetPals account with a username. Check your account in Finder.",
      "danger",
    );
    return;
  }
  if (!response.ok) throw new Error("Session unavailable");
  const { jwt } = await response.json();
  if (typeof jwt !== "string" || !jwt) throw new Error("Missing session");
  if (auth.currentUser !== user || forum.auth()) return;
  forum.login({
    res: { jwt, registration_created: false, verify_email_sent: false },
    showToast: false,
  });
  const sub = forum.authInfo?.claims.sub;
  if (!sub) throw new Error("Cookie unavailable");
  linkAccount(sub, user.uid);
  finishLogin();
}

function unavailable() {
  toast("Couldn’t connect to Neighbor. Log in to try again.", "danger");
}

function connect(user: User) {
  if (UserService.Instance.auth() || UserService.Instance.myUserInfo) return;
  const task = navigator.locks
    ? navigator.locks.request("neighbor.login", () => exchange(user))
    : exchange(user);
  void task.catch(unavailable);
}

async function observe(user: User, id: string) {
  const { doc, getFirestore, onSnapshot } = await import("firebase/firestore");
  const ref = doc(
    getFirestore(auth.app, "petpals-next"),
    "accounts",
    user.uid,
    "webSessions",
    id,
  );
  const current = () => auth.currentUser === user && sessionId(user.uid) === id;
  function revoked() {
    if (!current()) return;
    markChecked();
    localStorage.removeItem(webSessionKey);
    void signOut(auth).catch(unavailable);
  }
  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    snapshot => {
      if (!current() || snapshot.metadata.fromCache) return;
      if (snapshot.exists()) connect(user);
      else revoked();
    },
    error => {
      if (error.code === "permission-denied") revoked();
      else unavailable();
    },
  );
}

export function watchSession() {
  const forum = UserService.Instance;
  let stop: (() => void) | undefined;
  async function sync(user: User | null) {
    stop?.();
    stop = undefined;
    const linked = linkedAccount(forum.authInfo?.claims.sub);
    if (forum.auth() || forum.myUserInfo) {
      // Imported and staff sessions keep the forum's own logout.
      if (!linked) return;
      if (linked !== user?.uid) {
        markChecked();
        await forum.logout(false);
        return;
      }
    }
    if (!user) {
      openSession("check");
      return;
    }
    const id = sessionId(user.uid);
    if (!id) return connect(user);
    const unsubscribe = await observe(user, id);
    if (auth.currentUser === user && sessionId(user.uid) === id)
      stop = unsubscribe;
    else unsubscribe();
  }
  onAuthStateChanged(auth, user => void sync(user).catch(unavailable));
  window.addEventListener("storage", event => {
    if (event.key === webSessionKey && event.newValue && auth.currentUser)
      void sync(auth.currentUser).catch(unavailable);
  });
}
