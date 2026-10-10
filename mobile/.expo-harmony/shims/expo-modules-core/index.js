'use strict';

const { Linking, Platform } = require('react-native');

const embeddedExpoConfig = {
  "name": "Orca",
  "slug": "orca-mobile",
  "version": "0.0.51",
  "orientation": "default",
  "icon": "./assets/icon.png",
  "userInterfaceStyle": "automatic",
  "scheme": "orca",
  "newArchEnabled": true,
  "splash": {
    "image": "./assets/splash-icon.png",
    "resizeMode": "contain",
    "backgroundColor": "#111111"
  },
  "ios": {
    "supportsTablet": true,
    "bundleIdentifier": "com.stably.orca.mobile",
    "buildNumber": "1",
    "infoPlist": {
      "NSLocalNetworkUsageDescription": "Orca connects to the desktop app on your LAN.",
      "NSMicrophoneUsageDescription": "Allow Orca to record voice dictation and transcribe it on your paired desktop.",
      "NSPhotoLibraryUsageDescription": "Allow Orca to attach photos from your library to a terminal session on your paired desktop.",
      "NSAppTransportSecurity": {
        "NSAllowsLocalNetworking": true,
        "NSExceptionDomains": {
          "100.64.0.0/10": {
            "NSExceptionAllowsInsecureHTTPLoads": true
          },
          "fd7a:115c:a1e0::/48": {
            "NSExceptionAllowsInsecureHTTPLoads": true
          }
        }
      },
      "ITSAppUsesNonExemptEncryption": false,
      "UISupportedInterfaceOrientations": [
        "UIInterfaceOrientationPortrait",
        "UIInterfaceOrientationPortraitUpsideDown",
        "UIInterfaceOrientationLandscapeLeft",
        "UIInterfaceOrientationLandscapeRight"
      ],
      "UISupportedInterfaceOrientations~ipad": [
        "UIInterfaceOrientationPortrait",
        "UIInterfaceOrientationPortraitUpsideDown",
        "UIInterfaceOrientationLandscapeLeft",
        "UIInterfaceOrientationLandscapeRight"
      ]
    },
    "privacyManifests": {
      "NSPrivacyTracking": false,
      "NSPrivacyTrackingDomains": [],
      "NSPrivacyCollectedDataTypes": [],
      "NSPrivacyAccessedAPITypes": [
        {
          "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryUserDefaults",
          "NSPrivacyAccessedAPITypeReasons": [
            "CA92.1"
          ]
        },
        {
          "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryFileTimestamp",
          "NSPrivacyAccessedAPITypeReasons": [
            "C617.1"
          ]
        },
        {
          "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategorySystemBootTime",
          "NSPrivacyAccessedAPITypeReasons": [
            "35F9.1"
          ]
        }
      ]
    },
    "entitlements": {
      "aps-environment": "development"
    }
  },
  "android": {
    "adaptiveIcon": {
      "foregroundImage": "./assets/adaptive-icon.png",
      "backgroundColor": "#111111"
    },
    "usesCleartextTraffic": true,
    "allowBackup": false,
    "permissions": [
      "android.permission.RECORD_AUDIO",
      "android.permission.MODIFY_AUDIO_SETTINGS",
      "android.permission.CAMERA",
      "android.permission.RECORD_AUDIO"
    ],
    "package": "com.stably.orca.mobile",
    "versionCode": 18,
    "googleServicesFile": "./google-services.json"
  },
  "plugins": [
    "expo-router",
    [
      "expo-notifications",
      {
        "enableBackgroundRemoteNotifications": true,
        "mode": "development",
        "icon": "./assets/notification-icon.png"
      }
    ],
    "./plugins/android-respect-rotation-lock.js",
    [
      "expo-splash-screen",
      {
        "image": "./assets/splash-icon.png",
        "backgroundColor": "#111111"
      }
    ],
    [
      "expo-camera",
      {
        "cameraPermission": "Allow Orca to use the camera for QR code scanning.",
        "microphonePermission": "Allow Orca to use your microphone for voice dictation sent to your paired desktop for transcription.",
        "recordAudioAndroid": false
      }
    ],
    [
      "expo-image-picker",
      {
        "photosPermission": "Allow Orca to attach photos from your library to a terminal session on your paired desktop."
      }
    ],
    [
      "expo-build-properties",
      {
        "ios": {
          "buildReactNativeFromSource": true
        },
        "android": {
          "usesCleartextTraffic": true
        }
      }
    ]
  ],
  "sdkVersion": "55.0.0",
  "platforms": [
    "ios",
    "android",
    "web"
  ],
  "extra": {
    "router": {}
  }
};
const nativeModules = Object.create(null);

class EventSubscription {
  constructor(remove) {
    this._remove = remove;
  }

  remove() {
    if (!this._remove) {
      return;
    }

    const remove = this._remove;
    this._remove = null;
    remove();
  }
}

class EventEmitter {
  constructor() {
    this._listeners = new Map();
  }

