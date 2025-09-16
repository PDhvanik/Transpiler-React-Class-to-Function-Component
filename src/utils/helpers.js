import * as t from '@babel/types';

export const LIFECYCLE_METHODS = new Set([
  'componentDidMount',
  'componentWillUnmount',
  'componentDidUpdate',
]);

export function capitalize(s) {
  return typeof s === 'string' && s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

export function isReactComponent(superClass) {
  if (!superClass) return false;
  if (t.isIdentifier(superClass, { name: 'Component' })) return true;
  if (
    t.isMemberExpression(superClass) &&
    t.isIdentifier(superClass.object, { name: 'React' }) &&
    t.isIdentifier(superClass.property, { name: 'Component' })
  ) {
    return true;
  }
  return false;
}
