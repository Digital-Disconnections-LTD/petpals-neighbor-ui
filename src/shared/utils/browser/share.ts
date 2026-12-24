import { isBrowser } from "@utils/browser";

export default async function share(shareData: ShareData) {
  if (isBrowser()) {
    await navigator.share(shareData);
  }
}
