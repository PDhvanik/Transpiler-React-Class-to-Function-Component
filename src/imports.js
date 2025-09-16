import * as t from '@babel/types';

export function ensureReactImports(programPath, { needUseState = false, needUseEffect = false } = {}) {
  let reactImport = programPath.node.body.find(
    (n) => t.isImportDeclaration(n) && n.source.value === 'react'
  );

  if (!reactImport) {
    const specs = [t.importDefaultSpecifier(t.identifier('React'))];
    if (needUseState) specs.push(t.importSpecifier(t.identifier('useState'), t.identifier('useState')));
    if (needUseEffect) specs.push(t.importSpecifier(t.identifier('useEffect'), t.identifier('useEffect')));
    reactImport = t.importDeclaration(specs, t.stringLiteral('react'));
    programPath.node.body.unshift(reactImport);
    return;
  }

  // Ensure default React
  const hasDefault = reactImport.specifiers.some((s) => t.isImportDefaultSpecifier(s));
  if (!hasDefault) {
    reactImport.specifiers.unshift(t.importDefaultSpecifier(t.identifier('React')));
  }

  // Ensure named imports
  const named = new Set(reactImport.specifiers.filter(t.isImportSpecifier).map((s) => s.imported.name));
  if (needUseState && !named.has('useState')) {
    reactImport.specifiers.push(t.importSpecifier(t.identifier('useState'), t.identifier('useState')));
  }
  if (needUseEffect && !named.has('useEffect')) {
    reactImport.specifiers.push(t.importSpecifier(t.identifier('useEffect'), t.identifier('useEffect')));
  }
}
