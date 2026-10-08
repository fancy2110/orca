#pragma once

#include <ReactCommon/TurboModule.h>
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/Package.h"

namespace rnoh {

// setItem/getItem/deleteItem are async ArkTS methods (HUKS sessions return promises).
class JSI_EXPORT OrcaKeychainTurboModule : public ArkTSTurboModule {
 public:
  OrcaKeychainTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["setItem"] = MethodMetadata{
        2, ARK_ASYNC_METHOD_CALLER(setItem)};
    methodMap_["getItem"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(getItem)};
    methodMap_["deleteItem"] = MethodMetadata{
        1, ARK_ASYNC_METHOD_CALLER(deleteItem)};
  }
};

class KeychainTurboModuleFactoryDelegate
    : public TurboModuleFactoryDelegate {
 public:
  SharedTurboModule createTurboModule(
      Context ctx,
      const std::string& name) const override {
    if (name == "OrcaKeychain") {
      return std::make_shared<OrcaKeychainTurboModule>(ctx, name);
    }
    return nullptr;
  }
};

class KeychainPackage : public Package {
 public:
  explicit KeychainPackage(Package::Context ctx) : Package(ctx) {}

  std::unique_ptr<TurboModuleFactoryDelegate>
  createTurboModuleFactoryDelegate() override {
    return std::make_unique<KeychainTurboModuleFactoryDelegate>();
  }
};

} // namespace rnoh
