#pragma once

#include <ReactCommon/TurboModule.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/Package.h"
#include "RNOHCorePackage/ComponentBinders/ViewComponentJSIBinder.h"

namespace rnoh {
using namespace facebook;

inline constexpr char ExpoHarmonyCameraViewComponentName[] =
    "ExpoHarmonyCameraView";
using ExpoHarmonyCameraViewShadowNode =
    react::ConcreteViewShadowNode<ExpoHarmonyCameraViewComponentName>;
using ExpoHarmonyCameraViewComponentDescriptor =
    react::ConcreteComponentDescriptor<ExpoHarmonyCameraViewShadowNode>;

static jsi::Value __hostFunction_ExpoHarmonyFileSystemTurboModule_getConstants(
    jsi::Runtime& rt,
    react::TurboModule& turboModule,
    const jsi::Value* args,
    size_t count) {
  return static_cast<ArkTSTurboModule&>(turboModule)
      .call(rt, "getConstants", args, count);
}

static jsi::Value __hostFunction_ExpoHarmonyImagePickerTurboModule_getConstants(
    jsi::Runtime& rt,
    react::TurboModule& turboModule,
    const jsi::Value* args,
    size_t count) {
  return static_cast<ArkTSTurboModule&>(turboModule)
      .call(rt, "getConstants", args, count);
}

static jsi::Value __hostFunction_ExpoHarmonyLocationTurboModule_getConstants(
    jsi::Runtime& rt,
    react::TurboModule& turboModule,
    const jsi::Value* args,
    size_t count) {
  return static_cast<ArkTSTurboModule&>(turboModule)
      .call(rt, "getConstants", args, count);
}

static jsi::Value __hostFunction_ExpoHarmonyCameraTurboModule_getConstants(
    jsi::Runtime& rt,
    react::TurboModule& turboModule,
    const jsi::Value* args,
    size_t count) {
  return static_cast<ArkTSTurboModule&>(turboModule)
      .call(rt, "getConstants", args, count);
}

static jsi::Value __hostFunction_ExpoHarmonyNetworkTurboModule_getConstants(
    jsi::Runtime& rt,
    react::TurboModule& turboModule,
    const jsi::Value* args,
    size_t count) {
  return static_cast<ArkTSTurboModule&>(turboModule)
      .call(rt, "getConstants", args, count);
}

class JSI_EXPORT ExpoHarmonyFileSystemTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyFileSystemTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, __hostFunction_ExpoHarmonyFileSystemTurboModule_getConstants};
    methodMap_["getInfo"] = MethodMetadata{2, ARK_ASYNC_METHOD_CALLER(getInfo)};
    methodMap_["readAsString"] = MethodMetadata{
        2, ARK_ASYNC_METHOD_CALLER(readAsString)};
    methodMap_["writeAsString"] = MethodMetadata{
        3, ARK_ASYNC_METHOD_CALLER(writeAsString)};
    methodMap_["deletePath"] = MethodMetadata{
        2, ARK_ASYNC_METHOD_CALLER(deletePath)};
    methodMap_["makeDirectory"] = MethodMetadata{
        2, ARK_ASYNC_METHOD_CALLER(makeDirectory)};
    methodMap_["readDirectory"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(readDirectory)};
    methodMap_["copy"] = MethodMetadata{2, ARK_ASYNC_METHOD_CALLER(copy)};
    methodMap_["move"] = MethodMetadata{2, ARK_ASYNC_METHOD_CALLER(move)};
    methodMap_["download"] = MethodMetadata{
        3, ARK_ASYNC_METHOD_CALLER(download)};
    // Sync primitives backing the expo-file-system next API (File/Directory); the app's media
    // staging and image picker contracts are synchronous, matching iOS/Android bytesSync().
    methodMap_["statPathSync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(statPathSync)};
    methodMap_["mkdirPathSync"] = MethodMetadata{
        2, ARK_METHOD_CALLER(mkdirPathSync)};
    methodMap_["deletePathSync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(deletePathSync)};
    methodMap_["movePathSync"] = MethodMetadata{
        2, ARK_METHOD_CALLER(movePathSync)};
    methodMap_["listPathSync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(listPathSync)};
    methodMap_["readSandboxBase64Sync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(readSandboxBase64Sync)};
    methodMap_["writeSandboxBase64Sync"] = MethodMetadata{
        2, ARK_METHOD_CALLER(writeSandboxBase64Sync)};
    // Picker URIs carry read-only temporary grants and live outside the sandbox.
    methodMap_["statUriSync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(statUriSync)};
    methodMap_["readUriBase64Sync"] = MethodMetadata{
        1, ARK_METHOD_CALLER(readUriBase64Sync)};
    methodMap_["copyUriToSandboxSync"] = MethodMetadata{
        2, ARK_METHOD_CALLER(copyUriToSandboxSync)};
  }
};

class JSI_EXPORT ExpoHarmonyImagePickerTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyImagePickerTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, __hostFunction_ExpoHarmonyImagePickerTurboModule_getConstants};
    methodMap_["getMediaLibraryPermissionStatus"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(getMediaLibraryPermissionStatus)};
    methodMap_["requestMediaLibraryPermission"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(requestMediaLibraryPermission)};
    methodMap_["getCameraPermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getCameraPermissionStatus)};
    methodMap_["requestCameraPermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestCameraPermission)};
    methodMap_["launchImageLibrary"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(launchImageLibrary)};
    methodMap_["launchCamera"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(launchCamera)};
    methodMap_["getPendingResult"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getPendingResult)};
  }
};

class JSI_EXPORT ExpoHarmonyLocationTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyLocationTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, __hostFunction_ExpoHarmonyLocationTurboModule_getConstants};
    methodMap_["getForegroundPermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getForegroundPermissionStatus)};
    methodMap_["requestForegroundPermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestForegroundPermission)};
    methodMap_["getBackgroundPermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getBackgroundPermissionStatus)};
    methodMap_["requestBackgroundPermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestBackgroundPermission)};
    methodMap_["hasServicesEnabled"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(hasServicesEnabled)};
    methodMap_["getProviderStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getProviderStatus)};
    methodMap_["getCurrentPosition"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(getCurrentPosition)};
    methodMap_["getLastKnownPosition"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(getLastKnownPosition)};
    methodMap_["geocode"] = MethodMetadata{1, ARK_ASYNC_METHOD_CALLER(geocode)};
    methodMap_["reverseGeocode"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(reverseGeocode)};
    methodMap_["startWatchPosition"] = MethodMetadata{
        2, ARK_ASYNC_METHOD_CALLER(startWatchPosition)};
    methodMap_["stopWatchPosition"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(stopWatchPosition)};
    methodMap_["getHeading"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getHeading)};
    methodMap_["startWatchHeading"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(startWatchHeading)};
    methodMap_["stopWatchHeading"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(stopWatchHeading)};
  }
};

class JSI_EXPORT ExpoHarmonyCameraTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyCameraTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, __hostFunction_ExpoHarmonyCameraTurboModule_getConstants};
    methodMap_["getCameraPermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getCameraPermissionStatus)};
    methodMap_["requestCameraPermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestCameraPermission)};
    methodMap_["getMicrophonePermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getMicrophonePermissionStatus)};
    methodMap_["requestMicrophonePermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestMicrophonePermission)};
    methodMap_["createPreview"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(createPreview)};
    methodMap_["disposePreview"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(disposePreview)};
    methodMap_["pausePreview"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(pausePreview)};
    methodMap_["resumePreview"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(resumePreview)};
    methodMap_["takePicture"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(takePicture)};
    methodMap_["startRecording"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(startRecording)};
    methodMap_["stopRecording"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(stopRecording)};
    methodMap_["toggleRecording"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(toggleRecording)};
  }
};

class JSI_EXPORT ExpoHarmonyDocumentPickerTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyDocumentPickerTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["pick"] = MethodMetadata{1, ARK_ASYNC_METHOD_CALLER(pick)};
  }
};

class JSI_EXPORT ExpoHarmonyImageManipulatorTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyImageManipulatorTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["resizeToPng"] = MethodMetadata{
        3, ARK_ASYNC_METHOD_CALLER(resizeToPng)};
  }
};

