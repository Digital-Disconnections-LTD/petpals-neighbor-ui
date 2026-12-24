import { directMedia } from "./direct-media";
import "./neighbor-actions.css";
import { InlineVideo } from "./inline-video";
import { GameLauncher, gameForPost } from "../home/neighbor-games";
import { GroupJoin } from "../community/group-join";
import { bubble, glyph, storyPath } from "../home/neighbor";
import { myAuth, setIsoData } from "@utils/app";
import { canShare, share } from "@utils/browser";
import { getExternalHost } from "@utils/env";
import { futureDaysToUnixTime, hostname, numToSI } from "@utils/helpers";
import { isImage, isVideo } from "@utils/media";
import { canAdmin, canMod } from "@utils/roles";
import classNames from "classnames";
import { Component, linkEvent } from "inferno";
import { Link } from "inferno-router";
import { T } from "inferno-i18next-dess";
import {
  AddAdmin,
  AddModToCommunity,
  BanFromCommunity,
  BanPerson,
  BlockPerson,
  CommunityModeratorView,
  CreatePostLike,
  CreatePostReport,
  DeletePost,
  EditPost,
  FeaturePost,
  HidePost,
  Language,
  LocalUserVoteDisplayMode,
  LockPost,
  MarkPostAsRead,
  PersonView,
  PostResponse,
  PostView,
  PurgePerson,
  PurgePost,
  RemovePost,
  SavePost,
  TransferCommunity,
} from "lemmy-js-client";
import { relTags, torrentHelpUrl } from "../../config";
import { IsoDataOptionalSite, VoteContentType } from "../../interfaces";
import { mdToHtml, mdToHtmlInline } from "../../markdown";
import { I18NextService, UserService } from "../../services";
import { tippyMixin } from "../mixins/tippy-mixin";
import { Icon } from "../common/icon";
import { MomentTime } from "../common/moment-time";
import { PictrsImage } from "../common/pictrs-image";
import { UserBadges } from "../common/user-badges";
import { VoteButtonsCompact } from "../common/vote-buttons";
import { CommunityLink } from "../community/community-link";
import { PersonListing } from "../person/person-listing";
import { MetadataCard } from "./metadata-card";
import {
  publicLink,
  publicShareLink,
  redditDraft,
  safePreviewImage,
} from "./neighbor-links";
import { PostForm } from "./post-form";
import { BanUpdateForm } from "../common/modal/mod-action-form-modal";
import PostActionDropdown from "../common/content-actions/post-action-dropdown";
import { CrossPostParams } from "@utils/types";
import { RequestState } from "../../services/HttpService";
import { toast } from "../../toast";
import isMagnetLink, {
  extractMagnetLinkDownloadName,
} from "@utils/media/is-magnet-link";

// Keep the SSR markup stable. Only offer the native sheet on supporting devices.
function enableDeviceShare(button: HTMLButtonElement | null) {
  if (button) button.hidden = !canShare();
}

type PostListingState = {
  showEdit: boolean;
  imageExpanded: boolean;
  viewSource: boolean;
  showAdvanced: boolean;
  showBody: boolean;
  loading: boolean;
};

interface PostListingProps {
  article?: import("inferno").InfernoNode;
  post_view: PostView;
  crossPosts?: PostView[];
  moderators?: CommunityModeratorView[];
  admins?: PersonView[];
  allLanguages: Language[];
  siteLanguages: number[];
  showCommunity?: boolean;
  /**
   * Controls whether to show both the body *and* the metadata preview card
   */
  showBody?: boolean;
  hideImage?: boolean;
  enableDownvotes?: boolean;
  voteDisplayMode: LocalUserVoteDisplayMode;
  enableNsfw?: boolean;
  viewOnly?: boolean;
  onPostEdit(form: EditPost): Promise<RequestState<PostResponse>>;
  onPostVote(form: CreatePostLike): Promise<RequestState<PostResponse>>;
  onPostReport(form: CreatePostReport): Promise<void>;
  onBlockPerson(form: BlockPerson): Promise<void>;
  onLockPost(form: LockPost): Promise<void>;
  onDeletePost(form: DeletePost): Promise<void>;
  onRemovePost(form: RemovePost): Promise<void>;
  onSavePost(form: SavePost): Promise<void>;
  onFeaturePost(form: FeaturePost): Promise<void>;
  onPurgePerson(form: PurgePerson): Promise<void>;
  onPurgePost(form: PurgePost): Promise<void>;
  onBanPersonFromCommunity(form: BanFromCommunity): Promise<void>;
  onBanPerson(form: BanPerson): Promise<void>;
  onAddModToCommunity(form: AddModToCommunity): Promise<void>;
  onAddAdmin(form: AddAdmin): Promise<void>;
  onTransferCommunity(form: TransferCommunity): Promise<void>;
  onMarkPostAsRead(form: MarkPostAsRead): void;
  onHidePost(form: HidePost): Promise<void>;
  onScrollIntoCommentsClick?(e: MouseEvent): void;
}

