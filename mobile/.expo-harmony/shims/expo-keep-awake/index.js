'use strict';

// No native keep-awake on Harmony yet; replace with an @ohos.runningLock-backed
// implementation alongside the OHAudio dictation work (checklist phase 6).
const ExpoKeepAwakeTag = 'ExpoKeepAwakeDefaultTag';
const noopAsync = async () => {};

module.exports = {
  ExpoKeepAwakeTag,
  activateKeepAwakeAsync: noopAsync,
  activateKeepAwake: noopAsync,
  deactivateKeepAwake: noopAsync,
  isAvailableAsync: async () => true,
  useKeepAwake: () => {},
  addListener: () => {
    throw new Error("ExpoKeepAwake.addListener isn't available on Harmony");
  },
};
