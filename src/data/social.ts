import type { SocialPost } from '../social/types';

/**
 * Life at Dharma: manually curated posts.
 *
 * Empty on purpose. No Reel has been supplied with permission yet, and posts are never invented.
 * See docs/social.md for how to add one. A manual Reel looks like this:
 *
 * {
 *   id: 'roast-morning-2027-01',
 *   platform: 'instagram',
 *   mediaType: 'video',
 *   originalPostURL: 'https://www.instagram.com/reel/XXXXXXXXXXX/',
 *   thumbnail: '/social/roast-morning.webp',      // file in public/social/
 *   videoSource: '/social/roast-morning.mp4',     // file in public/social/, only with permission
 *   caption: 'First batch of the morning.',
 *   publishedDate: '2027-01-08',
 *   featured: true,
 *   displayOrder: 1,
 *   sourceType: 'manual',
 *   published: true,
 *   imageAlt: 'Roasted beans pouring into the cooling tray.',
 * }
 *
 * For an official embed instead, use sourceType: 'embed', leave out videoSource,
 * and keep a thumbnail so the gallery has something to show before the embed loads.
 */
export const manualPosts: SocialPost[] = [];
