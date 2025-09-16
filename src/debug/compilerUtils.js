import * as t from '@babel/types';
import { parse } from '@babel/parser';
import { generate } from '@babel/generator';
import _traverse from '@babel/traverse';
const traverse = _traverse.default || _traverse;
import { transformReactClassToFunction } from '../transformers/reactClassToFunction.js';

// Helper function to safely stringify circular objects
const safeStringify = (obj, indent = 2) => {
   const cache = new Set();
   return JSON.stringify(
      obj,
      (key, value) => {
         if (typeof value === 'object' && value !== null) {
            if (cache.has(value)) {
               return '[Circular]';
            }
            cache.add(value);
         }
         return value;
      },
      indent
   );
};

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory in ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function ensureOutputDir() {
   const outputDir = path.join(process.cwd(), 'compilation-steps');
   if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
   }
   return outputDir;
}

export function logCompilationSteps(code, options = {}) {
   const outputDir = ensureOutputDir();
   
   const writeStepToFile = (stepName, content, isJson = true) => {
      const extension = isJson ? 'json' : 'js';
      const filename = path.join(outputDir, `${stepName}.${extension}`);
      fs.writeFileSync(filename, isJson ? JSON.stringify(content, null, 2) : content, 'utf8');
      console.log(`Saved ${stepName} to: ${filename}`);
   };

   try {
      // Save original code
      writeStepToFile('00_original_code', code, false);

      // 1. Parse to AST
      const ast = parse(code, {
         sourceType: 'module',
         plugins: ['jsx', 'classProperties', 'typescript']
      });
      
      // Save parse tree
      writeStepToFile('01_parse_tree', ast);

      // 2. Build Symbol Table
      const symbolTable = buildSymbolTable(ast);
      writeStepToFile('02_symbol_table', symbolTable);

      // 3. Transform to Function Component
      const { visitor, hooksUsage } = transformReactClassToFunction(ast);
      
      // Apply the transformation by traversing with the visitor
      traverse(ast, visitor);
      
      writeStepToFile('03_transformed_ast', ast);

      // 4. Generate Three-Address Code (simplified)
      let threeAddressCode = '';
      try {
         threeAddressCode = generateThreeAddressCode(ast);
         writeStepToFile('04_three_address_code', threeAddressCode, false);
      } catch (error) {
         console.warn('Three-address code generation failed:', error.message);
         writeStepToFile('04_three_address_code', `// Error generating three-address code: ${error.message}`, false);
      }

      // 5. Final Output
      const { code: output } = generate(ast, {}, code);
      writeStepToFile('05_final_output', output, false);

      // Log completion
      console.log('\n=== COMPILATION STEPS SAVED ===');
      console.log(`Check the 'compilation-steps' directory for detailed output files.`);

      return output;
   } catch (error) {
      console.error('Error during compilation:', error);
      throw error;
   }
}

