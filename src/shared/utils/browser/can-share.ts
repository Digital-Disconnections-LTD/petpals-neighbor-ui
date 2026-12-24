import { isBrowser } from "@utils/browser";

export default function canShare(data?: ShareData) {
  return (
    isBrowser() &&
    typeof navigator.share === "function" &&
    (!data || !navigator.canShare || navigator.canShare(data))
  );
}
