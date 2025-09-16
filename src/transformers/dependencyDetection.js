import * as t from '@babel/types';

export function detectDependencies(node, path) {
  const dependencies = new Set();
  
  if (!node) return [];
  
  // Traverse the node to find all identifiers
  path.traverse({
    Identifier(identifierPath) {
      const { name } = identifierPath.node;
      const binding = identifierPath.scope.getBinding(name);
      
      // If it's a local variable or parameter, track it as a dependency
      if (binding && binding.scope.path !== path) {
        dependencies.add(name);
      }
      // If it's a property access like this.props or this.state
      else if (t.isMemberExpression(identifierPath.parent) && 
               identifierPath.parent.object === identifierPath.node &&
               t.isThisExpression(identifierPath.parent.object) &&
               (name === 'props' || name === 'state')) {
        dependencies.add(name);
      }
    }
  }, path.scope, path);
  
  return Array.from(dependencies).map(dep => t.identifier(dep));
}

export function getUsedPropsInNode(node, path) {
  const props = new Set();
  
  if (!node) return [];
  
  path.traverse({
    MemberExpression(memberPath) {
      const { object, property } = memberPath.node;
      if (t.isThisExpression(object) && 
          t.isIdentifier(property) && 
          property.name === 'props' &&
          t.isMemberExpression(memberPath.parent) &&
          memberPath.parent.object === memberPath.node) {
        const propName = memberPath.parent.property;
        if (t.isIdentifier(propName)) {
          props.add(propName.name);
        }
      }
    }
  }, path.scope, path);
  
  return Array.from(props);
}
