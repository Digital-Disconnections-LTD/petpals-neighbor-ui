import { articleLogin, canCheck } from "../shared/services/petpals-session";
import { initializeSite } from "@utils/app";
import { hydrate } from "inferno-hydrate";
import { BrowserRouter } from "inferno-router";
import App from "../shared/components/app/app";
import { lazyHighlightjs } from "../shared/lazy-highlightjs";
import { loadUserLanguage } from "../shared/services/I18NextService";
import { verifyDynamicImports } from "../shared/dynamic-imports";

import "bootstrap/js/dist/collapse";
import "bootstrap/js/dist/dropdown";
import "bootstrap/js/dist/modal";

async function startClient() {
  // Allows to test imports from the browser console.
  window.checkLazyScripts = () => {
    verifyDynamicImports(true).then(x => console.log(x));
  };

  window.history.scrollRestoration = "manual";

  initializeSite(window.isoData.site_res);

  const consumer = canCheck(new URL(location.href), navigator.userAgent);
  if (consumer && articleLogin(!!window.isoData.site_res?.my_user)) return;

  lazyHighlightjs.enableLazyLoading();

  await loadUserLanguage();

  const wrapper = (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );

  const root = document.getElementById("root");

  if (root) {
    hydrate(wrapper, root);

    if (consumer) {
      void import("../shared/services/petpals-login").then(({ watchSession }) =>
        watchSession(),
      );
    }

    root.dispatchEvent(new CustomEvent("lemmy-hydrated", { bubbles: true }));
  }
}

startClient();
