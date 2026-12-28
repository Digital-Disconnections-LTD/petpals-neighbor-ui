import { Component } from "inferno";
import { signIn } from "../../services/petpals-session";
import { HtmlTags } from "../common/html-tags";

export class Login extends Component {
  render() {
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
          <button
            type="button"
            className="btn btn-light rounded-pill w-100 py-2 fw-semibold"
            onClick={event => signIn(event)}
          >
            Continue to PetPals Finder
          </button>
        </div>
      </div>
    );
  }
}