@tippyMixin
export class PostListing extends Component<PostListingProps, PostListingState> {
  private readonly isoData: IsoDataOptionalSite = setIsoData(this.context);
  state: PostListingState = {
    showEdit: false,
    imageExpanded: false,
    viewSource: false,
    showAdvanced: false,
    showBody: false,
    loading: false,
  };

  constructor(props: any, context: any) {
    super(props, context);

    this.handleEditPost = this.handleEditPost.bind(this);
    this.handleEditCancel = this.handleEditCancel.bind(this);
    this.handleEditClick = this.handleEditClick.bind(this);
    this.handleReport = this.handleReport.bind(this);
    this.handleRemove = this.handleRemove.bind(this);
    this.handleSavePost = this.handleSavePost.bind(this);
    this.handleBlockPerson = this.handleBlockPerson.bind(this);
    this.handleDeletePost = this.handleDeletePost.bind(this);
    this.handleModLock = this.handleModLock.bind(this);
    this.handleModFeaturePostCommunity =
      this.handleModFeaturePostCommunity.bind(this);
    this.handleModFeaturePostLocal = this.handleModFeaturePostLocal.bind(this);
    this.handleAppointCommunityMod = this.handleAppointCommunityMod.bind(this);
    this.handleAppointAdmin = this.handleAppointAdmin.bind(this);
    this.handleTransferCommunity = this.handleTransferCommunity.bind(this);
    this.handleModBanFromCommunity = this.handleModBanFromCommunity.bind(this);
    this.handleModBanFromSite = this.handleModBanFromSite.bind(this);
    this.handlePurgePerson = this.handlePurgePerson.bind(this);
    this.handlePurgePost = this.handlePurgePost.bind(this);
    this.handleHidePost = this.handleHidePost.bind(this);
  }

  unlisten = () => {};

  componentWillMount(): void {
    if (
      UserService.Instance.myUserInfo &&
      !this.isoData.showAdultConsentModal
    ) {
      const { auto_expand, blur_nsfw } =
        UserService.Instance.myUserInfo.local_user_view.local_user;
      this.setState({
        imageExpanded:
          !!this.props.showBody &&
          auto_expand &&
          !(blur_nsfw && this.postView.post.nsfw),
      });
    }

    // Leave edit mode on navigation
    this.unlisten = this.context.router.history.listen(() => {
      if (this.state.showEdit) {
        this.setState({ showEdit: false });
      }
    });
  }

  componentWillUnmount(): void {
    this.unlisten();
  }

  get postView(): PostView {
    return this.props.post_view;
  }

  render() {
    const post = this.postView.post;
    const media = directMedia(
      this.postView,
      !!this.props.hideImage || !!this.isoData.showAdultConsentModal,
      !!this.props.showBody,
    );

    return (
      <div className="post-listing mt-2">
        {!this.state.showEdit ? (
          <>
            {this.props.article ?? (
              <>
                {this.listing(media)}
                {!media &&
                  this.state.imageExpanded &&
                  !this.props.hideImage &&
                  safePreviewImage(post.url) &&
                  this.img}
                {this.showBody &&
                  post.url &&
                  isMagnetLink(post.url) &&
                  this.torrentHelp()}
                {!media && this.showBody && publicLink(post.url) && (
                  <MetadataCard
                    post={post}
                    hideImage={
                      this.props.hideImage ||
                      this.isoData.showAdultConsentModal ||
                      post.nsfw ||
                      this.postView.community.nsfw
                    }
                  />
                )}
                {this.showBody && this.body()}
              </>
            )}
            {this.props.showBody && this.commentsLine()}
          </>
        ) : (
          <PostForm
            post_view={this.postView}
            crossPosts={this.props.crossPosts}
            onEdit={this.handleEditPost}
            onCancel={this.handleEditCancel}
            enableNsfw={this.props.enableNsfw}
            enableDownvotes={this.props.enableDownvotes}
            voteDisplayMode={this.props.voteDisplayMode}
            allLanguages={this.props.allLanguages}
            siteLanguages={this.props.siteLanguages}
            loading={this.state.loading}
            isNsfwCommunity={this.postView.community.nsfw}
          />
        )}
      </div>
    );
  }

