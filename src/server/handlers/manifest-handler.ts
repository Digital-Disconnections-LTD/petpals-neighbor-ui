import { getStaticDir } from "@utils/env";
import type { Request, Response } from "express";

const manifest = {
  id: "/",
  name: "PetPals Neighbor",
  short_name: "Neighbor",
  description: "Local pet stories, groups and games from PetPals.",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#07151c",
  theme_color: "#07151c",
  icons: [192, 512].map(size => ({
    src: `${getStaticDir()}/assets/icons/icon-${size}x${size}.png`,
    sizes: `${size}x${size}`,
    type: "image/png",
    purpose: "any maskable",
  })),
  shortcuts: [
    { name: "Search", url: "/search" },
    { name: "Communities", url: "/communities" },
    { name: "Create post", url: "/create_post" },
    { name: "Games", url: "/games" },
  ],
  prefer_related_applications: false,
  related_applications: [
    {
      platform: "play",
      url: "https://play.google.com/store/apps/details?id=com.petpals.neighbor",
      id: "com.petpals.neighbor",
    },
    {
      platform: "itunes",
      url: "https://apps.apple.com/us/app/petpals-neighbor/id6849741117",
    },
  ],
};

export default function (_req: Request, res: Response) {
  res.setHeader("content-type", "application/manifest+json");
  res.send(manifest);
}
