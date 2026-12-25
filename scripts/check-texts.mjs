/**
 * SPEC-016 I4: nenhum texto visível escrito direto no código do frontend. Lê a árvore de
 * sintaxe: conteúdo de JSX, atributos lidos pelo usuário e frases acentuadas em strings.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = 'packages/frontend/src';
const ATTRIBUTES = new Set(['aria-label', 'aria-description', 'title', 'placeholder', 'alt']);
/** O nome do jogo e as marcas são iguais em toda língua. */
const hasWords = (text) => /\p{L}/u.test(text.replace(/Ultimate Tic-Tac-Toe|\b[XO]\b/g, ''));
/** Nome próprio das línguas e mensagens de erro para quem desenvolve. */
const isDevText = (node, file) =>
  file.endsWith('languages.ts') || ts.findAncestor(node, (n) => ts.isThrowStatement(n) || (ts.isNewExpression(n) && /Error$/.test(n.expression.getText())) || (ts.isCallExpression(n) && /^console\./.test(n.expression.getText()))) !== undefined;

export function visibleTexts(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found = [];
  const report = (node, text) => found.push({ line: tree.getLineAndCharacterOfPosition(node.getStart()).line + 1, text: text.trim() });
  const visit = (node) => {
    if (ts.isJsxText(node) && hasWords(node.text)) report(node, node.text);
    else if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const attribute = ts.findAncestor(node, ts.isJsxAttribute);
      const direct = attribute !== undefined && (attribute.initializer === node || attribute.initializer?.expression === node);
      const readAloud = direct && ATTRIBUTES.has(attribute.name.getText());
      const child = ts.isJsxExpression(node.parent) && !ts.isJsxAttribute(node.parent.parent);
      const accented = /[À-ÖØ-öø-ÿ]/.test(node.text);
      if (hasWords(node.text) && (readAloud || child || accented) && !isDevText(node, file)) report(node, node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

function* sources(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    // A bancada de cenas é ferramenta de desenvolvimento: não vai para o jogo publicado.
    if (entry.isDirectory()) yield* path === join(ROOT, 'dev') ? [] : sources(path);
    else if (/\.tsx?$/.test(entry.name)) yield path;
  }
}

if (process.argv[1]?.endsWith('check-texts.mjs')) {
  const problems = [...sources(ROOT)].flatMap((file) =>
    visibleTexts(file, readFileSync(file, 'utf8')).map(({ line, text }) => `${relative('.', file)}:${line} "${text}"`),
  );
  if (problems.length > 0) {
    console.error(`Texto fora de src/locales (SPEC-016 I4):\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log('Textos OK: nada visível fora de src/locales.');
}
