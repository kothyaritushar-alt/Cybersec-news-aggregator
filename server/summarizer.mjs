export function summarizeArticle(article) {
  const plain = stripHtml(article.summary || article.title || '').replace(/\s+/g, ' ').trim();
  const shortened = plain.length > 220 ? plain.slice(0, 217).trim() + '...' : plain;
  return shortened || 'New cybersecurity item collected from a trusted source. Review the original article for operational details.';
}

export function recommendedAction(article) {
  const text = [article.title, article.summary, article.category].join(' ').toLowerCase();
  if (text.includes('cve') || text.includes('patch') || text.includes('vulnerability')) return 'Check exposure, patch affected assets, and monitor for exploitation indicators.';
  if (text.includes('ransomware')) return 'Validate backups, review remote access, and hunt for early lateral movement signals.';
  if (text.includes('cloud') || text.includes('token') || text.includes('oauth')) return 'Audit cloud identities, review permissions, and investigate unusual access patterns.';
  if (text.includes('breach') || text.includes('stolen')) return 'Assess third-party impact, rotate exposed credentials, and prepare notification workflows.';
  return 'Review indicators, update detections, and brief the relevant security owner.';
}

function stripHtml(value) {
  return String(value).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
