export function EmbedPlayer({ uri, title }: { uri: string; title: string }) {
  return (
    <iframe
      src={uri}
      title={title}
      allow="fullscreen; encrypted-media; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ width: '100%', aspectRatio: '16 / 9', border: 0 }}
    />
  );
}
