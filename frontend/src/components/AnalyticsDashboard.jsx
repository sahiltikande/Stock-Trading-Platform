// AnalyticsDashboard.jsx
import React, { useState } from 'react';
import {
  ResponsiveContainer, PieChart, Pie, Cell,
  Tooltip, BarChart, Bar, XAxis, YAxis,
  CartesianGrid,
} from 'recharts';

// ── Design tokens ────────────────────────────────────────────
const C = {
  bg:        '#F7F8FA',
  surface:   '#FFFFFF',
  border:    '#E4E7EC',
  primary:   '#1B4FD8',
  success:   '#0A7C4E',
  danger:    '#C0392B',
  warning:   '#B7600A',
  text:      '#0F1724',
  textSub:   '#4A5568',
  textMuted: '#8A94A6',
  shadow:    '0 1px 3px rgba(15,23,36,0.08)',
  shadowMd:  '0 4px 16px rgba(15,23,36,0.10)',
};

const PALETTE = ['#1B4FD8','#0A7C4E','#B7600A','#7C3AED','#0891B2','#C0392B','#059669','#D97706'];

// ── Reusable atoms ────────────────────────────────────────────

const Card = ({ children, style }) => (
  <div style={{
    background:   C.surface,
    borderRadius: 14,
    border:       `1px solid ${C.border}`,
    boxShadow:    C.shadow,
    padding:      '20px 22px',
    ...style,
  }}>
    {children}
  </div>
);

const SectionLabel = ({ children }) => (
  <p style={{
    fontSize:      11, fontWeight: 700,
    color:         C.textMuted,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom:  14,
  }}>
    {children}
  </p>
);

const Pill = ({ label, color, bg, border }) => (
  <span style={{
    fontSize:     10, fontWeight: 700,
    padding:      '3px 10px', borderRadius: 20,
    background:   bg, color, border: `1px solid ${border}`,
  }}>
    {label}
  </span>
);

// ── Custom tooltip ────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background:   C.surface, borderRadius: 10,
      border:       `1px solid ${C.border}`,
      boxShadow:    C.shadowMd, padding: '10px 14px',
      fontSize:     12, color: C.text,
    }}>
      {label && <p style={{ fontWeight: 700, marginBottom: 4 }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || C.primary }}>
          {p.name}: <strong>₹{Number(p.value).toLocaleString()}</strong>
        </p>
      ))}
    </div>
  );
};

// ── Main component ────────────────────────────────────────────

