const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: './src/index.ts',
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true,
  },
  resolve: { extensions: ['.ts', '.tsx', '.js'] },
  module: {
    rules: [{ test: /\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ }],
  },
  plugins: [
    new HtmlWebpackPlugin({ template: 'public/index.html', inject: 'body' }),
  ],
  devServer: {
    static: { directory: path.join(__dirname, 'public') },
    port: 5173,
    open: true,
    hot: true,
  },
  experiments: { topLevelAwait: true },
  mode: 'development',
  devtool: 'source-map',
};
