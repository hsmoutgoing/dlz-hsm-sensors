"use client";

import { useRef, useState } from "react";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { PauseIcon, PlayIcon } from "./icons";

export function SubHeroVideo({
  videoSrc,
  posterSrc,
  alt,
}: {
  videoSrc?: string;
  posterSrc: string;
  alt: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  if (!videoSrc) {
    return (
      <img
        src={posterSrc}
        alt={alt}
        className={subStyles.subHeroMedia}
        referrerPolicy="no-referrer"
      />
    );
  }

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }

  return (
    <>
      <video
        ref={videoRef}
        className={subStyles.subHeroMedia}
        autoPlay
        muted
        loop
        playsInline
        poster={posterSrc}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      >
        <source src={videoSrc} type="video/mp4" />
      </video>
      <button
        type="button"
        className={styles.heroPlayToggle}
        onClick={togglePlay}
        aria-label={isPlaying ? `Pause ${alt} video` : `Play ${alt} video`}
      >
        {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
      </button>
    </>
  );
}
