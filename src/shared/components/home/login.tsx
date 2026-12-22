// PetPals Neighbor modification, December 2026. Use the existing PetPals account.
import { getQueryParams } from "@utils/helpers";
import { Component } from "inferno";
import { RouteComponentProps } from "inferno-router/dist/Route";
import { UserService } from "../../services";
import { HtmlTags } from "../common/html-tags";
import { RouteData } from "../../interfaces";
import { IRoutePropsWithFetch } from "../../routes";
import { simpleScrollMixin } from "../mixins/scroll-mixin";

interface LoginProps {
  prev?: string;
}

export function getLoginQueryParams(source?: string): LoginProps {
  return getQueryParams<LoginProps>(
    {
      prev: (param?: string) => param,
    },
    source,
  );
}

interface State {
  sdk?: typeof import("../../services/petpals-login");
  busy: boolean;
  error?: string;
}

function returnUrl(prev?: string) {
  if (prev?.startsWith("/") && !/^\/[\/\\]/.test(prev)) {
    const url = new URL(prev, location.origin);
    if (url.origin === location.origin) return url.href;
  }
  return "/";
}

type LoginRouteProps = RouteComponentProps<Record<string, never>> & LoginProps;
export type LoginFetchConfig = IRoutePropsWithFetch<
  RouteData,
  Record<string, never>,
  LoginProps
>;

@simpleScrollMixin
export class Login extends Component<LoginRouteProps, State> {
  state: State = { busy: false };

  async componentDidMount() {
    try {
      this.setState({ sdk: await import("../../services/petpals-login") });
    } catch {
      this.setState({
        error: "Couldn’t load sign-in. Refresh the page to try again.",
      });
    }
  }

  async login(provider: "apple" | "google") {
    const { sdk, busy } = this.state;
    if (!sdk || busy) return;
    this.setState({ busy: true, error: undefined });
    try {
      const jwt = await sdk.signIn(provider);
      if (!jwt) {
        this.setState({
          busy: false,
          error:
            "You need an active PetPals account with a username. Check your account below and try again.",
        });
        return;
      }
      UserService.Instance.login({
        res: { jwt, registration_created: false, verify_email_sent: false },
        showToast: false,
      });
      location.replace(returnUrl(this.props.prev));
    } catch (error) {
      const code = (error as { code?: string }).code;
      this.setState({
        busy: false,
        error:
          code === "auth/popup-closed-by-user"
            ? undefined
            : code === "auth/popup-blocked"
              ? "Allow pop-ups for this site and try again."
              : "Couldn’t sign in to Neighbor. Please try again.",
      });
    }
  }

  render() {
    const { sdk, busy, error } = this.state;
    return (
      <div className="login container-lg py-5 text-center">
        <HtmlTags
          title="Login · PetPals Neighbor"
          path={this.context.router.route.match.url}
        />
        <div className="mx-auto" style={{ "max-width": "23rem" }}>
          <img src="/brand/paw.png" width="64" height="64" alt="" />
          <h1 className="card-title h2 mt-3 mb-2">Log in to Neighbor</h1>
          <p className="text-secondary-emphasis mb-4">
            Use your PetPals account to join groups, post and reply.
          </p>
          <div className="d-grid gap-3">
            <button
              type="button"
              className="btn btn-light rounded-pill py-2 fw-semibold"
              disabled={!sdk || busy}
              onClick={() => this.login("apple")}
            >
              <svg
                width="20"
                height="20"
                className="me-2"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M16.37 12.7c-.02-2.13 1.74-3.15 1.82-3.2-.99-1.45-2.54-1.65-3.09-1.67-1.31-.13-2.57.78-3.24.78-.67 0-1.7-.76-2.8-.74-1.44.02-2.77.84-3.51 2.13-1.5 2.6-.38 6.44 1.07 8.55.71 1.03 1.56 2.19 2.67 2.15 1.07-.04 1.48-.69 2.77-.69 1.29 0 1.66.69 2.79.67 1.15-.02 1.88-1.05 2.59-2.08.82-1.19 1.15-2.35 1.17-2.41-.03-.01-2.24-.86-2.24-3.49zM14.25 6.44c.59-.72.99-1.71.88-2.71-.85.03-1.88.57-2.49 1.28-.55.63-1.03 1.64-.9 2.62.95.07 1.92-.48 2.51-1.19z"
                />
              </svg>
              Continue with Apple
            </button>
            <button
              type="button"
              className="btn btn-light rounded-pill py-2 fw-semibold"
              disabled={!sdk || busy}
              onClick={() => this.login("google")}
            >
              <svg
                width="20"
                height="20"
                className="me-2"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              Continue with Google
            </button>
          </div>
          <div role="status" className="mt-3">
            {error || (busy ? "Signing in…" : "")}
          </div>
          <a
            className="d-inline-block py-2"
            href="https://app.petpalsfinder.com/account"
          >
            Create or manage a PetPals account
          </a>
        </div>
      </div>
    );
  }
}
