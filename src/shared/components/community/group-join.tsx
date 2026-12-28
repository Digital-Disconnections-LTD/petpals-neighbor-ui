import { signIn } from "../../services/petpals-session";
import { Component } from "inferno";
import { Community, SubscribedType } from "lemmy-js-client";
import { HttpService, UserService } from "../../services";
import { toast } from "../../toast";

interface Props {
  community: Community;
  subscribed: SubscribedType;
  compact?: boolean;
}

export class GroupJoin extends Component<Props, { busy: boolean }> {
  state = { busy: false };

  async toggle() {
    if (this.state.busy) return;
    this.setState({ busy: true });
    try {
      const result = await HttpService.client.followCommunity({
        community_id: this.props.community.id,
        follow: this.props.subscribed === "NotSubscribed",
      });
      if (result.state !== "success") throw new Error("follow");
      // Refresh all cards from this group, as well as the signed-in subscriptions rail.
      window.location.reload();
    } catch {
      this.setState({ busy: false });
      toast("Couldn’t update this group. Please try again.", "danger");
    }
  }

  render() {
    const { community, subscribed, compact } = this.props;
    if (
      community.deleted ||
      community.removed ||
      (compact && subscribed !== "NotSubscribed")
    )
      return null;
    if (!UserService.Instance.myUserInfo) {
      return (
        <a
          className="pp-join"
          aria-label={"Join " + community.title}
          href="/login"
          onClick={event => signIn(event, "/c/" + community.name)}
        >
          Join
        </a>
      );
    }
    const joined = subscribed !== "NotSubscribed";
    return (
      <button
        type="button"
        className="pp-join"
        aria-pressed={joined}
        aria-label={(joined ? "Leave " : "Join ") + community.title}
        disabled={this.state.busy}
        onClick={() => this.toggle()}
      >
        {subscribed === "Pending" ? "Requested" : joined ? "Joined" : "Join"}
      </button>
    );
  }
}
