module.exports = {
  devServer: {
    setupMiddlewares: (middlewares, devServer) => {
      // This replaces the deprecated onBeforeSetupMiddleware and onAfterSetupMiddleware
      if (!devServer) {
        throw new Error('webpack-dev-server is not defined');
      }

      // Add any custom middleware here if needed
      // This is where you would add middleware that was previously in onBeforeSetupMiddleware

      // Return the middlewares array
      return middlewares;
    },
    // Remove deprecated options
    // onBeforeSetupMiddleware: undefined,
    // onAfterSetupMiddleware: undefined,
  },
  webpack: {
    configure: (webpackConfig, { env, paths }) => {
      // Any additional webpack configuration can go here
      return webpackConfig;
    },
  },
};