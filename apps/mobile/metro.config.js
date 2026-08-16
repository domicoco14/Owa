const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Ignore temporary dot-directories created by npm on Windows to prevent file-watcher errors
config.resolver.blockList = [
  /.*[\/\\]\.[^\/\\]+[\/\\].*/,
];

module.exports = config;
