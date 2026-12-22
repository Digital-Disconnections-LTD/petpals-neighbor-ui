// PetPals Neighbor modification, December 2026. Only loaded on the login page.
import { initializeApp } from "firebase/app";
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  OAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";

const app = initializeApp(
  {
    apiKey: "AIzaSyDYY_jh06RMRs1CRY_5qoL0JbuYSitjf9U",
    authDomain: "app.petpalsfinder.com",
    projectId: "petpals-44638",
    storageBucket: "petpals-44638.firebasestorage.app",
    messagingSenderId: "34971996304",
    appId: "1:34971996304:web:5e4744159d80d94443c815",
  },
  "neighbor",
);
const auth = initializeAuth(app, {
  persistence: inMemoryPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

export async function signIn(
  provider: "apple" | "google",
): Promise<string | null> {
  const apple = new OAuthProvider("apple.com");
  apple.addScope("email");
  apple.addScope("name");
  const { user } = await signInWithPopup(
    auth,
    provider === "apple" ? apple : new GoogleAuthProvider(),
  );
  try {
    const response = await fetch("/v1/neighbor/web-session", {
      method: "POST",
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    });
    if (response.status === 403) return null;
    if (!response.ok) throw new Error("Session unavailable");
    const { jwt } = await response.json();
    if (typeof jwt !== "string" || !jwt) throw new Error("Missing session");
    return jwt;
  } finally {
    // Neighbor keeps its own session. Avoid a second persistent Firebase login.
    await signOut(auth);
  }
}
