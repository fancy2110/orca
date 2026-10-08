#pragma once

#include <ReactCommon/TurboModule.h>
#include "RNOH/ArkTSTurboModule.h"
#include "RNOH/Package.h"

namespace rnoh {

// getRandomBytes is a synchronous ArkTS method (cryptoFramework generateRandomSync),
// so ARK_METHOD_CALLER returns its value directly.
class JSI_EXPORT OrcaSecureRandomTurboModule : public ArkTSTurboModule {
 public:
  OrcaSecureRandomTurboModule(
      const ArkTSTurboModule::Context ctx,
      const std::string name)
      : ArkTSTurboModule(ctx, name) {
    methodMap_["getRandomBytes"] = MethodMetadata{
        1, ARK_METHOD_CALLER(getRandomBytes)};
  }
};

class SecureRandomTurboModuleFactoryDelegate
    : public TurboModuleFactoryDelegate {
 public:
  SharedTurboModule createTurboModule(
      Context ctx,
      const std::string& name) const override {
    if (name == "OrcaSecureRandom") {
      return std::make_shared<OrcaSecureRandomTurboModule>(ctx, name);
    }
    return nullptr;
  }
};

class SecureRandomPackage : public Package {
 public:
  explicit SecureRandomPackage(Package::Context ctx) : Package(ctx) {}

  std::unique_ptr<TurboModuleFactoryDelegate>
  createTurboModuleFactoryDelegate() override {
    return std::make_unique<SecureRandomTurboModuleFactoryDelegate>();
  }
};

} // namespace rnoh