  body() {
    const body = this.postView.post.body;
    return body ? (
      <article id="postContent" className="col-12 card my-2 p-2">
        {this.state.viewSource ? (
          <pre>{body}</pre>
        ) : (
          <div
            className="md-div"
            dangerouslySetInnerHTML={mdToHtml(body, () => this.forceUpdate())}
          />
        )}
      </article>
    ) : (
      <></>
    );
  }

  torrentHelp() {
    return (
      <div className="alert alert-info small my-2" role="alert">
        <Icon icon="info" classes="icon-inline me-2" />
        <T parent="span" i18nKey="torrent_help">
          #
          <a className="alert-link" rel={relTags} href={torrentHelpUrl}>
            #
          </a>
        </T>
      </div>
    );
  }

  get img() {
    if (this.isoData.showAdultConsentModal) {
      return <></>;
    }

    // Use the full-size image for expands
    const post = this.postView.post;
    const url = post.url;
    const thumbnail = safePreviewImage(post.thumbnail_url);
    const imageSrc =
      safePreviewImage(url && isImage(url) ? url : undefined) || thumbnail;

    if (imageSrc) {
      return (
        <>
          <div className="offset-sm-3 my-2 d-none d-sm-block">
            <a href={imageSrc} className="d-inline-block">
              <PictrsImage src={imageSrc} alt={post.alt_text} />
            </a>
          </div>
          <div className="my-2 d-block d-sm-none">
            <button
              type="button"
              className="p-0 border-0 bg-transparent d-inline-block"
              onClick={linkEvent(this, this.handleImageExpandClick)}
            >
              <PictrsImage src={imageSrc} alt={post.alt_text} />
            </button>
          </div>
        </>
      );
    }

    return <></>;
  }

  imgThumb(src: string) {
    const pv = this.postView;
    return (
      <PictrsImage
        src={src}
        thumbnail
        alt={pv.post.alt_text}
        nsfw={pv.post.nsfw || pv.community.nsfw}
      />
    );
  }

  thumbnail() {
    const post = this.postView.post;
    const url = post.url;
    const thumbnail = safePreviewImage(post.thumbnail_url);

    if (!this.props.hideImage && url && isImage(url) && thumbnail) {
      return (
        <button
          type="button"
          className="thumbnail rounded overflow-hidden d-inline-block position-relative p-0 border-0 bg-transparent"
          data-tippy-content={I18NextService.i18n.t("expand_here")}
          onClick={linkEvent(this, this.handleImageExpandClick)}
          aria-label={I18NextService.i18n.t("expand_here")}
        >
          {this.imgThumb(thumbnail)}
          <Icon
            icon="image"
            classes="d-block text-white position-absolute end-0 top-0 mini-overlay text-opacity-75 text-opacity-100-hover"
          />
        </button>
      );
    } else if (!this.props.hideImage && url && thumbnail && !isVideo(url)) {
      return (
        <a
          className="thumbnail rounded overflow-hidden d-inline-block position-relative p-0 border-0"
          href={url}
          rel={relTags}
          title={url}
          target={this.linkTarget}
        >
          {this.imgThumb(thumbnail)}
          <Icon
            icon="external-link"
            classes="d-block text-white position-absolute end-0 top-0 mini-overlay text-opacity-75 text-opacity-100-hover"
          />
        </a>
      );
    } else if (url) {
      if ((!this.props.hideImage && isVideo(url)) || post.embed_video_url) {
        return (
          <a
            className={classNames(
              "thumbnail rounded",
              thumbnail
                ? "overflow-hidden d-inline-block position-relative p-0 border-0"
                : "text-body bg-light d-flex justify-content-center",
            )}
            href={url}
            title={url}
            rel={relTags}
            data-tippy-content={I18NextService.i18n.t("expand_here")}
            onClick={linkEvent(this, this.handleImageExpandClick)}
            aria-label={I18NextService.i18n.t("expand_here")}
            target={this.linkTarget}
          >
            {thumbnail && this.imgThumb(thumbnail)}
            <Icon
              icon="video"
              classes={
                thumbnail
                  ? "d-block text-white position-absolute end-0 top-0 mini-overlay text-opacity-75 text-opacity-100-hover"
                  : "d-flex align-items-center"
              }
            />
          </a>
        );
      } else {
        return (
          <a
            className="text-body"
            href={url}
            title={url}
            rel={relTags}
            target={this.linkTarget}
          >
            <div className="thumbnail rounded bg-light d-flex justify-content-center">
              <Icon icon="external-link" classes="d-flex align-items-center" />
            </div>
          </a>
        );
      }
    } else {
      return (
        <Link
          className="text-body"
          to={`/post/${post.id}`}
          title={I18NextService.i18n.t("comments")}
        >
          <div className="thumbnail rounded bg-light d-flex justify-content-center">
            <Icon icon="message-square" classes="d-flex align-items-center" />
          </div>
        </Link>
      );
    }
  }

