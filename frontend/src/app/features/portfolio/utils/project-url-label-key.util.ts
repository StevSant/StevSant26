const CODE_HOSTS = /^https?:\/\/(www\.)?(github|gitlab|bitbucket)\./i;

/** Translation key naming what a project's main URL opens: its source code or the product. */
export function projectUrlLabelKey(url: string): string {
  return CODE_HOSTS.test(url) ? 'portfolio.links.code' : 'portfolio.links.site';
}
