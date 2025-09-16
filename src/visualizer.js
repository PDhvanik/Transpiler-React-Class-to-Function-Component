import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Generate HTML visualization for compilation steps
export function generateVisualization() {
  const compilationStepsDir = path.join(process.cwd(), 'compilation-steps');
  const outputPath = path.join(process.cwd(), 'compilation-visualization.html');
  
  // Read all compilation step files
  const originalCode = readFileIfExists(path.join(compilationStepsDir, '00_original_code.js'));
  const parseTree = readJsonIfExists(path.join(compilationStepsDir, '01_parse_tree.json'));
  const symbolTable = readJsonIfExists(path.join(compilationStepsDir, '02_symbol_table.json'));
  const transformedAst = readJsonIfExists(path.join(compilationStepsDir, '03_transformed_ast.json'));
  const threeAddressCode = readFileIfExists(path.join(compilationStepsDir, '04_three_address_code.js'));
  const finalOutput = readFileIfExists(path.join(compilationStepsDir, '05_final_output.js'));

  const html = generateHTML({
    originalCode,
    parseTree,
    symbolTable,
    transformedAst,
    threeAddressCode,
    finalOutput
  });

  fs.writeFileSync(outputPath, html, 'utf8');
  return outputPath;
}

function readFileIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return 'File not found';
  }
}

function readJsonIfExists(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    return { error: 'File not found or invalid JSON' };
  }
}