class JSI_EXPORT ExpoHarmonyClipboardTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyClipboardTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["setString"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(setString)};
    methodMap_["getString"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getString)};
    methodMap_["hasString"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(hasString)};
    methodMap_["setImage"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(setImage)};
    methodMap_["getImage"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getImage)};
    methodMap_["hasImage"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(hasImage)};
  }
};

// Phase-6 dictation engine: OHAudio capture/playback behind the expo-two-way-audio
// contract. toggleRecording is synchronous (it schedules the async start/stop and
// returns the requested state immediately); lifecycle and permission calls are async.
class JSI_EXPORT ExpoHarmonyTwoWayAudioTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyTwoWayAudioTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["initialize"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(initialize)};
    methodMap_["tearDown"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(tearDown)};
    methodMap_["restart"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(restart)};
    methodMap_["isRecording"] = MethodMetadata{
        0, ARK_METHOD_CALLER(isRecording)};
    methodMap_["toggleRecording"] = MethodMetadata{
        1, ARK_METHOD_CALLER(toggleRecording)};
    methodMap_["playPCMData"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(playPCMData)};
    methodMap_["bypassVoiceProcessing"] = MethodMetadata{
        1, ARK_METHOD_CALLER(bypassVoiceProcessing)};
    methodMap_["isPlaying"] = MethodMetadata{
        0, ARK_METHOD_CALLER(isPlaying)};
    methodMap_["stopPlayback"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(stopPlayback)};
    methodMap_["pausePlayback"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(pausePlayback)};
    methodMap_["resumePlayback"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(resumePlayback)};
    methodMap_["getMicrophoneModeIOS"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getMicrophoneModeIOS)};
    methodMap_["setMicrophoneModeIOS"] = MethodMetadata{
        0, ARK_METHOD_CALLER(setMicrophoneModeIOS)};
    methodMap_["getMicrophonePermissionsAsync"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getMicrophonePermissionsAsync)};
    methodMap_["requestMicrophonePermissionsAsync"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestMicrophonePermissionsAsync)};
  }
};

