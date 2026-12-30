import { httpExternalPath } from "@utils/env";
import { htmlToText } from "html-to-text";
import { Component } from "inferno";
import { Helmet } from "inferno-helmet";
import { md } from "../../markdown";
import { I18NextService } from "../../services";

interface HtmlTagsProps {
  title: string;
  path: string;
  canonicalPath?: string;
  socialUrl?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
}

/// Taken from https://metatags.io/
export class HtmlTags extends Component<HtmlTagsProps, any> {
  render() {
    const url = this.props.socialUrl ?? httpExternalPath(this.props.path);
    const canonicalUrl =
      this.props.canonicalPath ?? httpExternalPath(this.props.path);
    const { noIndex, title, description } = this.props;
    const image = noIndex ? undefined : this.props.image;
    const desc =
      !noIndex && description
        ? htmlToText(md.renderInline(description), {
            wordwrap: false,
            selectors: [
              { selector: "a", options: { ignoreHref: true } },
              { selector: "img", format: "skip" },
            ],
          })
            .replace(/\s+/g, " ")
            .trim()
        : undefined;

    return (
      <Helmet title={this.props.title}>
        <html lang={I18NextService.i18n.resolvedLanguage} />

        <meta property="og:site_name" content="PetPals Neighbor" />
        <meta property="og:title" content={title} />
        <meta name="twitter:title" content={title} />
        <meta property="og:url" content={url} />
        <meta name="twitter:url" content={url} />

        {noIndex ? (
          <meta name="robots" content="noindex, nofollow" />
        ) : (
          <link rel="canonical" href={canonicalUrl} />
        )}

        <meta property="og:type" content="website" />
        <meta
          name="twitter:card"
          content={image ? "summary_large_image" : "summary"}
        />

        {/* Helmet serializes undefined attributes as bare names. Keep the
            name and property variants separate so it keeps all three tags. */}
        {desc && <meta name="description" content={desc} />}
        {desc && <meta property="og:description" content={desc} />}
        {desc && <meta name="twitter:description" content={desc} />}
        {image && <meta property="og:image" content={image} />}
        {image && <meta name="twitter:image" content={image} />}
      </Helmet>
    );
  }
}
