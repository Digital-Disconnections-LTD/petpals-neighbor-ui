// PetPals Neighbor modification. Only the site's own editorial
// format gets this layout. Unrecognized or edited markdown stays with Lemmy.
import { PostView } from "lemmy-js-client";
import { bubble, glyph, storyPath } from "../home/neighbor";
import "./neighbor-article.css";

function publicationDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function neighborArticle(view: PostView) {
  const { post, community } = view;
  if (!storyPath(view) || !post.body || post.nsfw || community.nsfw) {
    return undefined;
  }
  const parts = post.body.split("\n\n");
  if (parts.length !== 6) return undefined;
  const [summary, citation, image, credit, detail, published] = parts;
  const source = citation.match(/ · \[([^\]]+)\]\(<(https:\/\/[^<>\s]+)>\)$/);
  const photo = image.match(
    /^!\[([^\]]*)\]\((https:\/\/petpalsneighbors\.com\/images\/[\w.-]+)\)$/,
  );
  const owner = credit.match(/^\[([^\]]+)\]\(<(https:\/\/[^<>\s]+)>\) · (.+)$/);
  const dates = published.match(
    /^Published (\d{4}-\d{2}-\d{2}) · Source published (\d{4}-\d{2}-\d{2})$/,
  );
  if (
    !source ||
    !photo ||
    !owner ||
    !dates ||
    photo[2] !== post.thumbnail_url
  ) {
    return undefined;
  }

  return (
    <article id="postContent" className="pp-article">
      <a className="pp-article-group" href={"/c/" + community.name}>
        {bubble(community.name)}p/{community.title}
      </a>
      <h1>{post.name}</h1>
      <p className="pp-byline">
        By PetPals Neighbor · Published{" "}
        <time dateTime={dates[1]}>{publicationDate(dates[1])}</time>
      </p>
      <figure>
        <img src={photo[2]} alt={photo[1]} />
        <figcaption>
          <a href={owner[2]} rel="noreferrer">
            {owner[1]}
          </a>{" "}
          · {owner[3]}
        </figcaption>
      </figure>
      <p>{summary}</p>
      <p>{detail}</p>
      <p className="pp-citation">
        <a href={source[2]} rel="noreferrer">
          {source[1]} {glyph("out")}
        </a>
        {" · Source published "}
        <time dateTime={dates[2]}>{publicationDate(dates[2])}</time>
      </p>
    </article>
  );
}
