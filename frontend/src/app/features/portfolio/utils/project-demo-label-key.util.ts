const VIDEO_HOSTS = /^https?:\/\/(www\.)?(youtu\.be|youtube\.com|vimeo\.com|loom\.com)/i;

/** Translation key naming what a demo URL opens: a recording or a running demo. */
export function projectDemoLabelKey(url: string): string {
  return VIDEO_HOSTS.test(url) ? 'portfolio.links.video' : 'portfolio.links.demo';
}
