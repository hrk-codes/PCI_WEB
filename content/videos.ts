export type BlogVideo = { src: string; poster: string; title: string; by: string; length: string; vertical?: boolean; youtube: string; about: string; uploaded: string }

/** PCI's own channel, linked below the videos. */
export const youtubeChannel = 'https://www.youtube.com/@PCICablesIndustries'

/**
 * PCI's videos, shown on the Blog page and in the ELECRAMA story. Files are saved in public/media/blog/.
 * `youtube` is the video's address on YouTube. While it is empty, the live site leaves the YouTube link out.
 * `about` and `uploaded` (the day it went up on YouTube) are for search engines.
 */
export const videos: BlogVideo[] = [
  { src: '/media/blog/elecrama-2025-interview.mp4', poster: '/media/blog/elecrama-2025-interview.webp', title: 'Exclusive interview at ELECRAMA 2025', by: 'Ranjeet Kumar, AVP Sales & BD', length: '3:26', youtube: 'https://youtu.be/FhmTwPG4Tnw', about: 'Ranjeet Kumar of PCI Cables is interviewed at ELECRAMA 2025 in Greater Noida.', uploaded: '2026-12-31T02:44:33-08:00' },
  { src: '/media/blog/ep-info-interview.mp4', poster: '/media/blog/ep-info-interview.webp', title: 'In conversation with E&P Info', by: 'Ranjeet Kumar, AVP Sales & BD', length: '4:40', youtube: 'https://youtu.be/SOUcwruirf8', about: 'Ranjeet Kumar of PCI Cables in conversation with Electrical & Power Info at ELECRAMA 2025.', uploaded: '2026-12-31T02:49:58-08:00' },
  { src: '/media/blog/era-fame-feature.mp4', poster: '/media/blog/era-fame-feature.webp', title: 'India’s cable and conductor maker', by: 'Era Fame Media Group', length: '0:44', vertical: true, youtube: 'https://www.youtube.com/shorts/Z7777JCWsD0', about: 'A short feature on PCI Cables by Era Fame Media Group.', uploaded: '2026-12-31T02:51:39-08:00' },
]
