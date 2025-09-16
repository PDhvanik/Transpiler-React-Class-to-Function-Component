#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { transformCode, transformFile } from './index.js';
import { parse } from './parser.js';
import { traverseAst } from './traverse.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function printHelp() {
  console.log(`React Class -> Function Transpiler (rc2f)

Usage:
  rc2f --in <input.js> [--out <output.js>] [--print]
  rc2f --ast <input.js> [--stats]

Options:
  --in <file>       Input JS/JSX file path
  --out <file>      Output JS/JSX file path (default: output.js next to input)
  --print           Print transformed code to stdout
  --ast <file>      Parse and print AST JSON for given input
  --stats           With --ast, print simple AST statistics (node counts by type)
  -h, --help        Show this help
`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '--in': args.in = argv[++i]; break;
      case '--out': args.out = argv[++i]; break;
      case '--print': args.print = true; break;
      case '--ast': args.ast = argv[++i]; break;
      case '--stats': args.stats = true; break;
      case '-h':
      case '--help': args.help = true; break;
      default: args._.push(a);
    }
  }
  return args;
}

function astStats(ast) {
  const counts = {};
  traverseAst(ast, {
    enter(path) {
      const type = path.node.type;
      counts[type] = (counts[type] || 0) + 1;
    }
  });
  return counts;
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help || (!args.in && !args.ast)) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  if (args.ast) {
    const code = fs.readFileSync(path.resolve(args.ast), 'utf-8');
    const ast = parse(code);
    if (args.stats) {
      const counts = astStats(ast);
      console.log(JSON.stringify({ stats: counts }, null, 2));
    } else {
      console.log(JSON.stringify(ast, null, 2));
    }
    return;
  }

  const inPath = path.resolve(args.in);
  const outPath = path.resolve(args.out || path.join(path.dirname(inPath), 'output.js'));

  const out = transformFile(inPath, outPath);
  if (args.print) {
    console.log(out);
  } else {
    console.log(`Transformed ${inPath} -> ${outPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