  createdLine() {
    const pv = this.postView;

    return (
      <div className="small mb-1 mb-md-0">
        <PersonListing person={pv.creator} />
        <UserBadges
          classNames="ms-1"
          isMod={pv.creator_is_moderator}
          isAdmin={pv.creator_is_admin}
          isBannedFromCommunity={pv.creator_banned_from_community}
        />
        {this.props.showCommunity && (
          <>
            {" "}
            {I18NextService.i18n.t("to")}{" "}
            <CommunityLink community={pv.community} />
          </>
        )}
        {pv.post.language_id !== 0 && (
          <span className="mx-1 badge text-bg-light">
            {
              this.props.allLanguages.find(
                lang => lang.id === pv.post.language_id,
              )?.name
            }
          </span>
        )}{" "}
        · <MomentTime published={pv.post.published} updated={pv.post.updated} />
      </div>
    );
  }

  get postLink() {
    const post = this.postView.post;
    return (
      <Link
        className={`d-inline ${
          !post.featured_community && !post.featured_local
            ? "link-dark"
            : "link-primary"
        }`}
        to={`/post/${post.id}`}
        title={I18NextService.i18n.t("comments")}
      >
        <span
          className="d-inline"
          dangerouslySetInnerHTML={mdToHtmlInline(post.name)}
        />
      </Link>
    );
  }

  postTitleLine() {
    const post = this.postView.post;
    const url = post.url;

    return (
      <>
        <div className="post-title">
          <h1 className="h5 d-inline text-break">
            {url && this.props.showBody ? (
              <a
                className={
                  !post.featured_community && !post.featured_local
                    ? "link-dark"
                    : "link-primary"
                }
                href={url}
                title={url}
                rel={relTags}
                dangerouslySetInnerHTML={mdToHtmlInline(post.name)}
              ></a>
            ) : (
              this.postLink
            )}
          </h1>

          {post.removed && (
            <small className="ms-2 badge text-bg-secondary">
              {I18NextService.i18n.t("removed")}
            </small>
          )}

          {post.deleted && (
            <small
              className="unselectable pointer ms-2 text-muted fst-italic"
              data-tippy-content={I18NextService.i18n.t("deleted")}
            >
              <Icon icon="trash" classes="icon-inline text-danger" />
            </small>
          )}

          {post.locked && (
            <small
              className="unselectable pointer ms-2 text-muted fst-italic"
              data-tippy-content={I18NextService.i18n.t("locked")}
            >
              <Icon icon="lock" classes="icon-inline text-danger" />
            </small>
          )}

          {post.featured_community && (
            <small
              className="unselectable pointer ms-2 text-muted fst-italic"
              data-tippy-content={I18NextService.i18n.t(
                "featured_in_community",
              )}
              aria-label={I18NextService.i18n.t("featured_in_community")}
            >
              <Icon icon="pin" classes="icon-inline text-primary" />
            </small>
          )}

          {post.featured_local && (
            <small
              className="unselectable pointer ms-2 text-muted fst-italic"
              data-tippy-content={I18NextService.i18n.t("featured_in_local")}
              aria-label={I18NextService.i18n.t("featured_in_local")}
            >
              <Icon icon="pin" classes="icon-inline text-secondary" />
            </small>
          )}

          {post.nsfw && (
            <small className="ms-2 badge text-bg-danger">
              {I18NextService.i18n.t("nsfw")}
            </small>
          )}
        </div>
        {this.props.showBody && url && !publicLink(url) && this.urlLine()}
      </>
    );
  }

  urlLine() {
    const post = this.postView.post;
    const url = post.url;

    if (url) {
      // If its a torrent link, extract the download name
      const linkName = isMagnetLink(url)
        ? extractMagnetLinkDownloadName(url)
        : !(hostname(url) === getExternalHost())
          ? hostname(url)
          : null;

      if (linkName) {
        return (
          <p className="small m-0">
            {url && !(hostname(url) === getExternalHost()) && (
              <a
                className="fst-italic link-dark link-opacity-75 link-opacity-100-hover"
                href={url}
                title={url}
                rel={relTags}
              >
                {linkName}
              </a>
            )}
          </p>
        );
      }
    }
  }

