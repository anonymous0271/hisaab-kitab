const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Database Setup
const dbPath = path.join(__dirname, 'hisaab.db');
const db = new Database(dbPath);

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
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
`);

// ==================== PARSING LOGIC ====================
function parseVoiceInput(text) {
  const input = text.trim().toLowerCase();
  
  // Extract amount (handles Urdu/Hindi numbers and English)
  const amountPatterns = [
    /([\d]+)\s*(?:rupay|rupee|rs|₹)/i,
    /(?:rupay|rupee|rs|₹)?\s*([\d]+)/i,
  ];
  
  let amount = null;
  for (const pattern of amountPatterns) {
    const match = input.match(pattern);
    if (match) {
      amount = parseInt(match[1]);
      break;
    }
  }
  
  // Extract name (common names and patterns)
  const namePatterns = [
    /ko\s+([a-z]+)(?:\s+(?:ko|se|ne))?\s+/i,
    /se\s+([a-z]+)(?:\s+(?:ko|se|ne))?\s+/i,
    /ne\s+([a-z]+)/i,
    /(?:ko|se)\s+([a-z]+)\s+(?:rupay|rupee|rs|udhaar|liye|diye)/i,
  ];
  
  let name = null;
  for (const pattern of namePatterns) {
    const match = input.match(pattern);
    if (match) {
      name = match[1].charAt(0).toUpperCase() + match[1].slice(1);
      break;
    }
  }
  
  // Determine action (Kharcha, Lena, Dena)
  let action = 'KHARCHA'; // Default
  let category = 'Other';
  
  if (/udhaar\s+(?:diye|diya|de|dia)/.test(input) || /ko.*udhaar/.test(input)) {
    action = 'LENA'; // You are owed
  } else if (/liye|li|lia/.test(input) && /se\s+/.test(input)) {
    action = 'DENA'; // You owe
  } else if (/kharcha|kharch|li|lia|kharche/.test(input)) {
    action = 'KHARCHA'; // Expense
    
    // Categorize expense
    if (/sabzi|khana|khaana|food|groceries/.test(input)) {
      category = 'Food';
    } else if (/chai|coffee|tea/.test(input)) {
      category = 'Beverages';
    } else if (/taksi|rickshaw|bus|metro|auto|ride/.test(input)) {
      category = 'Transport';
    } else if (/medicine|dawa|dawai/.test(input)) {
      category = 'Health';
    } else if (/kapde|clothes|dress/.test(input)) {
      category = 'Clothing';
    }
  }
  
  return {
    amount,
    name,
    action,
    category,
    rawText: text,
  };
}

// ==================== API ENDPOINTS ====================

// Parse voice input
app.post('/api/parse', (req, res) => {
  const { text } = req.body;
  
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: 'Text is required' });
  }
  
  const parsed = parseVoiceInput(text);
  
  if (!parsed.amount) {
    return res.status(400).json({ 
      error: 'Could not extract amount from speech',
      parsed 
    });
  }
  
  res.json(parsed);
});

// Save transaction
app.post('/api/transactions', (req, res) => {
  const { name, amount, category, action, description } = req.body;
  
  if (!amount || !action) {
    return res.status(400).json({ error: 'Amount and action are required' });
  }
  
  try {
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const timestamp = now.getTime();
    
    const stmt = db.prepare(`
      INSERT INTO transactions (date, timestamp, name, amount, category, action, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(date, timestamp, name || null, amount, category || 'Other', action, description || null);
    
    res.json({ 
      success: true, 
      id: result.lastInsertRowid,
      message: 'Transaction saved successfully'
    });
  } catch (error) {
    console.error('Error saving transaction:', error);
    res.status(500).json({ error: 'Failed to save transaction' });
  }
});

// Get all transactions
app.get('/api/transactions', (req, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM transactions ORDER BY timestamp DESC');
    const transactions = stmt.all();
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Get summary (total spendings, lena, dena)
app.get('/api/summary', (req, res) => {
  try {
    const stmtSpending = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE action = 'KHARCHA'
    `);
    const spending = stmtSpending.get();
    
    const stmtLena = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE action = 'LENA'
    `);
    const lena = stmtLena.get();
    
    const stmtDena = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE action = 'DENA'
    `);
    const dena = stmtDena.get();
    
    res.json({
      totalSpendings: spending.total,
      youAreOwed: lena.total,
      youOwe: dena.total
    });
  } catch (error) {
    console.error('Error calculating summary:', error);
    res.status(500).json({ error: 'Failed to calculate summary' });
  }
});

// Delete transaction
app.delete('/api/transactions/:id', (req, res) => {
  const { id } = req.params;
  
  try {
    const stmt = db.prepare('DELETE FROM transactions WHERE id = ?');
    stmt.run(id);
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// Update transaction
app.put('/api/transactions/:id', (req, res) => {
  const { id } = req.params;
  const { name, amount, category, action, description } = req.body;
  
  try {
    const stmt = db.prepare(`
      UPDATE transactions 
      SET name = ?, amount = ?, category = ?, action = ?, description = ?
      WHERE id = ?
    `);
    
    stmt.run(name, amount, category, action, description, id);
    res.json({ success: true, message: 'Transaction updated' });
  } catch (error) {
    console.error('Error updating transaction:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

// Serve PWA manifest
app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'manifest.json'));
});

app.listen(PORT, () => {
  console.log(`🎤 Hisaab-Kitab server running on http://localhost:${PORT}`);
});
