/**
 * One item in the Life at Dharma gallery. Every provider (manual files, official embeds,
 * a future Instagram API sync) produces this shape, so the gallery never knows where an item came from.
 */
export type SocialPost = {
  id: string;
  platform: 'instagram';
  mediaType: 'video' | 'image';
  /** Link to the post on Instagram. Always shown, so the original stays one click away. */
  originalPostURL: string;
  /** Poster image (9:16 works best). Required: the gallery never loads video just to show a frame. */
  thumbnail: string;
  /** Self-hosted video (MP4/H.264). Only for clips Dharma owns or has permission to host. */
  videoSource?: string;
  caption: string;
  /** ISO date the post went live on Instagram. */
  publishedDate?: string;
  featured: boolean;
  /** Lower comes first. */
  displayOrder: number;
  /**
   * manual: thumbnail + video files in the project.
   * embed:  Instagram's official embed (blockquote + embed.js), loaded only when opened.
   * api:    written by scripts/sync-instagram.mjs from the official Instagram API.
   * fixture: development placeholder, never shipped.
   */
  sourceType: 'manual' | 'embed' | 'api' | 'fixture';
  published: boolean;
  imageAlt: string;
};
