export const SHARE_IMAGE = "/brand/share.png";

export const seo = ({
  title,
  description,
  keywords,
  image = SHARE_IMAGE,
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
