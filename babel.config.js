// Babel config for Expo + NativeWind v4.
// - `jsxImportSource: 'nativewind'` lets NativeWind transform the `className` prop.
// - `nativewind/babel` is the NativeWind preset.
// babel-preset-expo already wires up the react-native-worklets/reanimated plugin
// and (when enabled in app.config.ts) the React Compiler, so we don't add them here.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
