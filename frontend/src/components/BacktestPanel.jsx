// BacktestPanel.jsx — shown inside the Trade tab of each stock
import React, { useState } from 'react';
import { fetchBacktest } from '../services/api';
import { colors, shadow } from '../styles/theme';

// ─── Strategy definitions ────────────────────────────────────────────────────
const STRATEGIES = [
  {
    id:      'rsi',
    label:   'RSI Strategy',
    icon:    '📊',
    short:   'Buy oversold, sell overbought',
    explain: 'Bought when RSI dropped below 30 (stock considered oversold / cheap) and sold when RSI rose above 70 (considered overbought). Pure technical signal — no fundamentals used.',
  },
  {
    id:      'macd',
    label:   'MACD Crossover',
    icon:    '📈',
    short:   'Trend-following signals',
    explain: 'Bought when the MACD line crossed above the signal line (bullish momentum) and sold on the reverse crossover. Works best in trending markets, struggles when prices move sideways.',
  },
  {
    id:      'confidence',
    label:   'AI Confidence',
    icon:    '🤖',
    short:   'AI-driven entry/exit',
    explain: 'Used a simulated confidence score built from moving average trend + RSI as a proxy for the LSTM+FinBERT model. Buys when score ≥ 65, exits when score ≤ 35.',
  },
  {
    id:      'buyhold',
    label:   'Buy & Hold',
    icon:    '💎',
    short:   'Benchmark — beat this to win',
    explain: 'Bought on day one and held through the entire period. This is the benchmark. If a strategy cannot beat simple Buy & Hold, it adds no value over doing nothing.',
  },
];

// ─── Plain-English verdict ────────────────────────────────────────────────────
const getVerdict = (r, buyHold) => {
  const ret   = r.total_return_pct;
  const bhRet = buyHold?.total_return_pct;

  if (ret > 20)  return { emoji: '🚀', text: `Strong result — ${ret}% return beats most savings instruments.`, color: '#16a34a' };
  if (ret > 0)   return { emoji: '✅', text: `Modest gain of ${ret}%. Positive, but check if it beat Buy & Hold.`, color: '#2563eb' };
  if (ret === 0) return { emoji: '➖', text: 'Broke even. No gain, no loss over the period.', color: '#6b7280' };
  return { emoji: '⚠️', text: `Lost ${Math.abs(ret)}% over the period. This strategy didn't work well for this stock.`, color: '#dc2626' };
};

// ─── Metric card (3 only — most important) ───────────────────────────────────
const MetricCard = ({ label, value, color, suffix = '', tooltip }) => (
  <div
    title={tooltip}
    style={{
      padding: '14px 12px',
      borderRadius: 10,
      background: colors.bgSection,
      border: `1px solid ${colors.border}`,
      textAlign: 'center',
      cursor: tooltip ? 'help' : 'default',
    }}
  >
    <p style={{
      fontSize: 10, color: colors.textMuted, marginBottom: 6,
      textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 6px',
    }}>
      {label}
    </p>
    <p style={{ fontSize: 20, fontWeight: 800, color: color || colors.text, margin: 0 }}>
      {value}{suffix}
    </p>
    {tooltip && (
      <p style={{ fontSize: 10, color: colors.textLight, marginTop: 4, margin: '4px 0 0' }}>
        ⓘ hover for info
      </p>
    )}
  </div>
);

// ─── Equity curve SVG ────────────────────────────────────────────────────────
const EquityChart = ({ data, initialCapital, finalValue }) => {
  if (!data || data.length < 2) return null;

  const max   = Math.max(...data);
  const min   = Math.min(...data);
  const range = max - min || 1;
  const W = 600, H = 130, PAD = 12;

  const pts = data.map((v, i) => {
    const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const y = H - PAD - ((v - min) / range) * (H - PAD * 2);
    return `${x},${y}`;
  }).join(' ');

  const isUp    = data[data.length - 1] >= data[0];
  const stroke  = isUp ? '#16a34a' : '#dc2626';
  const fill    = isUp ? '#bbf7d0' : '#fecaca';

  // Start and end label positions
  const firstX  = PAD;
  const firstY  = H - PAD - ((data[0] - min) / range) * (H - PAD * 2);
  const lastX   = W - PAD;
  const lastY   = H - PAD - ((data[data.length - 1] - min) / range) * (H - PAD * 2);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 130 }}>
        {/* Fill area */}
        <polyline
          points={`${PAD},${H - PAD} ${pts} ${W - PAD},${H - PAD}`}
          fill={fill}
          opacity="0.4"
          stroke="none"
        />
        {/* Line */}
        <polyline
          points={pts}
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Start dot */}
        <circle cx={firstX} cy={firstY} r="4" fill={stroke} opacity="0.7" />
        {/* End dot */}
        <circle cx={lastX} cy={lastY} r="5" fill={stroke} />
      </svg>

      {/* Start / end labels below chart */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontSize: 11, color: colors.textMuted }}>
          Start: ₹{initialCapital?.toLocaleString('en-IN')}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, color: isUp ? '#16a34a' : '#dc2626' }}>
          End: ₹{finalValue?.toLocaleString('en-IN')}
        </span>
      </div>
    </div>
  );
};

