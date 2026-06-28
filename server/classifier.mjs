export function classifyArticle(article) {
  const text = [article.title, article.summary, article.source].join(' ').toLowerCase();
  const rules = [
    ['CERT Advisories', ['cisa', 'cert', 'kev', 'advisory', 'emergency directive']],
    ['Ransomware', ['ransomware', 'encryptor', 'extortion', 'locker']],
    ['Cloud Security', ['cloud', 'kubernetes', 'container', 'aws', 'azure', 'gcp', 'saas']],
    ['Data Breaches', ['breach', 'leak', 'stolen data', 'customer data', 'payment']],
    ['Identity Security', ['identity', 'oauth', 'token', 'mfa', 'sso', 'active directory']],
    ['Malware', ['malware', 'infostealer', 'trojan', 'botnet', 'backdoor']],
    ['Network Security', ['ddos', 'vpn', 'firewall', 'router', 'api endpoint']],
    ['Threat Intelligence', ['apt', 'campaign', 'threat actor', 'espionage', 'intrusion']],
    ['Vulnerabilities', ['cve', 'cvss', 'vulnerability', 'patch', 'zero-day', 'exploit']]
  ];

  for (const [category, keywords] of rules) {
    if (keywords.some((keyword) => text.includes(keyword))) return category;
  }

  return 'Research';
}

export function estimateSeverity(article) {
  const text = [article.title, article.summary].join(' ').toLowerCase();
  if (['critical', 'actively exploited', 'zero-day', 'kev', 'ransomware'].some((term) => text.includes(term))) return 'Critical';
  if (['high', 'exploit', 'breach', 'stolen', 'credential', 'remote code execution'].some((term) => text.includes(term))) return 'High';
  if (['medium', 'phishing', 'malware', 'ddos', 'misconfiguration'].some((term) => text.includes(term))) return 'Medium';
  return 'Low';
}
