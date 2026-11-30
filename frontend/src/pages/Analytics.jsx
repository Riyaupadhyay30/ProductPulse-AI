import { useMemo, useState } from "react";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  Layers3,
  MessageSquare,
  Package,
  RefreshCw,
  Smile,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";

import "./Analytics.css";

const COLORS = {
  positive: "#34d399",
  negative: "#fb7185",
  neutral: "#60a5fa",
};

const EMOTION_COLORS = [
  "#a78bfa",
  "#34d399",
  "#fb7185",
  "#60a5fa",
  "#fbbf24",
  "#2dd4bf",
  "#f472b6",
  "#94a3b8",
];

const CATEGORY_COLORS = [
  "#818cf8",
  "#38bdf8",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#2dd4bf",
  "#c084fc",
];

const safeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getAnalysis = (item) =>
  item?.analysis ||
  item?.feedback_analysis ||
  item?.analysis_result ||
  {};

const getSentiment = (item) => {
  const analysis = getAnalysis(item);

  const value =
    item?.sentiment ??
    item?.sentiment_label ??
    analysis?.sentiment ??
    "Neutral";

  const text = String(value).toLowerCase();

  if (text.includes("positive")) return "Positive";
  if (text.includes("negative")) return "Negative";

  return "Neutral";
};

const getEmotion = (item) => {
  const analysis = getAnalysis(item);

  return String(
    item?.emotion ??
    item?.emotion_label ??
    analysis?.emotion ??
    "Not Classified"
  );
};

const getCategory = (item) => {
  const analysis = getAnalysis(item);

  return String(
    item?.category ??
    item?.feedback_category ??
    analysis?.category ??
    "General Feedback"
  );
};

const getProduct = (item) =>
  item?.product_name ||
  item?.product ||
  item?.productName ||
  "Unknown Product";

const getFeedbackText = (item) =>
  item?.feedback_text ||
  item?.text ||
  item?.message ||
  "";

const getDate = (item) =>
  item?.created_at ||
  item?.createdAt ||
  item?.feedback_date ||
  item?.date ||
  null;

const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const getIssues = (item) => {
  const analysis = getAnalysis(item);

  let issues =
    item?.detected_issues ??
    item?.issues ??
    analysis?.detected_issues ??
    [];

  if (typeof issues === "string") {
    try {
      issues = JSON.parse(issues);
    } catch {
      issues = [issues];
    }
  }

  if (!Array.isArray(issues)) return [];

  return issues
    .map((issue) => {
      if (typeof issue === "string") return issue.trim();

      return String(
        issue?.issue ||
        issue?.name ||
        issue?.title ||
        ""
      ).trim();
    })
    .filter(Boolean);
};

const formatNumber = (value) =>
  safeNumber(value).toLocaleString("en-IN");

const getPercentage = (value, total) =>
  total > 0 ? Math.round((value / total) * 100) : 0;

const downloadCSV = (filename, rows) => {
  if (!rows.length) return;

  const escapeValue = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = rows
    .map((row) => row.map(escapeValue).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
};

// Custom lollipop marker for emotion chart
const LollipopShape = (props) => {
  const { x, y, width, height, fill } = props;

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return null;
  }

  const centerY = y + height / 2;
  const endX = x + width;

  return (
    <g>
      <line
        x1={x}
        y1={centerY}
        x2={endX}
        y2={centerY}
        stroke={fill || "#a78bfa"}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.55}
      />
      <circle
        cx={endX}
        cy={centerY}
        r={6}
        fill={fill || "#a78bfa"}
        stroke="#14243b"
        strokeWidth={2}
      />
    </g>
  );
};

// Custom Treemap cell
const CategoryTreemapCell = ({
  x,
  y,
  width,
  height,
  name,
  count,
  index,
}) => {
  if (width <= 0 || height <= 0) return null;

  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  const showName = width > 75 && height > 38;
  const showCount = width > 48 && height > 25;

  return (
    <g>
      <rect
        x={x + 2}
        y={y + 2}
        width={Math.max(width - 4, 0)}
        height={Math.max(height - 4, 0)}
        rx={8}
        ry={8}
        fill={color}
        fillOpacity={0.82}
        stroke="#14243b"
        strokeWidth={2}
      />

      {showName && (
        <text
          x={x + 11}
          y={y + 20}
          fill="#ffffff"
          fontSize={Math.min(12, Math.max(9, width / 13))}
          fontWeight={700}
        >
          {name.length > 20 ? `${name.slice(0, 18)}…` : name}
        </text>
      )}

      {showCount && (
        <text
          x={x + 11}
          y={y + (showName ? 39 : 20)}
          fill="#ffffff"
          fontSize={12}
          fontWeight={800}
        >
          {count} feedback
        </text>
      )}
    </g>
  );
};

