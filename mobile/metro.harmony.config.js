const fs = require('fs')
const path = require('path')

process.env.EXPO_ROUTER_APP_ROOT = process.env.EXPO_ROUTER_APP_ROOT ?? 'app'

const { getDefaultConfig } = require('expo/metro-config')
const { createHarmonyMetroConfig } = require('@react-native-oh/react-native-harmony/metro.config')

const defaultConfig = getDefaultConfig(__dirname)
const harmonyConfig = createHarmonyMetroConfig({
  reactNativeHarmonyPackageName: '@react-native-oh/react-native-harmony'
})
// Mirror metro.config.js: mobile source-control/push modules import repo-root src/shared builders.
const sharedRoot = path.resolve(__dirname, '..', 'src', 'shared')
const harmonyWatchFolders = Array.from(
  new Set([
    ...(defaultConfig.watchFolders ?? []),
    ...(harmonyConfig.watchFolders ?? []),
    sharedRoot
  ])
)
const expoHarmonyShims = {
  'expo-modules-core': path.resolve(__dirname, '.expo-harmony/shims/expo-modules-core'),
  'react-native-safe-area-context': path.resolve(
    __dirname,
    '.expo-harmony/shims/react-native-safe-area-context'
  ),
  'expo-camera': path.resolve(__dirname, '.expo-harmony/shims/expo-camera'),
  'expo-clipboard': path.resolve(__dirname, '.expo-harmony/shims/expo-clipboard'),
  'expo-document-picker': path.resolve(__dirname, '.expo-harmony/shims/expo-document-picker'),
  'expo-file-system': path.resolve(__dirname, '.expo-harmony/shims/expo-file-system'),
  'expo-haptics': path.resolve(__dirname, '.expo-harmony/shims/expo-haptics'),
  'expo-image-manipulator': path.resolve(__dirname, '.expo-harmony/shims/expo-image-manipulator'),
  'expo-image-picker': path.resolve(__dirname, '.expo-harmony/shims/expo-image-picker'),
  'expo-keep-awake': path.resolve(__dirname, '.expo-harmony/shims/expo-keep-awake'),
  'expo-notifications': path.resolve(__dirname, '.expo-harmony/shims/expo-notifications'),
  'expo-secure-store': path.resolve(__dirname, '.expo-harmony/shims/expo-secure-store'),
  'expo-network': path.resolve(__dirname, '.expo-harmony/shims/expo-network')
}
const resolvePackageAlias = (context, moduleName, platform, aliases) => {
  for (const [aliasedModuleName, aliasedModulePath] of Object.entries(aliases)) {
    if (moduleName === aliasedModuleName) {
      return context.resolveRequest(context, aliasedModulePath, platform)
    }

    if (moduleName.startsWith(`${aliasedModuleName}/`)) {
      return context.resolveRequest(
        context,
        path.join(aliasedModulePath, moduleName.slice(aliasedModuleName.length + 1)),
        platform
      )
    }
  }

  return null
}
const resolveExpoHarmonyModuleAlias = (context, moduleName, platform) =>
  resolvePackageAlias(context, moduleName, platform, expoHarmonyShims)
