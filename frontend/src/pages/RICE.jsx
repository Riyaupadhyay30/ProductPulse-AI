import { useMemo, useState } from "react";
import "./RICE.css";

const getIssues = (value) => {
  if (!value) return [];

  let parsed = value;

  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return [value.trim()].filter(Boolean);
    }
  }

  if (!Array.isArray(parsed)) parsed = [parsed];

  return parsed
    .map((item) => {
      if (typeof item === "string") return item.trim();

      return (
        item?.issue ||
        item?.name ||
        item?.title ||
        item?.description ||
        ""
      ).trim();
    })
    .filter(Boolean);
};

const getPriority = (score) => {
  if (score >= 20) return "High";
  if (score >= 5) return "Medium";
  return "Low";
};

const formatScore = (score) =>
  score.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const calculateScore = (feature) =>
  (feature.reach * feature.impact * (feature.confidence / 100)) /
  feature.effort;

function buildFeatures(feedback) {
  const issueMap = new Map();

  feedback.forEach((item) => {
    const detectedIssues = getIssues(item.detected_issues);
    const category = item.category || "General Feedback";
    const uniqueIssues = [...new Set(detectedIssues)];
    const candidates = uniqueIssues.length ? uniqueIssues : [category];

    candidates.forEach((issue) => {
      const key = issue.toLowerCase().trim();
      if (!key) return;

      if (!issueMap.has(key)) {
        issueMap.set(key, {
          id: key,
          name: issue,
          category,
          reach: 0,
          negativeCount: 0,
          feedbackExamples: [],
        });
      }

      const entry = issueMap.get(key);
      entry.reach += 1;

      if (String(item.sentiment || "").toLowerCase() === "negative") {
        entry.negativeCount += 1;
      }

      if (item.feedback_text && entry.feedbackExamples.length < 2) {
        entry.feedbackExamples.push(item.feedback_text);
      }
    });
  });

  return Array.from(issueMap.values())
    .map((item) => {
      const negativeRatio = item.negativeCount / item.reach;

      const impact =
        negativeRatio >= 0.7 ? 3 :
        negativeRatio >= 0.4 ? 2 : 1;

      const confidence =
        item.reach >= 10 ? 90 :
        item.reach >= 5 ? 80 :
        item.reach >= 2 ? 70 : 60;

      const categoryText = item.category.toLowerCase();

      const effort =
        categoryText.includes("bug") ||
        categoryText.includes("technical") ||
        categoryText.includes("performance")
          ? 1.5
          : categoryText.includes("feature")
          ? 2.5
          : 2;

      const feature = { ...item, impact, confidence, effort };

      return {
        ...feature,
        score: calculateScore(feature),
      };
    })
    .sort((a, b) => b.score - a.score);
}

