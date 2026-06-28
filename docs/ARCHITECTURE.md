# Architecture Notes

## Current Static Prototype

The dashboard currently loads two local JSON files:

- data/sources.json: trusted source registry
- data/news.json: normalized article feed

The frontend performs filtering, classification views, bookmark state, read state, digest ordering, and detail rendering in the browser.

## Production Architecture

~~~mermaid
flowchart LR
  A[Trusted RSS and API sources] --> B[Ingestion worker]
  B --> C[Deduplication and source scoring]
  C --> D[Category classifier]
  D --> E[AI summary generator]
  E --> F[(News database)]
  F --> G[Dashboard API]
  G --> H[SentinelWire web app]
~~~

## Suggested Data Schema

~~~json
{
  "id": "unique-story-id",
  "title": "Article title",
  "source": "Source name",
  "sourceId": "source-registry-id",
  "category": "Vulnerabilities",
  "severity": "High",
  "publishedAt": "2026-06-28T08:15:00+05:30",
  "confidence": 94,
  "tags": ["CVE", "cloud"],
  "summary": "Neutral source summary",
  "aiSummary": "Action-oriented AI summary",
  "url": "https://source.example/article",
  "impact": "Likely impact",
  "action": "Recommended response"
}
~~~

## AI Summary Prompt Pattern

Use a strict output format so dashboard cards stay consistent:

~~~text
Summarize this cybersecurity article for a security operations dashboard.
Return: impact, who is affected, why it matters, and one recommended action.
Keep it under 70 words. Avoid speculation. Preserve source attribution.
~~~

## Source Trust Model

- Official: government CERTs, NVD, vendor security response centers
- Research: recognized threat intelligence teams and security labs
- Editorial: reputable security journalism and incident reporting

A production version should store source reputation, freshness, duplicate count, and confidence separately from model-generated classification confidence.
