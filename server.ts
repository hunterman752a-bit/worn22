import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import { search } from 'duck-duck-scrape';
import axios from 'axios';
import * as cheerio from 'cheerio';
import rateLimit from 'express-rate-limit';

// Simple in-memory cache to reduce redundant requests
const cache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

function getCached(key: string) {
  const item = cache.get(key);
  if (item && Date.now() - item.timestamp < CACHE_TTL) {
    return item.data;
  }
  return null;
}

function setCache(key: string, data: any) {
  cache.set(key, { data, timestamp: Date.now() });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Rate Limiting: max 100 requests per 15 minutes per IP for API endpoints
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 100, 
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
  });

  // API Route for DuckDuckGo Search
  app.post('/api/search', apiLimiter, async (req, res) => {
    try {
      const { query } = req.body;
      
      const cached = getCached(`search:${query}`);
      if (cached) return res.json({ results: cached });

      const searchResults = await search(query, {
        safeSearch: -2 as any // off
      });

      setCache(`search:${query}`, searchResults.results);
      res.json({ results: searchResults.results });
    } catch (e: any) {
      console.error('Search error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  // API Route for Scraping Website Content
  app.post('/api/scrape', apiLimiter, async (req, res) => {
    try {
      const { url } = req.body;

      const cached = getCached(`scrape:${url}`);
      if (cached) return res.json({ text: cached });

      const response = await axios.get(url, {
        headers: {
             'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        timeout: 10000
      });
      
      const $ = cheerio.load(response.data);
      $('script, style, noscript, nav, footer, header').remove();
      let text = $('body').text().replace(/\s+/g, ' ').trim();
      
      if (text.length > 20000) {
        text = text.substring(0, 20000) + '...';
      }
      
      setCache(`scrape:${url}`, text);
      res.json({ text });
    } catch (e: any) {
      console.error('Scrape error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
