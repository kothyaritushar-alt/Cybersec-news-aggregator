import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyArticle, estimateSeverity } from './classifier.mjs';
import { recommendedAction, summarizeArticle } from './summarizer.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sources = JSON.parse(await fs.readFile(path.join(root, 'data/sources.json'), 'utf8'));
const existing = JSON.parse(await fs.readFile(path.join(root, 'data/news.json'), 'utf8'));
const collected = [];

for (const source of sources) {
  if (!source.rssUrl) continue;

  try {
    const response = await fetch(source.rssUrl, { headers: { 'user-agent': 'SentinelWire/1.0 (+local development)' } });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const xml = await response.text();
    const parsed = parseFeed(xml, source).slice(0, 8);
    collected.push(...parsed);
    console.log('Fetched ' + parsed.length + ' items from ' + source.name);
  } catch (error) {
    console.warn('Skipped ' + source.name + ': ' + error.message);
  }
}

const merged = dedupe([...collected, ...existing])
  .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
  .slice(0, 120);

await fs.writeFile(path.join(root, 'data/news.json'), JSON.stringify(merged, null, 2), 'utf8');
console.log('Wrote ' + merged.length + ' total normalized articles.');

function parseFeed(xml, source) {
  const itemBlocks = matchBlocks(xml, 'item');
  const entryBlocks = matchBlocks(xml, 'entry');
  const blocks = itemBlocks.length ? itemBlocks : entryBlocks;

  return blocks.map((block) => normalizeItem(block, source)).filter(Boolean);
}

function normalizeItem(block, source) {
  const title = decodeXml(readTag(block, 'title'));
  const link = decodeXml(readTag(block, 'link')) || readAtomLink(block);
  const summary = decodeXml(readTag(block, 'description') || readTag(block, 'summary') || readTag(block, 'content'));
  const publishedAt = readTag(block, 'pubDate') || readTag(block, 'updated') || readTag(block, 'published') || new Date().toISOString();

  if (!title || !link) return null;

  const base = {
    id: stableId(source.id + '-' + title + '-' + link),
    title,
    source: source.name,
    sourceId: source.id,
    publishedAt: new Date(publishedAt).toISOString(),
    confidence: source.trustTier === 'Official' ? 96 : source.trustTier === 'Research' ? 90 : 82,
    tags: buildTags(title + ' ' + summary),
    summary,
    url: link,
    impact: 'Requires review by the security team.'
  };

  base.category = classifyArticle(base);
  base.severity = estimateSeverity(base);
  base.aiSummary = summarizeArticle(base);
  base.action = recommendedAction(base);
  return base;
}

function matchBlocks(xml, tag) {
  const pattern = new RegExp('<' + tag + '[^>]*>([\s\S]*?)</' + tag + '>', 'gi');
  return Array.from(xml.matchAll(pattern)).map((match) => match[1]);
}

function readTag(block, tag) {
  const pattern = new RegExp('<' + tag + '[^>]*>([\s\S]*?)</' + tag + '>', 'i');
  const match = block.match(pattern);
  return match ? match[1].trim() : '';
}

function readAtomLink(block) {
  const match = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
  return match ? match[1] : '';
}

function decodeXml(value) {
  return String(value || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function buildTags(text) {
  const dictionary = ['CVE', 'ransomware', 'cloud', 'identity', 'malware', 'DDoS', 'breach', 'VPN', 'Kubernetes', 'OAuth', 'APT', 'patch'];
  const lower = text.toLowerCase();
  return dictionary.filter((tag) => lower.includes(tag.toLowerCase())).slice(0, 5);
}

function stableId(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) - hash) + value.charCodeAt(index);
    hash |= 0;
  }
  return 'story-' + Math.abs(hash);
}

function dedupe(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = (item.url || item.title).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
