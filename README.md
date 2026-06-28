# SentinelWire Cybersecurity News Aggregator

SentinelWire is a GitHub-ready cybersecurity news intelligence dashboard. It is designed to collect trusted cyber news from official advisories, vulnerability databases, vendor research portals, security blogs, and investigative sources, then organize the results into a live-style dashboard with category classification and AI-style summaries.

## Features

- Trusted-source cyber news dashboard
- Category classification for CERT advisories, vulnerabilities, threat intelligence, ransomware, cloud security, breaches, malware, identity, and research
- Keyword search across titles, summaries, tags, source names, impact, and recommended action
- Source and severity filters
- Daily priority digest
- AI-style summaries and recommended response actions
- Bookmark and read-state persistence in the browser
- Live-mode rotation to simulate feed refresh behavior
- Built-in preview server
- Live RSS ingestion scaffold for daily updates
- Responsive layout for desktop and mobile
- Static deployment friendly for GitHub Pages

## Project Structure

~~~text
cybersec-news-aggregator/
  index.html
  package.json
  assets/
    app.js
    styles.css
    favicon.svg
  data/
    news.json
    sources.json
  server/
    preview.mjs
    ingest.mjs
    classifier.mjs
    summarizer.mjs
    validate-data.mjs
  docs/
    ARCHITECTURE.md
  README.md
~~~

## Run Locally

~~~bash
npm run preview
~~~

Then visit http://127.0.0.1:4173/.

The dashboard can also be served by any static web server. Directly opening index.html may block local JSON loading in some browsers, so a local server is recommended.

## Update News Data

~~~bash
npm run ingest
npm run validate
~~~

The ingestion worker uses RSS URLs from data/sources.json, normalizes items into data/news.json, classifies each story, estimates severity, and generates a concise action-oriented summary. Network access is required when running ingestion.

## Trusted Sources Included

- CISA Cybersecurity Advisories
- NVD
- Microsoft MSRC
- Google Threat Analysis Group
- Mandiant Threat Intelligence
- Palo Alto Unit 42
- Cisco Talos
- Cloudflare Radar
- KrebsOnSecurity
- BleepingComputer

## GitHub Pages Deployment

For a static deployment, commit the project and publish the repository root with GitHub Pages. To keep it updated daily, run npm run ingest in a scheduled GitHub Action and commit the regenerated data/news.json file.

## Disclaimer

The included sample news items are prototype data for product design and development. Run ingestion and review source coverage before using the dashboard for operational security decisions.
