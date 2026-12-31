'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'
import { videos, youtubeChannel, type BlogVideo } from '@/content/videos'
import styles from './blog-page.module.css'

function YouTubeMark() {
  return <svg viewBox="0 0 28 20" aria-hidden="true" focusable="false"><rect width="28" height="20" rx="5.500"/><path d="M11 5.500v9l8-4.500z"/></svg>
}

/** The way to the same video on YouTube. Until its address is known, only the development site shows where it will be. */
function YouTubeLink({ video }: { video: BlogVideo }) {
  const mark = <><YouTubeMark/>YouTube</>
  if (video.youtube) return <a className={styles.youtube} href={video.youtube} target="_blank" rel="noopener noreferrer" aria-label={`YouTube: ${video.title} (opens in a new tab)`}>{mark}</a>
  return process.env.NODE_ENV === 'development' ? <span className={styles.youtube} title="The YouTube address goes in content/videos.ts">{mark}</span> : null
}

/**
 * One interview: the poster with a play button; pressing it swaps in the video, playing with its own controls.
 * Nothing is downloaded until a visitor chooses to watch.
 */
function VideoCard({ video }: { video: BlogVideo }) {
  const [playing, setPlaying] = useState(false)
  const player = useRef<HTMLVideoElement>(null)
  return <figure className={styles.video} data-vertical={video.vertical || undefined}>
    <div className={styles.screen}>
      {playing
        ? <video ref={player} src={video.src} poster={video.poster} controls autoPlay playsInline preload="metadata" onEnded={() => player.current?.load()}>
          <a href={video.src}>Download the video</a>
        </video>
        : <button type="button" className={styles.play} onClick={() => setPlaying(true)} aria-label={`Play: ${video.title} (${video.length})`}>
          <Image src={video.poster} alt="" fill sizes={video.vertical ? '(max-width: 560px) 60vw, 16vw' : '(max-width: 860px) 100vw, 36vw'}/>
          <span className={styles.playIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
          <span className={styles.length}>{video.length}</span>
        </button>}
    </div>
    <figcaption><b>{video.title}</b><span>{video.by}</span><YouTubeLink video={video}/></figcaption>
  </figure>
}

export function VideoRow() {
  return <>
    <div className={styles.videoRow}>{videos.map(video => <VideoCard key={video.src} video={video}/>)}</div>
    <a className={`${styles.youtube} ${styles.channel}`} href={youtubeChannel} target="_blank" rel="noopener noreferrer" aria-label="PCI Cables’ YouTube channel (opens in a new tab)"><YouTubeMark/>PCI Cables’ YouTube channel</a>
  </>
}
