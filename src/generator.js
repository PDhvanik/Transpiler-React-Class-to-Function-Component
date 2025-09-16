import generate from '@babel/generator';

export const generateFn = typeof generate === 'function' ? generate : generate?.default;

export function generateCode(ast, originalCode = '') {
  return generateFn(ast, { /* options */ }, originalCode).code;
}
