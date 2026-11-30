import { useState, useEffect, useMemo, useCallback } from "react";

import {
  LayoutDashboard, MessageSquare, Lightbulb, Target, FileText, Map,
  BarChart3, Settings, HelpCircle, Bell, Search, ChevronLeft,
  ChevronRight, ChevronDown, LogOut, Menu, X, RefreshCw, Activity,
  AlertTriangle, Sparkles, ThumbsUp, ThumbsDown, Minus, ArrowUpRight,
  CircleCheck, BrainCircuit, CalendarDays, Zap, ShieldCheck,
  MessageCircle,
} from "lucide-react";

import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, LineChart, Line, Legend,
} from "recharts";

import Feedback from "../pages/Feedback";
import Insights from "../pages/Insights";
import RICE from "../pages/RICE";
import PRDGenerator from "../pages/PRDGenerator";
import Roadmap from "../pages/Roadmap";
import Analytics from "../pages/Analytics";
import SettingsPage from "../pages/Settings";
import Help from "../pages/Help";

import "./Dashboard.css";

const API_BASE = "http://127.0.0.1:5000";
const AUTO_REFRESH_INTERVAL = 30000;

const navItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Feedback", icon: MessageSquare },
  { name: "Insights & Problems", icon: Lightbulb },
  { name: "RICE Prioritization", icon: Target },
  { name: "PRD Generator", icon: FileText },
  { name: "Product Roadmap", icon: Map },
  { name: "Analytics & Reports", icon: BarChart3 },
];

const secondaryItems = [
  { name: "Settings", icon: Settings },
  { name: "Help & Support", icon: HelpCircle },
];

const SENTIMENT_COLORS = {
  Positive: "#34d399",
  Neutral: "#38bdf8",
  Negative: "#fb7185",
};

const EMPTY_DASHBOARD = {
  stats: {
    total_feedback: 0,
    positive_percentage: 0,
    issues_identified: 0,
    ai_insights: 0,
  },
  sentiment: {
    positive: 0,
    neutral: 0,
    negative: 0,
  },
  recent_feedback: [],
  top_issues: [],
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-US");

const normalizeSentiment = (value) => {
  const text = String(value || "").toLowerCase();

  if (text.includes("positive")) return "Positive";
  if (text.includes("negative")) return "Negative";

  return "Neutral";
};

const getFeedbackText = (item) =>
  item.feedback_text || item.text || item.content || "No feedback text";

const getProductName = (item) =>
  item.product_name || item.product || "General";

const getFeedbackDate = (item) => {
  const dateValue = item.created_at || item.date || item.timestamp;

  if (!dateValue) return null;

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime()) ? null : date;
};

const getPriority = (value) => {
  const priority = String(value || "Medium").toLowerCase();

  if (priority.includes("high") || priority.includes("critical")) {
    return "High";
  }

  if (priority.includes("low")) return "Low";

  return "Medium";
};

