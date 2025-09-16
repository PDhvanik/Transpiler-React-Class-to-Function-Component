import traverse from '@babel/traverse';

export const traverseFn = typeof traverse === 'function' ? traverse : traverse?.default;

export function traverseAst(ast, visitor) {
  return traverseFn(ast, visitor);
}