const reactNativeCompatibilitySourceExts = ['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'json']
const reactNativeCompatibilityPackageMarkers = [
  path.sep + '@react-native-oh' + path.sep + 'react-native-harmony' + path.sep,
  path.sep + 'react-native' + path.sep
]
const findFirstExistingCompatibilityModule = (candidateBasePath, platforms) => {
  for (const candidatePlatform of platforms) {
    for (const candidateExtension of reactNativeCompatibilitySourceExts) {
      const candidatePath = candidatePlatform
        ? `${candidateBasePath}.${candidatePlatform}.${candidateExtension}`
        : `${candidateBasePath}.${candidateExtension}`

      if (fs.existsSync(candidatePath)) {
        return { candidatePath, candidatePlatform }
      }
    }
  }

  return null
}
const resolveReactNativeCompatibilityWrapper = (context, moduleName, platform) => {
  if (platform !== 'harmony' || !context.originModulePath || !moduleName.startsWith('.')) {
    return null
  }

  const originModulePath = context.originModulePath
  const isReactNativeCompatibilityWrapper = reactNativeCompatibilityPackageMarkers.some((marker) =>
    originModulePath.includes(marker)
  )

  if (!isReactNativeCompatibilityWrapper) {
    return null
  }

  const originExtension = path.extname(originModulePath)
  const originBasename = path.basename(originModulePath, originExtension)
  const candidateModulePath = path.resolve(path.dirname(originModulePath), moduleName)
  const candidateModuleExtension = path.extname(candidateModulePath)
  const candidateBasename = path.basename(candidateModulePath, candidateModuleExtension)

  const candidateBasePath = candidateModuleExtension
    ? candidateModulePath.slice(0, -candidateModuleExtension.length)
    : candidateModulePath

  if (candidateBasename === originBasename) {
    const compatibilityWrapperCandidate = findFirstExistingCompatibilityModule(candidateBasePath, [
      'harmony',
      'native',
      'android',
      'ios'
    ])

    if (compatibilityWrapperCandidate) {
      return context.resolveRequest(
        context,
        compatibilityWrapperCandidate.candidatePath,
        compatibilityWrapperCandidate.candidatePlatform || platform
      )
    }

    return null
  }

  const standardResolutionCandidate = findFirstExistingCompatibilityModule(candidateBasePath, [
    'harmony',
    'native',
    ''
  ])

  if (standardResolutionCandidate) {
    return null
  }

  const compatibilityFallbackCandidate = findFirstExistingCompatibilityModule(candidateBasePath, [
    'android',
    'ios'
  ])

  if (compatibilityFallbackCandidate) {
    return context.resolveRequest(
      context,
      compatibilityFallbackCandidate.candidatePath,
      compatibilityFallbackCandidate.candidatePlatform || platform
    )
  }

  return null
}
// RNOH mounts Fabric; the Paper shim's module-scope init throws on the React version skew.
// Point the Paper entry at the Fabric shim so legacy helpers (findNodeHandle, etc.) use Fabric.
const resolvePaperShimToFabric = (context, moduleName, platform) => {
  if (platform !== 'harmony' || !context.originModulePath || !moduleName.startsWith('.')) {
    return null
  }

  const candidate = path.resolve(path.dirname(context.originModulePath), moduleName)
  const shimPath = candidate.endsWith('.js') ? candidate : `${candidate}.js`
  if (!shimPath.endsWith(path.join('Renderer', 'shims', 'ReactNative.js'))) {
    return null
  }

  return context.resolveRequest(
    context,
    path.join(path.dirname(shimPath), 'ReactFabric.js'),
    platform
  )
}
// Use upstream JS for the UI stack even on Harmony: the tpl JS is a partial fork
// pinned to older upstream releases, and mixing the two copies registers native
// components twice. The tpl packages still contribute their native HARs via
// autolinking; the component names mirror upstream.
const uiStackRootModuleAliases = {
  'react-native-gesture-handler': path.resolve(
    __dirname,
    'node_modules/react-native-gesture-handler'
  ),
  'react-native-reanimated': path.resolve(__dirname, 'node_modules/react-native-reanimated'),
  'react-native-screens': path.resolve(__dirname, 'node_modules/react-native-screens'),
  'react-native-svg': path.resolve(__dirname, 'node_modules/react-native-svg')
}
const resolveUiStackModuleAlias = (context, moduleName, platform) =>
  resolvePackageAlias(context, moduleName, platform, uiStackRootModuleAliases)
// Bare import gets the tpl fork (WebView.harmony.tsx, ArkWeb-backed); the fork's
// own react-native-webview/src/* imports must keep resolving to upstream shared JS.
const harmonyWebViewEntry = path.resolve(
  __dirname,
  'node_modules/@react-native-oh-tpl/react-native-webview/src/index.ts'
)
const resolveHarmonyWebView = (context, moduleName, platform) => {
  if (platform !== 'harmony' || moduleName !== 'react-native-webview') {
    return null
  }
  return context.resolveRequest(context, harmonyWebViewEntry, platform)
}
// pnpm copies file: deps into .pnpm and won't re-copy without a version bump, so new
// platform variants added to the workspace package are invisible. Read it from source.
const localPackageAliases = {
  '@orca/expo-two-way-audio': path.resolve(__dirname, 'packages/expo-two-way-audio')
}
const resolveLocalPackageAlias = (context, moduleName, platform) =>
  resolvePackageAlias(context, moduleName, platform, localPackageAliases)
const resolveExpoHarmonyShimInner = (context, moduleName, platform) => {
  const uiStackModuleAliasResolution = resolveUiStackModuleAlias(context, moduleName, platform)

  if (uiStackModuleAliasResolution) {
    return uiStackModuleAliasResolution
  }

  const localPackageAliasResolution = resolveLocalPackageAlias(context, moduleName, platform)

  if (localPackageAliasResolution) {
    return localPackageAliasResolution
  }

  const harmonyWebViewResolution = resolveHarmonyWebView(context, moduleName, platform)

  if (harmonyWebViewResolution) {
    return harmonyWebViewResolution
  }

  const paperShimResolution = resolvePaperShimToFabric(context, moduleName, platform)

  if (paperShimResolution) {
    return paperShimResolution
  }

  const expoHarmonyModuleAliasResolution = resolveExpoHarmonyModuleAlias(
    context,
    moduleName,
    platform
  )

  if (expoHarmonyModuleAliasResolution) {
    return expoHarmonyModuleAliasResolution
  }

  const compatibilityWrapperResolution = resolveReactNativeCompatibilityWrapper(
    context,
    moduleName,
    platform
  )

  if (compatibilityWrapperResolution) {
    return compatibilityWrapperResolution
  }

  // Repo-root src/shared files get an origin-walk context that omits mobile/node_modules; let them
  // resolve shared deps (e.g. @babel/runtime) from the project install.
  const projectNodeModules = path.resolve(__dirname, 'node_modules')
  const rootedContext = {
    ...context,
    nodeModulesPaths: Array.from(new Set([projectNodeModules, ...(context.nodeModulesPaths ?? [])]))
  }
  const harmonyResolveRequest = harmonyConfig.resolver?.resolveRequest

  if (typeof harmonyResolveRequest === 'function') {
    return harmonyResolveRequest(rootedContext, moduleName, platform)
  }

  return rootedContext.resolveRequest(rootedContext, moduleName, platform)
}

const resolveExpoHarmonyShim = resolveExpoHarmonyShimInner

module.exports = {
  ...defaultConfig,
  ...harmonyConfig,
  watchFolders: harmonyWatchFolders,
  projectRoot: __dirname,
  server: {
    ...defaultConfig.server,
    ...harmonyConfig.server,
    unstable_serverRoot: __dirname
  },
  transformer: {
    ...defaultConfig.transformer,
    ...harmonyConfig.transformer
  },
  serializer: {
    ...defaultConfig.serializer,
    ...harmonyConfig.serializer
  },
  resolver: {
    ...defaultConfig.resolver,
    ...harmonyConfig.resolver,
    extraNodeModules: {
      ...defaultConfig.resolver?.extraNodeModules,
      ...harmonyConfig.resolver?.extraNodeModules,
      ...uiStackRootModuleAliases,
      ...expoHarmonyShims
    },
    resolveRequest: resolveExpoHarmonyShim,
    sourceExts: [
      'harmony.ts',
      'harmony.tsx',
      'harmony.js',
      'harmony.jsx',
      ...(harmonyConfig.resolver?.sourceExts ??
        defaultConfig.resolver?.sourceExts ?? ['ts', 'tsx', 'js', 'jsx', 'json'])
    ]
  }
}
