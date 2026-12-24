import { Component } from "inferno";
import { Post } from "lemmy-js-client";
import { publicLink, safePreviewImage } from "./neighbor-links";

interface LinkPreviewProps {
  url?: string;
  title?: string;
  description?: string;
  image?: string;
  onRemove?: () => void;
}

export function LinkPreview(props: LinkPreviewProps) {
  const link = publicLink(props.url);
  if (!link) return null;
  const image = safePreviewImage(props.image);
  return (
    <div className="post-metadata-card card border-secondary my-2">
      <a
        href={link.href}
        rel="noopener noreferrer"
        className="card-body text-body text-decoration-none d-block"
      >
        {image && (
          <img
            src={image}
            loading="lazy"
            alt=""
            className="img-fluid rounded mb-2"
          />
        )}
        <small className="text-muted d-block text-break">{link.hostname}</small>
        <strong className="d-block text-break">
          {typeof props.title === "string" && props.title
            ? props.title
            : link.hostname}
        </strong>
        {typeof props.description === "string" && props.description && (
          <div className="small text-muted text-break">{props.description}</div>
        )}
      </a>
      {props.onRemove && (
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm m-2 align-self-end"
          onClick={props.onRemove}
        >
          Remove link
        </button>
      )}
    </div>
  );
}

export class MetadataCard extends Component<{
  post: Post;
  hideImage?: boolean;
}> {
  render() {
    const { post, hideImage } = this.props;
    if (post.removed || post.deleted) return null;
    return (
      <LinkPreview
        url={post.url}
        title={post.embed_title}
        description={post.embed_description}
        image={hideImage ? undefined : post.thumbnail_url}
      />
    );
  }
}
