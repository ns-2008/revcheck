/** Everything lives in app.json. The public web demo only adds the folder it is served from. */
module.exports = ({ config }) =>
  process.env.REVCHECK_WEB_DEMO === '1'
    ? { ...config, experiments: { ...config.experiments, baseUrl: '/revcheck' } }
    : config;