  duplicatesLine() {
    const dupes = this.props.crossPosts;
    return dupes && dupes.length > 0 ? (
      <ul className="list-inline mb-1 small text-muted">
        <>
          <li className="list-inline-item me-2">
            {I18NextService.i18n.t("cross_posted_to")}
          </li>
          {dupes.map(pv => (
            <li key={pv.post.id} className="list-inline-item me-2">
              <Link to={`/post/${pv.post.id}`}>
                {pv.community.local
                  ? pv.community.name
                  : `${pv.community.name}@${hostname(pv.community.actor_id)}`}
              </Link>
            </li>
          ))}
        </>
      </ul>
    ) : (
      <></>
    );
  }

  commentsLine() {
    const {
      admins,
      moderators,
      showBody,
      onPostVote,
      enableDownvotes,
      voteDisplayMode,
    } = this.props;
    const {
      post: { id, body },
      my_vote,
      counts,
    } = this.postView;
    const showMore = !!UserService.Instance.myUserInfo && this.isInteractable;
    const showSource = showBody && !!body && !this.props.article;
    const shareUrl = publicShareLink(this.postView, this.isoData.site_res);

    return (
      <div className="pp-actions">
        {this.isInteractable &&
          (UserService.Instance.myUserInfo ? (
            <span className="pp-votes">
              <VoteButtonsCompact
                voteContentType={VoteContentType.Post}
                id={id}
                onVote={onPostVote}
                counts={counts}
                enableDownvotes={enableDownvotes}
                voteDisplayMode={voteDisplayMode}
                myVote={my_vote}
              />
            </span>
          ) : (
            <a
              className="pp-guest-vote"
              href={"/login?prev=/post/" + id}
              aria-label="Log in to vote"
            >
              {glyph("up")}
              {numToSI(counts.score)}
              {enableDownvotes && glyph("down")}
            </a>
          ))}
        {this.commentsButton}
        {shareUrl && (
          <div className="dropdown pp-share">
            <button
              type="button"
              className="pp-share-trigger"
              aria-label="Share"
              aria-expanded="false"
              data-bs-toggle="dropdown"
            >
              {glyph("share")}
              <span>Share</span>
            </button>
            <div className="dropdown-menu" aria-label="Sharing options">
              <button
                type="button"
                className="dropdown-item"
                ref={enableDeviceShare}
                hidden
                onClick={linkEvent(this, this.handleShare)}
              >
                {glyph("share")} Share via device
              </button>
              <button
                type="button"
                className="dropdown-item"
                aria-label="Copy link"
                onClick={linkEvent(this, this.handleCopyLink)}
              >
                <Icon icon="link" inline /> Copy link
              </button>
              <a
                className="dropdown-item"
                href={redditDraft(this.postView, this.isoData.site_res)}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
              >
                {glyph("out")} Share to Reddit
              </a>
            </div>
          </div>
        )}
        {this.isInteractable &&
          (UserService.Instance.myUserInfo ? (
            <button
              type="button"
              className="pp-save"
              aria-label={this.postView.saved ? "Unsave" : "Save"}
              aria-pressed={this.postView.saved}
              onClick={this.handleSavePost}
            >
              {glyph("save")}
              <span>{this.postView.saved ? "Saved" : "Save"}</span>
            </button>
          ) : (
            <a
              href={"/login?prev=/post/" + id}
              className="pp-save"
              aria-label="Log in to save"
            >
              {glyph("save")}
              <span>Save</span>
            </a>
          ))}
        {showSource && !showMore && this.viewSourceButton()}

        {showMore && (
          <PostActionDropdown
            postView={this.postView}
            admins={admins}
            moderators={moderators}
            crossPostParams={shareUrl ? this.crossPostParams : undefined}
            sourceAction={showSource ? this.viewSourceButton(true) : undefined}
            onReport={this.handleReport}
            onBlock={this.handleBlockPerson}
            onEdit={this.handleEditClick}
            onDelete={this.handleDeletePost}
            onLock={this.handleModLock}
            onFeatureCommunity={this.handleModFeaturePostCommunity}
            onFeatureLocal={this.handleModFeaturePostLocal}
            onRemove={this.handleRemove}
            onBanFromCommunity={this.handleModBanFromCommunity}
            onAppointCommunityMod={this.handleAppointCommunityMod}
            onTransferCommunity={this.handleTransferCommunity}
            onBanFromSite={this.handleModBanFromSite}
            onPurgeUser={this.handlePurgePerson}
            onPurgeContent={this.handlePurgePost}
            onAppointAdmin={this.handleAppointAdmin}
            onHidePost={this.handleHidePost}
          />
        )}
      </div>
    );
  }

