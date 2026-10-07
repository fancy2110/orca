#pragma once

#include <ReactCommon/TurboModule.h>
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/Package.h"

namespace rnoh {

// ArkTS methods resolve Preferences then invoke the trailing JS callback; the synchronous call
// only schedules that work, so plain ARK_METHOD_CALLER (argc includes the callback) is enough.
class JSI_EXPORT RNCAsyncStorageTurboModule : public ArkTSTurboModule {
 public:
  RNCAsyncStorageTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getConstants"] = MethodMetadata{
        0, ARK_METHOD_CALLER(getConstants)};
    methodMap_["multiGet"] = MethodMetadata{
        2, ARK_METHOD_CALLER(multiGet)};
    methodMap_["multiSet"] = MethodMetadata{
        2, ARK_METHOD_CALLER(multiSet)};
    methodMap_["multiRemove"] = MethodMetadata{
        2, ARK_METHOD_CALLER(multiRemove)};
    methodMap_["multiMerge"] = MethodMetadata{
        2, ARK_METHOD_CALLER(multiMerge)};
    methodMap_["getAllKeys"] = MethodMetadata{
        1, ARK_METHOD_CALLER(getAllKeys)};
    methodMap_["clear"] = MethodMetadata{1, ARK_METHOD_CALLER(clear)};
  }
};

class AsyncStorageTurboModuleFactoryDelegate
    : public TurboModuleFactoryDelegate {
 public:
  SharedTurboModule createTurboModule(
      Context ctx,
      const std::string& name) const override {
    if (name == "RNCAsyncStorage") {
      return std::make_shared<RNCAsyncStorageTurboModule>(ctx, name);
    }
    return nullptr;
  }
};

class AsyncStoragePackage : public Package {
 public:
  explicit AsyncStoragePackage(Package::Context ctx) : Package(ctx) {}

  std::unique_ptr<TurboModuleFactoryDelegate>
  createTurboModuleFactoryDelegate() override {
    return std::make_unique<AsyncStorageTurboModuleFactoryDelegate>();
  }
};

} // namespace rnoh
