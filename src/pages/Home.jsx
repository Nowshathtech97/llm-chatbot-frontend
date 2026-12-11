import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronDown,
  DollarSign,
  HelpCircle,
  Menu,
  MessageSquare,
  MoreHorizontal,
  PieChart,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../utils/constants';

const AI_CHIPS = [
  'Review top vendors',
  'Forecast my balance',
  'Plan budget monthly',
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
const SERIES_PRIMARY = [11000, 16000, 13000, 17500, 15000, 19040, 17000, 20500];
const SERIES_SECONDARY = [9000, 12000, 11000, 14500, 13000, 14803, 15500, 18000];
const CHART = { w: 760, h: 260, padL: 44, padR: 14, padT: 16, padB: 30 };
const Y_MIN = 5000;
const Y_MAX = 25000;

function formatK(value) {
  return `${Math.round(value / 1000)}k`;
}

function formatMoney(value) {
  return `$${value.toLocaleString('en-US')}`;
}

function SalesChart() {
  const wrapRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(null);

  const geo = useMemo(() => {
    const { w, h, padL, padR, padT, padB } = CHART;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const stepX = plotW / (MONTHS.length - 1);

    const xAt = (i) => padL + stepX * i;
    const yAt = (v) =>
      padT + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * plotH;

    const linePath = (series) =>
      series.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(v)}`).join(' ');

    const areaPath = (series) => {
      const top = series
        .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i)} ${yAt(v)}`)
        .join(' ');
      return `${top} L ${xAt(series.length - 1)} ${h - padB} L ${padL} ${
        h - padB
      } Z`;
    };

    return { xAt, yAt, linePath, areaPath };
  }, []);

  const gridValues = [5000, 10000, 15000, 20000, 25000];

  function handleMove(event) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const viewX = ((event.clientX - rect.left) / rect.width) * CHART.w;

    let nearest = 0;
    let best = Infinity;
    MONTHS.forEach((_, i) => {
      const dist = Math.abs(geo.xAt(i) - viewX);
      if (dist < best) {
        best = dist;
        nearest = i;
      }
    });
    setActiveIndex(nearest);
  }

  const active = activeIndex;
  const activeX = active == null ? 0 : geo.xAt(active);

  return (
    <div
      className="chart-wrap"
      ref={wrapRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setActiveIndex(null)}
    >
      <svg
        className="chart-svg"
        viewBox={`0 0 ${CHART.w} ${CHART.h}`}
        role="img"
        aria-label="Sales impact from January to August"
      >
        <defs>
          <pattern
            id="cfHatch"
            patternUnits="userSpaceOnUse"
            width="8"
            height="8"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(61,220,132,0.22)" strokeWidth="2" />
          </pattern>
        </defs>

        {gridValues.map((value) => {
          const y = geo.yAt(value);
          return (
            <g key={value}>
              <line
                className="chart-grid-line"
                x1={CHART.padL}
                y1={y}
                x2={CHART.w - CHART.padR}
                y2={y}
              />
              <text
                className="chart-axis-label"
                x={CHART.padL - 10}
                y={y + 4}
                textAnchor="end"
              >
                {formatK(value)}
              </text>
            </g>
          );
        })}

        {MONTHS.map((month, i) => (
          <text
            key={month}
            className="chart-axis-label"
            x={geo.xAt(i)}
            y={CHART.h - 8}
            textAnchor="middle"
          >
            {month}
          </text>
        ))}

        <path d={geo.areaPath(SERIES_PRIMARY)} fill="url(#cfHatch)" />
        <path className="chart-line primary" d={geo.linePath(SERIES_PRIMARY)} />
        <path className="chart-line secondary" d={geo.linePath(SERIES_SECONDARY)} />

        {active != null ? (
          <g>
            <line
              className="chart-hover-line"
              x1={activeX}
              y1={CHART.padT}
              x2={activeX}
              y2={CHART.h - CHART.padB}
            />
            <circle
              className="chart-dot"
              cx={activeX}
              cy={geo.yAt(SERIES_PRIMARY[active])}
              r="4.5"
              fill="var(--accent)"
            />
            <circle
              className="chart-dot"
              cx={activeX}
              cy={geo.yAt(SERIES_SECONDARY[active])}
              r="4.5"
              fill="var(--violet)"
            />
          </g>
        ) : null}
      </svg>

      {active != null ? (
        <div
          className="chart-tooltip"
          style={{ left: `${(activeX / CHART.w) * 100}%` }}
        >
          <div className="chart-tooltip-title">{MONTHS[active]} 2026</div>
          <div className="chart-tooltip-row">
            <span className="chart-tooltip-dot" style={{ background: 'var(--accent)' }} />
            Revenue
            <span className="chart-tooltip-value">
              {formatMoney(SERIES_PRIMARY[active])}
            </span>
          </div>
          <div className="chart-tooltip-row">
            <span className="chart-tooltip-dot" style={{ background: 'var(--violet)' }} />
            Expenses
            <span className="chart-tooltip-value">
              {formatMoney(SERIES_SECONDARY[active])}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Sparkline({ points }) {
  const w = 92;
  const h = 40;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const path = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 6) - 3;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      className="exchange-spark"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [aiInput, setAiInput] = useState('');

  const firstName = (user?.fullName || 'there').trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  function askAssistant(text) {
    const prompt = (text ?? aiInput).trim();
    navigate('/chat', { state: prompt ? { prompt } : undefined });
  }

  return (
    <div
      className={[
        'app-shell',
        collapsed ? 'sidebar-collapsed' : '',
        mobileOpen ? 'sidebar-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        showConversations={false}
        user={user}
        onLogout={logout}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="home-main">
        <header className="home-topbar">
          <button
            type="button"
            className="icon-btn header-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div className="home-search">
            <Search size={17} className="search-icon" />
            <input type="search" placeholder="Search here..." aria-label="Search" />
          </div>

          <div className="home-topbar-right">
            <span className="badge up">
              <Sparkles size={13} />
              {APP_NAME}
            </span>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Hello, {firstName}!</h1>
                <p>{greeting}, today is the best day to manage your finances.</p>
              </div>
              <button type="button" className="date-pill">
                <Calendar size={16} />
                Apr 18 <span className="date-sep">–</span> May 18
                <span className="date-sep">|</span>
                <span className="date-mode">Monthly</span>
                <ChevronDown size={15} />
              </button>
            </div>

            <div className="home-grid">
              {/* AI assistant */}
              <section className="card ai-card grid-ai">
                <div className="card-head">
                  <span className="card-icon">
                    <Sparkles size={18} />
                  </span>
                  <span className="card-title">AI Assistant</span>
                  <span className="card-tools">
                    <button type="button" className="soft-btn" aria-label="Help">
                      <HelpCircle size={16} />
                    </button>
                  </span>
                </div>

                <h2 className="ai-headline">What Can Assistant help with?</h2>

                <div className="ai-chips">
                  {AI_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="ai-chip"
                      onClick={() => setAiInput(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  className="ai-input"
                  onSubmit={(event) => {
                    event.preventDefault();
                    askAssistant();
                  }}
                >
                  <input
                    value={aiInput}
                    onChange={(event) => setAiInput(event.target.value)}
                    placeholder="Ask anything..."
                    aria-label="Ask the assistant"
                  />
                  <button type="submit" className="ai-send" aria-label="Send">
                    <ArrowUp size={18} strokeWidth={2.4} />
                  </button>
                </form>
              </section>

              {/* Monthly revenue */}
              <section className="card grid-revenue">
                <div className="card-head">
                  <span className="card-icon">
                    <BarChart3 size={18} />
                  </span>
                  <span className="card-title">Monthly Revenue</span>
                </div>
                <div className="stat-value-row">
                  <span className="stat-value">$351,840</span>
                  <span className="badge up">
                    <ArrowUpRight size={13} />
                    +8.4%
                  </span>
                </div>
                <p className="stat-sub">VS last month</p>
              </section>

              {/* Net profit */}
              <section className="card grid-profit">
                <div className="card-head">
                  <span className="card-icon">
                    <DollarSign size={18} />
                  </span>
                  <span className="card-title">Net Profit</span>
                </div>
                <div className="stat-value-row">
                  <span className="stat-value">$137,550</span>
                  <span className="badge down">
                    <ArrowDownRight size={13} />
                    -6.2%
                  </span>
                </div>
                <p className="stat-sub">For this year</p>
              </section>

              {/* Sales impact */}
              <section className="card chart-card grid-chart">
                <div className="card-head">
                  <span className="card-icon">
                    <TrendingUp size={18} />
                  </span>
                  <span className="card-title">Sales impact</span>
                  <span className="card-tools">
                    <button type="button" className="soft-btn" aria-label="Chart options">
                      <MoreHorizontal size={16} />
                    </button>
                  </span>
                </div>

                <SalesChart />

                <div className="chart-legend">
                  <span className="chart-legend-item">
                    <span className="chart-legend-dot" style={{ background: 'var(--accent)' }} />
                    Revenue
                  </span>
                  <span className="chart-legend-item">
                    <span className="chart-legend-dot" style={{ background: 'var(--violet)' }} />
                    Expenses
                  </span>
                </div>
              </section>

              {/* Exchange */}
              <section className="card grid-exchange">
                <div className="card-head">
                  <span className="card-icon">
                    <RefreshCw size={18} />
                  </span>
                  <span className="card-title">Exchange</span>
                  <span className="card-tools">
                    <button type="button" className="soft-btn" aria-label="Exchange options">
                      <MessageSquare size={16} />
                    </button>
                  </span>
                </div>

                <div className="exchange-balance">
                  <div className="exchange-balance-main">
                    <div className="exchange-amount">
                      $42,280
                      <span className="badge up">+2.8%</span>
                    </div>
                    <div className="exchange-label">Available balance</div>
                  </div>
                  <Sparkline points={[18, 20, 17, 22, 21, 24, 23, 27]} />
                </div>

                <div className="exchange-list">
                  <div className="exchange-row">
                    <span className="cur-badge usd">US</span>
                    <span className="exchange-cur">
                      USD
                      <ChevronDown size={15} />
                    </span>
                    <span className="exchange-value">$1.200</span>
                  </div>
                  <div className="exchange-row">
                    <span className="cur-badge eur">EU</span>
                    <span className="exchange-cur">
                      EUR
                      <ChevronDown size={15} />
                    </span>
                    <span className="exchange-value">€1,028</span>
                  </div>
                </div>
              </section>

              {/* Expense breakdown */}
              <section className="card grid-expense">
                <div className="card-head">
                  <span className="card-icon">
                    <PieChart size={18} />
                  </span>
                  <span className="card-title">Expense Breakdown</span>
                  <span className="card-tools">
                    <button type="button" className="soft-btn" aria-label="Expense options">
                      <MessageSquare size={16} />
                    </button>
                  </span>
                </div>

                <div className="expense-body">
                  <div className="expense-donut" aria-hidden="true" />
                  <div className="expense-legend">
                    <div className="expense-legend-row">
                      <span className="expense-legend-dot" style={{ background: 'var(--accent)' }} />
                      Operations
                      <span className="expense-legend-value">$6,500</span>
                    </div>
                    <div className="expense-legend-row">
                      <span className="expense-legend-dot" style={{ background: 'var(--violet)' }} />
                      Payroll
                      <span className="expense-legend-value">$4,320</span>
                    </div>
                    <div className="expense-legend-row">
                      <span className="expense-legend-dot" style={{ background: '#38bdf8' }} />
                      Marketing
                      <span className="expense-legend-value">$3,700</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Monthly balance */}
              <section className="card grid-monthly">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Monthly Balance</span>
                </div>
                <div className="monthly-value">$12,480</div>
                <p className="stat-sub">Avg. net across 8 months</p>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
