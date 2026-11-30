import { useMemo } from "react";
import {
  Lightbulb, AlertTriangle, TrendingUp, MessageSquare, Sparkles, Bug, Gauge,
  Palette, CreditCard, ShieldAlert, Target, Zap, CheckCircle2,
} from "lucide-react";
import "./Insights.css";

const categoryIcons = {
  "Bug / Technical Issue": Bug,
  Performance: Gauge,
  "UI / UX": Palette,
  "Feature Request": Lightbulb,
  Pricing: CreditCard,
  Security: ShieldAlert,
};

function normalizeIssues(feedback) {
  const issueMap = {};

  feedback.forEach((item) => {
    const detected = Array.isArray(item.detected_issues)
      ? item.detected_issues
      : [];

    detected.forEach((issue) => {
      const name =
        typeof issue === "string"
          ? issue
          : issue?.issue || issue?.name || issue?.title;

      if (!name) return;

      if (!issueMap[name]) {
        issueMap[name] = {
          name,
          count: 0,
          negative: 0,
          category: item.category || "General Feedback",
          examples: [],
        };
      }

      issueMap[name].count += 1;

      if (item.sentiment === "Negative") {
        issueMap[name].negative += 1;
      }

      if (
        item.feedback_text &&
        issueMap[name].examples.length < 2
      ) {
        issueMap[name].examples.push(item.feedback_text);
      }
    });
  });

  return Object.values(issueMap)
    .map((issue) => ({
      ...issue,
      priority:
        issue.count >= 10
          ? "High"
          : issue.count >= 5
          ? "Medium"
          : "Low",
    }))
    .sort((a, b) => b.count - a.count);
}

