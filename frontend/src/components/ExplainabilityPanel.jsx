// ExplainabilityPanel.jsx — AI Signal Intelligence Panel
// Trading-platform aesthetic: dark header band, data-dense layout,
// professional signal indicators — Zerodha/Bloomberg inspired
import React, { useState, useEffect } from 'react';
import { fetchExplain } from '../services/api';
import { colors } from '../styles/theme';

// ─── Feature metadata ─────────────────────────────────────────────────────────
const FEATURE_META = {
  "RSI Momentum":            { icon: "⚡", short: "RSI" },
  "MACD Trend":              { icon: "〰", short: "MACD" },
  "Moving Average Trend":    { icon: "MA", short: "MA Cross" },
  "Bollinger Band Position": { icon: "BB", short: "Bollinger" },
  "News Sentiment":          { icon: "N",  short: "Sentiment" },
  "Volume Activity":         { icon: "V",  short: "Volume" },
  "5-Day Price Momentum":    { icon: "M",  short: "Momentum" },
};

// ─── Signal strength label ────────────────────────────────────────────────────
const getSignalStrength = (confidence) => {
  if (confidence >= 75) return { label: 'STRONG',  color: '#00c076' };
  if (confidence >= 55) return { label: 'MODERATE', color: '#f0a500' };
  return                       { label: 'WEAK',    color: '#ff5252' };
};

// ─── Confidence arc (SVG) ────────────────────────────────────────────────────
const ConfidenceArc = ({ score, signal }) => {
  const r = 38, cx = 52, cy = 52;
  const circumference = Math.PI * r; // half circle
  const pct   = Math.min(Math.max(score, 0), 100) / 100;
  const dash  = pct * circumference;
  const color = signal === 'BUY' ? '#00c076' : signal === 'SELL' ? '#ff5252' : '#f0a500';

  return (
    <svg width="104" height="62" viewBox="0 0 104 62">
      {/* Track */}
      <path
        d={`M 8 52 A ${r} ${r} 0 0 1 96 52`}
        fill="none" stroke="#1e2530" strokeWidth="7" strokeLinecap="round"
      />
      {/* Progress */}
      <path
        d={`M 8 52 A ${r} ${r} 0 0 1 96 52`}
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        style={{ transition: 'stroke-dasharray 1s ease' }}
      />
      {/* Score */}
      <text x="52" y="46" textAnchor="middle"
        fill={color} fontSize="16" fontWeight="800" fontFamily="monospace">
        {score}
      </text>
      <text x="52" y="58" textAnchor="middle"
        fill="#6b7280" fontSize="8" fontFamily="monospace" letterSpacing="1">
        CONFIDENCE
      </text>
    </svg>
  );
};

