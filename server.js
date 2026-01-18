const express = require('express');
const axios = require('axios');
const NodeCache = require('node-cache');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Cache data for 15 minutes to avoid excessive API calls
const cache = new NodeCache({ stdTTL: 900 });

app.use(express.static('public'));

// Serve the homepage
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Get Miami Heat scores
app.get('/api/heat', async (req, res) => {
  try {
    const cached = cache.get('heat');
    if (cached) return res.json(cached);

    // ESPN API for Miami Heat (team ID: 14)
    const response = await axios.get('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/mia/schedule', {
      timeout: 5000
    });

    const events = response.data.events || [];
    const recentGames = events.slice(0, 5).map(event => {
      const competition = event.competitions[0];
      const homeTeam = competition.competitors.find(c => c.homeAway === 'home');
      const awayTeam = competition.competitors.find(c => c.homeAway === 'away');

      return {
        date: new Date(event.date).toLocaleDateString(),
        homeTeam: homeTeam.team.displayName,
        awayTeam: awayTeam.team.displayName,
        homeScore: homeTeam.score,
        awayScore: awayTeam.score,
        status: competition.status.type.description,
        completed: competition.status.type.completed
      };
    });

    cache.set('heat', recentGames);
    res.json(recentGames);
  } catch (error) {
    console.error('Heat API Error:', error.message);
    res.json([]);
  }
});

// Get Miami Marlins scores
app.get('/api/marlins', async (req, res) => {
  try {
    const cached = cache.get('marlins');
    if (cached) return res.json(cached);

    // ESPN API for Miami Marlins (team ID: 28)
    const response = await axios.get('https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/teams/mia/schedule', {
      timeout: 5000
    });

    const events = response.data.events || [];
    const recentGames = events.slice(0, 5).map(event => {
      const competition = event.competitions[0];
      const homeTeam = competition.competitors.find(c => c.homeAway === 'home');
      const awayTeam = competition.competitors.find(c => c.homeAway === 'away');

      return {
        date: new Date(event.date).toLocaleDateString(),
        homeTeam: homeTeam.team.displayName,
        awayTeam: awayTeam.team.displayName,
        homeScore: homeTeam.score,
        awayScore: awayTeam.score,
        status: competition.status.type.description,
        completed: competition.status.type.completed
      };
    });

    cache.set('marlins', recentGames);
    res.json(recentGames);
  } catch (error) {
    console.error('Marlins API Error:', error.message);
    res.json([]);
  }
});

// Get College Basketball Top 25
app.get('/api/college-basketball', async (req, res) => {
  try {
    const cached = cache.get('cbb');
    if (cached) return res.json(cached);

    // ESPN API for top 25 college basketball
    const response = await axios.get('https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/rankings', {
      timeout: 5000
    });

    const rankings = response.data.rankings || [];
    let top25 = [];

    if (rankings.length > 0) {
      // Get AP Poll or first available ranking
      const apPoll = rankings.find(r => r.name === 'AP Top 25') || rankings[0];
      top25 = apPoll.ranks.slice(0, 25).map(rank => ({
        rank: rank.current,
        team: rank.team.displayName,
        record: `${rank.recordSummary || 'N/A'}`,
        previousRank: rank.previous || '-'
      }));
    }

    cache.set('cbb', top25);
    res.json(top25);
  } catch (error) {
    console.error('College Basketball API Error:', error.message);
    res.json([]);
  }
});

// Get Dermatology News
app.get('/api/derm-news', async (req, res) => {
  try {
    const cached = cache.get('derm');
    if (cached) return res.json(cached);

    // Using Google News RSS feed for dermatology news
    // In production, you might want to use a proper news API
    const response = await axios.get('https://news.google.com/rss/search?q=dermatology&hl=en-US&gl=US&ceid=US:en', {
      timeout: 5000
    });

    // Parse RSS XML (simple parsing)
    const xmlData = response.data;
    const items = [];
    const itemRegex = /<item>(.*?)<\/item>/gs;
    const titleRegex = /<title><!\[CDATA\[(.*?)\]\]><\/title>/;
    const linkRegex = /<link>(.*?)<\/link>/;
    const pubDateRegex = /<pubDate>(.*?)<\/pubDate>/;

    let match;
    let count = 0;
    while ((match = itemRegex.exec(xmlData)) !== null && count < 10) {
      const itemXml = match[1];
      const title = titleRegex.exec(itemXml)?.[1] || '';
      const link = linkRegex.exec(itemXml)?.[1] || '';
      const pubDate = pubDateRegex.exec(itemXml)?.[1] || '';

      if (title && link) {
        items.push({
          title,
          link,
          date: pubDate ? new Date(pubDate).toLocaleDateString() : 'Recent'
        });
        count++;
      }
    }

    cache.set('derm', items);
    res.json(items);
  } catch (error) {
    console.error('Dermatology News API Error:', error.message);
    res.json([]);
  }
});

app.listen(PORT, () => {
  console.log(`Homepage server running on http://localhost:${PORT}`);
});
