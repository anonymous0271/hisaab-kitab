# 🎤 Hisaab-Kitab - Voice-Based Expense & Udhaar Tracker

**खर्च ट्रैकर | उधार प्रबंधक**

A full-stack, mobile-first web application designed for everyday users who prefer speaking over typing. Track expenses (Kharcha), money owed to you (Lena), and money you owe (Dena) using simple voice commands in Urdu, Hindi, or English.

## 🌟 Key Features

### 📱 Mobile-First Interface
- Clean, trustworthy design with deep blues/greens
- Three prominent cards: Total Spendings, You Are Owed, You Owe
- Pulsing microphone button for easy voice input
- Fully accessible and responsive design

### 🎤 Voice Recognition
- Browser's Web Speech API with real-time transcription
- Supports mixed Hindi/Urdu/English input
- Live preview of what's being transcribed
- Confirmation popup to verify parsed data before saving

### 🧠 Smart Parsing
- Automatic extraction of:
  - **Amount (Paise)**: Recognizes numbers and rupee indicators
  - **Name (Banda)**: Identifies people names
  - **Action (Category)**: Distinguishes between Kharcha, Lena, Dena
- Handles natural language phrases in Hindi/Urdu
- Intelligent category detection (Food, Transport, Health, etc.)

### 💾 Persistent Storage
- SQLite database for local persistence
- Transaction history with edit/delete capabilities
- Real-time summary calculations
- Transaction timestamp tracking

### 📲 Progressive Web App
- Offline capability with service worker caching
- "Add to Home Screen" support on Android/iOS
- Works instantly with network-first API strategy

## 🏗️ Architecture

```
hisaab-kitab/
├── server.js              # Express backend with API endpoints
├── public/
│   ├── index.html         # Mobile-first UI (Tailwind CSS)
│   ├── app.js             # Frontend logic & voice handling
│   ├── service-worker.js  # PWA offline support
│   └── manifest.json      # PWA metadata
├── package.json
├── hisaab.db             # SQLite database (auto-created)
└── README.md
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14+)
- npm or yarn
- Modern browser with Web Speech API support (Chrome, Edge, Safari)

### Quick Start

1. **Clone the repository:**
   ```bash
   git clone https://github.com/anonymous0271/hisaab-kitab.git
   cd hisaab-kitab
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   ```
   http://localhost:3000
   ```

## 📖 Usage Examples

Speak natural phrases to log transactions:

### Kharcha (Expenses)
- "200 rupay ki sabzi li" → Logs ₹200 Food expense
- "100 rupees chai" → Logs ₹100 Beverages
- "Rickshaw mein 50 rupay kharch kiye" → Logs ₹50 Transport

### Lena (Money Owed to You)
- "Aslam ko 500 rupay udhaar diye" → You are owed ₹500 from Aslam
- "Fatima se 1000 liye" → You are owed ₹1000 from Fatima

### Dena (Money You Owe)
- "Kamran se 1000 rupay liye" → You owe ₹1000 to Kamran
- "Zainab ko 300 udhaar lena hai" → You owe ₹300 to Zainab

## 🔌 API Endpoints

### Parse Voice Input
```bash
POST /api/parse
Body: { "text": "200 rupay ki sabzi li" }
Response: { "amount": 200, "name": null, "action": "KHARCHA", "category": "Food" }
```

### Save Transaction
```bash
POST /api/transactions
Body: { "amount": 200, "action": "KHARCHA", "name": null, "category": "Food" }
Response: { "success": true, "id": 1 }
```

### Get All Transactions
```bash
GET /api/transactions
Response: [ { id, date, name, amount, category, action, ... }, ... ]
```

### Get Summary
```bash
GET /api/summary
Response: { "totalSpendings": 500, "youAreOwed": 1000, "youOwe": 300 }
```

### Delete Transaction
```bash
DELETE /api/transactions/:id
Response: { "success": true }
```

### Update Transaction
```bash
PUT /api/transactions/:id
Body: { "name": "Aslam", "amount": 600, "action": "LENA" }
Response: { "success": true }
```

## 🎨 UI Customization

The app uses Tailwind CSS. To customize colors:

1. Edit the gradient in `index.html` header:
   ```html
   <header class="bg-gradient-to-r from-blue-900 to-blue-800">
   ```

2. Modify card colors in the summary section

3. Update button colors in modals

## 🔐 Permissions & Accessibility

- **Microphone Permission**: The app requests permission on first use
- **WCAG Compliance**: Proper ARIA labels and semantic HTML
- **RTL Support Ready**: Can be extended for Urdu right-to-left text

## 🛠️ Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: SQLite (better-sqlite3)
- **Frontend**: HTML5, Vanilla JavaScript, Tailwind CSS
- **Voice API**: Web Speech API (browser native)
- **PWA**: Service Worker, Web App Manifest

## 📦 Database Schema

```sql
CREATE TABLE transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  name TEXT,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

## 🚀 Deployment

### Heroku
```bash
heroku create hisaab-kitab
git push heroku main
heroku open
```

### Replit
1. Click "Import from GitHub"
2. Paste this repo URL
3. Click "Run" to start

### Railway, Render, etc.
Standard Node.js deployment - ensure `PORT` environment variable is set.

## 🐛 Troubleshooting

### Microphone not working?
- Check browser permissions (Chrome > Settings > Privacy > Microphone)
- Ensure HTTPS or localhost (required for Web Speech API)
- Try a different browser (Chrome/Edge/Safari recommended)

### Speech recognition not recognizing my language?
- The app defaults to Hindi (hi-IN)
- Edit `app.js` line with `recognitionInstance.lang`
- Supported: `hi-IN`, `ur-PK`, `en-US`, etc.

### Database file not created?
- Ensure `better-sqlite3` is installed: `npm install better-sqlite3`
- Check write permissions in the directory

## 📝 Future Enhancements

- [ ] Multi-user support with authentication
- [ ] Cloud sync across devices
- [ ] Expense analytics & charts
- [ ] Monthly reports (PDF export)
- [ ] Recurring transactions
- [ ] Multiple language UI packs
- [ ] Dark mode
- [ ] Voice confirmation feedback

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repo
2. Create a feature branch
3. Commit changes
4. Push to branch
5. Open a Pull Request

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🙏 Acknowledgments

- Tailwind CSS for beautiful, accessible design
- Web Speech API for voice recognition
- SQLite for reliable local storage

---

**Made with ❤️ for everyday users who speak more than they type.**

*"हर दिन का हिसाब, आसानी से।" (Track daily expenses, easily.)*