const getTodayLocal = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function Dashboard() {
  // =========================================
  // GLOBAL LAYOUT STATES
  // =========================================

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // =========================================
  // DASHBOARD DATA
  // =========================================

  const [dashboardData, setDashboardData] = useState(EMPTY_DASHBOARD);
  const [allFeedback, setAllFeedback] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // =========================================
  // FILTER STATES
  // =========================================

  const [filterSelection, setFilterSelection] = useState("latest");
  const [specificDate, setSpecificDate] = useState("");

  // =========================================
  // CSV UPLOAD STATES
  // =========================================

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvSubmitting, setCsvSubmitting] = useState(false);
  const [csvFormError, setCsvFormError] = useState("");
  const [feedbackNotice, setFeedbackNotice] = useState("");

  // =========================================
  // USER INFORMATION
  // =========================================

  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("pp_user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const userId =
    storedUser.user_id ||
    storedUser.id ||
    localStorage.getItem("pp_user_id") ||
    "";

  const userName =
    storedUser.full_name ||
    storedUser.name ||
    storedUser.username ||
    "Product Manager";

  const userEmail = storedUser.email || "";

  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  // =========================================
  // FETCH DASHBOARD + FEEDBACK
  // =========================================

  const fetchDashboard = useCallback(
    async (isRefresh = false) => {
      if (!userId) {
        setError("User session not found. Please login again.");
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const isLatestUpload = filterSelection === "latest";
        const isSpecificDate = filterSelection === "specific";

        const selectedRange = ["3", "7", "15", "30"].includes(
          filterSelection
        )
          ? filterSelection
          : "all";

        const queryParams = new URLSearchParams({
          user_id: String(userId),
          range: selectedRange,
          view: isLatestUpload ? "latest" : "all",
        });

        if (isSpecificDate && specificDate) {
          queryParams.set("date", specificDate);
        }

        const queryString = queryParams.toString();

        const [dashboardResponse, feedbackResponse] = await Promise.all([
          fetch(`${API_BASE}/api/dashboard?${queryString}`),
          fetch(`${API_BASE}/api/feedback?${queryString}`),
        ]);

        if (!dashboardResponse.ok) {
          throw new Error("Unable to fetch dashboard data.");
        }

        const dashboardResult = await dashboardResponse.json();

        if (dashboardResult.status !== "success") {
          throw new Error(
            dashboardResult.message || "Dashboard data unavailable."
          );
        }

        let feedbackList = [];

        if (feedbackResponse.ok) {
          const feedbackResult = await feedbackResponse.json();

          if (Array.isArray(feedbackResult)) {
            feedbackList = feedbackResult;
          } else if (Array.isArray(feedbackResult.feedback)) {
            feedbackList = feedbackResult.feedback;
          } else if (Array.isArray(feedbackResult.data)) {
            feedbackList = feedbackResult.data;
          } else if (Array.isArray(feedbackResult.recent_feedback)) {
            feedbackList = feedbackResult.recent_feedback;
          }
        }

        if (!feedbackList.length) {
          feedbackList = dashboardResult.recent_feedback || [];
        }

        setDashboardData({
          ...EMPTY_DASHBOARD,
          ...dashboardResult,
          stats: {
            ...EMPTY_DASHBOARD.stats,
            ...(dashboardResult.stats || {}),
          },
          sentiment: {
            ...EMPTY_DASHBOARD.sentiment,
            ...(dashboardResult.sentiment || {}),
          },
          recent_feedback: dashboardResult.recent_feedback || [],
          top_issues: dashboardResult.top_issues || [],
        });

        setAllFeedback(feedbackList);
      } catch (err) {
        setError(err.message || "Backend connection failed.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, filterSelection, specificDate]
  );

  // Initial fetch and filter-based fetching
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboard();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  // Automatic refresh
  useEffect(() => {
    const interval = setInterval(() => {
      fetchDashboard(true);
    }, AUTO_REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchDashboard]);

  // =========================================
  // LOGOUT
  // =========================================

  const handleLogout = () => {
    localStorage.removeItem("pp_user");
    localStorage.removeItem("pp_user_id");
    localStorage.removeItem("pp_remember_email");

    window.location.href = "/login";
  };

  // =========================================
  // NAVIGATION
  // =========================================

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
    setUserMenuOpen(false);
    setFeedbackNotice("");
  };

  // =========================================
  // CSV UPLOAD
  // =========================================

  const handleOpenUploadModal = () => {
    setCsvFile(null);
    setCsvFormError("");
    setFeedbackNotice("");
    setUploadModalOpen(true);
  };

  const handleUploadCsv = async () => {
    if (!csvFile) {
      setCsvFormError("Please select a CSV file first.");
      return;
    }

    if (!userId) {
      setCsvFormError("User session not found. Please login again.");
      return;
    }

    if (!csvFile.name.toLowerCase().endsWith(".csv")) {
      setCsvFormError("Please select a valid CSV file.");
      return;
    }

    setCsvSubmitting(true);
    setCsvFormError("");

    try {
      const formData = new FormData();

      formData.append("user_id", userId);
      formData.append("file", csvFile);

      const response = await fetch(
        `${API_BASE}/api/feedback/upload-csv`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "CSV upload failed.");
      }

      const uploadedCount = Number(result.uploaded_count || 0);
      const skippedCount = Number(result.skipped_count || 0);

      setFilterSelection("latest");
      setSpecificDate("");

      setUploadModalOpen(false);
      setCsvFile(null);

      setFeedbackNotice(
        `CSV uploaded successfully! ${uploadedCount} feedback records saved and analyzed.${
          skippedCount ? ` ${skippedCount} blank rows skipped.` : ""
        }`
      );

      setActiveTab("Dashboard");
    } catch (err) {
      console.error("CSV upload error:", err);

      setCsvFormError(
        err.message || "Something went wrong during CSV upload."
      );
    } finally {
      setCsvSubmitting(false);
    }
  };

  // =========================================
  // FILTER FEEDBACK
  // =========================================

  const filteredFeedback = useMemo(() => {
    let feedback = [...allFeedback];

    if (filterSelection === "specific" && specificDate) {
      feedback = feedback.filter((item) => {
        const date = getFeedbackDate(item);

        if (!date) return false;

        const localDate = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0"),
        ].join("-");

        return localDate === specificDate;
      });

      return feedback;
    }

    if (
      filterSelection === "latest" ||
      filterSelection === "all"
    ) {
      return feedback;
    }

    const days = Number(filterSelection);
    const cutoff = new Date();

    cutoff.setDate(cutoff.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);

    return feedback.filter((item) => {
      const date = getFeedbackDate(item);
      return date && date >= cutoff;
    });
  }, [allFeedback, filterSelection, specificDate]);

  // =========================================
  // SENTIMENT CALCULATION
  // =========================================

  const calculatedSentiment = useMemo(() => {
    if (!filteredFeedback.length) {
      return {
        positive: 0,
        neutral: 0,
        negative: 0,
      };
    }

    const counts = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };

    filteredFeedback.forEach((item) => {
      const sentiment = normalizeSentiment(
        item.sentiment ||
          item.sentiment_label ||
          item.sentiment_result
      );

      counts[sentiment.toLowerCase()] += 1;
    });

    return counts;
  }, [filteredFeedback]);

  const sentimentTotal =
    Number(calculatedSentiment.positive || 0) +
    Number(calculatedSentiment.neutral || 0) +
    Number(calculatedSentiment.negative || 0);

  const positivePercent =
    sentimentTotal > 0
      ? Math.round(
          (Number(calculatedSentiment.positive || 0) /
            sentimentTotal) *
            100
        )
      : 0;

  const sentimentChartData = [
    {
      name: "Positive",
      value: Number(calculatedSentiment.positive || 0),
      color: SENTIMENT_COLORS.Positive,
    },
    {
      name: "Neutral",
      value: Number(calculatedSentiment.neutral || 0),
      color: SENTIMENT_COLORS.Neutral,
    },
    {
      name: "Negative",
      value: Number(calculatedSentiment.negative || 0),
      color: SENTIMENT_COLORS.Negative,
    },
  ];

  // =========================================
  // TREND CHART DATA
  // =========================================

  const trendChartData = useMemo(() => {
    const days = ["3", "7", "15", "30"].includes(filterSelection)
      ? Number(filterSelection)
      : filterSelection === "specific"
      ? 1
      : 30;

    const count = Math.min(days || 30, 30);

    const today =
      filterSelection === "specific" && specificDate
        ? new Date(`${specificDate}T12:00:00`)
        : new Date();

    const grouped = {};

    for (let i = count - 1; i >= 0; i--) {
      const date = new Date(today);

      date.setDate(today.getDate() - i);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      grouped[key] = {
        date: key,
        label: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        Positive: 0,
        Neutral: 0,
        Negative: 0,
      };
    }

    filteredFeedback.forEach((item) => {
      const date = getFeedbackDate(item);

      if (!date) return;

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      if (!grouped[key]) return;

      const sentiment = normalizeSentiment(
        item.sentiment ||
          item.sentiment_label ||
          item.sentiment_result
      );

      grouped[key][sentiment] += 1;
    });

    return Object.values(grouped);
  }, [filteredFeedback, filterSelection, specificDate]);

  // =========================================
  // TOP ISSUES
  // =========================================

  const issuesChartData = useMemo(() => {
    return (dashboardData.top_issues || [])
      .slice(0, 6)
      .map((issue) => ({
        name:
          issue.title ||
          issue.issue ||
          issue.problem ||
          "Uncategorized issue",
        mentions: Number(issue.mentions || issue.count || 0),
        priority: getPriority(issue.priority),
      }));
  }, [dashboardData.top_issues]);

  // =========================================
  // STAT CARDS
  // =========================================

  const filterSubtitle =
    filterSelection === "latest"
      ? "Latest CSV upload"
      : filterSelection === "specific"
      ? `Feedback for ${specificDate || "selected date"}`
      : filterSelection === "all"
      ? "All collected responses"
      : `Last ${filterSelection} days`;

  const statCards = [
    {
      title: "Total Feedback",
      value: formatNumber(filteredFeedback.length),
      subtitle: filterSubtitle,
      icon: MessageSquare,
      color: "blue",
    },
    {
      title: "Positive Sentiment",
      value: `${positivePercent}%`,
      subtitle: "Customer satisfaction",
      icon: ThumbsUp,
      color: "green",
    },
    {
      title: "Issues Identified",
      value: formatNumber(dashboardData.stats.issues_identified),
      subtitle: "Detected problems",
      icon: AlertTriangle,
      color: "orange",
    },
    {
      title: "AI Insights",
      value: formatNumber(dashboardData.stats.ai_insights),
      subtitle: "Generated intelligence",
      icon: BrainCircuit,
      color: "purple",
    },
  ];

  // =========================================
  // PAGE HEADING
  // =========================================

  const renderPageHeading = () => (
    <div className="pp-page-heading">
      <div>
        <div className="pp-heading-eyebrow">
          <Sparkles size={14} />
          PRODUCT INTELLIGENCE
        </div>

        <h1>
          {activeTab === "Dashboard"
            ? "Product Overview"
            : activeTab}
        </h1>

        <p>
          {activeTab === "Dashboard"
            ? "Your product feedback, insights, and performance at a glance."
            : `Manage and explore your ${activeTab.toLowerCase()} workspace.`}
        </p>
      </div>

      <div className="pp-heading-actions">
        {activeTab === "Dashboard" && (
          <>
            <select
              className="pp-date-select"
              value={filterSelection}
              onChange={(event) => {
                const selectedValue = event.target.value;

                setFilterSelection(selectedValue);

                if (selectedValue === "specific") {
                  setSpecificDate(getTodayLocal());
                } else {
                  setSpecificDate("");
                }
              }}
              title="Filter feedback"
            >
              <option value="latest">Latest Upload</option>
              <option value="3">3 days</option>
              <option value="7">7 days</option>
              <option value="15">15 days</option>
              <option value="30">30 days</option>
              <option value="all">All time</option>
              <option value="specific">Specific date</option>
            </select>

            {filterSelection === "specific" && (
              <input
                type="date"
                className="pp-date-select"
                value={specificDate}
                max={getTodayLocal()}
                onChange={(event) =>
                  setSpecificDate(event.target.value)
                }
                aria-label="Select feedback date"
              />
            )}
          </>
        )}

        <button
          className="pp-secondary-button"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={15}
            className={refreshing ? "refresh-spinning" : ""}
          />
          Refresh
        </button>

        {activeTab === "Dashboard" && (
          <button
            className="pp-primary-button"
            onClick={handleOpenUploadModal}
          >
            <FileText size={17} />
            Upload CSV
          </button>
        )}
      </div>
    </div>
  );

  // =========================================
  // STAT CARDS
  // =========================================

  const renderStatCards = () => (
    <div className="pp-stat-grid">
      {statCards.map((card) => {
        const Icon = card.icon;

        return (
          <div className="pp-stat-card" key={card.title}>
            <div className="pp-stat-top">
              <div className={`pp-stat-icon ${card.color}`}>
                <Icon size={20} />
              </div>

              <span className={`pp-stat-tag ${card.color}`}>
                <Activity size={12} />
                Overview
              </span>
            </div>

            <div className="pp-stat-value">{card.value}</div>
            <div className="pp-stat-title">{card.title}</div>
            <div className="pp-stat-description">
              {card.subtitle}
            </div>
          </div>
        );
      })}
    </div>
  );

  // =========================================
  // SENTIMENT CHART
  // =========================================

  const renderSentimentChart = () => (
    <section className="pp-panel pp-chart-panel">
      <div className="pp-panel-header">
        <div>
          <h3>Sentiment Analysis</h3>
          <p>Customer feedback sentiment breakdown</p>
        </div>

        <span className="pp-chart-badge">
          <Activity size={13} />
          AI Analyzed
        </span>
      </div>

      <div className="pp-sentiment-chart-content">
        <div className="pp-donut-wrapper">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={sentimentChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={90}
                paddingAngle={4}
                stroke="none"
              >
                {sentimentChartData.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={{
                  background: "#101a2e",
                  border: "1px solid rgba(56,189,248,0.25)",
                  borderRadius: "10px",
                  color: "#fff",
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pp-donut-center">
            <strong>{formatNumber(sentimentTotal)}</strong>
            <span>Responses</span>
          </div>
        </div>

        <div className="pp-sentiment-legend">
          {sentimentChartData.map((item) => {
            const percentage =
              sentimentTotal > 0
                ? Math.round(
                    (item.value / sentimentTotal) * 100
                  )
                : 0;

            return (
              <div
                className="pp-sentiment-legend-item"
                key={item.name}
              >
                <div className="pp-legend-label">
                  <span
                    className="pp-legend-dot"
                    style={{ background: item.color }}
                  />
                  <span>{item.name}</span>
                </div>

                <div className="pp-legend-value">
                  <strong>{formatNumber(item.value)}</strong>
                  <span>{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  // =========================================
  // TREND CHART
  // =========================================

  const renderTrendChart = () => (
    <section className="pp-panel pp-chart-panel">
      <div className="pp-panel-header">
        <div>
          <h3>Feedback Trends</h3>
          <p>Sentiment changes over time</p>
        </div>

        <span className="pp-chart-badge">
          <CalendarDays size={13} />
          {filterSelection === "specific"
            ? specificDate || "Specific date"
            : filterSelection === "latest"
            ? "Latest Upload"
            : filterSelection === "all"
            ? "All time"
            : `${filterSelection} days`}
        </span>
      </div>

      <div className="pp-line-chart">
        <ResponsiveContainer width="100%" height={270}>
          <LineChart
            data={trendChartData}
            margin={{
              top: 10,
              right: 12,
              left: -18,
              bottom: 0,
            }}
          >
            <CartesianGrid
              stroke="rgba(148,163,184,0.10)"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              tick={{ fill: "#8292ac", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={20}
            />

            <YAxis
              tick={{ fill: "#8292ac", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />

            <Tooltip
              contentStyle={{
                background: "#101a2e",
                border: "1px solid rgba(56,189,248,0.25)",
                borderRadius: "10px",
                color: "#fff",
              }}
            />

            <Legend
              wrapperStyle={{
                fontSize: "12px",
                color: "#94a3b8",
                paddingTop: "10px",
              }}
            />

            <Line
              type="monotone"
              dataKey="Positive"
              stroke="#34d399"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              type="monotone"
              dataKey="Neutral"
              stroke="#38bdf8"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              type="monotone"
              dataKey="Negative"
              stroke="#fb7185"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="pp-chart-footnote">
        <CircleCheck size={14} />
        Trend is calculated from feedback records with dates and sentiment labels.
      </div>
    </section>
  );

  // =========================================
  // TOP ISSUES CHART
  // =========================================

  const renderIssuesChart = () => (
    <section className="pp-panel pp-chart-panel">
      <div className="pp-panel-header">
        <div>
          <h3>Top Issues</h3>
          <p>Most frequently reported customer problems</p>
        </div>

        <button
          className="pp-text-button"
          onClick={() =>
            handleTabChange("Insights & Problems")
          }
        >
          View all <ArrowUpRight size={14} />
        </button>
      </div>

      {issuesChartData.length > 0 ? (
        <>
          <div className="pp-issues-chart">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={issuesChartData}
                layout="vertical"
                margin={{
                  top: 5,
                  right: 15,
                  left: 5,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  stroke="rgba(148,163,184,0.10)"
                  horizontal={false}
                />

                <XAxis
                  type="number"
                  tick={{ fill: "#8292ac", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={115}
                  tick={{ fill: "#b8c5d9", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: "#101a2e",
                    border: "1px solid rgba(56,189,248,0.25)",
                    borderRadius: "10px",
                    color: "#fff",
                  }}
                />

                <Bar
                  dataKey="mentions"
                  name="Mentions"
                  fill="#818cf8"
                  radius={[0, 6, 6, 0]}
                  barSize={17}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pp-issue-priority-list">
            {issuesChartData.slice(0, 3).map((issue, index) => (
              <div
                className="pp-issue-priority-row"
                key={issue.name}
              >
                <span className="pp-issue-index">
                  {index + 1}
                </span>

                <span className="pp-issue-name">
                  {issue.name}
                </span>

                <span
                  className={`pp-priority-badge ${issue.priority.toLowerCase()}`}
                >
                  {issue.priority}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="pp-empty-state">
          <ShieldCheck size={28} />
          <strong>No major issues detected</strong>
          <p>
            Problems will appear here as feedback is analyzed.
          </p>
        </div>
      )}
    </section>
  );

  // =========================================
  // AI INSIGHTS
  // =========================================

  const renderAIInsights = () => (
    <section className="pp-panel pp-ai-panel">
      <div className="pp-panel-header">
        <div>
          <div className="pp-ai-title">
            <div className="pp-ai-icon">
              <Sparkles size={17} />
            </div>

            <h3>AI Insights & Recommendations</h3>
          </div>

          <p>
            Product intelligence generated from customer feedback
          </p>
        </div>

        <span className="pp-ai-status">
          <span />
          AI Active
        </span>
      </div>

      <div className="pp-ai-content">
        {dashboardData.ai_summary ||
        dashboardData.ai_insights_text ? (
          <div className="pp-ai-summary">
            <div className="pp-ai-summary-icon">
              <BrainCircuit size={20} />
            </div>

            <p>
              {dashboardData.ai_summary ||
                dashboardData.ai_insights_text}
            </p>
          </div>
        ) : (
          <div className="pp-ai-empty">
            <div className="pp-ai-empty-icon">
              <BrainCircuit size={28} />
            </div>

            <strong>
              Your product intelligence is building
            </strong>

            <p>
              As customer feedback is analyzed, AI insights will
              identify recurring pain points, feature requests,
              and opportunities for improvement.
            </p>
          </div>
        )}
      </div>

      <button
        className="pp-ai-action"
        onClick={() =>
          handleTabChange("Insights & Problems")
        }
      >
        Explore Insights
        <ArrowUpRight size={15} />
      </button>
    </section>
  );

  // =========================================
  // RECENT FEEDBACK
  // =========================================

  const renderRecentFeedback = () => {
    const feedbackToDisplay = [...filteredFeedback]
      .sort((a, b) => {
        const dateA = getFeedbackDate(a)?.getTime() || 0;
        const dateB = getFeedbackDate(b)?.getTime() || 0;

        return dateB - dateA;
      })
      .slice(0, 6);

    return (
      <section className="pp-panel pp-recent-panel">
        <div className="pp-panel-header">
          <div>
            <h3>Recent Feedback</h3>
            <p>
              {filterSelection === "latest"
                ? "Feedback from the latest CSV upload"
                : filterSelection === "specific"
                ? `Feedback for ${specificDate || "selected date"}`
                : filterSelection === "all"
                ? "Latest customer responses across uploads"
                : `Customer responses from the last ${filterSelection} days`}
            </p>
          </div>

          <button
            className="pp-text-button"
            onClick={() => handleTabChange("Feedback")}
          >
            View all <ArrowUpRight size={14} />
          </button>
        </div>

        {feedbackToDisplay.length > 0 ? (
          <div className="pp-feedback-table-wrapper">
            <table className="pp-feedback-table">
              <thead>
                <tr>
                  <th>Customer Feedback</th>
                  <th>Product</th>
                  <th>Sentiment</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {feedbackToDisplay.map((item, index) => {
                  const sentiment = normalizeSentiment(
                    item.sentiment ||
                      item.sentiment_label ||
                      item.sentiment_result
                  );

                  const date = getFeedbackDate(item);

                  return (
                    <tr key={item.id || item.feedback_id || index}>
                      <td>
                        <div className="pp-feedback-text-cell">
                          <div className="pp-feedback-avatar">
                            {(item.customer_name || "C")[0].toUpperCase()}
                          </div>

                          <span title={getFeedbackText(item)}>
                            {getFeedbackText(item)}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="pp-product-tag">
                          {getProductName(item)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`pp-sentiment-badge ${sentiment.toLowerCase()}`}
                        >
                          {sentiment === "Positive" && (
                            <ThumbsUp size={12} />
                          )}

                          {sentiment === "Negative" && (
                            <ThumbsDown size={12} />
                          )}

                          {sentiment === "Neutral" && (
                            <Minus size={12} />
                          )}

                          {sentiment}
                        </span>
                      </td>

                      <td className="pp-feedback-date">
                        {date
                          ? date.toLocaleDateString()
                          : "Recently"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="pp-empty-state">
            <MessageCircle size={28} />

            <strong>
              No feedback available for this selection
            </strong>

            <p>
              Upload a CSV file or choose another date/filter.
            </p>

            <button
              className="pp-primary-button small"
              onClick={handleOpenUploadModal}
            >
              <FileText size={15} />
              Upload CSV
            </button>
          </div>
        )}
      </section>
    );
  };

  // =========================================
  // DASHBOARD OVERVIEW
  // =========================================

  const renderDashboardOverview = () => (
    <>
      {renderPageHeading()}

      {feedbackNotice && (
        <div className="pp-feedback-success-notice">
          <CircleCheck size={18} />

          <span>{feedbackNotice}</span>

          <button
            type="button"
            onClick={() => setFeedbackNotice("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="pp-error-banner">
          <AlertTriangle size={17} />
          <span>{error}</span>

          <button onClick={() => fetchDashboard(true)}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="pp-loading-state">
          <div className="pp-loading-spinner" />
          <span>Loading product intelligence...</span>
        </div>
      ) : (
        <>
          {renderStatCards()}

          <div className="pp-dashboard-grid-two">
            {renderSentimentChart()}
            {renderTrendChart()}
          </div>

          <div className="pp-dashboard-grid-two">
            {renderIssuesChart()}
            {renderAIInsights()}
          </div>

          {renderRecentFeedback()}
        </>
      )}
    </>
  );

  // =========================================
  // SEPARATE PAGE COMPONENT ROUTING
  // =========================================

  const renderActiveContent = () => {
    const commonProps = {
      user: storedUser,
      userId,
      feedback: filteredFeedback,
      allFeedback,
      dashboardData,
      loading,
      onRefresh: () => fetchDashboard(true),
      onUploadFeedback: handleOpenUploadModal,
      onNavigate: handleTabChange,
    };

    switch (activeTab) {
      case "Dashboard":
        return renderDashboardOverview();

      case "Feedback":
        return <Feedback {...commonProps} />;

      case "Insights & Problems":
        return <Insights {...commonProps} />;

      case "RICE Prioritization":
        return <RICE {...commonProps} />;

      case "PRD Generator":
        return <PRDGenerator {...commonProps} />;

      case "Product Roadmap":
        return <Roadmap {...commonProps} />;

      case "Analytics & Reports":
        return <Analytics {...commonProps} />;

      case "Settings":
        return <SettingsPage {...commonProps} />;

      case "Help & Support":
        return <Help {...commonProps} />;

      default:
        return renderDashboardOverview();
    }
  };

  // =========================================
  // HEADER
  // =========================================

  const renderHeader = () => (
    <header className="pp-topbar">
      <div className="pp-topbar-left">
        <button
          className="pp-icon-button pp-mobile-menu-button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open sidebar"
        >
          <Menu size={20} />
        </button>

        <div className="pp-breadcrumb">
          <span className="pp-breadcrumb-root">
            ProductPulse
          </span>

          <ChevronRight size={14} />

          <span className="pp-breadcrumb-current">
            {activeTab}
          </span>
        </div>
      </div>

      <div className="pp-topbar-right">
        <div className="pp-search">
          <Search size={16} />

          <input
            type="text"
            placeholder="Search anything..."
          />

          <kbd>⌘ K</kbd>
        </div>

        <button
          className="pp-icon-button pp-notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <span className="pp-notification-dot" />
        </button>

        <div className="pp-user-menu-wrapper">
          <button
            className="pp-user-menu"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
          >
            <div className="pp-avatar">
              {userInitials || "PM"}
            </div>

            <div className="pp-user-details">
              <span className="pp-user-name">
                {userName}
              </span>

              <span className="pp-user-role">
                Product Manager
              </span>
            </div>

            <ChevronDown size={15} />
          </button>

          {userMenuOpen && (
            <div className="pp-user-dropdown">
              <div className="pp-dropdown-user-info">
                <strong>{userName}</strong>
                <span>{userEmail}</span>
              </div>

              <button
                onClick={() => handleTabChange("Settings")}
              >
                <Settings size={16} />
                Settings
              </button>

              <button
                className="pp-logout-option"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );

  // =========================================
  // MAIN RETURN
  // =========================================

  return (
    <div
      className={`productpulse-layout ${
        sidebarCollapsed ? "pp-sidebar-collapsed" : ""
      }`}
    >
      {mobileSidebarOpen && (
        <div
          className="pp-mobile-overlay"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`pp-sidebar ${
          sidebarCollapsed ? "collapsed" : ""
        } ${mobileSidebarOpen ? "mobile-open" : ""}`}
      >
        <div className="pp-sidebar-brand">
          <div className="pp-brand-icon">
            <Activity size={21} />
          </div>

          {!sidebarCollapsed && (
            <div className="pp-brand-text">
              <strong>ProductPulse</strong>
              <span>AI PRODUCT INTELLIGENCE</span>
            </div>
          )}

          <button
            className="pp-sidebar-collapse"
            onClick={() =>
              setSidebarCollapsed(!sidebarCollapsed)
            }
            title={
              sidebarCollapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
          >
            {sidebarCollapsed ? (
              <ChevronRight size={17} />
            ) : (
              <ChevronLeft size={17} />
            )}
          </button>

          <button
            className="pp-mobile-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="pp-sidebar-section-label">
            WORKSPACE
          </div>
        )}

        <nav className="pp-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;

            return (
              <button
                key={item.name}
                className={`pp-nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => handleTabChange(item.name)}
                title={sidebarCollapsed ? item.name : ""}
              >
                <Icon size={19} strokeWidth={1.8} />

                {!sidebarCollapsed && (
                  <span>{item.name}</span>
                )}

                {isActive && (
                  <span className="pp-nav-active-marker" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="pp-sidebar-bottom">
          {!sidebarCollapsed && (
            <div className="pp-sidebar-section-label">
              PREFERENCES
            </div>
          )}

          {secondaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;

            return (
              <button
                key={item.name}
                className={`pp-nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => handleTabChange(item.name)}
                title={sidebarCollapsed ? item.name : ""}
              >
                <Icon size={19} strokeWidth={1.8} />

                {!sidebarCollapsed && (
                  <span>{item.name}</span>
                )}

                {isActive && (
                  <span className="pp-nav-active-marker" />
                )}
              </button>
            );
          })}

          {!sidebarCollapsed && (
            <div className="pp-sidebar-upgrade">
              <div className="pp-upgrade-icon">
                <Zap size={17} />
              </div>

              <strong>ProductPulse AI</strong>

              <p>
                Turn feedback into better products.
              </p>

              <div className="pp-upgrade-footer">
                <span>AI Intelligence</span>
                <Sparkles size={14} />
              </div>
            </div>
          )}

          <button
            className="pp-nav-item pp-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />

            {!sidebarCollapsed && (
              <span>Logout</span>
            )}
          </button>
        </div>
      </aside>

      <main className="pp-main-content">
        {renderHeader()}

        <div className="pp-content-area">
          {renderActiveContent()}

          <footer className="pp-dashboard-footer">
            <span>
              <Activity size={13} />
              ProductPulse AI
            </span>

            <span>
              Product Intelligence Workspace
            </span>
          </footer>
        </div>
      </main>

      {/* CSV UPLOAD MODAL */}

      {uploadModalOpen && (
        <div
          className="pp-feedback-modal-overlay"
          onClick={() => {
            if (!csvSubmitting) {
              setUploadModalOpen(false);
            }
          }}
        >
          <div
            className="pp-feedback-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-feedback-modal-header">
              <div>
                <div className="pp-feedback-modal-icon">
                  <FileText size={22} />
                </div>

                <h2>Upload Customer Feedback</h2>

                <p>
                  Import feedback in bulk and analyze it with
                  ProductPulse AI.
                </p>
              </div>

              <button
                className="pp-feedback-modal-close"
                type="button"
                onClick={() => setUploadModalOpen(false)}
                disabled={csvSubmitting}
                aria-label="Close upload modal"
              >
                ×
              </button>
            </div>

            <div className="pp-csv-upload-section">
              <div className="pp-feedback-form-group">
                <label htmlFor="pp-csv-file">
                  Select CSV File
                </label>

                <input
                  id="pp-csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => {
                    setCsvFile(
                      event.target.files?.[0] || null
                    );

                    setCsvFormError("");
                  }}
                  disabled={csvSubmitting}
                />

                {csvFile && (
                  <div className="pp-csv-selected-file">
                    <FileText size={16} />

                    <span>{csvFile.name}</span>

                    <button
                      type="button"
                      onClick={() => {
                        setCsvFile(null);

                        const input = document.getElementById(
                          "pp-csv-file"
                        );

                        if (input) input.value = "";
                      }}
                      disabled={csvSubmitting}
                      aria-label="Remove selected CSV file"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <p className="pp-csv-help">
                  CSV must contain product_name and feedback_text
                  columns. Maximum 500 records.
                </p>
              </div>

              {csvFormError && (
                <div className="pp-feedback-form-error">
                  <AlertTriangle size={15} />
                  {csvFormError}
                </div>
              )}

              <div className="pp-feedback-modal-actions">
                <button
                  type="button"
                  className="pp-feedback-secondary-btn"
                  onClick={() => setUploadModalOpen(false)}
                  disabled={csvSubmitting}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="pp-feedback-primary-btn pp-csv-upload-btn"
                  onClick={handleUploadCsv}
                  disabled={!csvFile || csvSubmitting}
                >
                  {csvSubmitting ? (
                    <>
                      <RefreshCw
                        size={16}
                        className="refresh-spinning"
                      />

                      Uploading & Analyzing...
                    </>
                  ) : (
                    <>
                      <FileText size={16} />
                      Upload CSV & Analyze
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;