function RicePriorityMatrix({ features }) {
  const width = 680;
  const height = 350;
  const left = 66;
  const right = 25;
  const top = 24;
  const bottom = 65;

  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const maxReach = Math.max(
    5,
    ...features.map((feature) => feature.reach)
  );

  const xPosition = (reach) =>
    left + (reach / maxReach) * plotWidth;

  const yPosition = (impact) =>
    top + ((3 - impact) / 2) * plotHeight;

  const priorityColor = (score) => {
    const priority = getPriority(score);

    if (priority === "High") return "#ff718c";
    if (priority === "Medium") return "#f4c36d";
    return "#55d6b0";
  };

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <section className="rice-matrix-section">
      <div className="rice-section-heading">
        <div>
          <span className="rice-small-label">STRATEGIC DECISION VIEW</span>
          <h2>RICE Priority Matrix</h2>
          <p>
            Compare feedback reach and estimated impact to spot important
            opportunities.
          </p>
        </div>
        <span className="rice-matrix-icon">◎</span>
      </div>

      <div className="rice-matrix-legend">
        <span><i className="matrix-dot high-dot" /> High Priority</span>
        <span><i className="matrix-dot medium-dot" /> Medium Priority</span>
        <span><i className="matrix-dot low-dot" /> Low Priority</span>
        <span className="matrix-size-note">Larger bubble = higher confidence</span>
      </div>

      {features.length === 0 ? (
        <div className="rice-matrix-empty">
          No feedback data available to build the priority matrix.
        </div>
      ) : (
        <div className="rice-matrix-scroll">
          <svg
            className="rice-matrix-svg"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="RICE priority matrix showing reach against impact"
          >
            {ticks.map((tick) => {
              const x = left + tick * plotWidth;
              const reachValue = Math.round(tick * maxReach);

              return (
                <g key={tick}>
                  <line
                    x1={x}
                    y1={top}
                    x2={x}
                    y2={top + plotHeight}
                    className="matrix-grid-line"
                  />
                  <text
                    x={x}
                    y={top + plotHeight + 22}
                    textAnchor="middle"
                    className="matrix-axis-tick"
                  >
                    {reachValue}
                  </text>
                </g>
              );
            })}

            {[1, 2, 3].map((impact) => {
              const y = yPosition(impact);

              return (
                <g key={impact}>
                  <line
                    x1={left}
                    y1={y}
                    x2={left + plotWidth}
                    y2={y}
                    className="matrix-grid-line"
                  />
                  <text
                    x={left - 17}
                    y={y + 4}
                    textAnchor="end"
                    className="matrix-axis-tick"
                  >
                    {impact}
                  </text>
                </g>
              );
            })}

            <line
              x1={left}
              y1={top + plotHeight}
              x2={left + plotWidth}
              y2={top + plotHeight}
              className="matrix-axis-line"
            />
            <line
              x1={left}
              y1={top}
              x2={left}
              y2={top + plotHeight}
              className="matrix-axis-line"
            />

            <text
              x={left + plotWidth / 2}
              y={height - 10}
              textAnchor="middle"
              className="matrix-axis-title"
            >
              REACH · FEEDBACK MENTIONS
            </text>

            <text
              x="17"
              y={top + plotHeight / 2}
              textAnchor="middle"
              transform={`rotate(-90 17 ${top + plotHeight / 2})`}
              className="matrix-axis-title"
            >
              IMPACT
            </text>

            {features.map((feature) => {
              const radius = 8 + (feature.confidence - 60) * 0.22;
              const x = xPosition(feature.reach);
              const y = yPosition(feature.impact);
              const color = priorityColor(feature.score);

              return (
                <g key={feature.id} className="matrix-bubble">
                  <title>
                    {`${feature.name} | Reach: ${feature.reach} | Impact: ${feature.impact} | Confidence: ${feature.confidence}% | RICE: ${formatScore(feature.score)} | ${getPriority(feature.score)}`}
                  </title>
                  <circle
                    cx={x}
                    cy={y}
                    r={radius + 5}
                    fill={color}
                    opacity="0.10"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={color}
                    fillOpacity="0.75"
                    stroke={color}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="2.5"
                    fill="#ffffff"
                    opacity="0.9"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="rice-matrix-footer">
        <span>Hover over a bubble to view its RICE details.</span>
        <span>{features.length} opportunities plotted</span>
      </div>
    </section>
  );
}

export default function RICE({
  feedback = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const rankedFeatures = useMemo(
    () => buildFeatures(feedback),
    [feedback]
  );

  const filteredFeatures = rankedFeatures.filter((feature) => {
    const query = search.toLowerCase();

    const matchesSearch =
      feature.name.toLowerCase().includes(query) ||
      feature.category.toLowerCase().includes(query);

    const matchesPriority =
      priorityFilter === "All" ||
      getPriority(feature.score) === priorityFilter;

    return matchesSearch && matchesPriority;
  });

  const totalIssues = rankedFeatures.length;

  const highPriority = rankedFeatures.filter(
    (feature) => getPriority(feature.score) === "High"
  ).length;

  const topFeature = rankedFeatures[0];

  return (
    <div className="rice-page">
      <div className="rice-heading">
        <div>
          <div className="rice-eyebrow">
            <span className="rice-eyebrow-dot"></span>
            PRODUCT STRATEGY / LIVE PRIORITIZATION
          </div>
          <h1>RICE Prioritization</h1>
          <p>
            Prioritize product problems using insights from your Dashboard
            feedback.
          </p>
        </div>

        <button
          className="rice-add-btn"
          onClick={onRefresh}
          disabled={loading}
        >
          ↻ {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      <div className="rice-formula-panel">
        <div className="rice-formula-info">
          <div className="rice-formula-icon">ƒ</div>
          <div>
            <span className="rice-small-label">PRIORITIZATION MODEL</span>
            <h3>RICE Scoring Formula</h3>
          </div>
        </div>

        <div className="rice-formula">
          <span>Reach</span><b>×</b><span>Impact</span><b>×</b>
          <span>Confidence</span><b>÷</b><span>Effort</span>
        </div>

        <p>
          Candidates are generated from detected issues and feedback
          categories.
        </p>
      </div>

      {error && (
        <div className="rice-form-error">
          Dashboard data error: {error}
        </div>
      )}

      <div className="rice-stats-grid">
        <div className="rice-stat-card">
          <div className="rice-stat-top">
            <span>Feedback Analyzed</span>
            <span className="rice-stat-icon blue">◇</span>
          </div>
          <h2>{feedback.length}</h2>
          <small>Based on current Dashboard filter</small>
        </div>

        <div className="rice-stat-card">
          <div className="rice-stat-top">
            <span>Problems Identified</span>
            <span className="rice-stat-icon purple">⌕</span>
          </div>
          <h2>{totalIssues}</h2>
          <small>Unique issues and categories</small>
        </div>

        <div className="rice-stat-card">
          <div className="rice-stat-top">
            <span>High Priority</span>
            <span className="rice-stat-icon cyan">↗</span>
          </div>
          <h2>{highPriority}</h2>
          <small>Suggested high-priority candidates</small>
        </div>

        <div className="rice-stat-card featured-stat">
          <div className="rice-stat-top">
            <span>Top Opportunity</span>
            <span className="rice-stat-icon green">★</span>
          </div>
          <h2 className="rice-top-feature-name">
            {topFeature ? topFeature.name : "No data"}
          </h2>
          <small>
            {topFeature
              ? `RICE Score: ${formatScore(topFeature.score)}`
              : "Upload feedback to get started"}
          </small>
        </div>
      </div>

      {/* NEW: LIVE RICE PRIORITY MATRIX */}
      <RicePriorityMatrix features={rankedFeatures} />

      <div className="rice-content-grid">
        <section className="rice-ranking-section">
          <div className="rice-section-heading">
            <div>
              <span className="rice-small-label">LIVE FEEDBACK ANALYSIS</span>
              <h2>Problem Prioritization</h2>
              <p>Ranked using feedback frequency and estimated RICE inputs</p>
            </div>
            <span className="rice-live-tag">
              <span></span> LIVE DATA
            </span>
          </div>

          <div className="rice-toolbar">
            <div className="rice-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search problems..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          <div className="rice-table-wrapper">
            <table className="rice-table">
              <thead>
                <tr>
                  <th>RANK</th>
                  <th>PROBLEM / FEATURE</th>
                  <th>REACH</th>
                  <th>IMPACT</th>
                  <th>CONFIDENCE</th>
                  <th>EFFORT</th>
                  <th>RICE SCORE</th>
                  <th>PRIORITY</th>
                </tr>
              </thead>

              <tbody>
                {filteredFeatures.map((feature) => {
                  const priority = getPriority(feature.score);
                  const rank = rankedFeatures.findIndex(
                    (item) => item.id === feature.id
                  ) + 1;

                  return (
                    <tr key={feature.id}>
                      <td>
                        <span
                          className={`rice-rank ${
                            rank === 1 ? "first-rank" : ""
                          }`}
                        >
                          {String(rank).padStart(2, "0")}
                        </span>
                      </td>

                      <td>
                        <div className="rice-feature-cell">
                          <strong>{feature.name}</strong>
                          <span>{feature.category}</span>
                        </div>
                      </td>

                      <td>{feature.reach}</td>
                      <td>{feature.impact}</td>
                      <td>{feature.confidence}%</td>
                      <td>{feature.effort}</td>

                      <td>
                        <strong className="rice-score">
                          {formatScore(feature.score)}
                        </strong>
                      </td>

                      <td>
                        <span className={`rice-priority ${priority.toLowerCase()}`}>
                          {priority}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {!loading && filteredFeatures.length === 0 && (
                  <tr>
                    <td colSpan="8" className="rice-empty">
                      {feedback.length === 0
                        ? "No feedback available for the selected Dashboard filter."
                        : "No matching problems found."}
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td colSpan="8" className="rice-empty">
                      Updating prioritization data...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="rice-table-footer">
            Showing {filteredFeatures.length} of {totalIssues} candidates
            <span>Automatically ranked by RICE score</span>
          </div>
        </section>

        <section className="rice-chart-section">
          <div className="rice-section-heading">
            <div>
              <span className="rice-small-label">SCORE COMPARISON</span>
              <h2>Top 5 Problems</h2>
              <p>Highest scoring feedback opportunities</p>
            </div>
            <span className="rice-chart-icon">▥</span>
          </div>

          <div className="rice-chart">
            {rankedFeatures.slice(0, 5).map((feature, index) => {
              const maxScore = rankedFeatures[0]?.score || 1;
              const percentage = (feature.score / maxScore) * 100;

              return (
                <div className="rice-chart-item" key={feature.id}>
                  <div className="rice-chart-label">
                    <span className="rice-chart-rank">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <strong title={feature.name}>{feature.name}</strong>
                    <span>{formatScore(feature.score)}</span>
                  </div>

                  <div className="rice-bar-track">
                    <div
                      className={`rice-bar bar-${index + 1}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {rankedFeatures.length === 0 && (
              <p className="rice-empty-chart">
                No problem data available yet.
              </p>
            )}
          </div>

          <div className="rice-chart-note">
            <span>✦</span>
            This chart updates when Dashboard feedback or its date filter changes.
          </div>
        </section>
      </div>

      <div className="rice-guide">
        <div>
          <span className="rice-small-label">SCORING METHODOLOGY</span>
          <h3>How are scores estimated?</h3>
          <p>
            Initial estimates are derived from available feedback patterns.
          </p>
        </div>

        <div className="rice-guide-items">
          <div>
            <b>Reach</b>
            <span>Number of feedback records mentioning the issue.</span>
          </div>
          <div>
            <b>Impact</b>
            <span>Estimated from the proportion of negative feedback.</span>
          </div>
          <div>
            <b>Confidence</b>
            <span>Estimated from the number of matching feedback records.</span>
          </div>
          <div>
            <b>Effort</b>
            <span>Initial category-based estimate in person-months.</span>
          </div>
        </div>
      </div>
    </div>
  );
}