function generateHTML({ originalCode, parseTree, symbolTable, transformedAst, threeAddressCode, finalOutput }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>React Class-to-Function Transpiler - Compilation Visualization</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
            background: #f8fafc;
            min-height: 100vh;
            padding: 20px;
            color: #1e293b;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
            overflow: hidden;
        }
        
        .header {
            background: #1e293b;
            color: white;
            padding: 40px 30px;
            text-align: center;
            border-bottom: 1px solid #e2e8f0;
        }
        
        .header h1 {
            font-size: 2.25rem;
            font-weight: 700;
            margin-bottom: 8px;
            letter-spacing: -0.025em;
        }
        
        .header p {
            font-size: 1.125rem;
            opacity: 0.8;
            font-weight: 400;
        }
        
        .tabs {
            display: flex;
            background: #f1f5f9;
            border-bottom: 1px solid #e2e8f0;
            overflow-x: auto;
        }
        
        .tab {
            background: none;
            border: none;
            padding: 16px 24px;
            cursor: pointer;
            font-size: 0.875rem;
            font-weight: 500;
            color: #64748b;
            border-bottom: 2px solid transparent;
            transition: all 0.2s ease;
            white-space: nowrap;
        }
        
        .tab:hover {
            background: #e2e8f0;
            color: #475569;
        }
        
        .tab.active {
            color: #0f172a;
            border-bottom-color: #3b82f6;
            background: white;
        }
        
        .tab-content {
            display: none;
            padding: 30px;
            min-height: 600px;
        }
        
        .tab-content.active {
            display: block;
        }
        
        .code-block {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            margin: 15px 0;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 14px;
            line-height: 1.5;
            overflow-x: auto;
            white-space: pre-wrap;
        }
        
        .json-viewer {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            margin: 15px 0;
            max-height: 600px;
            overflow: auto;
        }
        
        .symbol-table {
            padding: 20px;
        }
        
        .symbol-summary {
            background: #e3f2fd;
            border: 1px solid #2196f3;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 20px;
        }
        
        .symbol-summary h3 {
            margin-bottom: 10px;
            color: #1976d2;
        }
        
        .summary-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 10px;
            margin-bottom: 10px;
        }
        
        .stat-item {
            background: white;
            padding: 8px 12px;
            border-radius: 4px;
            text-align: center;
            border: 1px solid #e3f2fd;
        }
        
        .stat-value {
            font-size: 1.2em;
            font-weight: bold;
            color: #1976d2;
        }
        
        .stat-label {
            font-size: 0.9em;
            color: #666;
        }
        
        .symbols-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .symbols-table th {
            background: #f8f9fa;
            padding: 12px 8px;
            text-align: left;
            font-weight: 600;
            color: #495057;
            border-bottom: 2px solid #dee2e6;
            font-size: 0.9em;
        }
        
        .symbols-table td {
            padding: 10px 8px;
            border-bottom: 1px solid #e9ecef;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 0.85em;
        }
        
        .symbols-table tr:hover {
            background: #f8f9fa;
        }
        
        .symbol-type {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 0.75em;
            font-weight: bold;
            text-transform: uppercase;
        }
        
        .symbol-type.variable { background: #e8f5e8; color: #2e7d32; }
        .symbol-type.function { background: #fff3e0; color: #f57c00; }
        .symbol-type.class { background: #f3e5f5; color: #7b1fa2; }
        .symbol-type.method { background: #e1f5fe; color: #0277bd; }
        .symbol-type.property { background: #fce4ec; color: #c2185b; }
        .symbol-type.parameter { background: #f1f8e9; color: #558b2f; }
        .symbol-type.import { background: #e8eaf6; color: #3f51b5; }
        .symbol-type.export { background: #fff8e1; color: #ff8f00; }
        
        .memory-address {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            color: #6f42c1;
            font-weight: bold;
        }
        
        .scope-info {
            color: #6c757d;
            font-style: italic;
        }
        
        .value-info {
            color: #28a745;
            max-width: 150px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        
        .additional-info {
            font-size: 0.8em;
            color: #6c757d;
        }
        
        .symbol-category {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 15px;
        }
        
        .symbol-category h3 {
            margin-bottom: 10px;
            color: #495057;
        }
        
        .symbol-list {
            list-style: none;
            padding: 0;
        }
        
        .symbol-list li {
            background: white;
            margin: 5px 0;
            padding: 8px 12px;
            border-radius: 4px;
            border-left: 3px solid #007bff;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        }
        
        .ast-node {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 6px;
            padding: 10px;
            margin: 5px 0;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 12px;
        }
        
        .ast-node-type {
            font-weight: bold;
            color: #007bff;
        }
        
        .ast-node-children {
            margin-left: 20px;
            border-left: 2px solid #dee2e6;
            padding-left: 10px;
        }
        
        .comparison {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin: 20px 0;
        }
        
        .comparison-section {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
        }
        
        .comparison-section h3 {
            color: #495057;
            margin-bottom: 15px;
            text-align: center;
        }
        
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        
        .stat-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
        }
        
        .stat-number {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        
        .stat-label {
            font-size: 0.9em;
            opacity: 0.9;
        }
        
        .highlight {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 4px;
            padding: 10px;
            margin: 10px 0;
        }
        
        .tree-container {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            margin: 15px 0;
            max-height: 600px;
            overflow: auto;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 14px;
        }
        
        .tree-node {
            margin: 2px 0;
            padding: 4px 8px;
            border-radius: 4px;
            position: relative;
        }
        
        .tree-node-header {
            cursor: pointer;
            padding: 6px 8px;
            border-radius: 4px;
            transition: background-color 0.2s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .tree-node-header:hover {
            background-color: #e9ecef;
        }
        
        .tree-node-type {
            font-weight: bold;
            color: #007bff;
            background: #e3f2fd;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 12px;
        }
        
        .tree-node-value {
            color: #28a745;
            font-style: italic;
        }
        
        .tree-node-key {
            color: #6f42c1;
            font-weight: 500;
        }
        
        .tree-node-children {
            margin-left: 20px;
            border-left: 2px solid #dee2e6;
            padding-left: 10px;
            display: none;
        }
        
        .tree-node-children.expanded {
            display: block;
        }
        
        .tree-toggle {
            width: 16px;
            height: 16px;
            border: none;
            background: #007bff;
            color: white;
            border-radius: 50%;
            font-size: 10px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.2s ease;
        }
        
        .tree-toggle.expanded {
            transform: rotate(90deg);
        }
        
        .tree-toggle:hover {
            background: #0056b3;
        }
        
        .view-toggle {
            background: #3b82f6;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.875rem;
            font-weight: 500;
            transition: all 0.2s ease;
        }
        
        .view-toggle:hover {
            background: #2563eb;
            transform: translateY(-1px);
        }
        
        @media (max-width: 768px) {
            .comparison {
                grid-template-columns: 1fr;
            }
            
            .tabs {
                flex-direction: column;
            }
            
            .tab {
                text-align: left;
            }
            
            .tree-node-children {
                margin-left: 10px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>React Class-to-Function Transpiler</h1>
            <p>Compilation Steps Visualization Dashboard</p>
        </div>
        
        <div class="tabs">
            <button class="tab active" onclick="showTab('overview')">Overview</button>
            <button class="tab" onclick="showTab('original')">Original Code</button>
            <button class="tab" onclick="showTab('parse-tree')">Parse Tree</button>
            <button class="tab" onclick="showTab('symbol-table')">Symbol Table</button>
            <button class="tab" onclick="showTab('transformed')">Transformed AST</button>
            <button class="tab" onclick="showTab('three-address')">Three Address Code</button>
            <button class="tab" onclick="showTab('final')">Final Output</button>
            <button class="tab" onclick="showTab('comparison')">Comparison</button>
        </div>
        
        <div id="overview" class="tab-content active">
            <div class="highlight">
                <h3>Transformation Summary</h3>
                <p>This dashboard shows the complete compilation process of converting a React class component to a functional component with hooks.</p>
                <ul style="margin-top: 10px; padding-left: 20px;">
                    <li>Class component parsed into Abstract Syntax Tree (AST)</li>
                    <li>Symbol table extracted with all identifiers</li>
                    <li>AST transformed to functional component structure</li>
                    <li>Three-address code generated for intermediate representation</li>
                    <li>Final functional component with React hooks generated</li>
                </ul>
            </div>
        </div>
        
        <div id="original" class="tab-content">
            <h2>Original Class Component</h2>
            <div class="code-block">${escapeHtml(originalCode)}</div>
        </div>
        
        <div id="parse-tree" class="tab-content">
            <h2>Parse Tree (AST)</h2>
            <p>The Abstract Syntax Tree representation of the original code:</p>
            <div style="margin: 20px 0;">
                <button onclick="toggleView('parse')" class="view-toggle">Switch to JSON View</button>
            </div>
            <div id="parse-tree-view" class="tree-container">
                ${generateASTTree(parseTree, 'parse-tree')}
            </div>
            <div id="parse-json-view" class="json-viewer" style="display: none;">
                <pre>${JSON.stringify(parseTree, null, 2)}</pre>
            </div>
        </div>
        
        <div id="symbol-table" class="tab-content">
            <h2>Symbol Table</h2>
            <p>Comprehensive symbol information with memory addresses, scopes, and values:</p>
            
            <div class="symbol-table">
                ${symbolTable.summary ? `
                <div class="symbol-summary">
                    <h3>Summary</h3>
                    <div class="summary-stats">
                        <div class="stat-item">
                            <div class="stat-value">${symbolTable.summary.totalSymbols}</div>
                            <div class="stat-label">Total Symbols</div>
                        </div>
                        ${Object.entries(symbolTable.summary.byType || {}).map(([type, count]) => `
                        <div class="stat-item">
                            <div class="stat-value">${count}</div>
                            <div class="stat-label">${type.charAt(0).toUpperCase() + type.slice(1)}s</div>
                        </div>
                        `).join('')}
                    </div>
                    <div class="memory-range">
                        <strong>Memory Range:</strong> ${symbolTable.summary.memoryRange?.start || '0x1000'} - ${symbolTable.summary.memoryRange?.end || '0x1000'}
                    </div>
                </div>
                ` : ''}

                ${symbolTable.symbols && symbolTable.symbols.length > 0 ? `
                <table class="symbols-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Type</th>
                            <th>Memory Address</th>
                            <th>Scope</th>
                            <th>Value</th>
                            <th>Location</th>
                            <th>Additional Info</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${symbolTable.symbols.map(symbol => `
                        <tr>
                            <td>${symbol.id}</td>
                            <td><strong>${symbol.name}</strong></td>
                            <td><span class="symbol-type ${symbol.type}">${symbol.type}</span></td>
                            <td><span class="memory-address">${symbol.memoryAddress}</span></td>
                            <td><span class="scope-info">${symbol.scope}</span></td>
                            <td><span class="value-info" title="${escapeHtml(String(symbol.value))}">${symbol.value || 'undefined'}</span></td>
                            <td>${symbol.line ? `${symbol.line}:${symbol.column}` : 'N/A'}</td>
                            <td class="additional-info">
                                ${Object.entries(symbol.additionalInfo || {}).map(([key, value]) => 
                                    `<div><strong>${key}:</strong> ${value}</div>`
                                ).join('')}
                            </td>
                        </tr>
                        `).join('')}
                    </tbody>
                </table>
                ` : ''}
            </div>
        </div>
        
        <div id="transformed" class="tab-content">
            <h2>Transformed AST</h2>
            <p>The modified AST after applying the class-to-function transformation:</p>
            <div style="margin: 20px 0;">
                <button onclick="toggleView('transformed')" class="view-toggle">Switch to JSON View</button>
            </div>
            <div id="transformed-tree-view" class="tree-container">
                ${generateASTTree(transformedAst, 'transformed-tree')}
            </div>
            <div id="transformed-json-view" class="json-viewer" style="display: none;">
                <pre>${JSON.stringify(transformedAst, null, 2)}</pre>
            </div>
        </div>
        
        <div id="three-address" class="tab-content">
            <h2>Three Address Code</h2>
            <p>Intermediate representation showing the computational steps:</p>
            <div class="code-block">${escapeHtml(threeAddressCode)}</div>
        </div>
        
        <div id="final" class="tab-content">
            <h2>Final Functional Component</h2>
            <div class="code-block">${escapeHtml(finalOutput)}</div>
        </div>
        
        <div id="comparison" class="tab-content">
            <h2>Before vs After Comparison</h2>
            <div class="comparison">
                <div class="comparison-section">
                    <h3>Original (Class Component)</h3>
                    <div class="code-block" style="max-height: 500px; overflow-y: auto;">${escapeHtml(originalCode)}</div>
                </div>
                <div class="comparison-section">
                    <h3>Transformed (Functional Component)</h3>
                    <div class="code-block" style="max-height: 500px; overflow-y: auto;">${escapeHtml(finalOutput)}</div>
                </div>
            </div>
            
            <div class="highlight">
                <h3>Key Transformations Applied:</h3>
                <ul style="margin-top: 10px; padding-left: 20px;">
                    <li><code>class MyComponent extends Component</code> → <code>const MyComponent = (props) =></code></li>
                    <li><code>this.state = { ... }</code> → <code>const [state, setState] = useState(...)</code></li>
                    <li><code>componentDidMount()</code> → <code>useEffect(() => { ... }, [])</code></li>
                    <li><code>componentDidUpdate()</code> → <code>useEffect(() => { ... }, [dependencies])</code></li>
                    <li><code>this.props</code> → <code>props</code> parameter</li>
                    <li>Event handlers converted to arrow functions</li>
                    <li><code>render()</code> method body extracted as component return</li>
                </ul>
            </div>
        </div>
    </div>
    
    <script>
        function showTab(tabName) {
            // Hide all tab contents
            const tabContents = document.querySelectorAll('.tab-content');
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Remove active class from all tabs
            const tabs = document.querySelectorAll('.tab');
            tabs.forEach(tab => tab.classList.remove('active'));
            
            // Show selected tab content
            document.getElementById(tabName).classList.add('active');
            
            // Add active class to clicked tab
            event.target.classList.add('active');
        }
        
        function toggleTreeNode(nodeId) {
            const children = document.getElementById(nodeId + '-children');
            const toggle = document.getElementById(nodeId + '-toggle');
            
            if (children && toggle) {
                if (children.classList.contains('expanded')) {
                    children.classList.remove('expanded');
                    toggle.classList.remove('expanded');
                    toggle.textContent = '▶';
                } else {
                    children.classList.add('expanded');
                    toggle.classList.add('expanded');
                    toggle.textContent = '▼';
                }
            }
        }
        
        function toggleView(type) {
            const treeView = document.getElementById(type + '-tree-view');
            const jsonView = document.getElementById(type + '-json-view');
            const button = event.target;
            
            if (treeView && jsonView) {
                if (treeView.style.display === 'none') {
                    treeView.style.display = 'block';
                    jsonView.style.display = 'none';
                    button.textContent = 'Switch to JSON View';
                } else {
                    treeView.style.display = 'none';
                    jsonView.style.display = 'block';
                    button.textContent = 'Switch to Tree View';
                }
            }
        }
        
        // Add syntax highlighting for better readability
        document.addEventListener('DOMContentLoaded', function() {
            console.log('React Class-to-Function Transpiler Visualization Loaded');
            
            // Auto-expand first level of tree nodes
            const firstLevelToggles = document.querySelectorAll('[id$="-toggle"]');
            firstLevelToggles.forEach((toggle, index) => {
                if (index < 3) { // Expand first 3 nodes by default
                    toggle.click();
                }
            });
        });
    </script>
</body>
</html>`;
}

function generateASTTree(node, prefix = '', depth = 0) {
  if (!node || typeof node !== 'object') {
    return `<span class="tree-node-value">${escapeHtml(String(node))}</span>`;
  }

  if (depth > 10) { // Prevent infinite recursion
    return '<span class="tree-node-value">... (max depth reached)</span>';
  }

  let html = '';
  let nodeId = 0;

  const generateNode = (obj, key = '', currentDepth = 0) => {
    const uniqueId = `${prefix}-node-${nodeId++}`;
    
    if (obj === null || obj === undefined) {
      return `<div class="tree-node">
        <span class="tree-node-key">${key}:</span> 
        <span class="tree-node-value">null</span>
      </div>`;
    }

    if (typeof obj !== 'object') {
      return `<div class="tree-node">
        <span class="tree-node-key">${key}:</span> 
        <span class="tree-node-value">${escapeHtml(String(obj))}</span>
      </div>`;
    }

    if (Array.isArray(obj)) {
      if (obj.length === 0) {
        return `<div class="tree-node">
          <span class="tree-node-key">${key}:</span> 
          <span class="tree-node-value">[]</span>
        </div>`;
      }

      const children = obj.map((item, index) => 
        generateNode(item, `[${index}]`, currentDepth + 1)
      ).join('');

      return `<div class="tree-node">
        <div class="tree-node-header" onclick="toggleTreeNode('${uniqueId}')">
          <button class="tree-toggle" id="${uniqueId}-toggle">▶</button>
          <span class="tree-node-key">${key}:</span>
          <span class="tree-node-type">Array[${obj.length}]</span>
        </div>
        <div class="tree-node-children" id="${uniqueId}-children">
          ${children}
        </div>
      </div>`;
    }

    // Handle objects
    const keys = Object.keys(obj);
    if (keys.length === 0) {
      return `<div class="tree-node">
        <span class="tree-node-key">${key}:</span> 
        <span class="tree-node-value">{}</span>
      </div>`;
    }

    // Special handling for AST nodes
    const nodeType = obj.type || 'Object';
    const isASTNode = obj.type && typeof obj.type === 'string';
    
    // Show important properties inline for AST nodes
    let inlineProps = '';
    if (isASTNode) {
      const importantProps = ['name', 'value', 'operator', 'kind', 'computed'];
      const inlineValues = importantProps
        .filter(prop => obj[prop] !== undefined && typeof obj[prop] !== 'object')
        .map(prop => `${prop}: ${obj[prop]}`)
        .join(', ');
      
      if (inlineValues) {
        inlineProps = ` <span class="tree-node-value">(${inlineValues})</span>`;
      }
    }

    const children = keys
      .filter(k => currentDepth < 8) // Limit depth
      .map(k => generateNode(obj[k], k, currentDepth + 1))
      .join('');

    return `<div class="tree-node">
      <div class="tree-node-header" onclick="toggleTreeNode('${uniqueId}')">
        <button class="tree-toggle" id="${uniqueId}-toggle">▶</button>
        <span class="tree-node-key">${key}:</span>
        <span class="tree-node-type">${nodeType}</span>
        ${inlineProps}
      </div>
      <div class="tree-node-children" id="${uniqueId}-children">
        ${children}
      </div>
    </div>`;
  };

  return generateNode(node, 'root');
}

function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// CLI support
if (process.argv[1] === import.meta.url) {
  generateVisualization();
}
