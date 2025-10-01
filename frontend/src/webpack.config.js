module.exports = {
  devtool: 'source-map', 
  module: {
    rules: [
      {
        test: /\.m?js$/,
        use: ['source-map-loader'],
        enforce: 'pre',
      },
    ],
  },
};
