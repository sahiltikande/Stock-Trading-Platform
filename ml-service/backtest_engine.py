# backtest_engine.py
# Backtesting engine — tests RSI, MACD, AI Confidence strategies on
# 2 years of historical NSE data per stock

import pandas as pd
import numpy as np
from sqlalchemy import create_engine, text
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)


def load_price_history(symbol: str) -> pd.DataFrame:
    with engine.connect() as conn:
        df = pd.read_sql(
            text("""
                SELECT date, open, high, low, close, volume
                FROM   stock_prices
                WHERE  symbol = :symbol
                ORDER  BY date ASC
            """),
            conn,
            params={"symbol": symbol}
        )
    df["date"] = pd.to_datetime(df["date"])
    return df


def compute_rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain  = delta.clip(lower=0).ewm(com=period - 1, min_periods=period).mean()
    loss  = (-delta.clip(upper=0)).ewm(com=period - 1, min_periods=period).mean()
    rs    = gain / loss
    return 100 - (100 / (1 + rs))


def compute_macd(close: pd.Series):
    ema12   = close.ewm(span=12, adjust=False).mean()
    ema26   = close.ewm(span=26, adjust=False).mean()
    macd    = ema12 - ema26
    signal  = macd.ewm(span=9, adjust=False).mean()
    return macd, signal


def compute_sharpe(returns: pd.Series, risk_free_rate: float = 0.06) -> float:
    if returns.std() == 0 or len(returns) < 2:
        return 0.0
    daily_rf      = risk_free_rate / 252
    excess_return = returns.mean() - daily_rf
    sharpe        = (excess_return / returns.std()) * np.sqrt(252)
    if pd.isna(sharpe):
        return 0.0
    return round(float(sharpe), 2)


def compute_max_drawdown(equity_curve: list) -> float:
    if len(equity_curve) < 2:
        return 0.0
    peak   = float(equity_curve[0])
    max_dd = 0.0
    for val in equity_curve:
        val = float(val)
        if val > peak:
            peak = val
        dd = (peak - val) / peak if peak > 0 else 0
        if dd > max_dd:
            max_dd = dd
    return round(max_dd * 100, 2)




