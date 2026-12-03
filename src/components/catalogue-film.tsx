import type { CatalogueFilm } from "@/lib/product-media";

export function FilmPlayer({ film }: { film: CatalogueFilm }) {
  return (
    <div lang={film.language}>
      <video aria-label={film.title} controls playsInline preload="none" poster={film.poster} width="960" height="540" className="aspect-video w-full bg-white object-contain">
        <source src={film.src} type="video/mp4" />
        <track kind="captions" src={film.captions} srcLang={film.language} label={film.languageName} />
        Your browser does not support this video. The transcript follows the player.
      </video>
      <details className="mt-4 max-w-prose text-sm leading-relaxed text-ink-700">
        <summary className="cursor-pointer font-semibold">Read the transcript ({film.languageName})</summary>
        <ol className="mt-3 list-decimal space-y-2 ps-5">{film.transcript.map((cue) => <li key={cue}>{cue}</li>)}</ol>
        <a className="mt-3 inline-block underline" href={film.src}>Open the MP4 file</a>
      </details>
    </div>
  );
}
