"""
NeoNews - Futuristic News Fetcher App
Backend: Flask + NewsAPI.org
"""

import os
import requests
from flask import Flask, render_template, jsonify, request
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)

# --- Configuration ---
NEWS_API_KEY = os.environ.get("NEWS_API_KEY", "")
NEWS_API_BASE_URL = "https://newsapi.org/v2/"

VALID_CATEGORIES = {"technology", "sports", "business", "health", "science", "entertainment", "general"}


def fetch_news(category=None, keyword=None, page=1, page_size=20):
    """
    Fetch news articles from NewsAPI.
    Supports either category-based or keyword-based search.
    Returns a list of articles or raises an exception.
    """
    if not NEWS_API_KEY:
        raise ValueError("NEWS_API_KEY is not set. Please add it to your .env file.")

    params = {
        "apiKey": NEWS_API_KEY,
        "pageSize": page_size,
        "page": page,
        "language": "en",
    }

    if keyword:
        # Keyword search uses /v2/everything endpoint
        endpoint = f"{NEWS_API_BASE_URL}everything"
        params["q"] = keyword
        params["sortBy"] = "publishedAt"
    else:
        # Category search uses /v2/top-headlines endpoint
        endpoint = f"{NEWS_API_BASE_URL}top-headlines"
        params["category"] = category or "technology"
        params["country"] = "us"

    try:
        response = requests.get(endpoint, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        if data.get("status") != "ok":
            raise Exception(data.get("message", "Unknown API error"))

        articles = data.get("articles", [])

        # Filter out articles with missing essential fields
        clean_articles = []
        for article in articles:
            if article.get("title") and article.get("title") != "[Removed]":
                clean_articles.append({
                    "title": article.get("title", "No Title"),
                    "description": article.get("description") or "No description available.",
                    "image": article.get("urlToImage") or "",
                    "url": article.get("url", "#"),
                    "source": article.get("source", {}).get("name", "Unknown Source"),
                    "publishedAt": article.get("publishedAt", ""),
                    "author": article.get("author") or "Unknown Author",
                })

        return clean_articles, data.get("totalResults", 0)

    except requests.exceptions.ConnectionError:
        raise Exception("Network error: Unable to reach News API. Check your internet connection.")
    except requests.exceptions.Timeout:
        raise Exception("Request timed out. The News API took too long to respond.")
    except requests.exceptions.HTTPError as e:
        if response.status_code == 401:
            raise Exception("Invalid API key. Please check your NEWS_API_KEY.")
        elif response.status_code == 429:
            raise Exception("Rate limit exceeded. Please wait before making more requests.")
        else:
            raise Exception(f"HTTP Error: {str(e)}")


# ─────────────────────────────────────────
#  Routes
# ─────────────────────────────────────────

@app.route("/")
def index():
    """Render the main homepage."""
    return render_template("index.html")


@app.route("/news")
def get_news():
    """
    Fetch news articles.
    Query params:
      - category: e.g. technology, sports, business, health, science, entertainment
      - q: keyword search query
      - page: page number for pagination (default: 1)
      - page_size: articles per page (default: 20)
    """
    category = request.args.get("category", "").strip().lower()
    keyword = request.args.get("q", "").strip()
    page = int(request.args.get("page", 1))
    page_size = min(int(request.args.get("page_size", 20)), 100)  # Cap at 100

    # Validate category
    if category and category not in VALID_CATEGORIES:
        return jsonify({
            "success": False,
            "error": f"Invalid category '{category}'. Valid categories: {', '.join(sorted(VALID_CATEGORIES))}"
        }), 400

    try:
        articles, total = fetch_news(
            category=category if not keyword else None,
            keyword=keyword if keyword else None,
            page=page,
            page_size=page_size
        )

        if not articles:
            return jsonify({
                "success": True,
                "articles": [],
                "total": 0,
                "message": "No articles found. Try a different search term or category."
            })

        return jsonify({
            "success": True,
            "articles": articles,
            "total": total,
            "page": page,
            "page_size": page_size,
        })

    except ValueError as e:
        # API key not configured
        return jsonify({"success": False, "error": str(e)}), 503
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─────────────────────────────────────────
#  Entry Point
# ─────────────────────────────────────────

if __name__ == "__main__":
    print("=" * 50)
    print("  🚀 NeoNews is starting...")
    if not NEWS_API_KEY:
        print("  ⚠️  WARNING: NEWS_API_KEY is not set!")
        print("  Add it to a .env file:  NEWS_API_KEY=your_key_here")
        print("  Get a free key at: https://newsapi.org/")
    else:
        print("  ✅ API Key loaded successfully.")
    print("  🌐 Open http://127.0.0.1:5000 in your browser")
    print("=" * 50)
    app.run(debug=True)