function getCategoryStats(feedback) {
  const map = {};

  feedback.forEach((item) => {
    const name = item.category || "General Feedback";
    map[name] = (map[name] || 0) + 1;
  });

  return Object.entries(map)
    .map(([name, count]) => ({
      name,
      count,
      percentage: feedback.length
        ? Math.round((count / feedback.length) * 100)
        : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export default function Insights({
  feedback = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const issues = useMemo(
    () => normalizeIssues(feedback),
    [feedback]
  );

  const categories = useMemo(
    () => getCategoryStats(feedback),
    [feedback]
  );

  const negativeCount = feedback.filter(
    (item) => item.sentiment === "Negative"
  ).length;

  const topIssue = issues[0];
  const highPriorityCount = issues.filter(
    (item) => item.priority === "High"
  ).length;

  const recommendations = [
    {
      icon: Target,
      title: "Prioritize recurring problems",
      description:
        "Focus product improvement efforts on issues appearing repeatedly in customer feedback.",
    },
    {
      icon: Zap,
      title: "Reduce customer friction",
      description:
        "Investigate negative experiences and remove the obstacles affecting user journeys.",
    },
    {
      icon: CheckCircle2,
      title: "Validate improvements",
      description:
        "Monitor future feedback to measure whether implemented changes solve the identified problems.",
    },
  ];

  return (
    <div className="insights-page">

      {/* HERO */}
      <section className="insights-hero">
        <div className="insights-hero-content">
          <div className="insights-eyebrow">
            <Sparkles size={15} />
            PRODUCT INTELLIGENCE CENTER
          </div>

          <h1>
            Understand the problem.
            <br />
            <span>Discover the opportunity.</span>
          </h1>

          <p>
            Transform customer feedback into meaningful product
            intelligence. Discover recurring problems, identify
            weak areas, and decide what deserves attention.
          </p>

          <div className="insights-hero-meta">
            <span>
              <MessageSquare size={14} />
              {feedback.length.toLocaleString()} feedback analyzed
            </span>

            <span>
              <AlertTriangle size={14} />
              {issues.length} problem patterns detected
            </span>
          </div>
        </div>

        <div className="insights-hero-visual">
          <div className="insights-orbit orbit-one" />
          <div className="insights-orbit orbit-two" />

          <div className="insights-hero-center">
            <Sparkles size={34} />
            <span>AI</span>
            <small>INSIGHTS</small>
          </div>

          <div className="orbit-dot dot-one" />
          <div className="orbit-dot dot-two" />
          <div className="orbit-dot dot-three" />
        </div>
      </section>

      {error && (
        <div className="insights-error">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* KEY METRICS */}
      <section className="insights-metrics">
        <div className="insight-glass-card metric-card">
          <div className="metric-icon blue">
            <MessageSquare size={19} />
          </div>
          <div>
            <span>Feedback Analyzed</span>
            <h2>{feedback.length.toLocaleString()}</h2>
            <small>Current selection</small>
          </div>
        </div>

        <div className="insight-glass-card metric-card">
          <div className="metric-icon purple">
            <Lightbulb size={19} />
          </div>
          <div>
            <span>Problems Identified</span>
            <h2>{issues.length}</h2>
            <small>Unique issue patterns</small>
          </div>
        </div>

        <div className="insight-glass-card metric-card">
          <div className="metric-icon red">
            <AlertTriangle size={19} />
          </div>
          <div>
            <span>High Priority</span>
            <h2>{highPriorityCount}</h2>
            <small>Based on issue frequency</small>
          </div>
        </div>

        <div className="insight-glass-card metric-card">
          <div className="metric-icon cyan">
            <TrendingUp size={19} />
          </div>
          <div>
            <span>Negative Feedback</span>
            <h2>{negativeCount}</h2>
            <small>
              {feedback.length
                ? `${Math.round(
                    (negativeCount / feedback.length) * 100
                  )}% of feedback`
                : "No feedback available"}
            </small>
          </div>
        </div>
      </section>

      {/* MAIN ANALYTICS */}
      <section className="insights-analytics-grid">

        {/* IMPORTANT CHART */}
        <div className="insight-glass-card distribution-card">
          <div className="insight-section-heading">
            <div>
              <span className="section-kicker">ANALYTICS OVERVIEW</span>
              <h2>Problem Distribution</h2>
              <p>
                Which product areas are receiving the most feedback?
              </p>
            </div>

            <div className="chart-icon">
              <TrendingUp size={20} />
            </div>
          </div>

          {categories.length ? (
            <div className="distribution-chart">
              <div className="chart-scale">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>

              <div className="chart-grid-lines">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>

              <div className="chart-bars">
                {categories.slice(0, 6).map((category, index) => {
                  const Icon =
                    categoryIcons[category.name] || Lightbulb;

                  return (
                    <div className="chart-bar-row" key={category.name}>
                      <div className="chart-category-label">
                        <div className={`chart-category-icon shade-${index % 4}`}>
                          <Icon size={15} />
                        </div>
                        <span>{category.name}</span>
                      </div>

                      <div className="chart-bar-area">
                        <div
                          className={`chart-bar shade-${index % 4}`}
                          style={{
                            width: `${category.percentage}%`,
                          }}
                        />
                      </div>

                      <strong>{category.percentage}%</strong>
                    </div>
                  );
                })}
              </div>

              <div className="chart-footer">
                <span>
                  <span className="chart-legend-dot" />
                  Share of total feedback
                </span>
                <span>{feedback.length} records</span>
              </div>
            </div>
          ) : (
            <div className="insights-empty">
              <TrendingUp size={30} />
              <h3>Waiting for feedback data</h3>
              <p>
                Category distribution will appear when feedback
                is available.
              </p>
            </div>
          )}
        </div>

        {/* KEY FINDING */}
        <div className="insight-glass-card key-finding-card">
          <div className="insight-section-heading">
            <div>
              <span className="section-kicker">IMPORTANT DISCOVERY</span>
              <h2>Key Finding</h2>
              <p>Your most prominent product signal</p>
            </div>
            <Lightbulb size={21} className="finding-heading-icon" />
          </div>

          {topIssue ? (
            <>
              <div className="finding-highlight">
                <span>TOP RECURRING PROBLEM</span>
                <h3>{topIssue.name}</h3>
                <p>
                  This problem has been identified across
                  multiple customer feedback records.
                </p>
              </div>

              <div className="finding-number-row">
                <div>
                  <strong>{topIssue.count}</strong>
                  <span>Mentions</span>
                </div>

                <div className={`finding-priority ${topIssue.priority.toLowerCase()}`}>
                  <span>{topIssue.priority}</span>
                  <small>Frequency-based priority</small>
                </div>
              </div>

              <div className="finding-action">
                <Sparkles size={16} />
                Investigate this issue during your next product review.
              </div>
            </>
          ) : (
            <div className="insights-empty">
              <Lightbulb size={30} />
              <h3>No key finding yet</h3>
              <p>Add feedback to discover recurring product problems.</p>
            </div>
          )}
        </div>
      </section>

      {/* PROBLEM INTELLIGENCE */}
      <section className="problem-intelligence-section">
        <div className="insights-section-title">
          <div>
            <span className="section-kicker">DEEPER ANALYSIS</span>
            <h2>Problem Intelligence</h2>
            <p>
              Explore the issues that are affecting your product experience.
            </p>
          </div>

          <div className="problem-total">
            {issues.length} detected
          </div>
        </div>

        {issues.length ? (
          <div className="problem-cards-grid">
            {issues.slice(0, 6).map((issue, index) => {
              const Icon =
                categoryIcons[issue.category] || AlertTriangle;

              return (
                <article className="problem-glass-card" key={issue.name}>
                  <div className="problem-card-top">
                    <div className="problem-card-icon">
                      <Icon size={20} />
                    </div>

                    <span className={`problem-priority ${issue.priority.toLowerCase()}`}>
                      {issue.priority} Priority
                    </span>
                  </div>

                  <span className="problem-index">
                    PROBLEM 0{index + 1}
                  </span>

                  <h3>{issue.name}</h3>
                  <p className="problem-category">{issue.category}</p>

                  <div className="problem-card-bottom">
                    <div>
                      <strong>{issue.count}</strong>
                      <span>Mentions</span>
                    </div>

                    <div>
                      <strong>{issue.negative}</strong>
                      <span>Negative</span>
                    </div>
                  </div>

                  {issue.examples.length > 0 && (
                    <div className="problem-example">
                      <span>Customer voice</span>
                      <p>"{issue.examples[0]}"</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="insight-glass-card empty-problems">
            <AlertTriangle size={30} />
            <h3>No problems detected yet</h3>
            <p>
              Product problems will appear here after feedback analysis.
            </p>
          </div>
        )}
      </section>

      {/* PRODUCT ACTIONS */}
      <section className="insight-glass-card actions-section">
        <div className="insight-section-heading">
          <div>
            <span className="section-kicker">WHAT SHOULD HAPPEN NEXT?</span>
            <h2>Recommended Product Actions</h2>
            <p>
              Practical steps for turning product insights into decisions.
            </p>
          </div>
          <Target size={22} className="finding-heading-icon" />
        </div>

        <div className="product-actions-grid">
          {recommendations.map((item, index) => {
            const Icon = item.icon;

            return (
              <div className="product-action-card" key={item.title}>
                <div className="action-number">0{index + 1}</div>

                <div className="action-icon">
                  <Icon size={19} />
                </div>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <div className="insights-bottom-note">
        <Sparkles size={15} />
        <span>
          ProductPulse Intelligence · Insights are based on the currently
          selected feedback records.
        </span>

        <button onClick={() => onRefresh?.()} disabled={loading}>
          <TrendingUp size={14} />
          Update data
        </button>
      </div>
    </div>
  );
}