const AnalyticsDashboard = ({ data }) => {
  const [activeSlice, setActiveSlice] = useState(null);

  if (!data) return (
    <div style={{ padding: 60, textAlign: 'center', color: C.textMuted, fontSize: 13 }}>
      Loading analytics...
    </div>
  );

  const { summary, breakdown = [], allocation = [] } = data;

  const totalInvested  = breakdown.reduce((s, b) => s + (b.invested || 0), 0);
  const totalCurrent   = breakdown.reduce((s, b) => s + (b.current_value || 0), 0);
  const winCount       = breakdown.filter(b => b.pnl > 0).length;
  const lossCount      = breakdown.filter(b => b.pnl < 0).length;
  const winRate        = breakdown.length > 0
    ? Math.round((winCount / breakdown.length) * 100) : 0;
  const lossRate       = breakdown.length > 0
    ? Math.round((lossCount / breakdown.length) * 100) : 0;
  const bestStock      = breakdown.reduce((best, b) =>
    (!best || b.pnl_pct > best.pnl_pct) ? b : best, null);
  const worstStock     = breakdown.reduce((worst, b) =>
    (!worst || b.pnl_pct < worst.pnl_pct) ? b : worst, null);

  const isUp = (summary?.total_pnl ?? 0) >= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Hero card ── */}
      <div style={{
        borderRadius: 16,
        background:   `linear-gradient(135deg, #1B4FD8 0%, #1640B0 60%, #0E2E8A 100%)`,
        padding:      '28px 28px',
        color:        '#fff',
        position:     'relative',
        overflow:     'hidden',
        boxShadow:    '0 8px 32px rgba(27,79,216,0.35)',
      }}>
        {/* Decorative circles */}
        <div style={{
          position: 'absolute', right: -40, top: -40,
          width: 200, height: 200, borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)',
        }} />
        <div style={{
          position: 'absolute', right: 60, bottom: -60,
          width: 140, height: 140, borderRadius: '50%',
          background: 'rgba(255,255,255,0.04)',
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 8, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Total Portfolio Value
            </p>
            <p style={{ fontSize: 36, fontWeight: 900, color: '#fff', letterSpacing: -1 }}>
              ₹{(summary?.current_value ?? 0).toLocaleString('en-IN')}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: isUp ? 'rgba(10,236,140,0.15)' : 'rgba(255,100,100,0.15)',
                border: `1px solid ${isUp ? 'rgba(10,236,140,0.3)' : 'rgba(255,100,100,0.3)'}`,
                borderRadius: 20, padding: '4px 12px',
              }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: isUp ? '#0AEC8C' : '#FF6464' }}>
                  {isUp ? '▲' : '▼'} {Math.abs(summary?.total_pnl_pct ?? 0).toFixed(2)}%
                </span>
              </div>
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>
                {isUp ? '+' : '−'}₹{Math.abs(summary?.total_pnl ?? 0).toLocaleString('en-IN')} total return
              </span>
            </div>
          </div>

          {/* Quick stats */}
          <div style={{ display: 'flex', gap: 20 }}>
            {[
              { label: 'Invested',    value: `₹${totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` },
              { label: 'Win Rate',    value: `${winRate}%` },
              { label: 'Positions',   value: breakdown.length },
              { label: 'Trades',      value: summary?.total_trades ?? 0 },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{s.value}</p>
                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)', marginTop: 3, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 6 metric cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        {[
          {
            label: 'Total P&L',
            value: `${isUp ? '+' : '−'}₹${Math.abs(summary?.total_pnl ?? 0).toLocaleString('en-IN')}`,
            color: isUp ? C.success : C.danger,
            bg:    isUp ? '#ECFAF3' : '#FEF2F0',
            icon:  isUp ? '📈' : '📉',
            sub:   `${isUp ? '+' : ''}${summary?.total_pnl_pct ?? 0}% return`,
          },
          {
            label: 'Winning Positions',
            value: `${winCount} / ${breakdown.length}`,
            color: C.success, bg: '#ECFAF3', icon: '✅',
            sub:   `${winRate}% win rate`,
          },
          {
            label: 'Losing Positions',
            value: `${lossCount} / ${breakdown.length}`,
            color: C.danger, bg: '#FEF2F0', icon: '⚠️',
            sub:   `${lossRate}% loss rate`,
          },
          {
            label: 'Best Performer',
            value: bestStock ? `${bestStock.symbol?.replace('.NS','') ?? '—'}` : '—',
            color: C.success, bg: '#ECFAF3', icon: '🏆',
            sub:   bestStock ? `${bestStock.pnl_pct > 0 ? '+' : ''}${bestStock.pnl_pct?.toFixed(1) ?? 0}% return` : 'No data',
          },
          {
            label: 'Worst Performer',
            value: worstStock ? `${worstStock.symbol?.replace('.NS','') ?? '—'}` : '—',
            color: C.danger, bg: '#FEF2F0', icon: '📉',
            sub:   worstStock ? `${worstStock.pnl_pct?.toFixed(1) ?? 0}% return` : 'No data',
          },
          {
            label: 'Total Trades',
            value: summary?.total_trades ?? 0,
            color: C.primary, bg: '#EEF2FF', icon: '🔄',
            sub:   `${summary?.buy_trades ?? 0} buys · ${summary?.sell_trades ?? 0} sells`,
          },
        ].map((m, i) => (
          <Card key={i} style={{ background: m.bg, border: `1px solid ${m.color}22` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 11, color: C.textMuted, fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {m.label}
                </p>
                <p style={{ fontSize: 20, fontWeight: 800, color: m.color }}>
                  {m.value}
                </p>
                <p style={{ fontSize: 11, color: C.textMuted, marginTop: 4 }}>
                  {m.sub}
                </p>
              </div>
              <span style={{
                fontSize: 22, width: 44, height: 44, borderRadius: 12,
                background: '#fff', display: 'flex', alignItems: 'center',
                justifyContent: 'center', boxShadow: C.shadow, flexShrink: 0,
              }}>
                {m.icon}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Charts row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 16 }}>

        {/* Allocation pie */}
        <Card>
          <SectionLabel>Portfolio Allocation</SectionLabel>
          {allocation.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: C.textMuted, fontSize: 13 }}>
              No holdings yet
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={allocation}
                    dataKey="value"
                    nameKey="symbol"
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={85}
                    paddingAngle={3}
                    onMouseEnter={(_, i) => setActiveSlice(i)}
                    onMouseLeave={() => setActiveSlice(null)}
                  >
                    {allocation.map((_, i) => (
                      <Cell
                        key={i}
                        fill={PALETTE[i % PALETTE.length]}
                        opacity={activeSlice === null || activeSlice === i ? 1 : 0.4}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div style={{
                          background: C.surface, borderRadius: 10,
                          border: `1px solid ${C.border}`,
                          boxShadow: C.shadowMd, padding: '10px 14px',
                        }}>
                          <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                            {d.symbol?.replace('.NS','')}
                          </p>
                          <p style={{ fontSize: 12, color: C.textMuted }}>
                            ₹{Number(d.value).toLocaleString()} · {d.pct}%
                          </p>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {allocation.map((a, i) => (
                  <div
                    key={i}
                    onMouseEnter={() => setActiveSlice(i)}
                    onMouseLeave={() => setActiveSlice(null)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      fontSize: 11, color: C.textSub, cursor: 'default',
                      padding: '3px 8px', borderRadius: 20,
                      background: activeSlice === i ? PALETTE[i % PALETTE.length] + '15' : 'transparent',
                      border: activeSlice === i ? `1px solid ${PALETTE[i % PALETTE.length]}40` : '1px solid transparent',
                    }}
                  >
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: PALETTE[i % PALETTE.length], flexShrink: 0 }} />
                    {a.symbol?.replace('.NS','')} <span style={{ color: C.textMuted }}>({a.pct}%)</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* P&L bar chart */}
        <Card>
          <SectionLabel>P&L By Stock</SectionLabel>
          {breakdown.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: C.textMuted, fontSize: 13 }}>
              No open positions
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={breakdown} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                <XAxis
                  dataKey="symbol"
                  tickFormatter={v => v.replace('.NS','')}
                  tick={{ fill: C.textMuted, fontSize: 11 }}
                  tickLine={false} axisLine={false}
                />
                <YAxis
                  tick={{ fill: C.textMuted, fontSize: 11 }}
                  tickLine={false} axisLine={false}
                  tickFormatter={v => `₹${Math.abs(v) >= 1000 ? (v/1000).toFixed(1)+'k' : v}`}
                  width={50}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="pnl" name="P&L" radius={[6,6,0,0]} maxBarSize={36}>
                  {breakdown.map((b, i) => (
                    <Cell key={i} fill={b.pnl >= 0 ? C.success : C.danger} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* ── Holdings table ── */}
      <Card>
        <SectionLabel>Holdings Breakdown</SectionLabel>
        {breakdown.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: C.textMuted, fontSize: 13 }}>
            No open positions
          </div>
        ) : (
          <div>
            {/* Header */}
            <div style={{
              display:             'grid',
              gridTemplateColumns: '1.5fr 0.8fr 1fr 1fr 1fr 1fr',
              padding:             '8px 12px',
              background:          C.bg,
              borderRadius:        8,
              marginBottom:        6,
            }}>
              {['Stock','Qty','Avg Buy','Current','Value','P&L'].map((h, i) => (
                <p key={i} style={{
                  fontSize:      10, fontWeight: 700,
                  color:         C.textMuted,
                  textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  {h}
                </p>
              ))}
            </div>

            {/* Rows */}
            {breakdown.map((b, i) => {
              const isPos = b.pnl >= 0;
              return (
                <div key={i} style={{
                  display:             'grid',
                  gridTemplateColumns: '1.5fr 0.8fr 1fr 1fr 1fr 1fr',
                  padding:             '12px 12px',
                  borderBottom:        i < breakdown.length - 1 ? `1px solid ${C.border}` : 'none',
                  alignItems:          'center',
                  borderRadius:        i === breakdown.length - 1 ? '0 0 8px 8px' : 0,
                }}>
                  {/* Stock */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8,
                      background: PALETTE[i % PALETTE.length] + '20',
                      border: `1px solid ${PALETTE[i % PALETTE.length]}40`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 800, color: PALETTE[i % PALETTE.length],
                      flexShrink: 0,
                    }}>
                      {b.symbol?.replace('.NS','')[0]}
                    </div>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                        {b.symbol?.replace('.NS','')}
                      </p>
                      <Pill
                        label={isPos ? 'PROFIT' : 'LOSS'}
                        color={isPos ? C.success : C.danger}
                        bg={isPos ? '#ECFAF3' : '#FEF2F0'}
                        border={isPos ? '#A7E3C5' : '#F5B7B1'}
                      />
                    </div>
                  </div>

                  {/* Qty */}
                  <p style={{ fontSize: 13, color: C.text }}>{b.quantity}</p>

                  {/* Avg Buy */}
                  <p style={{ fontSize: 13, color: C.textSub }}>₹{Number(b.avg_buy_price ?? 0).toFixed(2)}</p>

                  {/* Current */}
                  <p style={{ fontSize: 13, fontWeight: 600, color: C.text }}>₹{Number(b.current_price ?? 0).toFixed(2)}</p>

                  {/* Value */}
                  <p style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
                    ₹{Number(b.current_value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </p>

                  {/* P&L */}
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 800, color: isPos ? C.success : C.danger }}>
                      {isPos ? '+' : '−'}₹{Math.abs(Number(b.pnl ?? 0)).toFixed(2)}
                    </p>
                    <p style={{ fontSize: 10, color: isPos ? C.success : C.danger }}>
                      ({isPos ? '+' : ''}{Number(b.pnl_pct ?? 0).toFixed(2)}%)
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ── Trade activity bar ── */}
      <Card>
        <SectionLabel>Trade Activity</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {[
            { label: 'Total Trades', value: summary?.total_trades ?? 0,  color: C.primary, icon: '🔄' },
            { label: 'Buy Orders',   value: summary?.buy_trades   ?? 0,  color: C.success, icon: '📥' },
            { label: 'Sell Orders',  value: summary?.sell_trades  ?? 0,  color: C.danger,  icon: '📤' },
          ].map((t, i) => (
            <div key={i} style={{
              padding:      '14px 16px', borderRadius: 10,
              background:   C.bg, border: `1px solid ${C.border}`,
              display:      'flex', alignItems: 'center', gap: 14,
            }}>
              <span style={{
                fontSize: 22, width: 42, height: 42, borderRadius: 10,
                background: C.surface, display: 'flex', alignItems: 'center',
                justifyContent: 'center', boxShadow: C.shadow, flexShrink: 0,
              }}>
                {t.icon}
              </span>
              <div>
                <p style={{ fontSize: 22, fontWeight: 900, color: t.color }}>{t.value}</p>
                <p style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>{t.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Buy vs Sell ratio bar */}
        {(summary?.total_trades ?? 0) > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: C.success, fontWeight: 700 }}>
                BUY {summary?.buy_trades ?? 0}
              </span>
              <span style={{ fontSize: 11, color: C.danger, fontWeight: 700 }}>
                SELL {summary?.sell_trades ?? 0}
              </span>
            </div>
            <div style={{
              height: 8, borderRadius: 4, background: C.border, overflow: 'hidden',
            }}>
              <div style={{
                height:      '100%',
                width:       `${Math.round(((summary?.buy_trades ?? 0) / (summary?.total_trades ?? 1)) * 100)}%`,
                background:  `linear-gradient(90deg, ${C.success}, #34D399)`,
                borderRadius: 4,
              }} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default AnalyticsDashboard;