  addListener(eventName, listener) {
    const listeners = this._listeners.get(eventName) ?? new Set();
    listeners.add(listener);
    this._listeners.set(eventName, listeners);

    return new EventSubscription(() => {
      listeners.delete(listener);

      if (listeners.size === 0) {
        this._listeners.delete(eventName);
      }
    });
  }

  removeAllListeners(eventName) {
    if (typeof eventName === 'string') {
      this._listeners.delete(eventName);
      return;
    }

    this._listeners.clear();
  }

  emit(eventName, payload) {
    const listeners = this._listeners.get(eventName);

    if (!listeners) {
      return;
    }

    for (const listener of listeners) {
      listener(payload);
    }
  }
}

class LegacyEventEmitter extends EventEmitter {}

class NativeModule extends EventEmitter {}

class SharedObject {}

class SharedRef extends SharedObject {}

class CodedError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = 'CodedError';
  }
}

class UnavailabilityError extends CodedError {
  constructor(moduleName, propertyName) {
    super(
      'ERR_UNAVAILABLE',
      propertyName
        ? moduleName + '.' + propertyName + ' is not available on Harmony.'
        : moduleName + ' is not available on Harmony.',
    );
    this.name = 'UnavailabilityError';
  }
}

class ExpoLinkingModule extends NativeModule {
  constructor(initialUrl) {
    super();
    this._currentUrl = initialUrl;
  }

  getLinkingURL() {
    return this._currentUrl;
  }

  _setCurrentUrl(url) {
    this._currentUrl = url;
    this.emit('onURLReceived', {
      url,
    });
  }
}

const expoLinkingModule = new ExpoLinkingModule("orca://");

if (Linking?.addEventListener) {
  Linking.addEventListener('url', (event) => {
    expoLinkingModule._setCurrentUrl(event?.url ?? null);
  });
}

nativeModules.ExpoLinking = expoLinkingModule;
nativeModules.ExponentConstants = {
  manifest: embeddedExpoConfig,
  appOwnership: null,
  executionEnvironment: 'standalone',
  experienceUrl: "orca://",
  linkingUri: "orca://",
  statusBarHeight: 0,
  systemVersion: 'HarmonyOS',
  platform: {
    android: embeddedExpoConfig.android ?? null,
    ios: embeddedExpoConfig.ios ?? null,
    web: null,
  },
};
nativeModules.ExpoAsset = {
  async downloadAsync(url) {
    return url;
  },
};
nativeModules.ExpoFetchModule = {
  NativeRequest: class NativeRequest {
    constructor(_response) {
      this._response = _response;
    }

    async start() {
      throw new UnavailabilityError('ExpoFetchModule', 'NativeRequest.start');
    }

    cancel() {}
  },
};

function requireOptionalNativeModule(name) {
  return nativeModules[name] ?? null;
}

function requireNativeModule(name) {
  const nativeModule = requireOptionalNativeModule(name);

  if (nativeModule) {
    return nativeModule;
  }

  throw new UnavailabilityError(name);
}

function requireNativeViewManager(name) {
  throw new UnavailabilityError(name, 'viewManager');
}

function registerWebModule() {}

async function reloadAppAsync() {}

function installOnUIRuntime() {}

globalThis.expo = {
  ...(globalThis.expo ?? {}),
  EventEmitter,
  LegacyEventEmitter,
  NativeModule,
  SharedObject,
  SharedRef,
  modules: {
    ...(globalThis.expo?.modules ?? {}),
    ...nativeModules,
  },
};

// Mirrors the string enum upstream PermissionsInterface.ts exports.
const PermissionStatus = {
  GRANTED: 'granted',
  UNDETERMINED: 'undetermined',
  DENIED: 'denied',
};

// Minimal port of upstream PermissionsHook.ts: enough for permission hooks to run.
function createPermissionHook(methods) {
  const { useCallback, useEffect, useRef, useState } = require('react');
  return function usePermission(options) {
    const [status, setStatus] = useState(null);
    const isMounted = useRef(false);
    const getPermission = useCallback(async () => {
      const response = await methods.getMethod(options);
      if (isMounted.current) setStatus(response);
      return response;
    }, [methods.getMethod]);
    const requestPermission = useCallback(async () => {
      const response = await methods.requestMethod(options);
      if (isMounted.current) setStatus(response);
      return response;
    }, [methods.requestMethod]);
    useEffect(() => {
      if (options?.request) requestPermission();
      else getPermission();
    }, [getPermission, requestPermission, options?.request]);
    useEffect(() => {
      isMounted.current = true;
      return () => {
        isMounted.current = false;
      };
    }, []);
    return [status, requestPermission, getPermission];
  };
}

module.exports = {
  Platform,
  PermissionStatus,
  createPermissionHook,
  CodedError,
  UnavailabilityError,
  EventEmitter,
  LegacyEventEmitter,
  NativeModule,
  SharedObject,
  SharedRef,
  requireNativeModule,
  requireOptionalNativeModule,
  requireNativeViewManager,
  registerWebModule,
  reloadAppAsync,
  installOnUIRuntime,
};
