// Learn more https://docs.expo.io/guides/customizing-metro
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// On-device warning-light model (react-native-fast-tflite).
config.resolver.assetExts.push('tflite');

// three.js's CommonJS build (picked by `require('three')`, which
// @react-three/fiber/native uses) calls Node's process.emitWarning, which does
// not exist in React Native and crashes on load. Always use the ES-module
// build instead, the same one the web build already uses.
const threeModule = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: threeModule };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
