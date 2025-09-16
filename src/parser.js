import parser from '@babel/parser';

export function parse(code, { sourceType = 'module' } = {}) {
  return parser.parse(code, {
    sourceType,
    plugins: [
      'jsx',
      'classProperties',
      'classPrivateProperties',
      'classPrivateMethods',
      'decorators-legacy',
      'typescript',
      'objectRestSpread',
      'dynamicImport',
      'topLevelAwait',
    ],
  });
}