  public get linkTarget(): string {
    return UserService.Instance.myUserInfo?.local_user_view.local_user
      .open_links_in_new_tab
      ? "_blank"
      : // _self is the default target on links when the field is not specified
        "_self";
  }

  get commentsButton() {
    const pv = this.postView;
    const title = I18NextService.i18n.t("number_of_comments", {
      count: Number(pv.counts.comments),
      formattedCount: Number(pv.counts.comments),
    });

    return (
      <Link
        className="pp-comment"
        title={title}
        aria-label={title}
        to={`/post/${pv.post.id}?scrollToComments=true`}
        data-tippy-content={title}
        onClick={this.props.onScrollIntoCommentsClick}
      >
        {glyph("chat")}
        {numToSI(pv.counts.comments)}
        {this.unreadCount && (
          <>
            {" "}
            <span className="fst-italic">
              ({this.unreadCount} {I18NextService.i18n.t("new")})
            </span>
          </>
        )}
      </Link>
    );
  }

  get unreadCount(): number | undefined {
    const pv = this.postView;
    return pv.unread_comments === pv.counts.comments || pv.unread_comments === 0
      ? undefined
      : pv.unread_comments;
  }

  viewSourceButton(inMenu = false) {
    return (
      <button
        className={
          inMenu
            ? "dropdown-item"
            : "btn btn-sm btn-link btn-animate text-muted py-0"
        }
        onClick={linkEvent(this, this.handleViewSource)}
        data-tippy-content={I18NextService.i18n.t("view_source")}
        aria-label={I18NextService.i18n.t("view_source")}
      >
        <Icon
          icon="file-text"
          classes={classNames({ "text-success": this.state.viewSource })}
          inline
        />
        {inMenu && I18NextService.i18n.t("view_source")}
      </button>
    );
  }