// ─── Trade row with P&L ───────────────────────────────────────────────────────
const TradeRows = ({ trades }) => {
  if (!trades || trades.length === 0) {
    return (
      <p style={{ fontSize: 12, color: colors.textLight, fontStyle: 'italic' }}>
        No trades were generated by this strategy in the period.
      </p>
    );
  }

  // Pair BUY/SELL to show P&L
  const paired = [];
  let pendingBuy = null;

  for (const t of trades) {
    if (t.action === 'BUY') {
      pendingBuy = t;
    } else if (t.action === 'SELL' && pendingBuy) {
      const pnl = (((t.price - pendingBuy.price) / pendingBuy.price) * 100).toFixed(1);
      paired.push({ buy: pendingBuy, sell: t, pnl: parseFloat(pnl) });
      pendingBuy = null;
    }
  }

  // If last trade is an open BUY with no SELL, show it alone
  if (pendingBuy) {
    paired.push({ buy: pendingBuy, sell: null, pnl: null });
  }

  // If no pairs formed (e.g. only SELLs in last 10), fall back to raw rows
  if (paired.length === 0) {
    return trades.map((t, i) => (
      <div key={i} style={rowStyle}>
        <span style={{ fontWeight: 700, color: t.action === 'BUY' ? '#16a34a' : '#dc2626', minWidth: 38 }}>
          {t.action}
        </span>
        <span style={{ color: colors.textMuted, fontSize: 11 }}>{t.date}</span>
        <span style={{ fontWeight: 600 }}>₹{t.price?.toLocaleString('en-IN')}</span>
      </div>
    ));
  }

  return paired.map((pair, i) => (
    <div key={i} style={{ ...rowStyle, flexWrap: 'wrap', gap: 6 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1, minWidth: 200 }}>
        <span style={{ fontWeight: 700, color: '#16a34a', fontSize: 11, minWidth: 34 }}>BUY</span>
        <span style={{ fontSize: 11, color: colors.textMuted }}>{pair.buy.date}</span>
        <span style={{ fontWeight: 600, fontSize: 12 }}>₹{pair.buy.price?.toLocaleString('en-IN')}</span>
      </div>

      {pair.sell ? (
        <>
          <span style={{ color: colors.textLight, fontSize: 11 }}>→</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1, minWidth: 200 }}>
            <span style={{ fontWeight: 700, color: '#dc2626', fontSize: 11, minWidth: 34 }}>SELL</span>
            <span style={{ fontSize: 11, color: colors.textMuted }}>{pair.sell.date}</span>
            <span style={{ fontWeight: 600, fontSize: 12 }}>₹{pair.sell.price?.toLocaleString('en-IN')}</span>
          </div>
          <span style={{
            fontWeight: 800, fontSize: 12,
            color: pair.pnl >= 0 ? '#16a34a' : '#dc2626',
            minWidth: 52, textAlign: 'right',
          }}>
            {pair.pnl >= 0 ? '+' : ''}{pair.pnl}%
          </span>
        </>
      ) : (
        <span style={{ fontSize: 11, color: '#f59e0b', fontStyle: 'italic' }}>
          Position still open
        </span>
      )}
    </div>
  ));
};

const rowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '9px 12px',
  borderRadius: 7,
  background: colors.bgSection,
  border: `1px solid ${colors.border}`,
  fontSize: 12,
  marginBottom: 5,
};

