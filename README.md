# PetPals Neighbor UI

This is the corresponding source for the community web application at [PetPals Neighbor](https://petpalsneighbors.com/), based on Lemmy UI 0.19.22. PetPals modified the sign-in flow, navigation and theme in December 2026. The public client uses Apple and Google through Firebase. The UI source is available under the [GNU Affero General Public License v3](LICENSE). The upstream notices remain in the project and the brand font has its own [license](petpals/brand/font-license.txt).

## Build

Clone this repository with Git, check out the release tag linked on the live site and run `bash petpals/build-ui.sh` on Linux with Node 20 or later. The script fetches the pinned translation submodule, installs the locked dependencies and produces `dist/`. The theme and brand assets are in `petpals/`. The server uses the matching [Lemmy release](https://github.com/LemmyNet/lemmy/tree/0.19.22).

## Upstream

# Lemmy-UI

The official web app for [Lemmy](https://github.com/LemmyNet/lemmy), written in inferno.

Based off of MrFoxPro's [inferno-isomorphic-template](https://github.com/MrFoxPro/inferno-isomorphic-template).

## Configuration

The following environment variables can be used to configure lemmy-ui:

| `ENV_VAR`                        | type     | default          | description                                                                         |
|----------------------------------|----------|------------------|-------------------------------------------------------------------------------------|
| `LEMMY_UI_HOST`                  | `string` | `0.0.0.0:1234`   | The IP / port that the lemmy-ui isomorphic node server is hosted at.                |
| `LEMMY_UI_LEMMY_INTERNAL_HOST`   | `string` | `0.0.0.0:8536`   | The internal IP / port that lemmy is hosted at. Often `lemmy:8536` if using docker. |
| `LEMMY_UI_LEMMY_EXTERNAL_HOST`   | `string` | `0.0.0.0:8536`   | The external IP / port that lemmy is hosted at. Often `DOMAIN.TLD`.                 |
| `LEMMY_UI_HTTPS`                 | `bool`   | `false`          | Whether to use https.                                                               |
| `LEMMY_UI_EXTRA_THEMES_FOLDER`   | `string` | `./extra_themes` | A location for additional lemmy css themes.                                         |
| `LEMMY_UI_DEBUG`                 | `bool`   | `false`          | Loads the [Eruda](https://github.com/liriliri/eruda) debugging utility.             |
| `LEMMY_UI_DISABLE_CSP`           | `bool`   | `false`          | Disables CSP security headers                                                       |
| `LEMMY_UI_CUSTOM_HTML_HEADER`    | `string` |                  | Injects a custom script into `<head>`.                                              |
