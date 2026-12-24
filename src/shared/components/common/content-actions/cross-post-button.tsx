import { Link } from "inferno-router";
import { I18NextService } from "../../../services";
import { Icon } from "../icon";
import { CrossPostParams } from "@utils/types";
import { InfernoNode } from "inferno";

export default function CrossPostButton(props: CrossPostParams): InfernoNode {
  return (
    <Link
      className="dropdown-item"
      to={{
        pathname: "/create_post",
        state: props,
      }}
      aria-label={I18NextService.i18n.t("cross_post")}
    >
      <Icon icon="copy" inline /> {I18NextService.i18n.t("cross_post")}
    </Link>
  );
}