function buildSymbolTable(ast) {
   const symbols = [];
   let memoryOffset = 0x1000; // Starting memory address
   const scopeStack = ['global']; // Track current scope
   let symbolId = 1;

   // Helper function to create symbol entry
   function createSymbol(name, type, node, additionalInfo = {}) {
      const symbol = {
         id: symbolId++,
         name: name,
         type: type,
         memoryAddress: `0x${memoryOffset.toString(16).toUpperCase()}`,
         scope: scopeStack[scopeStack.length - 1],
         value: extractValue(node),
         line: node.loc ? node.loc.start.line : null,
         column: node.loc ? node.loc.start.column : null,
         additionalInfo: {
            nodeType: node.type,
            ...additionalInfo
         }
      };
      memoryOffset += 8; // Increment memory address
      return symbol;
   }

   // Helper function to extract value from node
   function extractValue(node) {
      if (!node) return null;
      
      switch (node.type) {
         case 'Literal':
            return node.value;
         case 'StringLiteral':
            return `"${node.value}"`;
         case 'NumericLiteral':
            return node.value;
         case 'BooleanLiteral':
            return node.value;
         case 'NullLiteral':
            return null;
         case 'Identifier':
            return `<reference to ${node.name}>`;
         case 'ArrowFunctionExpression':
         case 'FunctionExpression':
            return '<function>';
         case 'ObjectExpression':
            return '<object>';
         case 'ArrayExpression':
            return '<array>';
         default:
            return '<complex expression>';
      }
   }

   // Traverse AST to collect symbols with detailed information
   const visitor = {
      Program: {
         enter(path) {
            scopeStack.push('program');
         },
         exit(path) {
            scopeStack.pop();
         }
      },
      
      VariableDeclarator(path) {
         if (path.node.id && path.node.id.name) {
            const kind = path.parent.kind || 'var';
            symbols.push(createSymbol(
               path.node.id.name,
               'variable',
               path.node,
               {
                  declarationType: kind,
                  initialized: !!path.node.init,
                  initType: path.node.init ? path.node.init.type : null
               }
            ));
         }
      },

      FunctionDeclaration(path) {
         if (path.node.id && path.node.id.name) {
            scopeStack.push(`function:${path.node.id.name}`);
            symbols.push(createSymbol(
               path.node.id.name,
               'function',
               path.node,
               {
                  parameterCount: path.node.params.length,
                  parameters: path.node.params.map(p => p.name || p.type),
                  isAsync: path.node.async,
                  isGenerator: path.node.generator
               }
            ));

            // Add parameters as symbols
            path.node.params.forEach(param => {
               if (param.name) {
                  symbols.push(createSymbol(
                     param.name,
                     'parameter',
                     param,
                     {
                        functionName: path.node.id.name,
                        parameterType: param.type
                     }
                  ));
               }
            });
         }
      },

      'FunctionDeclaration|FunctionExpression|ArrowFunctionExpression': {
         exit(path) {
            if (path.node.type === 'FunctionDeclaration' && path.node.id) {
               scopeStack.pop();
            }
         }
      },

      ClassDeclaration(path) {
         if (path.node.id && path.node.id.name) {
            scopeStack.push(`class:${path.node.id.name}`);
            symbols.push(createSymbol(
               path.node.id.name,
               'class',
               path.node,
               {
                  superClass: path.node.superClass ? path.node.superClass.name : null,
                  methodCount: path.node.body.body.filter(m => m.type === 'ClassMethod').length,
                  propertyCount: path.node.body.body.filter(m => m.type === 'ClassProperty').length
               }
            ));
         }
      },

      'ClassDeclaration': {
         exit(path) {
            scopeStack.pop();
         }
      },

      ClassMethod(path) {
         if (path.node.key && path.node.key.name) {
            symbols.push(createSymbol(
               path.node.key.name,
               'method',
               path.node,
               {
                  className: scopeStack[scopeStack.length - 1].split(':')[1],
                  methodKind: path.node.kind,
                  isStatic: path.node.static,
                  parameterCount: path.node.params.length,
                  isAsync: path.node.async
               }
            ));
         }
      },

      ClassProperty(path) {
         if (path.node.key && path.node.key.name) {
            const isFunction = path.node.value && (
               path.node.value.type === 'ArrowFunctionExpression' ||
               path.node.value.type === 'FunctionExpression'
            );
            
            symbols.push(createSymbol(
               path.node.key.name,
               isFunction ? 'method' : 'property',
               path.node,
               {
                  className: scopeStack[scopeStack.length - 1].split(':')[1],
                  isStatic: path.node.static,
                  valueType: path.node.value ? path.node.value.type : null
               }
            ));
         }
      },

      ImportDeclaration(path) {
         path.node.specifiers.forEach(spec => {
            symbols.push(createSymbol(
               spec.local.name,
               'import',
               spec,
               {
                  importType: spec.type,
                  source: path.node.source.value,
                  imported: spec.imported ? spec.imported.name : 'default'
               }
            ));
         });
      },

      ExportNamedDeclaration(path) {
         if (path.node.declaration) {
            if (path.node.declaration.declarations) {
               path.node.declaration.declarations.forEach(decl => {
                  if (decl.id && decl.id.name) {
                     symbols.push(createSymbol(
                        decl.id.name,
                        'export',
                        decl,
                        {
                           exportType: 'named',
                           declarationType: path.node.declaration.kind
                        }
                     ));
                  }
               });
            } else if (path.node.declaration.id) {
               symbols.push(createSymbol(
                  path.node.declaration.id.name,
                  'export',
                  path.node.declaration,
                  {
                     exportType: 'named',
                     declarationType: path.node.declaration.type
                  }
               ));
            }
         }
      },

      ExportDefaultDeclaration(path) {
         const name = path.node.declaration.name || path.node.declaration.id?.name || 'default';
         symbols.push(createSymbol(
            name,
            'export',
            path.node.declaration,
            {
               exportType: 'default',
               declarationType: path.node.declaration.type
            }
         ));
      }
   };

   traverse(ast, visitor);

   // Group symbols by type for better organization
   const symbolTable = {
      summary: {
         totalSymbols: symbols.length,
         byType: symbols.reduce((acc, symbol) => {
            acc[symbol.type] = (acc[symbol.type] || 0) + 1;
            return acc;
         }, {}),
         memoryRange: {
            start: '0x1000',
            end: `0x${memoryOffset.toString(16).toUpperCase()}`
         }
      },
      symbols: symbols,
      // Legacy format for backward compatibility
      variables: symbols.filter(s => s.type === 'variable').map(s => s.name),
      functions: symbols.filter(s => s.type === 'function').map(s => s.name),
      classes: symbols.filter(s => s.type === 'class').map(s => s.name),
      imports: symbols.filter(s => s.type === 'import').map(s => s.name),
      exports: symbols.filter(s => s.type === 'export').map(s => s.name)
   };

   return symbolTable;
}

function generateThreeAddressCode(ast) {
   // This is a simplified version of three-address code generation
   const instructions = [];
   let tempCount = 0;

   const visitor = {
      BinaryExpression(path) {
         const left = path.node.left.name || `t${tempCount++}`;
         const right = path.node.right.name || `t${tempCount++}`;
         const result = `t${tempCount++}`;
         instructions.push(`${result} = ${left} ${path.node.operator} ${right}`);
         path.replaceWith(t.identifier(result));
      },
      CallExpression(path) {
         const args = path.node.arguments.map((arg, i) =>
            arg.name || `t${tempCount++}`
         ).join(', ');
         const result = `t${tempCount++}`;
         instructions.push(`${result} = ${path.node.callee.name}(${args})`);
         path.replaceWith(t.identifier(result));
      }
   };

   // Create a copy of the AST to avoid modifying the original
   const astCopy = t.cloneNode(ast, true);
   traverse(astCopy, visitor);

   return instructions.join('\n');
}