export default function Analytics({
  feedback,
  allFeedback,
  loading = false,
  onRefresh,
}) {
  const [activeTab, setActiveTab] = useState("Overview");

  // Dashboard remains the single source of truth.
  const sourceRows = useMemo(() => {
    if (Array.isArray(feedback)) return feedback;
    if (Array.isArray(allFeedback)) return allFeedback;
    return [];
  }, [feedback, allFeedback]);

  const normalizedRows = useMemo(
    () =>
      sourceRows.map((item) => ({
        original: item,
        product: getProduct(item),
        text: getFeedbackText(item),
        sentiment: getSentiment(item),
        emotion: getEmotion(item),
        category: getCategory(item),
        date: parseDate(getDate(item)),
        issues: getIssues(item),
      })),
    [sourceRows]
  );

  // Dashboard-selected filters are already applied.
  const filteredRows = normalizedRows;

  const stats = useMemo(() => {
    const total = filteredRows.length;

    const positive = filteredRows.filter(
      (item) => item.sentiment === "Positive"
    ).length;

    const negative = filteredRows.filter(
      (item) => item.sentiment === "Negative"
    ).length;

    const neutral = filteredRows.filter(
      (item) => item.sentiment === "Neutral"
    ).length;

    const issueMentions = filteredRows.reduce(
      (sum, item) => sum + item.issues.length,
      0
    );

    return {
      total,
      positive,
      negative,
      neutral,
      issueMentions,
      positivePct: getPercentage(positive, total),
      negativePct: getPercentage(negative, total),
      neutralPct: getPercentage(neutral, total),
    };
  }, [filteredRows]);

  // 1. Emotion Distribution - Lollipop Chart
  const emotionData = useMemo(() => {
    const counts = {};

    filteredRows.forEach((item) => {
      const name = item.emotion || "Not Classified";
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value], index) => ({
        name,
        value,
        color: EMOTION_COLORS[index % EMOTION_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredRows]);

  // 2. Category Breakdown - Treemap
  const categoryData = useMemo(() => {
    const counts = {};

    filteredRows.forEach((item) => {
      const name = item.category || "General Feedback";
      counts[name] = (counts[name] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count], index) => ({
        name,
        count,
        size: count,
        index,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filteredRows]);

  // 3. Feedback Growth - Stacked Area Chart
  const trendData = useMemo(() => {
    const groups = {};

    filteredRows.forEach((item) => {
      if (!item.date) return;

      const key = [
        item.date.getFullYear(),
        String(item.date.getMonth() + 1).padStart(2, "0"),
        String(item.date.getDate()).padStart(2, "0"),
      ].join("-");

      if (!groups[key]) {
        groups[key] = {
          date: key,
          positive: 0,
          negative: 0,
          neutral: 0,
        };
      }

      if (item.sentiment === "Positive") groups[key].positive += 1;
      else if (item.sentiment === "Negative") groups[key].negative += 1;
      else groups[key].neutral += 1;
    });

    return Object.values(groups)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30)
      .map((item) => ({
        ...item,
        label: new Date(`${item.date}T00:00:00`).toLocaleDateString(
          "en-IN",
          { day: "numeric", month: "short" }
        ),
      }));
  }, [filteredRows]);

  // 4. Product Performance - Grouped Horizontal Bars
  const productData = useMemo(() => {
    const products = {};

    filteredRows.forEach((item) => {
      const name = item.product;

      if (!products[name]) {
        products[name] = {
          product: name,
          total: 0,
          positive: 0,
          negative: 0,
          neutral: 0,
        };
      }

      products[name].total += 1;
      products[name][item.sentiment.toLowerCase()] += 1;
    });

    return Object.values(products)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [filteredRows]);

  // 5. Detected Issue Frequency - Ranked Horizontal Bars
  const issueData = useMemo(() => {
    const counts = {};

    filteredRows.forEach((item) => {
      item.issues.forEach((issue) => {
        counts[issue] = (counts[issue] || 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([issue, count]) => ({ issue, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredRows]);

  const summary = useMemo(() => {
    if (!stats.total) {
      return "No feedback records are available for the currently selected Dashboard filters. Upload feedback or change the Dashboard date range.";
    }

    const sentimentText =
      stats.positivePct >= 60
        ? "Customer sentiment is largely positive."
        : stats.negativePct >= 40
        ? "A significant share of feedback is negative and needs attention."
        : "Customer sentiment is mixed.";

    const categoryText = categoryData[0]
      ? ` The most reported category is ${categoryData[0].name}.`
      : "";

    const emotionText = emotionData[0]
      ? ` The most common emotion is ${emotionData[0].name}.`
      : "";

    const issueText = issueData[0]
      ? ` The most frequently detected issue is ${issueData[0].issue}.`
      : "";

    return sentimentText + categoryText + emotionText + issueText;
  }, [stats, categoryData, emotionData, issueData]);

  const exportFeedback = () => {
    const rows = [
      [
        "Product",
        "Feedback",
        "Sentiment",
        "Emotion",
        "Category",
        "Detected Issues",
        "Date",
      ],
      ...filteredRows.map((item) => [
        item.product,
        item.text,
        item.sentiment,
        item.emotion,
        item.category,
        item.issues.join("; "),
        item.date?.toISOString() || "",
      ]),
    ];

    downloadCSV("ProductPulse_Feedback_Analytics.csv", rows);
  };

  const exportSummary = () => {
    const rows = [
      ["ProductPulse AI - Analytics Summary", ""],
      ["Data Source", "Current Dashboard Selection"],
      ["Total Feedback", stats.total],
      ["Positive Feedback", stats.positive],
      ["Positive Percentage", `${stats.positivePct}%`],
      ["Negative Feedback", stats.negative],
      ["Negative Percentage", `${stats.negativePct}%`],
      ["Neutral Feedback", stats.neutral],
      ["Neutral Percentage", `${stats.neutralPct}%`],
      ["Issue Mentions", stats.issueMentions],
      [],
      ["Emotion", "Count"],
      ...emotionData.map((item) => [item.name, item.value]),
      [],
      ["Category", "Count"],
      ...categoryData.map((item) => [item.name, item.count]),
      [],
      ["Detected Issue", "Count"],
      ...issueData.map((item) => [item.issue, item.count]),
    ];

    downloadCSV("ProductPulse_Analytics_Summary.csv", rows);
  };

  const tabs = [
    { label: "Overview", icon: Activity },
    { label: "Products", icon: Package },
    { label: "Issues", icon: AlertTriangle },
  ];

  const chartTooltipStyle = {
    background: "#14243b",
    border: "1px solid rgba(96,165,250,.2)",
    borderRadius: 10,
    color: "#fff",
    fontSize: 11,
  };

  const refreshAll = () => {
    if (typeof onRefresh === "function") {
      onRefresh();
    }
  };

  return (
    <div className="pp-analytics-page">

      {/* HEADER */}
      <header className="pp-analytics-header">
        <div>
          <div className="pp-analytics-eyebrow">
            <BarChart3 size={14} />
            PRODUCT INTELLIGENCE
          </div>

          <h1>Analytics & Reports</h1>

          <p>
            Understand customer behaviour, product performance and
            recurring feedback patterns.
          </p>
        </div>

        <div className="pp-analytics-actions">
          <div className="pp-analytics-date-filter">
            <CalendarDays size={15} />
            <span style={{ fontSize: 12 }}>
              Synced with Dashboard
            </span>
          </div>

          <button
            type="button"
            className="pp-analytics-refresh"
            onClick={refreshAll}
            disabled={loading}
            title="Refresh Dashboard data"
          >
            <RefreshCw
              size={16}
              className={loading ? "spinning" : ""}
            />
          </button>

          <button
            type="button"
            className="pp-analytics-export"
            onClick={exportSummary}
            disabled={!filteredRows.length}
          >
            <Download size={15} />
            Export Report
          </button>
        </div>
      </header>

      {/* KPI CARDS */}
      <section className="pp-analytics-kpis">
        <div className="pp-analytics-kpi">
          <div className="pp-analytics-kpi-top">
            <span>Total Feedback</span>
            <div className="kpi-icon blue">
              <MessageSquare size={18} />
            </div>
          </div>
          <strong>{formatNumber(stats.total)}</strong>
          <small>Records analyzed</small>
        </div>

        <div className="pp-analytics-kpi">
          <div className="pp-analytics-kpi-top">
            <span>Positive Feedback</span>
            <div className="kpi-icon green">
              <ThumbsUp size={18} />
            </div>
          </div>
          <strong>{stats.positivePct}%</strong>
          <small>{formatNumber(stats.positive)} positive records</small>
        </div>

        <div className="pp-analytics-kpi">
          <div className="pp-analytics-kpi-top">
            <span>Negative Feedback</span>
            <div className="kpi-icon red">
              <ThumbsDown size={18} />
            </div>
          </div>
          <strong>{stats.negativePct}%</strong>
          <small>{formatNumber(stats.negative)} negative records</small>
        </div>

        <div className="pp-analytics-kpi">
          <div className="pp-analytics-kpi-top">
            <span>Issue Mentions</span>
            <div className="kpi-icon orange">
              <AlertTriangle size={18} />
            </div>
          </div>
          <strong>{formatNumber(stats.issueMentions)}</strong>
          <small>Detected issue occurrences</small>
        </div>
      </section>

      {/* TABS */}
      <div className="pp-analytics-tabbar">
        <div className="pp-analytics-tabs">
          {tabs.map(({ label, icon: Icon }) => (
            <button
              type="button"
              key={label}
              className={activeTab === label ? "active" : ""}
              onClick={() => setActiveTab(label)}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        <span>
          {formatNumber(filteredRows.length)} records analyzed
        </span>
      </div>

      {loading && (
        <div className="pp-analytics-loading">
          <RefreshCw size={20} className="spinning" />
          Updating analytics from Dashboard...
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === "Overview" && (
        <>
          <div className="pp-analytics-overview-grid">

            {/* STACKED AREA CHART */}
            <section className="pp-analytics-panel pp-analytics-growth">
              <div className="pp-analytics-panel-heading">
                <div>
                  <h2>Feedback Growth</h2>
                  <p>
                    Daily positive, negative and neutral feedback trends
                  </p>
                </div>
                <div className="panel-icon blue">
                  <Activity size={18} />
                </div>
              </div>

              {trendData.length ? (
                <>
                  <div className="pp-analytics-chart growth-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={trendData}
                        margin={{ top: 8, right: 10, left: -15, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="positiveGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor={COLORS.positive}
                              stopOpacity={0.4}
                            />
                            <stop
                              offset="95%"
                              stopColor={COLORS.positive}
                              stopOpacity={0.02}
                            />
                          </linearGradient>

                          <linearGradient
                            id="negativeGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor={COLORS.negative}
                              stopOpacity={0.4}
                            />
                            <stop
                              offset="95%"
                              stopColor={COLORS.negative}
                              stopOpacity={0.02}
                            />
                          </linearGradient>

                          <linearGradient
                            id="neutralGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor={COLORS.neutral}
                              stopOpacity={0.4}
                            />
                            <stop
                              offset="95%"
                              stopColor={COLORS.neutral}
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          stroke="rgba(148,163,184,.12)"
                          strokeDasharray="3 3"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="label"
                          stroke="#8294ad"
                          tick={{ fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <YAxis
                          allowDecimals={false}
                          stroke="#8294ad"
                          tick={{ fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />

                        <Tooltip contentStyle={chartTooltipStyle} />

                        <Legend wrapperStyle={{ fontSize: 10 }} />

                        <Area
                          type="monotone"
                          dataKey="positive"
                          name="Positive"
                          stackId="1"
                          stroke={COLORS.positive}
                          fill="url(#positiveGradient)"
                          strokeWidth={2}
                        />

                        <Area
                          type="monotone"
                          dataKey="negative"
                          name="Negative"
                          stackId="1"
                          stroke={COLORS.negative}
                          fill="url(#negativeGradient)"
                          strokeWidth={2}
                        />

                        <Area
                          type="monotone"
                          dataKey="neutral"
                          name="Neutral"
                          stackId="1"
                          stroke={COLORS.neutral}
                          fill="url(#neutralGradient)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="pp-analytics-chart-note">
                    Total feedback volume is represented by the combined
                    stacked areas.
                  </div>
                </>
              ) : (
                <div className="pp-analytics-empty">
                  <Activity size={25} />
                  <strong>No date information available</strong>
                  <p>
                    Feedback records need a valid created_at date for
                    this chart.
                  </p>
                </div>
              )}
            </section>

            {/* LOLLIPOP CHART */}
            <section className="pp-analytics-panel">
              <div className="pp-analytics-panel-heading">
                <div>
                  <h2>Emotion Distribution</h2>
                  <p>
                    Which emotions appear most in customer feedback?
                  </p>
                </div>
                <div className="panel-icon purple">
                  <Smile size={18} />
                </div>
              </div>

              {emotionData.length ? (
                <div className="pp-analytics-chart emotion-lollipop-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={emotionData}
                      layout="vertical"
                      margin={{
                        top: 5,
                        right: 25,
                        left: 5,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid
                        stroke="rgba(148,163,184,.1)"
                        strokeDasharray="3 3"
                        horizontal={false}
                      />

                      <XAxis
                        type="number"
                        allowDecimals={false}
                        stroke="#8294ad"
                        tick={{ fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        type="category"
                        dataKey="name"
                        width={95}
                        stroke="#a8b8ce"
                        tick={{ fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value) => [
                          `${formatNumber(value)} feedback`,
                          "Emotion",
                        ]}
                      />

                      <Bar
                        dataKey="value"
                        name="Feedback"
                        barSize={4}
                        shape={<LollipopShape />}
                      >
                        {emotionData.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="pp-analytics-empty">
                  <Smile size={25} />
                  <strong>No emotion data available</strong>
                </div>
              )}

              <div className="pp-analytics-emotion-legend">
                {emotionData.slice(0, 8).map((item) => (
                  <div key={item.name}>
                    <span>
                      <i style={{ background: item.color }} />
                      {item.name}
                    </span>
                    <strong>{formatNumber(item.value)}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* TREEMAP */}
          <section className="pp-analytics-panel">
            <div className="pp-analytics-panel-heading">
              <div>
                <h2>Category Breakdown</h2>
                <p>
                  Larger blocks represent categories with more customer feedback
                </p>
              </div>
              <div className="panel-icon orange">
                <Layers3 size={18} />
              </div>
            </div>

            {categoryData.length ? (
              <>
                <div className="pp-analytics-chart treemap-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <Treemap
                      data={categoryData}
                      dataKey="size"
                      nameKey="name"
                      aspectRatio={4 / 2}
                      stroke="#14243b"
                      content={<CategoryTreemapCell />}
                    >
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value) => [
                          `${formatNumber(value)} feedback`,
                          "Category",
                        ]}
                      />
                    </Treemap>
                  </ResponsiveContainer>
                </div>

                <div className="pp-analytics-category-legend">
                  {categoryData.map((item, index) => (
                    <div key={item.name}>
                      <i
                        style={{
                          background:
                            CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                        }}
                      />
                      <span>{item.name}</span>
                      <strong>{formatNumber(item.count)}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="pp-analytics-empty">
                <Layers3 size={25} />
                <strong>No category data available</strong>
              </div>
            )}
          </section>
        </>
      )}

      {/* PRODUCTS TAB */}
      {activeTab === "Products" && (
        <section className="pp-analytics-panel">
          <div className="pp-analytics-panel-heading">
            <div>
              <h2>Product Performance Comparison</h2>
              <p>
                Compare customer sentiment across different products
              </p>
            </div>
            <div className="panel-icon blue">
              <Package size={18} />
            </div>
          </div>

          {productData.length ? (
            <>
              <div
                className="pp-analytics-chart product-chart"
                style={{
                  height: Math.max(300, productData.length * 58),
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productData}
                    layout="vertical"
                    margin={{
                      top: 5,
                      right: 25,
                      left: 10,
                      bottom: 5,
                    }}
                    barCategoryGap="25%"
                  >
                    <CartesianGrid
                      stroke="rgba(148,163,184,.1)"
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      stroke="#8294ad"
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="product"
                      width={145}
                      stroke="#a8b8ce"
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip contentStyle={chartTooltipStyle} />

                    <Legend wrapperStyle={{ fontSize: 10 }} />

                    <Bar
                      dataKey="positive"
                      name="Positive"
                      fill={COLORS.positive}
                      radius={[0, 5, 5, 0]}
                      barSize={10}
                    />

                    <Bar
                      dataKey="negative"
                      name="Negative"
                      fill={COLORS.negative}
                      radius={[0, 5, 5, 0]}
                      barSize={10}
                    />

                    <Bar
                      dataKey="neutral"
                      name="Neutral"
                      fill={COLORS.neutral}
                      radius={[0, 5, 5, 0]}
                      barSize={10}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pp-analytics-product-table">
                {productData.map((item) => (
                  <div key={item.product}>
                    <div>
                      <strong>{item.product}</strong>
                      <small>{item.total} feedback records</small>
                    </div>

                    <div className="pp-analytics-product-counts">
                      <span className="positive">
                        + {item.positive}
                      </span>
                      <span className="negative">
                        − {item.negative}
                      </span>
                      <span className="neutral">
                        • {item.neutral}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="pp-analytics-empty">
              <Package size={25} />
              <strong>No product data available</strong>
            </div>
          )}
        </section>
      )}

      {/* ISSUES TAB */}
      {activeTab === "Issues" && (
        <section className="pp-analytics-panel">
          <div className="pp-analytics-panel-heading">
            <div>
              <h2>Detected Issue Frequency</h2>
              <p>
                Most frequently detected problems in customer feedback
              </p>
            </div>
            <div className="panel-icon orange">
              <AlertTriangle size={18} />
            </div>
          </div>

          {issueData.length ? (
            <>
              <div
                className="pp-analytics-chart issue-chart"
                style={{
                  height: Math.max(300, issueData.length * 55),
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={issueData}
                    layout="vertical"
                    margin={{
                      top: 5,
                      right: 30,
                      left: 10,
                      bottom: 5,
                    }}
                    barCategoryGap="28%"
                  >
                    <CartesianGrid
                      stroke="rgba(148,163,184,.1)"
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      stroke="#8294ad"
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="issue"
                      width={190}
                      stroke="#a8b8ce"
                      tick={{ fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(value) => [
                        `${formatNumber(value)} mentions`,
                        "Detected issue",
                      ]}
                    />

                    <Bar
                      dataKey="count"
                      name="Issue Mentions"
                      fill="#818cf8"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                    >
                      {issueData.map((item, index) => (
                        <Cell
                          key={item.issue}
                          fill={
                            index === 0
                              ? "#fb7185"
                              : index === 1
                              ? "#fbbf24"
                              : "#818cf8"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pp-analytics-issue-note">
                <AlertTriangle size={15} />
                <span>
                  Issues are ranked from highest to lowest based on
                  detected mentions in the selected feedback records.
                </span>
              </div>
            </>
          ) : (
            <div className="pp-analytics-empty">
              <AlertTriangle size={25} />
              <strong>No detected issue data available</strong>
              <p>
                The backend needs to return detected_issues for this report.
              </p>
            </div>
          )}
        </section>
      )}

      {/* AI SUMMARY */}
      <section className="pp-analytics-summary">
        <div className="summary-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <span>DATA-DRIVEN SUMMARY</span>
          <h3>What the data tells us</h3>
          <p>{summary}</p>
        </div>
      </section>

      {/* EXPORT SECTION */}
      <section className="pp-analytics-export-panel">
        <div className="export-icon">
          <FileText size={20} />
        </div>

        <div className="export-description">
          <h3>Export Analytics</h3>
          <p>
            Download feedback records or a summarized analytics report
            based on the current Dashboard selection.
          </p>
        </div>

        <div className="export-buttons">
          <button
            type="button"
            onClick={exportFeedback}
            disabled={!filteredRows.length}
          >
            <Download size={14} />
            Feedback CSV
          </button>

          <button
            type="button"
            onClick={exportSummary}
            disabled={!filteredRows.length}
          >
            <FileText size={14} />
            Summary CSV
          </button>
        </div>
      </section>

      {!filteredRows.length && (
        <div className="pp-analytics-no-data">
          <AlertTriangle size={16} />
          No feedback records found in the current Dashboard selection.
          Change the Dashboard date range or upload feedback.
        </div>
      )}
    </div>
  );
}