// expo-keep-awake backend: reference-counted background running lock.
class JSI_EXPORT ExpoHarmonyKeepAwakeTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyKeepAwakeTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["activate"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(activate)};
    methodMap_["deactivate"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(deactivate)};
    methodMap_["isActive"] = MethodMetadata{
        0, ARK_METHOD_CALLER(isActive)};
  }
};

// expo-network backend over @ohos.net.connection (checklist 4-1 / X-2).
class JSI_EXPORT ExpoHarmonyNetworkTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyNetworkTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, __hostFunction_ExpoHarmonyNetworkTurboModule_getConstants};
    methodMap_["getNetworkStateAsync"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getNetworkStateAsync)};
  }
};

// Phase-7 local notification engine over @ohos.notificationManager.
class JSI_EXPORT ExpoHarmonyNotificationsTurboModule : public ArkTSTurboModule {
 public:
  ExpoHarmonyNotificationsTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["getPermissionStatus"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getPermissionStatus)};
    methodMap_["requestPermission"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(requestPermission)};
    methodMap_["present"] = MethodMetadata{
        5, ARK_ASYNC_METHOD_CALLER(present)};
    methodMap_["getPresented"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getPresented)};
    methodMap_["dismiss"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(dismiss)};
    methodMap_["dismissAll"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(dismissAll)};
    methodMap_["getPushToken"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getPushToken)};
    methodMap_["getLastNotificationResponse"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(getLastNotificationResponse)};
    methodMap_["clearLastNotificationResponse"] = MethodMetadata{
        0, ARK_ASYNC_METHOD_CALLER(clearLastNotificationResponse)};
  }
};

class ExpoHarmonyTurboModuleFactoryDelegate : public TurboModuleFactoryDelegate {
 public:
  SharedTurboModule createTurboModule(Context ctx, const std::string& name)
      const override {
    if (name == "ExpoHarmonyFileSystem") {
      return std::make_shared<ExpoHarmonyFileSystemTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyImagePicker") {
      return std::make_shared<ExpoHarmonyImagePickerTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyLocation") {
      return std::make_shared<ExpoHarmonyLocationTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyCamera") {
      return std::make_shared<ExpoHarmonyCameraTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyDocumentPicker") {
      return std::make_shared<ExpoHarmonyDocumentPickerTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyImageManipulator") {
      return std::make_shared<ExpoHarmonyImageManipulatorTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyClipboard") {
      return std::make_shared<ExpoHarmonyClipboardTurboModule>(ctx, name);
    }
    if (name == "ExpoTwoWayAudio") {
      return std::make_shared<ExpoHarmonyTwoWayAudioTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyKeepAwake") {
      return std::make_shared<ExpoHarmonyKeepAwakeTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyNotifications") {
      return std::make_shared<ExpoHarmonyNotificationsTurboModule>(ctx, name);
    }
    if (name == "ExpoHarmonyNetwork") {
      return std::make_shared<ExpoHarmonyNetworkTurboModule>(ctx, name);
    }

    return nullptr;
  }
};

class ExpoHarmonyCameraViewJSIBinder : public ViewComponentJSIBinder {
 protected:
  facebook::jsi::Object createNativeProps(facebook::jsi::Runtime& rt) override {
    auto nativeProps = ViewComponentJSIBinder::createNativeProps(rt);
    nativeProps.setProperty(rt, "viewId", "string");
    nativeProps.setProperty(rt, "facing", "string");
    nativeProps.setProperty(rt, "mode", "string");
    return nativeProps;
  }
};

class ExpoHarmonyPackage : public Package {
 public:
  explicit ExpoHarmonyPackage(Package::Context ctx) : Package(ctx) {}

  std::unique_ptr<TurboModuleFactoryDelegate> createTurboModuleFactoryDelegate()
      override {
    return std::make_unique<ExpoHarmonyTurboModuleFactoryDelegate>();
  }

  std::vector<facebook::react::ComponentDescriptorProvider>
  createComponentDescriptorProviders() override {
    return {
        facebook::react::concreteComponentDescriptorProvider<
            ExpoHarmonyCameraViewComponentDescriptor>(),
    };
  }

  ComponentJSIBinderByString createComponentJSIBinderByName() override {
    auto binder = std::make_shared<ExpoHarmonyCameraViewJSIBinder>();
    return {
        {"ExpoHarmonyCameraView", binder},
    };
  }
};
} // namespace rnoh
