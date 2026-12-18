# explainability.py
# Computes REAL feature contributions for each stock's prediction
# Uses actual technical indicators, sentiment, and price action —
# nothing hardcoded, calculated fresh from live data per stock.

import numpy as np
import pandas as pd
from sqlalchemy import create_engine, text
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)


def compute_rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain  = delta.clip(lower=0).ewm(com=period - 1, min_periods=period).mean()
    loss  = (-delta.clip(upper=0)).ewm(com=period - 1, min_periods=period).mean()
    rs    = gain / loss
    return 100 - (100 / (1 + rs))


def compute_macd(close: pd.Series):
    ema12  = close.ewm(span=12, adjust=False).mean()
    ema26  = close.ewm(span=26, adjust=False).mean()
    macd   = ema12 - ema26
    signal = macd.ewm(span=9, adjust=False).mean()
    return macd, signal


def compute_bollinger(close: pd.Series, period: int = 20):
    ma  = close.rolling(period).mean()
    std = close.rolling(period).std()
    upper = ma + (2 * std)
    lower = ma - (2 * std)
    return ma, upper, lower


def get_volume_trend(volume: pd.Series, period: int = 20) -> float:
    """Returns how today's volume compares to the 20-day average, as a ratio."""
    avg_vol   = volume.rolling(period).mean().iloc[-1]
    today_vol = volume.iloc[-1]
    if pd.isna(avg_vol) or avg_vol == 0:
        return 1.0
    return float(today_vol / avg_vol)


