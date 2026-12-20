// Derive the stable Pages host from a production deployment URL. Never trust a
// wildcard, branch alias or the transient hash hostname in a Chrome build.
module.exports = function websiteSettings(env) {
  const custom = 'https://jobflow.lknzmzd.com';
  const origins = new Set([custom]);
  let site = '';
  if (env.CF_PAGES_BRANCH === 'main' && env.CF_PAGES_URL) {
    const url = new URL(env.CF_PAGES_URL);
    const match = url.hostname.match(/^(?:[a-z0-9-]+\.)?([a-z0-9-]+\.pages\.dev)$/);
    if (url.protocol === 'https:' && match && !url.port) {
      site = 'https://' + match[1];
      origins.add(site);
    }
  }
  if (env.JOBFLOW_SITE) {
    const requested = env.JOBFLOW_SITE.replace(/\/$/, '');
    if (requested !== custom && !/^https:\/\/[a-z0-9-]+\.pages\.dev$/.test(requested))
      throw Error('JOBFLOW_SITE must be the custom domain or one exact production Pages origin.');
    site = requested;
    origins.add(site);
  }
  return { origins: [...origins], site };
};
