import { env } from "env";

export const SHARE_IMAGE_PATH = "/brand/share.png";

/**
 * Link previews fetch the image from the page's origin, so the URL is absolute when the deploy
 * names its origin (`VITE_BASE_URL`) and stays a path when it does not.
 */
export function shareImageUrl(baseUrl: string | undefined = env.VITE_BASE_URL) {
  return baseUrl ? new URL(SHARE_IMAGE_PATH, baseUrl).href : SHARE_IMAGE_PATH;
}

export const seo = ({
  title,
  description,
  keywords,
  image = shareImageUrl(),
}: {
  title: string;
  description?: string;
  image?: string;
  keywords?: string;
}) => {
  const tags = [
    { title },
    { name: "description", content: description },
    { name: "keywords", content: keywords },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:creator", content: "@realmsworld" },
    { name: "twitter:site", content: "@realmsworld" },
    { name: "og:type", content: "website" },
    { name: "og:title", content: title },
    { name: "og:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "og:image", content: image },
  ];

  return tags;
};