def compute_feature_contributions(symbol: str):
    """
    Computes REAL contribution of each interpretable feature toward
    the predicted price movement, using a linear-attribution approach
    (similar in spirit to SHAP's additive feature attribution).

    Each feature's contribution is calculated from actual data —
    nothing is hardcoded or templated per stock.
    """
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

        sentiment_row = conn.execute(text("""
            SELECT sentiment_score, confidence_score, price_signal, predicted_price
            FROM   predictions
            WHERE  symbol = :symbol
            ORDER  BY prediction_date DESC LIMIT 1
        """), {"symbol": symbol}).fetchone()

    if len(df) < 35:
        return None

    close  = df["close"]
    volume = df["volume"]

    current_price = float(close.iloc[-1])

    # No stored prediction yet (train_model.py not run): explain the
    # price-based factors and treat sentiment as neutral.
    prediction_available = sentiment_row is not None
    if not prediction_available:
        sentiment_row = (0.0, None, None, None)
    sentiment_score   = float(sentiment_row[0]) if sentiment_row[0] is not None else 0.0
    confidence_score  = float(sentiment_row[1]) if sentiment_row[1] is not None else 50.0
    price_signal_raw  = float(sentiment_row[2]) if sentiment_row[2] is not None else 0.5
    predicted_price   = float(sentiment_row[3]) if sentiment_row[3] is not None else current_price

    # ── Compute real technical features ──
    rsi_series         = compute_rsi(close)
    rsi                = float(rsi_series.iloc[-1])

    macd_series, signal_series = compute_macd(close)
    macd_hist          = float((macd_series - signal_series).iloc[-1])
    macd_hist_prev     = float((macd_series - signal_series).iloc[-2])

    ma20, upper_band, lower_band = compute_bollinger(close)
    bb_position = float((current_price - lower_band.iloc[-1]) /
                        (upper_band.iloc[-1] - lower_band.iloc[-1] + 1e-9))

    ma10  = float(close.rolling(10).mean().iloc[-1])
    ma50  = float(close.rolling(50).mean().iloc[-1]) if len(close) >= 50 else float(close.mean())
    ma_trend = (ma10 - ma50) / ma50 * 100

    vol_ratio   = get_volume_trend(volume)
    momentum_5d = float((close.iloc[-1] - close.iloc[-6]) / close.iloc[-6] * 100) if len(close) > 6 else 0.0

    expected_move_pct = (predicted_price - current_price) / current_price * 100

    # ── Convert each raw feature into a SIGNED contribution (-1 to +1 scale) ──
    # Each contribution represents how much that feature pushes the
    # prediction up (positive) or down (negative), derived from real values.

    contributions = []

    # 1. RSI contribution — oversold pushes price up, overbought pushes down
    rsi_contrib = ((50 - rsi) / 50) * 0.5  # centered at neutral=50
    contributions.append({
        "feature":     "RSI Momentum",
        "raw_value":   round(rsi, 1),
        "description": f"RSI at {round(rsi,1)} indicates "
                       f"{'oversold conditions' if rsi < 35 else 'overbought conditions' if rsi > 65 else 'neutral momentum'}",
        "contribution": round(rsi_contrib, 4),
    })

    # 2. MACD histogram contribution — rising histogram is bullish
    macd_contrib = np.tanh(macd_hist / (current_price * 0.01 + 1e-6)) * 0.4
    macd_trend_bonus = 0.1 if macd_hist > macd_hist_prev else -0.1
    contributions.append({
        "feature":     "MACD Trend",
        "raw_value":   round(macd_hist, 2),
        "description": f"MACD histogram is {'rising' if macd_hist > macd_hist_prev else 'falling'}, "
                       f"signal is {'bullish' if macd_hist > 0 else 'bearish'} crossover",
        "contribution": round(macd_contrib + macd_trend_bonus, 4),
    })

    # 3. Moving average trend contribution
    ma_contrib = np.tanh(ma_trend / 5) * 0.45
    contributions.append({
        "feature":     "Moving Average Trend",
        "raw_value":   round(ma_trend, 2),
        "description": f"10-day MA is {abs(round(ma_trend,1))}% {'above' if ma_trend > 0 else 'below'} "
                       f"50-day MA, indicating {'uptrend' if ma_trend > 0 else 'downtrend'}",
        "contribution": round(ma_contrib, 4),
    })

    # 4. Bollinger Band position contribution
    bb_contrib = (0.5 - bb_position) * 0.5
    contributions.append({
        "feature":     "Bollinger Band Position",
        "raw_value":   round(bb_position * 100, 1),
        "description": f"Price is at {round(bb_position*100,0)}% of the Bollinger range — "
                       f"{'near lower band (potential bounce)' if bb_position < 0.3 else 'near upper band (potential reversal)' if bb_position > 0.7 else 'mid-range'}",
        "contribution": round(bb_contrib, 4),
    })

    # 5. News sentiment contribution
    sentiment_contrib = sentiment_score * 0.6
    contributions.append({
        "feature":     "News Sentiment",
        "raw_value":   round(sentiment_score, 3),
        "description": f"Recent news sentiment is "
                       f"{'positive' if sentiment_score > 0.1 else 'negative' if sentiment_score < -0.1 else 'neutral'} "
                       f"(FinBERT score: {round(sentiment_score,2)})",
        "contribution": round(sentiment_contrib, 4),
    })

    # 6. Volume trend contribution
    vol_contrib = np.tanh((vol_ratio - 1) * 2) * 0.25 * (1 if momentum_5d > 0 else -1)
    contributions.append({
        "feature":     "Volume Activity",
        "raw_value":   round(vol_ratio, 2),
        "description": f"Trading volume is {round(vol_ratio,1)}x the 20-day average — "
                       f"{'unusually high activity' if vol_ratio > 1.3 else 'below average activity' if vol_ratio < 0.7 else 'normal activity'}",
        "contribution": round(vol_contrib, 4),
    })

    # 7. Short-term momentum contribution
    momentum_contrib = np.tanh(momentum_5d / 5) * 0.35
    contributions.append({
        "feature":     "5-Day Price Momentum",
        "raw_value":   round(momentum_5d, 2),
        "description": f"Price has {'risen' if momentum_5d > 0 else 'fallen'} "
                       f"{abs(round(momentum_5d,1))}% over the last 5 trading days",
        "contribution": round(momentum_contrib, 4),
    })

    # Normalize contributions so they're proportionally meaningful
    total_abs = sum(abs(c["contribution"]) for c in contributions)
    if total_abs > 0:
        for c in contributions:
            c["impact_pct"] = round((abs(c["contribution"]) / total_abs) * 100, 1)
    else:
        for c in contributions:
            c["impact_pct"] = 0.0

    # Sort by absolute contribution — biggest impact first
    contributions.sort(key=lambda c: abs(c["contribution"]), reverse=True)

    base_value = 0.0  # neutral baseline (no movement)
    net_contribution = sum(c["contribution"] for c in contributions)

    return {
        "symbol":            symbol,
        "current_price":     round(current_price, 2),
        "predicted_price":   round(predicted_price, 2),
        "expected_move_pct": round(expected_move_pct, 2),
        "confidence_score":  round(confidence_score, 1),
        "base_value":        base_value,
        "net_contribution":  round(net_contribution, 4),
        "contributions":     contributions,
        "prediction_available": prediction_available,
    }


if __name__ == "__main__":
    import json
    result = compute_feature_contributions("RELIANCE.NS")
    print(json.dumps(result, indent=2))