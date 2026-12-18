// SupportPages.jsx
import React, { useState } from 'react';
import { colors, card, shadow } from '../styles/theme';
import { raiseTicket, apiError } from '../services/api';

const Input = ({ label, type='text', placeholder, value, onChange, rows }) => (
  <div style={{ marginBottom: 14 }}>
    <label style={{ fontSize: 12, fontWeight: 600, color: colors.textMuted,
                    display: 'block', marginBottom: 5 }}>
      {label}
    </label>
    {rows ? (
      <textarea
        rows={rows} placeholder={placeholder} value={value}
        onChange={onChange}
        style={{
          width: '100%', padding: '10px 12px',
          border: `1px solid ${colors.border}`, borderRadius: 8,
          fontSize: 13, color: colors.text,
          background: '#fafafa', resize: 'vertical',
          fontFamily: 'inherit',
        }}
      />
    ) : (
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={onChange}
        style={{
          width: '100%', padding: '10px 12px',
          border: `1px solid ${colors.border}`, borderRadius: 8,
          fontSize: 13, color: colors.text, background: '#fafafa',
        }}
      />
    )}
  </div>
);

// ── Help Page ────────────────────────────────────────
export const HelpPage = () => {
  const faqs = [
    { q: 'What is NeuroTrade AI?',
      a: 'NeuroTrade AI is an AI-powered stock intelligence platform that uses LSTM neural networks and FinBERT sentiment analysis to predict stock prices and provide trading signals.' },
    { q: 'How is the confidence score calculated?',
      a: 'The confidence score combines 60% weight on the LSTM price prediction signal and 40% on the FinBERT news sentiment score, giving a 0-100 composite rating.' },
    { q: 'What is paper trading?',
      a: 'Paper trading is simulated trading with virtual money (Rs.1,00,000 starting balance). You can practice buying and selling stocks without any real financial risk.' },
    { q: 'What do RSI, MACD, and Bollinger Bands mean?',
      a: 'RSI measures momentum (above 70 = overbought, below 30 = oversold). MACD shows trend direction. Bollinger Bands show price volatility and potential breakout zones.' },
    { q: 'How do price alerts work?',
      a: 'You can set alerts for when a stock goes above or below a target price. The alert will be marked as triggered the next time the system checks prices.' },
    { q: 'Is my data safe?',
      a: 'All data is stored locally on your machine in PostgreSQL. No trading data or personal information is sent to external servers.' },
  ];

  const [open, setOpen] = useState(null);

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: colors.text,
                   marginBottom: 4 }}>
        Help Center
      </h2>
      <p style={{ color: colors.textMuted, marginBottom: 24, fontSize: 13 }}>
        Find answers to common questions
      </p>

      {/* Quick links */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
        gap: 12, marginBottom: 24,
      }}>
        {[
          { title: 'Getting Started', icon: '🚀', desc: 'Set up your account' },
          { title: 'Trading Guide',   icon: '📈', desc: 'Learn to trade' },
          { title: 'AI Models',       icon: '🤖', desc: 'How predictions work' },
        ].map((item, i) => (
          <div key={i} style={{
            ...card, textAlign: 'center', cursor: 'pointer',
          }}>
            <p style={{ fontSize: 28, marginBottom: 8 }}>{item.icon}</p>
            <p style={{ fontSize: 14, fontWeight: 600, color: colors.text }}>
              {item.title}
            </p>
            <p style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
              {item.desc}
            </p>
          </div>
        ))}
      </div>

      {/* FAQs */}
      <div style={{ ...card }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: colors.text,
                    marginBottom: 16 }}>
          Frequently Asked Questions
        </p>
        {faqs.map((faq, i) => (
          <div key={i} style={{
            borderBottom: i < faqs.length-1 ? `1px solid ${colors.border}` : 'none',
          }}>
            <div
              onClick={() => setOpen(open === i ? null : i)}
              style={{
                padding:  '14px 0', cursor: 'pointer',
                display:  'flex', justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <p style={{ fontSize: 13, fontWeight: 600, color: colors.text }}>
                {faq.q}
              </p>
              <span style={{ color: colors.textMuted, fontSize: 18 }}>
                {open === i ? '−' : '+'}
              </span>
            </div>
            {open === i && (
              <p style={{
                fontSize: 13, color: colors.textMuted,
                lineHeight: 1.6, paddingBottom: 14,
              }}>
                {faq.a}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Support Page ─────────────────────────────────────
export const SupportPage = () => (
  <div>
    <h2 style={{ fontSize: 20, fontWeight: 700, color: colors.text,
                 marginBottom: 4 }}>
      Support
    </h2>
    <p style={{ color: colors.textMuted, marginBottom: 24, fontSize: 13 }}>
      We are here to help you
    </p>
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16,
    }}>
      {[
        { icon: '📧', title: 'Email Support',
          desc: 'sahiltikande@gmail.com', href: 'mailto:sahiltikande@gmail.com',
          sub: 'Response within 24 hours' },
        { icon: '💬', title: 'Live Chat',
          desc: 'Chat with our team', sub: 'Available 9AM - 6PM IST' },
        { icon: '📞', title: 'Phone Support',
          desc: '+91 9172784728', href: 'tel:+919172784728',
          sub: 'Mon-Fri, 9AM - 6PM IST' },
      ].map((item, i) => (
        <div key={i} style={{ ...card, textAlign: 'center' }}>
          <p style={{ fontSize: 32, marginBottom: 10 }}>{item.icon}</p>
          <p style={{ fontSize: 14, fontWeight: 700, color: colors.text,
                      marginBottom: 4 }}>
            {item.title}
          </p>
          <p style={{ fontSize: 13, color: colors.primary, fontWeight: 500,
                      marginBottom: 4, wordBreak: 'break-word' }}>
            {item.href ? (
              <a href={item.href}
                 style={{ color: 'inherit', textDecoration: 'none' }}>
                {item.desc}
              </a>
            ) : item.desc}
          </p>
          <p style={{ fontSize: 12, color: colors.textMuted }}>{item.sub}</p>
        </div>
      ))}
    </div>
  </div>
);

// ── Contact Page ─────────────────────────────────────
export const ContactPage = () => {
  const [form, setForm] = useState({
    name: '', email: '', subject: '', message: ''
  });
  const [sent, setSent] = useState(false);

  return (
    <div style={{ maxWidth: 600 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: colors.text,
                   marginBottom: 4 }}>
        Contact Us
      </h2>
      <p style={{ color: colors.textMuted, marginBottom: 24, fontSize: 13 }}>
        Send us a message and we'll get back to you
      </p>
      {sent ? (
        <div style={{
          ...card, textAlign: 'center', padding: 40,
          background: '#f0fdf4', border: `1px solid #bbf7d0`,
        }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>✅</p>
          <p style={{ fontSize: 16, fontWeight: 700, color: colors.success }}>
            Message Sent!
          </p>
          <p style={{ fontSize: 13, color: colors.textMuted, marginTop: 6 }}>
            We'll get back to you within 24 hours.
          </p>
        </div>
      ) : (
        <div style={{ ...card }}>
          <Input label="Your Name" placeholder="John Doe"
            value={form.name}
            onChange={e => setForm({...form, name: e.target.value})} />
          <Input label="Email Address" type="email"
            placeholder="john@example.com"
            value={form.email}
            onChange={e => setForm({...form, email: e.target.value})} />
          <Input label="Subject" placeholder="How can we help?"
            value={form.subject}
            onChange={e => setForm({...form, subject: e.target.value})} />
          <Input label="Message" placeholder="Describe your issue..."
            rows={5} value={form.message}
            onChange={e => setForm({...form, message: e.target.value})} />
          <button
            onClick={() => setSent(true)}
            style={{
              width: '100%', padding: '12px 0',
              background: colors.primary, border: 'none',
              borderRadius: 8, color: '#fff',
              fontSize: 14, fontWeight: 700, cursor: 'pointer',
            }}
          >
            Send Message
          </button>
        </div>
      )}
    </div>
  );
};

// ── Tickets Page ─────────────────────────────────────
export const TicketsPage = () => {
  const [form, setForm] = useState({
    name: '', email: '', category: 'Bug Report',
    priority: 'Medium', subject: '', description: '',
  });
  const [loading,   setLoading]   = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [error,     setError]     = useState(null);

  const CATEGORIES = [
    'Bug Report', 'Feature Request', 'Trading Issue',
    'Portfolio / Balance', 'Authentication / Login',
    'AI Prediction', 'Other',
  ];

  const PRIORITIES = [
    { value: 'Low',      color: '#0A7C4E', bg: '#ECFAF3' },
    { value: 'Medium',   color: '#B7600A', bg: '#FEF9EC' },
    { value: 'High',     color: '#C0392B', bg: '#FEF2F0' },
    { value: 'Critical', color: '#7B0000', bg: '#FDE8E8' },
  ];

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name.trim())        { setError('Please enter your name.'); return; }
    if (!form.email.trim())       { setError('Please enter your email.'); return; }
    if (!form.subject.trim())     { setError('Please enter a subject.'); return; }
    if (!form.description.trim()) { setError('Please describe your issue.'); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await raiseTicket(form);
      setSubmitted(res.data);  // ticket_id and message from the backend
    } catch (e) {
      setError(apiError(e, 'Failed to submit. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // ── Success screen ──
  if (submitted) return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: colors.text, marginBottom: 4 }}>
        Raise a Ticket
      </h2>
      <p style={{ color: colors.textMuted, marginBottom: 24, fontSize: 13 }}>
        Report issues or request features
      </p>
      <div style={{
        ...card, maxWidth: 520, margin: '0 auto',
        textAlign: 'center', padding: '40px 32px',
      }}>
        <div style={{
          width: 68, height: 68, borderRadius: '50%',
          background: '#ECFAF3', border: '2px solid #A7E3C5',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 30, margin: '0 auto 18px',
        }}>
          ✅
        </div>
        <p style={{ fontSize: 20, fontWeight: 800, color: colors.text, marginBottom: 8 }}>
          Ticket Submitted!
        </p>
        <p style={{ fontSize: 13, color: colors.textMuted, lineHeight: 1.7, marginBottom: 24 }}>
          Your ticket has been received and emailed to our support team.
          We'll respond to <strong>{form.email}</strong> within 24 hours.
        </p>

        {/* Ticket ID badge */}
        <div style={{
          background: colors.primaryLight,
          border: `1px solid #C7D7F9`,
          borderRadius: 12, padding: '18px 24px', marginBottom: 20,
        }}>
          <p style={{ fontSize: 11, color: colors.textMuted, marginBottom: 6,
                      textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Your Ticket ID
          </p>
          <p style={{ fontSize: 28, fontWeight: 900, color: colors.primary,
                      letterSpacing: 3, marginBottom: 4 }}>
            {submitted.ticket_id}
          </p>
          <p style={{ fontSize: 11, color: colors.textMuted }}>
            Save this for your reference
          </p>
        </div>

        {/* Summary */}
        <div style={{
          background: '#fafafa', border: `1px solid ${colors.border}`,
          borderRadius: 10, padding: '14px 16px', marginBottom: 24,
          textAlign: 'left',
        }}>
          {[
            { label: 'Subject',   value: form.subject },
            { label: 'Category',  value: form.category },
            { label: 'Priority',  value: form.priority },
          ].map((r, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between',
              padding: '7px 0',
              borderBottom: i < 2 ? `1px solid ${colors.border}` : 'none',
            }}>
              <span style={{ fontSize: 12, color: colors.textMuted }}>{r.label}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: colors.text }}>{r.value}</span>
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            setSubmitted(null);
            setForm(p => ({ ...p, subject: '', description: '' }));
          }}
          style={{
            padding: '10px 28px', background: colors.primary,
            border: 'none', borderRadius: 8, color: '#fff',
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Raise Another Ticket
        </button>
      </div>
    </div>
  );

  // ── Form screen ──
  const selectedPriority = PRIORITIES.find(p => p.value === form.priority);

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: colors.text, marginBottom: 4 }}>
        Raise a Ticket
      </h2>
      <p style={{ color: colors.textMuted, marginBottom: 24, fontSize: 13 }}>
        Fill in the details below — your ticket will be emailed to our support team immediately.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: 20, alignItems: 'start' }}>

        {/* Left: main form */}
        <div>
          {/* Contact info */}
          <div style={{ ...card, marginBottom: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: colors.text, marginBottom: 16 }}>
              Contact Information
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
              <Input label="Full Name" placeholder="Your name"
                value={form.name} onChange={e => set('name', e.target.value)} />
              <Input label="Email Address" type="email" placeholder="your@email.com"
                value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
          </div>

          {/* Ticket details */}
          <div style={{ ...card }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: colors.text, marginBottom: 16 }}>
              Ticket Details
            </p>

            {/* Category pills */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: colors.textMuted,
                               display: 'block', marginBottom: 8 }}>
                CATEGORY
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {CATEGORIES.map(cat => (
                  <button key={cat} onClick={() => set('category', cat)} style={{
                    padding: '5px 13px', borderRadius: 20,
                    border: `1px solid ${form.category === cat ? colors.primary : colors.border}`,
                    background: form.category === cat ? colors.primaryLight : '#fafafa',
                    color: form.category === cat ? colors.primary : colors.textMuted,
                    fontSize: 12, fontWeight: form.category === cat ? 700 : 400,
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <Input label="SUBJECT" placeholder="Brief summary of your issue"
              value={form.subject} onChange={e => set('subject', e.target.value)} />

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: colors.textMuted,
                               display: 'block', marginBottom: 5 }}>
                DESCRIPTION
              </label>
              <textarea
                rows={6}
                placeholder="Describe your issue in detail..."
                value={form.description}
                onChange={e => set('description', e.target.value)}
                style={{
                  width: '100%', padding: '10px 12px',
                  border: `1px solid ${colors.border}`, borderRadius: 8,
                  fontSize: 13, color: colors.text,
                  background: '#fafafa', resize: 'vertical',
                  fontFamily: 'inherit', lineHeight: 1.7, outline: 'none',
                }}
              />
              <p style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
                {form.description.length} characters
              </p>
            </div>
          </div>
        </div>

        {/* Right: priority + info */}
        <div>
          <div style={{ ...card, marginBottom: 14 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: colors.text, marginBottom: 12 }}>
              Priority
            </p>
            {PRIORITIES.map(p => (
              <div key={p.value} onClick={() => set('priority', p.value)} style={{
                padding: '10px 12px', borderRadius: 8, marginBottom: 7,
                border: `1px solid ${form.priority === p.value ? p.color : colors.border}`,
                background: form.priority === p.value ? p.bg : '#fafafa',
                cursor: 'pointer',
              }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: p.color }}>{p.value}</p>
                <p style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                  {{ Low: 'Minor issue, not urgent', Medium: 'Needs attention soon',
                     High: 'Impacting my experience', Critical: 'Platform unusable' }[p.value]}
                </p>
              </div>
            ))}
          </div>

          <div style={{
            background: colors.primaryLight, border: `1px solid #C7D7F9`,
            borderRadius: 12, padding: '16px',
          }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: colors.primary, marginBottom: 12 }}>
              What happens next?
            </p>
            {[
              { icon: '📧', text: "You'll get a confirmation email with your ticket ID" },
              { icon: '👀', text: 'Our team reviews your ticket within a few hours' },
              { icon: '💬', text: "We'll reply directly to your email" },
              { icon: '✅', text: 'Issue resolved and ticket closed' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                <span style={{ fontSize: 14, flexShrink: 0 }}>{item.icon}</span>
                <p style={{ fontSize: 12, color: colors.textMuted, lineHeight: 1.5 }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submit */}
      <div style={{ marginTop: 20 }}>
        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 8, marginBottom: 12,
            background: '#FEF2F0', border: '1px solid #F5B7B1',
            color: colors.danger, fontSize: 13,
          }}>
            ⚠️ {error}
          </div>
        )}
        <button onClick={handleSubmit} disabled={loading} style={{
          padding: '12px 32px', background: loading ? colors.textMuted : colors.primary,
          border: 'none', borderRadius: 9, color: '#fff',
          fontSize: 14, fontWeight: 700,
          cursor: loading ? 'not-allowed' : 'pointer',
          fontFamily: 'inherit',
        }}>
          {loading ? 'Submitting...' : '🎫 Submit Support Ticket'}
        </button>
        <p style={{ fontSize: 12, color: colors.textMuted, marginTop: 8 }}>
          Ticket will be emailed to our support team immediately upon submission.
        </p>
      </div>
    </div>
  );
};