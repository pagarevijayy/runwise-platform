const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const projectRoot = __dirname
const apiRoot = path.resolve(projectRoot, '../api')

const config = getDefaultConfig(projectRoot)
config.watchFolders = [apiRoot]
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')]

// Allow shared TypeScript modules in ../api/src to use explicit .ts extensions for Node compatibility
const originalResolveRequest = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.endsWith('.ts') && (moduleName.startsWith('./') || moduleName.startsWith('../'))) {
    const stripped = moduleName.slice(0, -3)
    return originalResolveRequest
      ? originalResolveRequest(context, stripped, platform)
      : context.resolveRequest(context, stripped, platform)
  }
  return originalResolveRequest
    ? originalResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform)
}

module.exports = config
