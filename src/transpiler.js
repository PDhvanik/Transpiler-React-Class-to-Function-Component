import { logCompilationSteps } from './debug/compilerUtils.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory in ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read input file
const inputFile = process.argv.includes('--input')
   ? path.resolve(process.cwd(), process.argv[process.argv.indexOf('--input') + 1])
   : path.join(__dirname, 'input.js');

// Read output file (optional)
const outputFile = process.argv.includes('--output')
   ? path.resolve(process.cwd(), process.argv[process.argv.indexOf('--output') + 1])
   : path.join(__dirname, 'output.js');

console.log(`Input file: ${inputFile}`);
console.log(`Output file: ${outputFile}`);

try {
   if (!fs.existsSync(inputFile)) {
      throw new Error(`Input file not found: ${inputFile}`);
   }

   const code = fs.readFileSync(inputFile, 'utf8');
   console.log('\n=== STARTING COMPILATION ===');

   const output = logCompilationSteps(code);

   if (outputFile) {
      const outputDir = path.dirname(outputFile);
      if (!fs.existsSync(outputDir)) {
         fs.mkdirSync(outputDir, { recursive: true });
      }
      fs.writeFileSync(outputFile, output, 'utf8');
      console.log('\n=== COMPILATION COMPLETE ===');
      console.log(`Output written to: ${outputFile}`);
   }
} catch (error) {
   console.error('\n=== COMPILATION FAILED ===');
   console.error('Error:', error.message);
   if (error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack.split('\n').slice(0, 5).join('\n') + '\n...');
   }
   process.exit(1);
}
