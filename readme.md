# NeuroTrade AI — AI-Powered Paper Trading Platform

NeuroTrade AI is a full-stack paper-trading platform for 15 large NSE stocks. It combines an **LSTM** price model and **FinBERT** news sentiment into a 0–100 confidence score (BUY / HOLD / CAUTION). Every user trades with ₹1,00,000 of virtual money.

## Features

- Live dashboard of 15 NSE stocks with simulated real-time prices and AI signals
- Stock detail: candlestick chart, predicted price, confidence meter, RSI, MACD, Bollinger Bands, news sentiment
- Paper trading: buy and sell with wallet, holdings, average price and trade history
- Portfolio analytics dashboard: allocation, profit and loss by stock, win rate, best and worst performers
- Price alerts and watchlist
- Rule-based AI trading bot (profit target, stop-loss, RSI, confidence)
- **Backtesting**: compare RSI, MACD, AI-confidence and buy-and-hold strategies on 2 years of history (return, Sharpe ratio, max drawdown, trades)
- **Explainable AI**: shows which factors (RSI, MACD, moving averages, Bollinger Bands, volume, momentum, news sentiment) push each signal up or down
- Support tickets saved to the database and emailed to the support inbox
- Secure login: email + OTP verification, two-step login, Google sign-in, mobile OTP, JWT tokens

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Recharts, Axios, @react-oauth/google |
| Backend | Python, FastAPI, Uvicorn, APScheduler |
| Database | PostgreSQL 17, SQLAlchemy |
| Machine learning | TensorFlow / Keras (LSTM), Hugging Face Transformers (FinBERT), scikit-learn, pandas |
| Data | yfinance (Yahoo Finance), Google News RSS |
| Auth | JWT (python-jose), bcrypt (passlib), Google OAuth, Gmail SMTP, Twilio |

## Architecture

```
React (3000) ──REST + JWT──► FastAPI (8000) ──SQL──► PostgreSQL
                               ├─ 15 LSTM models + FinBERT (in memory)
                               └─ Jobs: prices every 3 s, alerts 5 s, bot 30 s
Offline: fetch_stock_data.py (Yahoo Finance) → train_model.py (LSTM + FinBERT)
```

## How the AI signal works

1. The LSTM uses the last 60 days of closing prices to predict the next day's price.
2. FinBERT scores news headlines from −1 (negative) to +1 (positive).
3. Confidence = 100 × (0.6 × price signal + 0.4 × normalised sentiment).
4. 65 or more = BUY, 40–64 = HOLD, below 40 = CAUTION.

## Run locally

**Requirements:** Python 3.12, Node.js 18+, PostgreSQL with a database named `neurotrade`.

```bash
# 1. Backend
cd ml-service
python -m venv venv
venv\Scripts\activate            # Windows (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env           # then fill in values (JWT_SECRET_KEY is required)

python fetch_stock_data.py       # download 2 years of stock data
python migrate_user_tables.py    # per-user columns and constraints
python train_model.py            # optional: retrain models and fill predictions
python -m uvicorn api_server:app --port 8000

# 2. Frontend (new terminal)
cd frontend
npm install
npm start                        # opens http://localhost:3000
```

API documentation is generated automatically at http://localhost:8000/docs.

If email (SMTP) or SMS (Twilio) is not configured in `.env`, the app runs in dev mode and shows one-time codes on screen.

## Project structure

```
ml-service/        FastAPI backend, ML training, trading bot, price simulator
  api_server.py    REST API and background jobs
  auth_*.py        Authentication (signup, OTP, JWT, Google, phone)
  train_model.py   LSTM training, FinBERT sentiment, confidence score
  trading_bot.py   Rule-based AI trading bot
  backtest_engine.py  Strategy backtesting (returns, Sharpe, drawdown)
  explainability.py   Factor contributions behind each prediction
  Procfile         Start command for Railway/Render hosting
  models/          Trained LSTM models (.h5)
frontend/          React app (pages, components, API client)
```

## Disclaimer

For education only. Prices after the historical data are simulated, and predictions are not financial advice.