// ─── Main component ───────────────────────────────────────────────────────────
const BacktestPanel = ({ symbol }) => {
  const [selected,  setSelected]  = useState('rsi');
  const [results,   setResults]   = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [hasRun,    setHasRun]    = useState(false);
  const [error,     setError]     = useState(null);
  const [showExtra, setShowExtra] = useState(false);

  const runBacktest = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBacktest(symbol, 'all');
      setResults(res.data);
      setHasRun(true);
      setShowExtra(false);
    } catch (e) {
      console.error(e);
      setError('Backtest failed. Make sure historical data is loaded for this stock.');
    } finally {
      setLoading(false);
    }
  };

  const current  = results?.[selected];
  const buyHold  = results?.buyhold;
  const verdict  = current ? getVerdict(current, buyHold) : null;
  const strategy = STRATEGIES.find(s => s.id === selected);

  return (
    <div style={{ fontFamily: 'inherit' }}>

      {/* Header row */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', marginBottom: 16,
      }}>
        <p style={{
          fontSize: 13, fontWeight: 700, color: colors.text,
          margin: 0, letterSpacing: '0.01em',
        }}>
          Strategy Backtest — {symbol.replace('.NS', '')}
        </p>
        {results?.period && (
          <span style={{ fontSize: 11, color: colors.textLight }}>
            {results.period.start} → {results.period.end} · {results.period.days} days
          </span>
        )}
      </div>

      {/* ── Pre-run state ── */}
      {!hasRun && (
        <div style={{
          textAlign: 'center', padding: '44px 24px',
          background: colors.bgSection, borderRadius: 12,
          border: `1.5px dashed ${colors.border}`,
        }}>
          <p style={{ fontSize: 30, marginBottom: 10 }}>📈</p>
          <p style={{ fontSize: 14, fontWeight: 700, color: colors.text, marginBottom: 6 }}>
            How would different strategies have performed?
          </p>
          <p style={{ fontSize: 12, color: colors.textMuted, marginBottom: 20, maxWidth: 340, margin: '0 auto 20px' }}>
            Tests RSI, MACD, and AI Confidence strategies against 2 years of real {symbol.replace('.NS', '')} price data — compared to simply buying and holding.
          </p>
          <button onClick={runBacktest} disabled={loading} style={primaryBtnStyle(loading)}>
            {loading ? 'Running…' : 'Run Backtest'}
          </button>
          {error && <p style={{ fontSize: 12, color: '#dc2626', marginTop: 12 }}>{error}</p>}
        </div>
      )}

      {/* ── Post-run state ── */}
      {hasRun && (
        <>
          {/* Strategy selector tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 18, overflowX: 'auto', paddingBottom: 2 }}>
            {STRATEGIES.map(s => {
              const res     = results?.[s.id];
              const ret     = res?.total_return_pct;
              const isActive = selected === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => { setSelected(s.id); setShowExtra(false); }}
                  style={{
                    padding: '10px 14px', borderRadius: 10, flexShrink: 0,
                    border: `1.5px solid ${isActive ? colors.primary : colors.border}`,
                    background: isActive ? colors.primaryLight : '#fff',
                    cursor: 'pointer', minWidth: 120, textAlign: 'left',
                    transition: 'all 0.15s',
                  }}
                >
                  <p style={{ fontSize: 15, margin: '0 0 2px' }}>{s.icon}</p>
                  <p style={{
                    fontSize: 11, fontWeight: 700, margin: '0 0 2px',
                    color: isActive ? colors.primary : colors.text,
                  }}>
                    {s.label}
                  </p>
                  {ret !== undefined && (
                    <p style={{
                      fontSize: 11, fontWeight: 800, margin: 0,
                      color: ret >= 0 ? '#16a34a' : '#dc2626',
                    }}>
                      {ret >= 0 ? '+' : ''}{ret}%
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {current && (
            <>
              {/* Strategy explainer */}
              <div style={{
                padding: '10px 14px', borderRadius: 8, marginBottom: 16,
                background: '#f0f9ff', border: '1px solid #bae6fd',
              }}>
                <p style={{ fontSize: 12, color: '#0369a1', margin: 0, lineHeight: 1.5 }}>
                  <strong>How it works:</strong> {strategy.explain}
                </p>
              </div>

              {/* Verdict banner */}
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '12px 14px', borderRadius: 10, marginBottom: 16,
                background: '#f9fafb', border: `1px solid ${colors.border}`,
              }}>
                <span style={{ fontSize: 20 }}>{verdict.emoji}</span>
                <p style={{ fontSize: 13, color: verdict.color, fontWeight: 600, margin: 0, lineHeight: 1.5 }}>
                  {verdict.text}
                </p>
              </div>

              {/* 3 key metrics */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10, marginBottom: 16,
              }}>
                <MetricCard
                  label="Total Return"
                  value={`${current.total_return_pct >= 0 ? '+' : ''}${current.total_return_pct}`}
                  suffix="%"
                  color={current.total_return_pct >= 0 ? '#16a34a' : '#dc2626'}
                  tooltip="How much the strategy gained or lost as a percentage of the starting ₹1,00,000"
                />
                <MetricCard
                  label="Win Rate"
                  value={current.win_rate}
                  suffix="%"
                  color={current.win_rate >= 50 ? '#16a34a' : '#f59e0b'}
                  tooltip="Percentage of completed BUY→SELL trades that were profitable"
                />
                <MetricCard
                  label="Max Drawdown"
                  value={`-${current.max_drawdown_pct}`}
                  suffix="%"
                  color="#dc2626"
                  tooltip="The worst peak-to-trough drop during the period — how much you could have lost at the worst point"
                />
              </div>

              {/* Show/hide extra metrics */}
              <button
                onClick={() => setShowExtra(v => !v)}
                style={ghostBtnStyle}
              >
                {showExtra ? '▲ Hide details' : '▼ Show Sharpe ratio & trade count'}
              </button>

              {showExtra && (
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 10, marginBottom: 16, marginTop: 10,
                }}>
                  <MetricCard
                    label="Sharpe Ratio"
                    value={current.sharpe_ratio}
                    color={current.sharpe_ratio >= 1 ? '#16a34a' : '#f59e0b'}
                    tooltip="Risk-adjusted return. Above 1.0 is good — means you were rewarded well for the risk taken"
                  />
                  <MetricCard
                    label="Total Trades"
                    value={current.total_trades}
                    color={colors.primary}
                    tooltip="How many BUY and SELL orders this strategy placed over the 2-year period"
                  />
                </div>
              )}

              {/* Equity curve */}
              <div style={{
                padding: '14px 16px', borderRadius: 10,
                border: `1px solid ${colors.border}`,
                background: '#fff', marginBottom: 16,
              }}>
                <p style={{
                  fontSize: 11, color: colors.textMuted, marginBottom: 10,
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                }}>
                  Portfolio value over time
                </p>
                <EquityChart
                  data={current.equity_curve}
                  initialCapital={current.initial_capital}
                  finalValue={current.final_value}
                />
              </div>

              {/* vs Buy & Hold comparison */}
              {buyHold && selected !== 'buyhold' && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '12px 14px', borderRadius: 10, marginBottom: 16,
                  background: current.total_return_pct > buyHold.total_return_pct
                    ? '#f0fdf4' : '#fffbeb',
                  border: `1px solid ${current.total_return_pct > buyHold.total_return_pct
                    ? '#86efac' : '#fcd34d'}`,
                }}>
                  <span style={{ fontSize: 20 }}>
                    {current.total_return_pct > buyHold.total_return_pct ? '🏆' : '📉'}
                  </span>
                  <p style={{ fontSize: 12, color: colors.text, margin: 0, lineHeight: 1.6 }}>
                    <strong>{strategy.label}</strong> returned <strong>{current.total_return_pct}%</strong>
                    {' '}vs Buy & Hold's <strong>{buyHold.total_return_pct}%</strong> —{' '}
                    {current.total_return_pct > buyHold.total_return_pct
                      ? 'this strategy beat the benchmark. ✓'
                      : 'simply holding would have done better this period.'}
                  </p>
                </div>
              )}

              {/* Recent trades with P&L */}
              <div style={{ marginBottom: 18 }}>
                <p style={{
                  fontSize: 11, color: colors.textMuted, marginBottom: 10,
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                }}>
                  Recent simulated trades {current.trades.length > 0 && `(last ${current.trades.length})`}
                </p>
                <TradeRows trades={current.trades} />
              </div>

              {/* Re-run button */}
              <button
                onClick={runBacktest}
                disabled={loading}
                style={primaryBtnStyle(loading)}
              >
                {loading ? 'Re-running…' : '↺ Re-run Backtest'}
              </button>

              {error && (
                <p style={{ fontSize: 12, color: '#dc2626', marginTop: 10 }}>{error}</p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

// ─── Shared button styles ────────────────────────────────────────────────────
const primaryBtnStyle = (disabled) => ({
  padding: '10px 22px',
  background: disabled ? '#93c5fd' : '#2563eb',
  border: 'none', borderRadius: 8,
  color: '#fff', fontSize: 13, fontWeight: 700,
  cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background 0.15s',
});

const ghostBtnStyle = {
  padding: '6px 12px',
  background: 'transparent',
  border: `1px solid #e5e7eb`,
  borderRadius: 6, color: '#6b7280',
  fontSize: 11, cursor: 'pointer',
  marginBottom: 4,
};

export default BacktestPanel;