<div align="center">

  <img src="https://img.shields.io/badge/Flask-3.x-000000?style=for-the-badge&logo=flask&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3.8+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/NewsAPI-Powered-FF6B6B?style=for-the-badge&logo=rss&logoColor=white" />
  <img src="https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" />
  <img src="https://img.shields.io/badge/License-MIT-68D391?style=for-the-badge" />

  <br /><br />

  <h1>🚀 NeoNews</h1>
  <p><strong>A futuristic, real-time news aggregator built with Flask &amp; Glassmorphism UI</strong></p>

  <p>
    <a href="#-features">Features</a> ·
    <a href="#-getting-started">Getting Started</a> ·
    <a href="#-project-structure">Structure</a> ·
    <a href="#-api-routes">API</a> ·
    <a href="#-tech-stack">Tech Stack</a>
  </p>

</div>

---

## 📸 Screenshot

![NeoNews App Screenshot](screenshot.png)

> *Dark glassmorphism UI with hero section, category pills, and card-based news grid*

---

## ✨ Features

| Feature | Details |
|---|---|
| 📰 **Live Headlines** | Real-time news powered by [NewsAPI.org](https://newsapi.org) |
| 🗂️ **7 Categories** | Technology · Business · Sports · Health · Science · Entertainment · General |
| 🔍 **Keyword Search** | Search any topic with instant results |
| 🌙 **Dark / Light Mode** | One-click toggle, persisted across sessions |
| 🔖 **Bookmarks** | Save articles locally with `localStorage` |
| 📄 **Load More** | Pagination — load articles in batches |
| 💀 **Skeleton Loaders** | Shimmer placeholders while fetching |
| ⚡ **Smooth Animations** | Fade-in cards, hover lifts, micro-interactions |
| ⌨️ **Keyboard Shortcuts** | Press `/` to search · `Esc` to close panels |
| 📱 **Fully Responsive** | Mobile, tablet, and desktop ready |
| 🛡️ **Secure API Key** | Stored via `.env` — never exposed to the frontend |

---

## 🛠️ Getting Started

### Prerequisites

- Python 3.8+
- A free [NewsAPI.org](https://newsapi.org/) API key

### 1. Clone the Repository

```bash
git clone https://github.com/Soutikkk/NeoNews.git
cd NeoNews
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Your API Key

Create a `.env` file in the root directory:

```env
NEWS_API_KEY=your_actual_newsapi_key_here
```

> 🔑 Get your free key at **[https://newsapi.org/register](https://newsapi.org/register)**

### 4. Run the App

```bash
python app.py
```

### 5. Open in Browser

```
http://127.0.0.1:5000
```

---

## 📁 Project Structure

```
NeoNews/
│
├── app.py                  # Flask backend — routes & NewsAPI logic
├── requirements.txt        # Python dependencies
├── .env                    # 🔒 API key (NOT committed — see .gitignore)
├── .gitignore
├── screenshot.png          # App preview image
│
├── templates/
│   └── index.html          # Main HTML page (hero, cards, panels)
│
└── static/
    ├── style.css           # Glassmorphism dark theme + animations
    └── script.js           # Vanilla JS — fetch, render, bookmarks, theme
```

---

## 🌐 API Routes

| Route | Method | Description |
|---|---|---|
| `/` | `GET` | Serves the NeoNews homepage |
| `/news` | `GET` | Returns JSON array of news articles |

### `/news` Query Parameters

| Parameter | Type | Default | Description |
|---|---|---|---|
| `category` | `string` | `technology` | One of: `technology`, `business`, `sports`, `health`, `science`, `entertainment`, `general` |
| `q` | `string` | — | Keyword search query (overrides `category`) |
| `page` | `integer` | `1` | Page number for pagination |
| `page_size` | `integer` | `20` | Articles per page (max: 100) |

### Example Requests

```bash
# Top technology headlines
GET /news?category=technology

# Search for AI news, page 2
GET /news?q=artificial+intelligence&page=2

# Top 10 sports articles
GET /news?category=sports&page_size=10
```

### Example Response

```json
{
  "success": true,
  "articles": [
    {
      "title": "Article Title Here",
      "description": "Short summary...",
      "image": "https://example.com/image.jpg",
      "url": "https://example.com/article",
      "source": "BBC News",
      "publishedAt": "2026-03-28T10:00:00Z",
      "author": "John Doe"
    }
  ],
  "total": 2400,
  "page": 1,
  "page_size": 20
}
```

---

## 🧠 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python 3, Flask, Requests, python-dotenv |
| **Frontend** | HTML5, Vanilla CSS (Glassmorphism), Vanilla JavaScript |
| **Icons** | Font Awesome 6 |
| **Fonts** | Outfit, Space Grotesk (Google Fonts) |
| **Data Source** | [NewsAPI.org](https://newsapi.org/) |
| **Storage** | Browser `localStorage` (bookmarks & theme) |

---

## 🎨 UI Design Highlights

- **Glassmorphism** — blurred glass-like cards with subtle borders
- **Dark Theme** — deep navy/midnight background with glowing accents
- **Animated Orbs** — floating gradient blobs in the background
- **Skeleton Loading** — shimmer cards while data loads
- **Card Hover Effects** — lift + glow on mouse hover
- **Staggered Animations** — cards fade in with a cascading delay
- **Live Dot** — pulsing indicator in the hero section

---

## ⚠️ Notes

- The **free NewsAPI tier** supports:
  - ✅ 100 requests/day
  - ✅ Top headlines (US)
  - ❌ No full article content (headlines + descriptions only)
- For production use, consider upgrading to a paid NewsAPI plan for more requests and global coverage.

---

## 📄 License

This project is open-source under the **MIT License**.

---

<div align="center">
  <p>Built with ❤️ using Flask &amp; Vanilla JS</p>
  <p>
    <strong>⭐ Star this repo if you found it useful!</strong>
  </p>
</div>
