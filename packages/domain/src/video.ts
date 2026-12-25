/** YouTube id from any common link form, or null when the link is not a YouTube video. */
export function youtubeId(url: string): string | null {
  const match = /^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/.exec(url);
  return match?.[1] ?? null;
}

/** The platform's own player in its privacy-enhanced mode. */
export function youtubeEmbedUrl(id: string, startSeconds = 0): string {
  return `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0${startSeconds > 0 ? `&start=${startSeconds}` : ''}`;
}
