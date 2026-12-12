# Private Hire Limousine website

This repository contains the static website for https://www.privatehirelimousine.com/.

## Website deployment
The site is deployed through Cloudflare Workers with static assets. The Worker reads the Google Maps API key from the Cloudflare Worker environment variable `GOOGLE_MAPS_API_KEY` and injects it into the homepage at request time. Do not commit API keys or other secrets to this repository.

## Content updates
- Edit the relevant page's `index.html` for page content.
- Add new travel guides as folders containing an `index.html` file.
- Add each guide to `articles.json` and `sitemap.xml`.
- Use real, approved vehicle photographs and confirmed prices/capacities only.
- Keep the privacy policy accurate when adding or changing third-party tools, cookies, storage or analytics.

## Important
- Quote form submissions open WhatsApp with a prepared message. The visitor must press Send in WhatsApp; the website does not currently send quote forms through Web3Forms.
- The Google Maps Places address suggestions require the `GOOGLE_MAPS_API_KEY` Worker environment variable and an appropriately restricted Google Cloud API key.
- Never put private keys, credentials, customer data or licence documents in public repository files.
