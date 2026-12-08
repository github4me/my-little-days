// expo-task-manager adds the "fetch" background mode. The app only uses silent
// remote notifications ("remote-notification") to refresh family records, so
// declare nothing it does not use.
const { withInfoPlist } = require("expo/config-plugins");

module.exports = function withoutBackgroundFetch(config) {
  return withInfoPlist(config, (next) => {
    const modes = next.modResults.UIBackgroundModes;
    if (Array.isArray(modes))
      next.modResults.UIBackgroundModes = modes.filter((mode) => mode !== "fetch");
    return next;
  });
};
