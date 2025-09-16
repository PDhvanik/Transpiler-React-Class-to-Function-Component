import fs from 'fs';
import { parse } from './parser.js';
import { traverseAst } from './traverse.js';
import { generate } from '@babel/generator';
import * as t from '@babel/types';
import { transformReactClassToFunction } from './transformers/reactClassToFunction.js';

export function transformCode(code, options = {}) {
  const ast = parse(code, {
    sourceType: 'module',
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

  const { visitor, hooksUsage } = transformReactClassToFunction(ast);
  
  // First pass: transform the class component
  traverseAst(ast, visitor);

  // Second pass: ensure all necessary React hooks are imported
  traverseAst(ast, {
    Program: {
      exit(programPath) {
        
        // Check if React is already imported
        let reactImport = programPath.node.body.find(
          (n) => t.isImportDeclaration(n) && n.source.value === 'react'
        );

        // Add React import if not present
        if (!reactImport) {
          reactImport = t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier('React'))],
            t.stringLiteral('react')
          );
          programPath.node.body.unshift(reactImport);
        }

        // Add necessary hook imports
        const hooksToAdd = [];
        if (hooksUsage.useState) hooksToAdd.push('useState');
        if (hooksUsage.useEffect) hooksToAdd.push('useEffect');
        if (hooksUsage.useMemo) hooksToAdd.push('useMemo');
        if (hooksUsage.useCallback) hooksToAdd.push('useCallback');
        if (hooksUsage.useRef) hooksToAdd.push('useRef');
        if (hooksUsage.useImperativeHandle) hooksToAdd.push('useImperativeHandle');

        // Add hook imports if not already present
        if (reactImport && hooksToAdd.length > 0) {
          const existingImports = new Set(
            reactImport.specifiers
              .filter(s => t.isImportSpecifier(s))
              .map(s => s.imported.name)
          );

          hooksToAdd.forEach(hook => {
            if (!existingImports.has(hook)) {
              reactImport.specifiers.push(
                t.importSpecifier(t.identifier(hook), t.identifier(hook))
              );
            }
          });
        }
      },
    },
  });

  // Generate the transformed code
  const { code: transformedCode } = generate(ast, {}, code);
  return transformedCode;
}

export function transformFile(inputPath, outputPath, options = {}) {
  const code = fs.readFileSync(inputPath, 'utf8');
  const transformed = transformCode(code, options);
  
  if (outputPath) {
    fs.writeFileSync(outputPath, transformed, 'utf8');
  }
  
  return transformed;
}

// CLI support
if (process.argv[1] === import.meta.url) {
  const args = process.argv.slice(2);
  const inputIndex = args.indexOf('--input');
  const outputIndex = args.indexOf('--output');
  
  if (inputIndex === -1) {
    console.error('Please specify an input file with --input');
    process.exit(1);
  }
  
  const inputPath = args[inputIndex + 1];
  const outputPath = outputIndex !== -1 ? args[outputIndex + 1] : null;
  
  try {
    const result = transformFile(inputPath, outputPath);
    if (!outputPath) {
      console.log(result);
    } else {
      console.log(`Transformed ${inputPath} -> ${outputPath}`);
    }
  } catch (error) {
    console.error('Error transforming file:', error);
    process.exit(1);
  }
}
