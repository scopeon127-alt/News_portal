const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const Parser = require("rss-parser");
const cron = require("node-cron");
require("dotenv").config();

const app = express();
const parser = new Parser({
  customFields: {
    item: ["media:content", "media:thumbnail", "enclosure"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public")); // Serve your frontend files

// MongoDB Connection
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/newshub", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// News Article Schema
const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    summary: String,
    content: String,
    category: {
      type: String,
      enum: [
        "world",
        "technology",
        "business",
        "sports",
        "politics",
        "general",
      ],
      default: "general",
    },
    author: String,
    source: String,
    url: { type: String, unique: true },
    imageUrl: String,
    publishedAt: Date,
    region: String, // For world news: europe, asia, americas, etc.
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

newsSchema.index({ url: 1 });
newsSchema.index({ category: 1, publishedAt: -1 });
newsSchema.index({ region: 1, publishedAt: -1 });

const News = mongoose.model("News", newsSchema);

// RSS Feed Sources
const RSS_FEEDS = {
  world: [
    {
      url: "https://feeds.bbci.co.uk/news/world/rss.xml",
      source: "BBC World",
      region: "global",
    },
    {
      url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
      source: "NY Times World",
      region: "global",
    },
  ],
  technology: [
    {
      url: "https://feeds.feedburner.com/TechCrunch/",
      source: "TechCrunch",
      region: "global",
    },
    {
      url: "https://www.wired.com/feed/rss",
      source: "Wired",
      region: "global",
    },
    {
      url: "https://www.theverge.com/rss/index.xml",
      source: "The Verge",
      region: "global",
    },
  ],
  business: [
    {
      url: "https://feeds.feedburner.com/wsj/xml/rss/3_7014",
      source: "WSJ Business",
      region: "global",
    },
    {
      url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml",
      source: "NY Times Business",
      region: "global",
    },
  ],
  sports: [
    {
      url: "https://feeds.bbci.co.uk/sport/rss.xml",
      source: "BBC Sport",
      region: "global",
    },
    {
      url: "https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml",
      source: "NY Times Sports",
      region: "global",
    },
  ],
  politics: [
    {
      url: "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml",
      source: "NY Times Politics",
      region: "global",
    },
    {
      url: "https://feeds.bbci.co.uk/news/politics/rss.xml",
      source: "BBC Politics",
      region: "global",
    },
  ],
};

// Fetch news from RSS feeds
async function fetchNewsFromRSS(category, feedConfig) {
  try {
    const feed = await parser.parseURL(feedConfig.url);
    const articles = [];

    for (const item of feed.items.slice(0, 20)) {
      // Limit to 20 articles per feed
      // Extract image URL
      let imageUrl = null;
      if (item["media:content"] && item["media:content"].$?.url) {
        imageUrl = item["media:content"].$.url;
      } else if (item["media:thumbnail"] && item["media:thumbnail"].$?.url) {
        imageUrl = item["media:thumbnail"].$.url;
      } else if (item.enclosure && item.enclosure.url) {
        imageUrl = item.enclosure.url;
      }

      const article = {
        title: item.title || "No Title",
        summary: item.contentSnippet || item.content?.substring(0, 200) || "",
        content: item.content || item.contentSnippet || "",
        category: category,
        author: item.creator || item.author || feedConfig.source,
        source: feedConfig.source,
        url: item.link,
        imageUrl: imageUrl,
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        region: feedConfig.region || "global",
      };

      articles.push(article);
    }

    return articles;
  } catch (error) {
    console.error(
      `❌ Error fetching ${category} from ${feedConfig.source}:`,
      error.message
    );
    return [];
  }
}

// Update all news from RSS feeds
async function updateAllNews() {
  console.log("🔄 Starting news update...");
  let totalAdded = 0;
  let totalUpdated = 0;

  for (const [category, feeds] of Object.entries(RSS_FEEDS)) {
    for (const feedConfig of feeds) {
      const articles = await fetchNewsFromRSS(category, feedConfig);

      for (const article of articles) {
        try {
          const existing = await News.findOne({ url: article.url });

          if (existing) {
            // Update existing article
            await News.updateOne({ url: article.url }, article);
            totalUpdated++;
          } else {
            // Insert new article
            await News.create(article);
            totalAdded++;
          }
        } catch (error) {
          if (error.code !== 11000) {
            // Ignore duplicate key errors
            console.error(`❌ Error saving article:`, error.message);
          }
        }
      }

      // Add delay between feeds to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  console.log(
    `✅ News update complete: ${totalAdded} added, ${totalUpdated} updated`
  );
}

// API Routes

// Get news by category
app.get("/api/news/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const { limit = 20, page = 1, region } = req.query;

    const query = { category };
    if (region) query.region = region;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const news = await News.find(query)
      .sort({ publishedAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await News.countDocuments(query);

    res.json({
      success: true,
      data: news,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all news (mixed feed)
app.get("/api/news", async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const news = await News.find()
      .sort({ publishedAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await News.countDocuments();

    res.json({
      success: true,
      data: news,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get news by region (for world news)
app.get("/api/news/world/region/:region", async (req, res) => {
  try {
    const { region } = req.params;
    const { limit = 20 } = req.query;

    const news = await News.find({ category: "world", region })
      .sort({ publishedAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: news,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search news
app.get("/api/news/search", async (req, res) => {
  try {
    const { q, category, limit = 20 } = req.query;

    if (!q) {
      return res
        .status(400)
        .json({ success: false, error: "Search query required" });
    }

    const query = {
      $or: [
        { title: { $regex: q, $options: "i" } },
        { summary: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
      ],
    };

    if (category) query.category = category;

    const news = await News.find(query)
      .sort({ publishedAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: news,
      count: news.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get featured/trending news
app.get("/api/news/featured", async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get most recent news from last 24 hours
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const news = await News.find({ publishedAt: { $gte: yesterday } })
      .sort({ publishedAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: news,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Manual refresh endpoint
app.post("/api/news/refresh", async (req, res) => {
  try {
    // Start update in background
    updateAllNews();
    res.json({ success: true, message: "News refresh started" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get statistics
app.get("/api/stats", async (req, res) => {
  try {
    const stats = await News.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
    ]);

    const total = await News.countDocuments();
    const latest = await News.findOne().sort({ publishedAt: -1 });

    res.json({
      success: true,
      data: {
        total,
        byCategory: stats,
        latestUpdate: latest?.publishedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "running",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

// Schedule automatic updates every 15 minutes
cron.schedule("*/15 * * * *", () => {
  console.log("⏰ Scheduled news update triggered");
  updateAllNews();
});

// Initial news fetch on startup
updateAllNews();

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 NewsHub Pro Backend running on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
});
