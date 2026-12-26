/** Settings for resized images. Both must stay in step with "images" in vercel.json. */
export const IMAGE_OPTIMIZER = {
  widths: [128, 256, 384, 640, 960, 1280, 1920],
  quality: 75,
} as const;
