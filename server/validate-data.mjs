import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const articles = JSON.parse(await fs.readFile(path.join(root, 'data/news.json'), 'utf8'));
const sources = JSON.parse(await fs.readFile(path.join(root, 'data/sources.json'), 'utf8'));
const requiredArticleFields = ['id', 'title', 'source', 'sourceId', 'category', 'severity', 'publishedAt', 'summary', 'aiSummary', 'url', 'impact', 'action'];

const sourceIds = new Set(sources.map((source) => source.id));
const errors = [];

for (const article of articles) {
  for (const field of requiredArticleFields) {
    if (!article[field]) errors.push(article.id + ' missing ' + field);
  }
  if (!sourceIds.has(article.sourceId)) errors.push(article.id + ' references unknown source ' + article.sourceId);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Validated ' + articles.length + ' articles and ' + sources.length + ' sources.');
}
