// Metro config wrapped with NativeWind so Tailwind classes compile on web + native.
// `input` points at the CSS entry that declares the Tailwind directives.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './src/global.css' });
