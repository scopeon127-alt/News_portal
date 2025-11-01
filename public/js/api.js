// API Configuration
const API_BASE_URL = "http://localhost:3000/api";

// API Helper Functions
const newsAPI = {
  // Get news by category
  async getNewsByCategory(category, page = 1, limit = 20) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/news/${category}?page=${page}&limit=${limit}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching news:", error);
      return { success: false, error: error.message };
    }
  },

  // Get all news (mixed feed)
  async getAllNews(page = 1, limit = 20) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/news?page=${page}&limit=${limit}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching news:", error);
      return { success: false, error: error.message };
    }
  },

  // Get single article by ID
  async getArticleById(articleId) {
    try {
      const response = await fetch(`${API_BASE_URL}/news/${articleId}`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching article:", error);
      return { success: false, error: error.message };
    }
  },

  // Get news by region (for world news)
  async getNewsByRegion(region, limit = 20) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/news/world/region/${region}?limit=${limit}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching regional news:", error);
      return { success: false, error: error.message };
    }
  },

  // Search news
  async searchNews(query, category = null, limit = 20) {
    try {
      let url = `${API_BASE_URL}/news/search?q=${encodeURIComponent(
        query
      )}&limit=${limit}`;
      if (category) {
        url += `&category=${category}`;
      }
      const response = await fetch(url);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error searching news:", error);
      return { success: false, error: error.message };
    }
  },

  // Get featured/trending news
  async getFeaturedNews(limit = 10) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/news/featured?limit=${limit}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching featured news:", error);
      return { success: false, error: error.message };
    }
  },

  // Get statistics
  async getStats() {
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching stats:", error);
      return { success: false, error: error.message };
    }
  },

  // Trigger manual refresh
  async refreshNews() {
    try {
      const response = await fetch(`${API_BASE_URL}/news/refresh`, {
        method: "POST",
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error refreshing news:", error);
      return { success: false, error: error.message };
    }
  },
};

// Helper function to format date
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Helper function to truncate text
function truncateText(text, maxLength = 150) {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + "...";
}

// Helper function to create news card HTML with uniform size
function createNewsCardHTML(article) {
  const imageUrl =
    article.imageUrl ||
    "https://via.placeholder.com/400x220/0d9488/ffffff?text=NewsHub+Pro";
  const categoryEmojis = {
    world: "🌍",
    technology: "💻",
    business: "💼",
    sports: "⚽",
    politics: "🏛️",
    general: "📰",
  };

  return `
    <div class="news-card" onclick="openArticle('${article._id}')">
      <div class="news-image-wrapper">
        <img src="${imageUrl}" 
             alt="${article.title}" 
             class="news-card-image"
             onerror="this.onerror=null; this.src='https://via.placeholder.com/400x220/0d9488/ffffff?text=NewsHub+Pro';">
        <div class="news-category-badge">
          ${
            categoryEmojis[article.category] || "📰"
          } ${article.category.toUpperCase()}
        </div>
      </div>
      <div class="card-content">
        <h3 class="news-title">${truncateText(article.title, 80)}</h3>
        <p class="news-summary">${truncateText(
          article.summary || article.content,
          120
        )}</p>
        <div class="news-meta">
          <div class="author">
            <span>✍️</span>
            <span>${article.author || article.source}</span>
          </div>
          <span class="timestamp">${formatDate(article.publishedAt)}</span>
        </div>
      </div>
    </div>
  `;
}

// Function to open article in new page
function openArticle(articleId) {
  // Store article ID in sessionStorage
  sessionStorage.setItem("currentArticleId", articleId);
  // Open article page
  window.location.href = `article.html?id=${articleId}`;
}

// Function to load news for a specific page
async function loadNewsForPage(category) {
  const newsGrid = document.querySelector(
    ".news-grid, .business-grid, .sports-grid, .politics-grid, .tech-grid"
  );

  if (!newsGrid) return;

  // Show loading spinner
  newsGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await newsAPI.getNewsByCategory(category, 1, 12);

    if (response.success && response.data.length > 0) {
      newsGrid.innerHTML = response.data
        .map((article) => createNewsCardHTML(article))
        .join("");
    } else {
      newsGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
          <h3>No news available at the moment</h3>
          <p>Please check back later or try refreshing the page.</p>
          <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.75rem 1.5rem; background: #0d9488; color: white; border: none; border-radius: 8px; cursor: pointer;">
            Refresh
          </button>
        </div>
      `;
    }
  } catch (error) {
    console.error("Error loading news:", error);
    newsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: #dc2626;">
        <h3>Error loading news</h3>
        <p>${error.message}</p>
        <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.75rem 1.5rem; background: #0d9488; color: white; border: none; border-radius: 8px; cursor: pointer;">
          Retry
        </button>
      </div>
    `;
  }
}

// Function to load featured news on homepage
async function loadFeaturedNews() {
  const featuredGrid = document.querySelector(".news-grid");

  if (!featuredGrid) return;

  featuredGrid.innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await newsAPI.getAllNews(1, 9);

    if (response.success && response.data.length > 0) {
      featuredGrid.innerHTML = response.data
        .map((article) => createNewsCardHTML(article))
        .join("");
    } else {
      featuredGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
          <h3>No news available</h3>
          <p>Please check back later.</p>
        </div>
      `;
    }
  } catch (error) {
    console.error("Error loading featured news:", error);
  }
}

// Function to load world news
async function loadWorldNews() {
  // Load default region (europe) first
  loadRegionalNews("europe");
}

// Function to load regional news
async function loadRegionalNews(region) {
  const regionGrid = document.querySelector(`#${region} .region-news-grid`);

  if (!regionGrid) return;

  regionGrid.innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';

  try {
    // Get world news and filter or just get all world news
    const response = await newsAPI.getNewsByCategory("world", 1, 12);

    if (response.success && response.data.length > 0) {
      regionGrid.innerHTML = response.data
        .map((article) => createNewsCardHTML(article))
        .join("");
    } else {
      regionGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem;">
          <h3>No news available for ${region}</h3>
          <p>Please check back later or try another region.</p>
        </div>
      `;
    }
  } catch (error) {
    console.error("Error loading regional news:", error);
    regionGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: #dc2626;">
        <h3>Error loading news</h3>
        <p>${error.message}</p>
        <button onclick="loadRegionalNews('${region}')" style="margin-top: 1rem; padding: 0.75rem 1.5rem; background: #0d9488; color: white; border: none; border-radius: 8px; cursor: pointer;">
          Retry
        </button>
      </div>
    `;
  }
}

// Function to handle search
async function searchNewsFromAPI() {
  const searchInput = document.getElementById("searchInput");
  const searchTerm = searchInput?.value.trim();

  if (!searchTerm) {
    alert("Please enter a search term");
    return;
  }

  try {
    const response = await newsAPI.searchNews(searchTerm);

    if (response.success && response.data.length > 0) {
      // Store search results and navigate to results page
      sessionStorage.setItem("searchResults", JSON.stringify(response.data));
      sessionStorage.setItem("searchQuery", searchTerm);
      window.location.href = "search-results.html";
    } else {
      alert(`No results found for "${searchTerm}"`);
    }
  } catch (error) {
    console.error("Error searching:", error);
    alert("Search failed. Please try again.");
  }
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", function () {
  // Detect which page we're on and load appropriate content
  const currentPage = window.location.pathname;

  if (currentPage.includes("business.html")) {
    loadNewsForPage("business");
  } else if (currentPage.includes("technology.html")) {
    loadNewsForPage("technology");
  } else if (currentPage.includes("sports.html")) {
    loadNewsForPage("sports");
  } else if (currentPage.includes("politics.html")) {
    loadNewsForPage("politics");
  } else if (currentPage.includes("world.html")) {
    loadWorldNews();
  } else if (currentPage.includes("index.html") || currentPage === "/") {
    loadFeaturedNews();
  }

  // Attach search handler if search input exists
  const searchBtn = document.querySelector(".search-btn");
  if (searchBtn) {
    searchBtn.onclick = searchNewsFromAPI;
  }

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        searchNewsFromAPI();
      }
    });
  }

  // Handle region tabs on world page
  const regionTabs = document.querySelectorAll(".region-tab");
  if (regionTabs.length > 0) {
    regionTabs.forEach((tab) => {
      tab.addEventListener("click", function (e) {
        e.preventDefault();
        const region = this.getAttribute("data-region");

        // Update active tab
        regionTabs.forEach((t) => t.classList.remove("active"));
        this.classList.add("active");

        // Update content
        document
          .querySelectorAll(".region-content")
          .forEach((c) => c.classList.remove("active"));
        document.getElementById(region).classList.add("active");

        // Load news for region
        loadRegionalNews(region);
      });
    });
  }
});
