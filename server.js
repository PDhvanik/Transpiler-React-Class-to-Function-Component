import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateVisualization } from './src/visualizer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Generating visualization...');
//Await to generate visualization
await generateVisualization();
console.log('Visualization generated successfully!');

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/compilation-visualization.html') {
    const filePath = path.join(__dirname, 'compilation-visualization.html');
    
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('File not found');
        return;
      }
      
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('Open the URL to view the interactive AST visualization');
});
