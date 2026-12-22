import { setIsoData } from "@utils/app";
import { Component } from "inferno";
import { Link } from "inferno-router";
import { IsoDataOptionalSite } from "../../interfaces";
import { I18NextService } from "../../services";

export class ErrorPage extends Component<any, any> {
  private isoData: IsoDataOptionalSite = setIsoData(this.context);

  constructor(props: any, context: any) {
    super(props, context);
  }

  render() {
    const { errorPageData } = this.isoData;

    return (
      <div className="error-page container-lg text-center">
        <h1>
          {errorPageData
            ? I18NextService.i18n.t("error_page_title")
            : I18NextService.i18n.t("not_found_page_title")}
        </h1>
        <p>
          {errorPageData
            ? "We couldn’t open this page."
            : "This page is no longer available."}
        </p>
        <Link to="/" replace>
          Return to Neighbor
        </Link>
        {errorPageData && (
          <p>
            <a href="https://petpalsfinder.com/neighbor/support">
              Contact PetPals support
            </a>
          </p>
        )}
      </div>
    );
  }
}