  listing(media?: ReturnType<typeof directMedia>) {
    const video = media?.video;
    const { post: p, community: c, creator } = this.postView;
    const story = storyPath(this.postView);
    const detail = `/post/${p.id}`;
    const safe =
      !p.nsfw && !c.nsfw && !p.removed && !p.deleted && !this.props.hideImage;
    const game =
      safe && !this.isoData.showAdultConsentModal && gameForPost(this.postView);
    const photo =
      !game &&
      safe &&
      (story || safePreviewImage(p.url)) &&
      (safePreviewImage(p.thumbnail_url) || safePreviewImage(p.url));
    const player = video && (
      <InlineVideo
        key={video}
        src={video}
        title={p.alt_text || p.name}
        poster={safePreviewImage(p.thumbnail_url)}
      />
    );
    const preview = safe && p.body?.split("\n")[0];
    const credit =
      story && p.body?.match(/· \[([^\]]+)\]\(<(https:\/\/[^>]+)>\)/);
    if (this.props.showBody)
      return (
        <article className="pp-detail">
          {this.createdLine()}
          {this.postTitleLine()}
          {game && <GameLauncher game={game} />}
          {media?.image ? (
            <a
              className="pp-direct-image"
              href={media.image}
              rel={relTags}
              target={this.linkTarget}
            >
              <PictrsImage src={media.image} alt={p.alt_text || p.name} />
            </a>
          ) : (
            player ||
            (!story && p.url && !publicLink(p.url) && this.thumbnail())
          )}
          {this.duplicatesLine()}
        </article>
      );
    return (
      <article className="pp-post">
        <div className="pp-meta">
          <a href={"/c/" + c.name}>
            {bubble(c.name)}p/{c.title}
          </a>
          {!story && (
            <>
              <span>·</span>
              <PersonListing person={creator} />
              <UserBadges
                isMod={this.postView.creator_is_moderator}
                isBannedFromCommunity={
                  this.postView.creator_banned_from_community
                }
              />
            </>
          )}
          <span>·</span>
          <time dateTime={p.published}>
            {new Date(p.published).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
          {this.props.showCommunity && (
            <GroupJoin
              community={c}
              subscribed={this.postView.subscribed}
              compact
            />
          )}
        </div>
        {story && safe ? (
          <h2>
            <a href={detail}>{p.name}</a>
          </h2>
        ) : (
          this.postTitleLine()
        )}
        {game && (
          <a
            href={detail}
            className="pp-shot pp-game-preview"
            aria-label={"Discuss " + game.name}
          >
            <img
              src={"/assets/games/" + game.slug + "-cover.webp"}
              loading="lazy"
              alt=""
            />
          </a>
        )}
        {player ||
          (photo ? (
            <a href={detail} className="pp-shot" aria-label={"Read " + p.name}>
              <img
                src={photo}
                loading="lazy"
                alt={
                  p.alt_text ||
                  (story && p.body?.match(/!\[([^\]]*)\]/)?.[1]) ||
                  ""
                }
              />
            </a>
          ) : (
            (!publicLink(p.url) || safePreviewImage(p.url)) &&
            !safe &&
            !p.removed &&
            !p.deleted &&
            p.thumbnail_url &&
            this.thumbnail()
          ))}
        {!game &&
          !story &&
          !player &&
          publicLink(p.url) &&
          !safePreviewImage(p.url) &&
          !p.removed &&
          !p.deleted && (
            <MetadataCard
              post={p}
              hideImage={!safe || this.isoData.showAdultConsentModal}
            />
          )}
        {preview && (
          <a href={detail} className="pp-preview">
            {story ? preview.split(/(?<=[.!?])\s/)[0] : preview}
          </a>
        )}
        {credit ? (
          <a href={credit[2]} rel="noreferrer" className="pp-credit">
            {credit[1]} {glyph("out")}
          </a>
        ) : (
          !publicLink(p.url) && this.urlLine()
        )}
        {this.commentsLine()}
        {this.duplicatesLine()}
      </article>
    );
  }

  handleEditClick() {
    this.setState({ showEdit: true });
  }

  handleEditCancel() {
    this.setState({ showEdit: false });
  }

  // The actual editing is done in the receive for post
  async handleEditPost(form: EditPost) {
    this.setState({ loading: true });
    const res = await this.props.onPostEdit(form);

    if (res.state === "success") {
      toast(I18NextService.i18n.t("edited_post"));
      this.setState({ loading: false, showEdit: false });
    } else if (res.state === "failed") {
      toast(I18NextService.i18n.t(res.err.name), "danger");
      this.setState({ loading: false });
    }
  }

  handleCopyLink(i: PostListing) {
    const link = publicShareLink(i.postView, i.isoData.site_res);
    if (!link) return;
    if (!navigator.clipboard) {
      window.prompt("Copy link", link);
      return;
    }
    navigator.clipboard.writeText(link).then(
      () => toast("Link copied"),
      () => window.prompt("Copy link", link),
    );
  }

  async handleShare(i: PostListing) {
    const link = publicShareLink(i.postView, i.isoData.site_res);
    if (!link) return;
    const data = { title: i.postView.post.name, url: link };
    try {
      if (canShare(data)) {
        await share(data);
        return;
      }
    } catch (error) {
      // Dismissing the sheet must not put anything on the clipboard.
      if (error instanceof Error && error.name === "AbortError") return;
    }
    window.prompt("Copy link", link);
  }

  handleReport(reason: string) {
    return this.props.onPostReport({
      post_id: this.postView.post.id,
      reason,
    });
  }

  handleBlockPerson() {
    return this.props.onBlockPerson({
      person_id: this.postView.creator.id,
      block: true,
    });
  }

  handleDeletePost() {
    return this.props.onDeletePost({
      post_id: this.postView.post.id,
      deleted: !this.postView.post.deleted,
    });
  }

  handleSavePost() {
    return this.props.onSavePost({
      post_id: this.postView.post.id,
      save: !this.postView.saved,
    });
  }

  get crossPostParams(): CrossPostParams {
    const { name, url, alt_text, nsfw, language_id, thumbnail_url } =
      this.postView.post;
    const crossPostParams: CrossPostParams = { name };

    if (url) {
      crossPostParams.url = url;
    }

    const crossPostBody = this.crossPostBody();
    if (crossPostBody) {
      crossPostParams.body = crossPostBody;
    }

    if (alt_text) {
      crossPostParams.altText = alt_text;
    }

    if (nsfw) {
      crossPostParams.nsfw = nsfw ? "true" : "false";
    }

    if (language_id !== undefined) {
      crossPostParams.languageId = language_id;
    }

    if (thumbnail_url) {
      crossPostParams.customThumbnailUrl = thumbnail_url;
    }

    return crossPostParams;
  }

  crossPostBody(): string | undefined {
    const post = this.postView.post;
    const body = post.body;

    return body
      ? `${I18NextService.i18n.t("cross_posted_from")} ${
          post.ap_id
        }\n\n${body.replace(/^/gm, "> ")}`
      : undefined;
  }

  get showBody(): boolean {
    return this.props.showBody || this.state.showBody;
  }

  handleRemove(reason: string) {
    return this.props.onRemovePost({
      post_id: this.postView.post.id,
      removed: !this.postView.post.removed,
      reason,
    });
  }

  handleModLock() {
    return this.props.onLockPost({
      post_id: this.postView.post.id,
      locked: !this.postView.post.locked,
    });
  }

  handleModFeaturePostLocal() {
    return this.props.onFeaturePost({
      post_id: this.postView.post.id,
      featured: !this.postView.post.featured_local,
      feature_type: "Local",
    });
  }

  handleModFeaturePostCommunity() {
    return this.props.onFeaturePost({
      post_id: this.postView.post.id,
      featured: !this.postView.post.featured_community,
      feature_type: "Community",
    });
  }

  handlePurgePost(reason: string) {
    return this.props.onPurgePost({
      post_id: this.postView.post.id,
      reason,
    });
  }

  handlePurgePerson(reason: string) {
    return this.props.onPurgePerson({
      person_id: this.postView.creator.id,
      reason,
    });
  }

  handleHidePost() {
    return this.props.onHidePost({
      hide: !this.postView.hidden,
      post_ids: [this.postView.post.id],
    });
  }

  handleModBanFromCommunity({
    daysUntilExpires,
    reason,
    shouldRemove,
  }: BanUpdateForm) {
    const {
      creator: { id: person_id },
      creator_banned_from_community,
      community: { id: community_id },
    } = this.postView;
    const ban = !creator_banned_from_community;

    // If its an unban, restore all their data
    if (ban === false) {
      shouldRemove = false;
    }
    const expires = futureDaysToUnixTime(daysUntilExpires);

    return this.props.onBanPersonFromCommunity({
      community_id,
      person_id,
      ban,
      remove_data: shouldRemove,
      reason,
      expires,
    });
  }

  handleModBanFromSite({
    daysUntilExpires,
    reason,
    shouldRemove,
  }: BanUpdateForm) {
    const {
      creator: { id: person_id, banned },
    } = this.postView;
    const ban = !banned;

    // If its an unban, restore all their data
    if (ban === false) {
      shouldRemove = false;
    }
    const expires = futureDaysToUnixTime(daysUntilExpires);

    return this.props.onBanPerson({
      person_id,
      ban,
      remove_data: shouldRemove,
      reason,
      expires,
    });
  }

  handleAppointCommunityMod() {
    return this.props.onAddModToCommunity({
      community_id: this.postView.community.id,
      person_id: this.postView.creator.id,
      added: !this.postView.creator_is_moderator,
    });
  }

  handleAppointAdmin() {
    return this.props.onAddAdmin({
      person_id: this.postView.creator.id,
      added: !this.postView.creator_is_admin,
    });
  }

  handleTransferCommunity() {
    return this.props.onTransferCommunity({
      community_id: this.postView.community.id,
      person_id: this.postView.creator.id,
    });
  }

  handleImageExpandClick(i: PostListing, event: any) {
    event.preventDefault();
    i.setState({ imageExpanded: !i.state.imageExpanded });

    if (myAuth() && !i.postView.read) {
      i.props.onMarkPostAsRead({
        post_ids: [i.postView.post.id],
        read: true,
      });
    }
  }

  handleViewSource(i: PostListing) {
    i.setState({ viewSource: !i.state.viewSource });
  }

  handleShowBody(i: PostListing) {
    i.setState({ showBody: !i.state.showBody });
  }

  get pointsTippy(): string {
    const points = I18NextService.i18n.t("number_of_points", {
      count: Number(this.postView.counts.score),
      formattedCount: Number(this.postView.counts.score),
    });

    const upvotes = I18NextService.i18n.t("number_of_upvotes", {
      count: Number(this.postView.counts.upvotes),
      formattedCount: Number(this.postView.counts.upvotes),
    });

    const downvotes = I18NextService.i18n.t("number_of_downvotes", {
      count: Number(this.postView.counts.downvotes),
      formattedCount: Number(this.postView.counts.downvotes),
    });

    return `${points} • ${upvotes} • ${downvotes}`;
  }

  get canModOnSelf(): boolean {
    return canMod(
      this.postView.creator.id,
      this.props.moderators,
      this.props.admins,
      undefined,
      true,
    );
  }

  get canMod(): boolean {
    return canMod(
      this.postView.creator.id,
      this.props.moderators,
      this.props.admins,
    );
  }

  get canAdmin(): boolean {
    return canAdmin(this.postView.creator.id, this.props.admins);
  }

  get isInteractable() {
    const {
      viewOnly,
      post_view: { banned_from_community },
    } = this.props;

    return !(viewOnly || banned_from_community);
  }
}
