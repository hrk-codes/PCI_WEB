export type BlogVideo = { src: string; poster: string; title: string; by: string; length: string; vertical?: boolean; youtube: string }

/** PCI's own channel, linked below the videos. */
export const youtubeChannel = 'https://www.youtube.com/@PCICablesIndustries'

/**
 * PCI's videos, shown on the Blog page and in the ELECRAMA story. Files are saved in public/media/blog/.
 * `youtube` is the video's address on YouTube. While it is empty, the live site leaves the YouTube link out.
 */
export const videos: BlogVideo[] = [
  { src: '/media/blog/elecrama-2025-interview.mp4', poster: '/media/blog/elecrama-2025-interview.webp', title: 'Exclusive interview at ELECRAMA 2025', by: 'Ranjeet Kumar, AVP Sales & BD', length: '3:26', youtube: 'https://youtu.be/FhmTwPG4Tnw' },
  { src: '/media/blog/ep-info-interview.mp4', poster: '/media/blog/ep-info-interview.webp', title: 'In conversation with E&P Info', by: 'Ranjeet Kumar, AVP Sales & BD', length: '4:40', youtube: 'https://youtu.be/SOUcwruirf8' },
  { src: '/media/blog/era-fame-feature.mp4', poster: '/media/blog/era-fame-feature.webp', title: 'India’s cable and conductor maker', by: 'Era Fame Media Group', length: '0:44', vertical: true, youtube: 'https://www.youtube.com/shorts/Z7777JCWsD0' },
]