def run_rsi_strategy(df: pd.DataFrame, buy_below: float = 30,
                      sell_above: float = 70, initial_capital: float = 100000):
    df = df.copy()
    df["rsi"] = compute_rsi(df["close"])

    cash, shares = initial_capital, 0
    trades, equity_curve = [], []

    for i in range(15, len(df)):
        price = df["close"].iloc[i]
        rsi   = df["rsi"].iloc[i]
        date  = df["date"].iloc[i]

        if pd.isna(rsi):
            equity_curve.append(cash + shares * price)
            continue

        if shares == 0 and rsi < buy_below:
            shares = int(cash // price)
            if shares > 0:
                cash -= shares * price
                trades.append({"date": str(date.date()), "action": "BUY",
                               "price": round(price, 2), "rsi": round(rsi, 1)})

        elif shares > 0 and rsi > sell_above:
            cash += shares * price
            trades.append({"date": str(date.date()), "action": "SELL",
                           "price": round(price, 2), "rsi": round(rsi, 1)})
            shares = 0

        equity_curve.append(cash + shares * price)

    final_price = df["close"].iloc[-1]
    final_value = cash + shares * final_price
    return finalize_backtest(initial_capital, final_value, trades, equity_curve, "RSI Strategy")


def run_macd_strategy(df: pd.DataFrame, initial_capital: float = 100000):
    df = df.copy()
    df["macd"], df["signal"] = compute_macd(df["close"])

    cash, shares = initial_capital, 0
    trades, equity_curve = [], []

    for i in range(27, len(df)):
        price      = df["close"].iloc[i]
        macd       = df["macd"].iloc[i]
        signal     = df["signal"].iloc[i]
        prev_macd  = df["macd"].iloc[i - 1]
        prev_sig   = df["signal"].iloc[i - 1]
        date       = df["date"].iloc[i]

        crossed_up   = prev_macd <= prev_sig and macd > signal
        crossed_down = prev_macd >= prev_sig and macd < signal

        if shares == 0 and crossed_up:
            shares = int(cash // price)
            if shares > 0:
                cash -= shares * price
                trades.append({"date": str(date.date()), "action": "BUY",
                               "price": round(price, 2), "macd": round(macd, 2)})

        elif shares > 0 and crossed_down:
            cash += shares * price
            trades.append({"date": str(date.date()), "action": "SELL",
                           "price": round(price, 2), "macd": round(macd, 2)})
            shares = 0

        equity_curve.append(cash + shares * price)

    final_price = df["close"].iloc[-1]
    final_value = cash + shares * final_price
    return finalize_backtest(initial_capital, final_value, trades, equity_curve, "MACD Crossover")


def run_confidence_strategy(df: pd.DataFrame, symbol: str,
                            buy_threshold: float = 65, sell_threshold: float = 35,
                            initial_capital: float = 100000):
    """
    Simulates AI confidence strategy using RSI + price momentum
    as a proxy for the LSTM+sentiment confidence score
    (since historical daily confidence scores aren't stored per day).
    """
    df = df.copy()
    df["rsi"]  = compute_rsi(df["close"])
    df["ma10"] = df["close"].rolling(10).mean()
    df["ma30"] = df["close"].rolling(30).mean()

    # Simulate a confidence-like score from technical features
    df["price_signal"] = np.where(df["ma10"] > df["ma30"], 1, 0)
    df["rsi_signal"]   = np.where(df["rsi"] < 40, 1, np.where(df["rsi"] > 60, -1, 0))
    df["sim_confidence"] = 50 + (df["price_signal"] * 20) + (df["rsi_signal"] * 15)
    df["sim_confidence"] = df["sim_confidence"].clip(0, 100)

    cash, shares = initial_capital, 0
    trades, equity_curve = [], []

    for i in range(31, len(df)):
        price      = df["close"].iloc[i]
        confidence = df["sim_confidence"].iloc[i]
        date       = df["date"].iloc[i]

        if pd.isna(confidence):
            equity_curve.append(cash + shares * price)
            continue

        if shares == 0 and confidence >= buy_threshold:
            shares = int(cash // price)
            if shares > 0:
                cash -= shares * price
                trades.append({"date": str(date.date()), "action": "BUY",
                               "price": round(price, 2), "confidence": round(confidence, 1)})

        elif shares > 0 and confidence <= sell_threshold:
            cash += shares * price
            trades.append({"date": str(date.date()), "action": "SELL",
                           "price": round(price, 2), "confidence": round(confidence, 1)})
            shares = 0

        equity_curve.append(cash + shares * price)

    final_price = df["close"].iloc[-1]
    final_value = cash + shares * final_price
    return finalize_backtest(initial_capital, final_value, trades, equity_curve, "AI Confidence Strategy")


def run_buy_hold(df: pd.DataFrame, initial_capital: float = 100000):
    """Benchmark — simple buy and hold for comparison."""
    first_price = df["close"].iloc[0]
    last_price  = df["close"].iloc[-1]
    shares      = int(initial_capital // first_price)
    cash        = initial_capital - shares * first_price
    final_value = cash + shares * last_price

    equity_curve = [cash + shares * p for p in df["close"]]

    return finalize_backtest(initial_capital, final_value,
                             [{"date": str(df["date"].iloc[0].date()), "action": "BUY",
                               "price": round(first_price, 2)}],
                             equity_curve, "Buy & Hold")


def finalize_backtest(initial_capital, final_value, trades, equity_curve, strategy_name):
    total_return = round(float((final_value - initial_capital) / initial_capital) * 100, 2)

    equity_series = pd.Series(equity_curve)
    daily_returns = equity_series.pct_change().dropna()
    sharpe        = compute_sharpe(daily_returns)
    max_drawdown  = compute_max_drawdown(equity_curve)

    # Win rate calculation — pair BUY/SELL trades
    completed_trades = []
    buy_price = None
    for t in trades:
        if t["action"] == "BUY":
            buy_price = t["price"]
        elif t["action"] == "SELL" and buy_price is not None:
            pnl_pct = round(((t["price"] - buy_price) / buy_price) * 100, 2)
            completed_trades.append(pnl_pct)
            buy_price = None

    wins      = sum(1 for p in completed_trades if p > 0)
    total_cp  = len(completed_trades)
    win_rate  = round((wins / total_cp) * 100, 2) if total_cp > 0 else 0.0
    avg_pnl   = round(float(np.mean(completed_trades)), 2) if completed_trades else 0.0

    # Convert trades list — ensure every value is native Python type
    clean_trades = []
    for t in trades[-10:]:
        clean_t = {}
        for k, v in t.items():
            if isinstance(v, (np.integer,)):
                clean_t[k] = int(v)
            elif isinstance(v, (np.floating,)):
                clean_t[k] = float(v)
            else:
                clean_t[k] = v
        clean_trades.append(clean_t)

    return {
        "strategy":          strategy_name,
        "initial_capital":   float(initial_capital),
        "final_value":       round(float(final_value), 2),
        "total_return_pct":  total_return,
        "total_trades":      int(len(trades)),
        "completed_trades":  int(total_cp),
        "win_rate":          float(win_rate),
        "avg_trade_pnl_pct": avg_pnl,
        "max_drawdown_pct":  float(max_drawdown),
        "sharpe_ratio":      float(sharpe),
        "trades":            clean_trades,
        "equity_curve":      [round(float(v), 2) for v in equity_curve[::5]],
    }

def run_full_backtest(symbol: str, strategy: str = "all", initial_capital: float = 100000):
    df = load_price_history(symbol)

    if len(df) < 60:
        return {"error": "Not enough historical data for backtesting."}

    results = {}

    if strategy in ["rsi", "all"]:
        results["rsi"] = run_rsi_strategy(df, initial_capital=initial_capital)

    if strategy in ["macd", "all"]:
        results["macd"] = run_macd_strategy(df, initial_capital=initial_capital)

    if strategy in ["confidence", "all"]:
        results["confidence"] = run_confidence_strategy(df, symbol, initial_capital=initial_capital)

    if strategy in ["buyhold", "all"]:
        results["buyhold"] = run_buy_hold(df, initial_capital=initial_capital)

    results["symbol"]     = symbol
    results["period"]     = {
        "start": str(df["date"].iloc[0].date()),
        "end":   str(df["date"].iloc[-1].date()),
        "days":  len(df),
    }

    return results


if __name__ == "__main__":
    result = run_full_backtest("RELIANCE.NS")
    import json
    print(json.dumps(result, indent=2, default=str))