// ─── Single feature row ───────────────────────────────────────────────────────
const FeatureRow = ({ item, maxAbs, index, expanded, onToggle }) => {
  const [animated, setAnimated] = useState(false);
  const isPos    = item.contribution >= 0;
  const widthPct = maxAbs > 0 ? (Math.abs(item.contribution) / maxAbs) * 100 : 0;
  const meta     = FEATURE_META[item.feature] || { icon: '·', short: item.feature };
  const barColor = isPos ? '#00c076' : '#ff5252';
  const bgColor  = isPos ? 'rgba(0,192,118,0.08)' : 'rgba(255,82,82,0.08)';

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 60 * index + 100);
    return () => clearTimeout(t);
  }, [index]);

  return (
    <div>
      <div
        onClick={onToggle}
        style={{
          display: 'grid',
          gridTemplateColumns: '28px 1fr 80px 56px 64px',
          alignItems: 'center',
          gap: 10,
          padding: '9px 14px',
          cursor: 'pointer',
          borderBottom: '1px solid #1a2035',
          transition: 'background 0.12s',
          background: expanded ? '#111827' : 'transparent',
        }}
        onMouseEnter={e => { if (!expanded) e.currentTarget.style.background = '#0d1525'; }}
        onMouseLeave={e => { if (!expanded) e.currentTarget.style.background = 'transparent'; }}
      >
        {/* Icon badge */}
        <div style={{
          width: 24, height: 24, borderRadius: 4,
          background: bgColor,
          border: `1px solid ${barColor}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 9, fontWeight: 800, color: barColor,
          fontFamily: 'monospace', letterSpacing: '-0.5px',
          flexShrink: 0,
        }}>
          {meta.icon}
        </div>

        {/* Feature name + bar */}
        <div>
          <div style={{
            fontSize: 12, fontWeight: 600, color: '#e2e8f0',
            marginBottom: 5, fontFamily: 'monospace',
          }}>
            {item.feature}
          </div>
          {/* Bar track */}
          <div style={{
            height: 4, borderRadius: 2,
            background: '#1e2530',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute',
              top: 0, bottom: 0,
              left: isPos ? '50%' : `${50 - (animated ? widthPct / 2 : 0)}%`,
              width: animated ? `${widthPct / 2}%` : '0%',
              background: barColor,
              borderRadius: 2,
              transition: 'all 0.7s cubic-bezier(0.16,1,0.3,1)',
              boxShadow: `0 0 6px ${barColor}80`,
            }} />
            {/* Center tick */}
            <div style={{
              position: 'absolute', left: '50%', top: 0, bottom: 0,
              width: 1, background: '#2d3748',
            }} />
          </div>
        </div>

        {/* Impact % */}
        <div style={{ textAlign: 'right' }}>
          <span style={{
            fontSize: 11, fontWeight: 700,
            color: '#94a3b8', fontFamily: 'monospace',
          }}>
            {item.impact_pct}%
          </span>
          <div style={{ fontSize: 9, color: '#4b5563', marginTop: 1 }}>WEIGHT</div>
        </div>

        {/* Direction badge */}
        <div style={{ textAlign: 'center' }}>
          <span style={{
            fontSize: 9, fontWeight: 800, letterSpacing: '0.04em',
            padding: '2px 6px', borderRadius: 3,
            background: bgColor,
            color: barColor,
            fontFamily: 'monospace',
            border: `1px solid ${barColor}40`,
          }}>
            {isPos ? '▲ BULL' : '▼ BEAR'}
          </span>
        </div>

        {/* Contribution value */}
        <div style={{ textAlign: 'right' }}>
          <span style={{
            fontSize: 12, fontWeight: 800,
            color: barColor, fontFamily: 'monospace',
          }}>
            {isPos ? '+' : ''}{item.contribution.toFixed(3)}
          </span>
        </div>
      </div>

      {/* Expanded description */}
      {expanded && (
        <div style={{
          padding: '10px 14px 12px 52px',
          background: '#0d1525',
          borderBottom: '1px solid #1a2035',
        }}>
          <p style={{
            fontSize: 11, color: '#94a3b8',
            lineHeight: 1.6, margin: 0,
            fontFamily: 'system-ui, sans-serif',
          }}>
            {item.description}
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Stat pill ────────────────────────────────────────────────────────────────
const StatPill = ({ label, value, valueColor }) => (
  <div style={{
    padding: '8px 14px',
    background: '#0d1525',
    border: '1px solid #1e2a3a',
    borderRadius: 6,
    minWidth: 90,
  }}>
    <div style={{
      fontSize: 9, color: '#4b5563', fontFamily: 'monospace',
      letterSpacing: '0.06em', marginBottom: 3, textTransform: 'uppercase',
    }}>
      {label}
    </div>
    <div style={{
      fontSize: 14, fontWeight: 800,
      color: valueColor || '#e2e8f0',
      fontFamily: 'monospace',
    }}>
      {value}
    </div>
  </div>
);

// ─── Loading skeleton ─────────────────────────────────────────────────────────
const Skeleton = () => (
  <div style={{ padding: '20px 0' }}>
    {[1,2,3,4].map(i => (
      <div key={i} style={{
        height: 44, margin: '4px 0', borderRadius: 4,
        background: 'linear-gradient(90deg, #0d1525 25%, #1a2035 50%, #0d1525 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.4s infinite',
        opacity: 1 - i * 0.15,
      }} />
    ))}
    <style>{`
      @keyframes shimmer {
        0%   { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
    `}</style>
  </div>
);

// ─── Main panel ───────────────────────────────────────────────────────────────
const ExplainabilityPanel = ({ symbol }) => {
  const [data,        setData]        = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(false);
  const [expandedIdx, setExpandedIdx] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(false);
    setExpandedIdx(null);
    fetchExplain(symbol)
      .then(r => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [symbol]);

  const ticker   = symbol.replace('.NS', '');
  const isUp     = data?.expected_move_pct >= 0;
  const signal   = isUp ? 'BUY' : 'SELL';
  const strength = data ? getSignalStrength(data.confidence_score) : null;
  const maxAbs   = data
    ? Math.max(...data.contributions.map(c => Math.abs(c.contribution)))
    : 1;

  // Bull/bear split count
  const bullCount = data?.contributions.filter(c => c.contribution > 0).length || 0;
  const bearCount = data?.contributions.filter(c => c.contribution < 0).length || 0;

  return (
    <div style={{
      background: '#080f1a',
      borderRadius: 10,
      border: '1px solid #1a2540',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>

      {/* ── Dark header band ── */}
      <div style={{
        background: 'linear-gradient(135deg, #0d1525 0%, #111d2e 100%)',
        borderBottom: '1px solid #1a2540',
        padding: '16px 18px',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
        }}>

          {/* Left: title + timestamp */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: '#00c076',
                boxShadow: '0 0 6px #00c076',
                animation: 'pulse 2s infinite',
              }} />
              <span style={{
                fontSize: 10, fontWeight: 700, color: '#00c076',
                letterSpacing: '0.1em', fontFamily: 'monospace',
              }}>
                LIVE · AI SIGNAL ANALYSIS
              </span>
            </div>
            <h3 style={{
              fontSize: 15, fontWeight: 700, color: '#f1f5f9',
              margin: 0, letterSpacing: '0.01em',
            }}>
              {ticker} — Why is the model {isUp ? 'bullish' : 'bearish'}?
            </h3>
            <p style={{ fontSize: 11, color: '#475569', margin: '3px 0 0', fontFamily: 'monospace' }}>
              7 factors · ranked by influence · click any row to expand
            </p>
          </div>

          {/* Right: confidence arc + signal */}
          {data && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ConfidenceArc score={data.confidence_score} signal={signal} />
              <div>
                <div style={{
                  fontSize: 22, fontWeight: 900,
                  color: isUp ? '#00c076' : '#ff5252',
                  fontFamily: 'monospace', letterSpacing: '-1px',
                }}>
                  {isUp ? '▲' : '▼'} {Math.abs(data.expected_move_pct)}%
                </div>
                <div style={{
                  fontSize: 9, color: '#475569',
                  fontFamily: 'monospace', letterSpacing: '0.06em',
                }}>
                  ₹{data.current_price} → ₹{data.predicted_price}
                </div>
                {strength && (
                  <div style={{
                    marginTop: 5,
                    display: 'inline-block',
                    padding: '2px 8px', borderRadius: 3,
                    background: `${strength.color}18`,
                    border: `1px solid ${strength.color}50`,
                    fontSize: 9, fontWeight: 800,
                    color: strength.color, fontFamily: 'monospace',
                    letterSpacing: '0.08em',
                  }}>
                    {strength.label} SIGNAL
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Stat pills row */}
        {data && (
          <div style={{
            display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap',
          }}>
            <StatPill
              label="Net Score"
              value={data.net_contribution >= 0
                ? `+${data.net_contribution.toFixed(3)}`
                : data.net_contribution.toFixed(3)}
              valueColor={data.net_contribution >= 0 ? '#00c076' : '#ff5252'}
            />
            <StatPill
              label="Bullish Factors"
              value={`${bullCount} / 7`}
              valueColor="#00c076"
            />
            <StatPill
              label="Bearish Factors"
              value={`${bearCount} / 7`}
              valueColor="#ff5252"
            />
            <StatPill
              label="Current Price"
              value={`₹${data.current_price}`}
              valueColor="#94a3b8"
            />
            <StatPill
              label="Target Price"
              value={`₹${data.predicted_price}`}
              valueColor={isUp ? '#00c076' : '#ff5252'}
            />
          </div>
        )}
      </div>

      {/* ── Column headers ── */}
      {!loading && !error && data && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: '28px 1fr 80px 56px 64px',
          gap: 10,
          padding: '6px 14px',
          borderBottom: '1px solid #1a2035',
          background: '#0a1020',
        }}>
          {['', 'FACTOR', 'WEIGHT', 'SIGNAL', 'SCORE'].map((h, i) => (
            <div key={i} style={{
              fontSize: 9, fontWeight: 700, color: '#334155',
              fontFamily: 'monospace', letterSpacing: '0.08em',
              textAlign: i >= 2 ? (i === 1 ? 'left' : 'right') : 'left',
            }}>
              {h}
            </div>
          ))}
        </div>
      )}

      {/* ── Content area ── */}
      <div style={{ background: '#080f1a' }}>

        {loading && (
          <div style={{ padding: '0 14px' }}>
            <Skeleton />
          </div>
        )}

        {error && (
          <div style={{
            padding: '40px 20px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 28, marginBottom: 10 }}>📡</div>
            <p style={{ fontSize: 12, color: '#475569', fontFamily: 'monospace' }}>
              INSUFFICIENT DATA — need 35+ days of price history for {ticker}
            </p>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {data.contributions.map((item, i) => (
              <FeatureRow
                key={item.feature}
                item={item}
                maxAbs={maxAbs}
                index={i}
                expanded={expandedIdx === i}
                onToggle={() => setExpandedIdx(expandedIdx === i ? null : i)}
              />
            ))}
          </>
        )}
      </div>

      {/* ── Footer ── */}
      {!loading && !error && data && (
        <div style={{
          padding: '10px 14px',
          background: '#0a1020',
          borderTop: '1px solid #1a2035',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <p style={{
            fontSize: 9, color: '#334155',
            fontFamily: 'monospace', letterSpacing: '0.04em', margin: 0,
          }}>
            COMPUTED FROM LIVE {ticker} DATA · LSTM + FINBERT · NOT FINANCIAL ADVICE
          </p>
          <div style={{
            fontSize: 9, color: '#334155',
            fontFamily: 'monospace',
          }}>
            {bullCount > bearCount ? '▲ NET BULLISH' : bearCount > bullCount ? '▼ NET BEARISH' : '— NEUTRAL'}
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};

export default ExplainabilityPanel;