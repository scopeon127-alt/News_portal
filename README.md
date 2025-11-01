# NewsHub Pro - Backend Setup Guide

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas cloud)
- npm or yarn package manager

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/newshub
NODE_ENV=development
```

For MongoDB Atlas (cloud database):

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/newshub?retryWrites=true&w=majority
```

### 3. Start MongoDB (if using local)

```bash
# On macOS/Linux with Homebrew
brew services start mongodb-community

# On Windows
net start MongoDB

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo
```

### 4. Run the Server

**Development mode** (with auto-reload):

```bash
npm run dev
```

**Production mode**:

```bash
npm start
```

The server will start on `http://localhost:3000`

## 📡 API Endpoints

### News Endpoints

- **GET** `/api/news` - Get all news (mixed feed)
  - Query params: `page`, `limit`
- **GET** `/api/news/:category` - Get news by category
  - Categories: `world`, `technology`, `business`, `sports`, `politics`
  - Query params: `page`, `limit`, `region`
- **GET** `/api/news/world/region/:region` - Get world news by region
  - Regions: `europe`, `asia`, `americas`, `africa`, `middle-east`, `oceania`
- **GET** `/api/news/search` - Search news
  - Query params: `q` (required), `category`, `limit`
- **GET** `/api/news/featured` - Get featured/trending news
  - Query params: `limit`
- **POST** `/api/news/refresh` - Manually trigger news refresh

### Utility Endpoints

- **GET** `/api/health` - Health check
- **GET** `/api/stats` - Get database statistics

## 🔄 Automatic Updates

The server automatically fetches news from RSS feeds:

- **Every 15 minutes** via cron job
- On server startup
- Manual refresh via `/api/news/refresh` endpoint

## 📊 Example API Responses

### Success Response

```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "title": "Breaking News Title",
      "summary": "Article summary...",
      "category": "technology",
      "author": "John Doe",
      "source": "TechCrunch",
      "url": "https://...",
      "imageUrl": "https://...",
      "publishedAt": "2025-11-01T10:30:00.000Z",
      "region": "global"
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "pages": 5
  }
}
```

## 🎨 Frontend Integration

### Add to your HTML files

Add this script tag before the closing `</body>` tag:

```html
<script src="api.js"></script>
```

### Example Usage

```javascript
// Load business news
async function loadBusinessNews() {
  const response = await newsAPI.getNewsByCategory("business", 1, 10);
  if (response.success) {
    console.log(response.data); // Array of news articles
  }
}

// Search news
async function searchNews() {
  const response = await newsAPI.searchNews("climate change", "world");
  if (response.success) {
    console.log(response.data); // Search results
  }
}
```

## 🔧 RSS Feed Configuration

Edit `RSS_FEEDS` object in `server.js` to add/modify news sources:

```javascript
const RSS_FEEDS = {
  technology: [
    {
      url: "https://feeds.feedburner.com/TechCrunch/",
      source: "TechCrunch",
      region: "global",
    },
    // Add more feeds...
  ],
};
```

## 📝 Database Schema

```javascript
{
  title: String,        // Article title
  summary: String,      // Short summary
  content: String,      // Full content
  category: String,     // world, technology, business, sports, politics
  author: String,       // Author name
  source: String,       // News source
  url: String,          // Original article URL (unique)
  imageUrl: String,     // Featured image URL
  publishedAt: Date,    // Publication date
  region: String,       // Geographic region
  createdAt: Date,      // Database entry date
  updatedAt: Date       // Last update date
}
```

## 🐛 Troubleshooting

### MongoDB Connection Error

```
❌ MongoDB Connection Error: connect ECONNREFUSED
```

**Solution**: Make sure MongoDB is running

```bash
brew services start mongodb-community  # macOS
sudo systemctl start mongod           # Linux
net start MongoDB                     # Windows
```

### RSS Feed Error

```
❌ Error fetching technology from TechCrunch: getaddrinfo ENOTFOUND
```

**Solution**: Check your internet connection or RSS feed URL

### Port Already in Use

```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution**: Change PORT in `.env` file or kill the process using port 3000

```bash
# Find process
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill process
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

## 🚀 Deployment

### Deploy to Heroku

1. Create a Heroku app:

```bash
heroku create your-app-name
```

2. Add MongoDB Atlas:

```bash
heroku addons:create mongolab:sandbox
```

3. Deploy:

```bash
git push heroku main
```

### Deploy to Railway/Render

1. Connect your GitHub repository
2. Add environment variables in dashboard
3. Deploy automatically

## 📦 Production Checklist

- [ ] Set `NODE_ENV=production` in environment
- [ ] Use MongoDB Atlas (cloud) instead of local MongoDB
- [ ] Enable CORS only for your frontend domain
- [ ] Set up proper error logging (e.g., Sentry)
- [ ] Configure rate limiting for API endpoints
- [ ] Set up SSL/HTTPS
- [ ] Monitor server health and performance
- [ ] Set up automated backups for MongoDB

## 📄 License

MIT License - feel free to use for your projects!

## 🤝 Contributing

Contributions welcome! Feel free to submit issues and pull requests.

---

Built with ❤️ for NewsHub Pro
