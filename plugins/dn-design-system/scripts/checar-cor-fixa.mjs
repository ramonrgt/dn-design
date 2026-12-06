#!/usr/bin/env node
// Hook PostToolUse (Write/Edit): numa peça (.css dentro de "pecas" ou de "pecas/CAMADA"), cor fixa quebra a troca de cor.
// Avisa o Claude (saída 2) para trocar a cor por um token var(--...). Fora das peças, não faz nada.
import { readFileSync, existsSync } from 'node:fs';

let entrada = '';
process.stdin.on('data', (d) => (entrada += d));
process.stdin.on('end', () => {
  let caminho = '';
  try { caminho = JSON.parse(entrada)?.tool_input?.file_path || ''; } catch { process.exit(0); }
  if (!/[\\/]pecas[\\/](?:[^\\/]+[\\/])?[^\\/]+\.css$/i.test(caminho) || !existsSync(caminho)) process.exit(0);
  // Tira os comentários do arquivo inteiro (inclusive os de várias linhas), mantendo as quebras para o número da linha.
  const css = readFileSync(caminho, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const achados = [];
  css.split(/\r?\n/).forEach((l, i) => {
    const valores = l.replace(/^[^{]*\{/, '{'); // só o que vem depois do seletor, para não confundir #id com cor
    if (/:\s*[^;]*(#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch)\(|\b(white|black|red|blue|green|gray|grey)\b)/i.test(valores)) achados.push(`linha ${i + 1}: ${l.trim().slice(0, 90)}`);
  });
  if (!achados.length) process.exit(0);
  process.stderr.write(`Peça com cor fixa em ${caminho}. Peça só lê tokens (var(--primaria), var(--texto) ...), para a troca de cor do design system funcionar:\n${achados.join('\n')}\n`);
  process.exit(2);
});
