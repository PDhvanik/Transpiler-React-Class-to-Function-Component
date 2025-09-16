import * as t from '@babel/types';
import { isReactComponent } from '../utils/helpers.js';

export function transformReactClassToFunction(ast) {
  const hooksUsage = {
    useState: false,
    useEffect: false,
    useMemo: false,
    useCallback: false,
    useRef: false
  };

  const visitor = {
    ClassDeclaration(path) {
      const { node } = path;
      if (!isReactComponent(node.superClass)) return;

      const className = node.id ? node.id.name : 'Component';
      const stateVars = [];
      const effects = [];
      const callbacks = [];
      let renderMethod = null;
      let componentDidMount = null;
      let componentWillUnmount = null;

      // Process class members
      path.get('body.body').forEach((memberPath) => {
        const member = memberPath.node;

        if (memberPath.isClassMethod()) {
          const methodName = member.key.name;
          const isStatic = member.static;

          if (methodName === 'constructor') {
            // Extract state initialization from constructor
            memberPath.traverse({
              AssignmentExpression(assignPath) {
                const { left, right } = assignPath.node;
                if (
                  t.isMemberExpression(left) &&
                  t.isThisExpression(left.object) &&
                  t.isIdentifier(left.property, { name: 'state' }) &&
                  t.isObjectExpression(right)
                ) {
                  // Extract state properties
                  right.properties.forEach(prop => {
                    if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
                      stateVars.push({
                        name: prop.key.name,
                        value: prop.value
                      });
                    }
                  });
                }
              }
            });
          } else if (methodName === 'render') {
            renderMethod = member.body;
          } else if (methodName === 'componentDidMount') {
            componentDidMount = member.body;
          } else if (methodName === 'componentWillUnmount') {
            componentWillUnmount = member.body;
          } else if (isStatic && methodName === 'getDerivedStateFromProps') {
            // Skip static getDerivedStateFromProps - it doesn't translate well to hooks
            // In a real implementation, this would need custom handling or user guidance
            console.warn('getDerivedStateFromProps found - this requires manual conversion to useEffect with proper dependencies');
          } else {
            // Convert other methods to arrow functions inside the component
            const arrowFunc = t.variableDeclaration('const', [
              t.variableDeclarator(
                t.identifier(methodName),
                t.arrowFunctionExpression(
                  member.params,
                  member.body
                )
              )
            ]);
            callbacks.push(arrowFunc);
          }
        } else if (memberPath.isClassProperty()) {
          const propName = member.key.name;
          
          if (t.isArrowFunctionExpression(member.value)) {
            // Convert arrow function class properties to useCallback
            hooksUsage.useCallback = true;
            const callbackDeclaration = t.variableDeclaration('const', [
              t.variableDeclarator(
                t.identifier(propName),
                t.callExpression(
                  t.identifier('useCallback'),
                  [
                    member.value,
                    t.arrayExpression([]) // Dependencies - simplified for now
                  ]
                )
              )
            ]);
            callbacks.push(callbackDeclaration);
          }
        }
      });

      // Create useState declarations for state variables
      const stateDeclarations = stateVars.map(({ name, value }) => {
        hooksUsage.useState = true;
        const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
        return t.variableDeclaration('const', [
          t.variableDeclarator(
            t.arrayPattern([
              t.identifier(name),
              t.identifier(`set${capitalized}`)
            ]),
            t.callExpression(
              t.identifier('useState'),
              [value || t.nullLiteral()]
            )
          )
        ]);
      });

      // Create useEffect for componentDidMount
      if (componentDidMount) {
        hooksUsage.useEffect = true;
        effects.push(
          t.expressionStatement(
            t.callExpression(
              t.identifier('useEffect'),
              [
                t.arrowFunctionExpression([], componentDidMount),
                t.arrayExpression([]) // Empty dependency array for componentDidMount
              ]
            )
          )
        );
      }

      // Create useEffect for componentWillUnmount
      if (componentWillUnmount) {
        hooksUsage.useEffect = true;
        effects.push(
          t.expressionStatement(
            t.callExpression(
              t.identifier('useEffect'),
              [
                t.arrowFunctionExpression(
                  [],
                  t.blockStatement([
                    t.returnStatement(
                      t.arrowFunctionExpression([], componentWillUnmount)
                    )
                  ])
                ),
                t.arrayExpression([]) // Empty dependency array
              ]
            )
          )
        );
      }

      // Extract return statement from render method
      let returnStatement = t.returnStatement(t.nullLiteral());
      if (renderMethod && t.isBlockStatement(renderMethod)) {
        const returnStmt = renderMethod.body.find(stmt => t.isReturnStatement(stmt));
        if (returnStmt) {
          returnStatement = returnStmt;
        }
      }

      // Create the function component body
      const functionBody = [
        ...stateDeclarations,
        ...effects,
        ...callbacks,
        returnStatement
      ];

      // Create the function component
      const functionComponent = t.variableDeclaration('const', [
        t.variableDeclarator(
          t.identifier(className),
          t.arrowFunctionExpression(
            [t.identifier('props')],
            t.blockStatement(functionBody)
          )
        )
      ]);

      // Replace the class with the function component
      path.replaceWith(functionComponent);

      // Transform this.state.x references and this.setState calls in the new function
      path.traverse({
        MemberExpression(memberPath) {
          const { object, property } = memberPath.node;
          
          // Transform this.state.propertyName to just propertyName
          if (
            t.isThisExpression(object) &&
            t.isIdentifier(property, { name: 'state' }) &&
            t.isMemberExpression(memberPath.parent) &&
            memberPath.parent.object === memberPath.node
          ) {
            const stateProperty = memberPath.parent.property;
            if (t.isIdentifier(stateProperty)) {
              memberPath.parentPath.replaceWith(t.identifier(stateProperty.name));
            }
          }
          
          // Transform this.props to just props
          else if (
            t.isThisExpression(object) &&
            t.isIdentifier(property, { name: 'props' })
          ) {
            memberPath.replaceWith(t.identifier('props'));
          }
          
          // Transform this.methodName to just methodName
          else if (
            t.isThisExpression(object) &&
            t.isIdentifier(property) &&
            !t.isMemberExpression(memberPath.parent)
          ) {
            memberPath.replaceWith(property);
          }
        },

        CallExpression(callPath) {
          const { callee, arguments: args } = callPath.node;
          
          // Transform this.setState calls
          if (
            t.isMemberExpression(callee) &&
            t.isThisExpression(callee.object) &&
            t.isIdentifier(callee.property, { name: 'setState' }) &&
            args.length > 0
          ) {
            const stateUpdate = args[0];
            
            if (t.isObjectExpression(stateUpdate)) {
              // Convert setState({ prop: value }) to setProp(value)
              const updates = stateUpdate.properties.map(prop => {
                if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
                  const propName = prop.key.name;
                  const capitalized = propName.charAt(0).toUpperCase() + propName.slice(1);
                  return t.expressionStatement(
                    t.callExpression(
                      t.identifier(`set${capitalized}`),
                      [prop.value]
                    )
                  );
                }
                return null;
              }).filter(Boolean);

              if (updates.length === 1) {
                callPath.replaceWith(updates[0].expression);
              } else if (updates.length > 1) {
                callPath.replaceWithMultiple(updates);
              }
            }
          }
        }
      });

      // Update imports to include necessary hooks
      const program = path.findParent(p => p.isProgram());
      if (program) {
        let reactImport = program.node.body.find(
          node => t.isImportDeclaration(node) && node.source.value === 'react'
        );

        if (!reactImport) {
          // Create new React import with hooks
          const hooksToImport = Object.entries(hooksUsage)
            .filter(([_, used]) => used)
            .map(([hook]) => hook);

          reactImport = t.importDeclaration(
            [
              t.importDefaultSpecifier(t.identifier('React')),
              ...hooksToImport.map(hook =>
                t.importSpecifier(t.identifier(hook), t.identifier(hook))
              )
            ],
            t.stringLiteral('react')
          );
          program.node.body.unshift(reactImport);
        } else {
          // Add missing hooks to existing import
          const existingHooks = new Set(
            reactImport.specifiers
              .filter(spec => t.isImportSpecifier(spec))
              .map(spec => spec.imported.name)
          );

          Object.entries(hooksUsage).forEach(([hook, used]) => {
            if (used && !existingHooks.has(hook)) {
              reactImport.specifiers.push(
                t.importSpecifier(t.identifier(hook), t.identifier(hook))
              );
            }
          });
        }
      }
    }
  };

  return { visitor, hooksUsage };
}
