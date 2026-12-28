import { Component } from "inferno";
import { UserService } from "../../services";
import { Login } from "../home/login";

// Keep the protected URL in place so the same tab can return after sign-in.
// The server skips the protected data fetch for a guest.
export default class AuthGuard extends Component {
  render() {
    return UserService.Instance.myUserInfo ? this.props.children : <Login />;
  }
}
