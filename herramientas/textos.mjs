// Encuentra los textos en español que hay escritos en el código. Lo usan el armado (idiomas.mjs) y el control de la traducción.
import { readdirSync, statSync } from 'node:fs'; import { join, relative } from 'node:path'; import { parseSync } from 'vite';
const NO = new Set(['ImportDeclaration', 'ExportAllDeclaration', 'ImportExpression', 'TaggedTemplateExpression']);
/** Cada texto con su lugar: los fijos tal cual, los que llevan datos con {0}, {1}… en cada hueco. */
export function textos(codigo, archivo = 'x.ts') {
  const { program, errors } = parseSync(archivo, codigo), r = []; if (errors?.length) throw new Error(archivo + ': ' + errors[0].message);
  const ver = (n) => {
    if (Array.isArray(n)) return n.forEach(ver); if (!n || typeof n.type !== 'string') return;
    if (NO.has(n.type) || (n.type.startsWith('TS') && !['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'].includes(n.type))) return;
    if (n.type === 'Literal') { if (typeof n.value === 'string') r.push({ texto: n.value, a: n.start, z: n.end }); return; }
    if (n.type === 'TemplateLiteral') { r.push({ texto: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), a: n.start, z: n.end, huecos: n.expressions.map((x) => [x.start, x.end]) }); return ver(n.expressions); }
    if (n.type === 'Property' && !n.computed) return ver(n.value);
    for (const k in n) if (k !== 'type' && k !== 'typeAnnotation' && k !== 'returnType' && k !== 'typeParameters' && k !== 'typeArguments' && typeof n[k] === 'object') ver(n[k]);
  };
  ver(program); return r;
}
export const fuentes = (dir) => readdirSync(dir).flatMap((x) => { const p = join(dir, x); return statSync(p).isDirectory() ? fuentes(p) : /(?<!\.test|\.d)\.ts$/.test(x) ? [p] : []; });
export const corto = (raiz, p) => relative(raiz, p).replaceAll('\\', '/');
/** ¿Parece algo que se lee, y no una clase, un color o un trazo? */
export const seLee = (t) => { const s = t.replace(/<[^>]*>/g, ' ').replace(/\{\d+\}/g, ' ').replace(/&\w+;/g, ' ').trim(); return /[a-záéíóúñ]{2}/i.test(s) && !/^(#|\.|\/|https?:|data:|M-?\d|rgba?\(|[a-z]+[A-Z]\w*$|[a-z][a-z0-9_-]*$)/.test(s); };
