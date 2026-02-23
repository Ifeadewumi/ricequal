const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Allow Metro to bundle ONNX model files and external data
config.resolver.assetExts.push("onnx", "data");

module.exports = config;
