import { useMemo, useState } from "react";
import "./PRDGenerator.css";

const getText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    return value.issue || value.name || value.title || value.text || "";
  }
  return String(value);
};

const getIssues = (feedback) => {
  const issueMap = new Map();

  feedback.forEach((item) => {
    const detected =
      item.detected_issues ||
      item.analysis?.detected_issues ||
      item.issues ||
      [];

    let issues = Array.isArray(detected) ? detected : [detected];

    if (!issues.length || !issues.some(getText)) {
      issues = [item.category || "General Feedback"];
    }

    [...new Set(issues.map(getText).filter(Boolean))].forEach((issue) => {
      const key = issue.trim();
      if (!key) return;

      if (!issueMap.has(key)) {
        issueMap.set(key, {
          name: key,
          count: 0,
          negative: 0,
          examples: [],
        });
      }

      const current = issueMap.get(key);
      current.count += 1;

      if (
        String(item.sentiment || "").toLowerCase() === "negative"
      ) {
        current.negative += 1;
      }

      const example =
        item.feedback_text ||
        item.text ||
        item.review ||
        "";

      if (example && current.examples.length < 3) {
        current.examples.push(example);
      }
    });
  });

  return [...issueMap.values()].sort((a, b) => b.count - a.count);
};

const makePRD = ({ productName, issue, objective, targetUsers, priority }) => {
  const issueName = issue.name;
  const negativeRate = issue.count
    ? Math.round((issue.negative / issue.count) * 100)
    : 0;

  const examples = issue.examples.length
    ? issue.examples.map((example) => `- "${example}"`).join("\n")
    : "- No individual feedback example available.";

  return {
    overview: `${productName} has received ${issue.count} feedback mention(s) related to "${issueName}". ${issue.negative} of these mentions are negative (${negativeRate}%). This indicates an area that may require product attention.\n\nThe purpose of this PRD is to define a structured approach to investigate and address this problem.`,
    problem: `Users are experiencing "${issueName}" while interacting with ${productName}. This may negatively affect the user experience, satisfaction, and continued product usage.\n\nFeedback evidence:\n${examples}`,
    objective:
      objective ||
      `Improve the user experience by reducing issues related to ${issueName} and addressing the underlying user pain points.`,
    solution: `Investigate the root cause of "${issueName}", identify the affected user journeys, and implement a focused product improvement. The solution should be validated through testing and monitored using measurable success metrics.`,
    users:
      targetUsers ||
      "Existing users who have experienced this issue, including new and returning customers.",
    stories: [
      `As a user, I want the "${issueName}" problem to be resolved so that I can use the product without interruption.`,
      `As a user, I want clear feedback when an issue occurs so that I understand what action to take.`,
      `As a product manager, I want to monitor reports related to "${issueName}" so that I can measure whether the solution is effective.`,
    ],
    requirements: [
      `Identify and document the root cause of "${issueName}".`,
      "Implement the required product or technical improvement.",
      "Ensure the improvement works across the supported user journeys.",
      "Provide clear and helpful user feedback wherever applicable.",
      "Capture relevant events or metrics to monitor the improvement.",
    ],
    acceptance: [
      "The identified issue can be reproduced and its root cause is documented.",
      "The proposed solution addresses the identified root cause.",
      "The affected user journey works as expected after implementation.",
      "No critical regression is introduced in related functionality.",
      "Relevant success metrics can be tracked after release.",
    ],
    metrics: [
      "Reduction in feedback mentions related to the selected issue.",
      "Reduction in negative feedback associated with the issue.",
      "Improvement in overall user satisfaction.",
      "Reduction in issue recurrence after release.",
    ],
    priority,
  };
};

export default function PRDGenerator({
  feedback = [],
  loading = false,
  error = "",
  onRefresh,
}) {
  const issues = useMemo(() => getIssues(feedback), [feedback]);

  const [productName, setProductName] = useState("ProductPulse");
  const [selectedIssue, setSelectedIssue] = useState("");
  const [objective, setObjective] = useState("");
  const [targetUsers, setTargetUsers] = useState("");
  const [priority, setPriority] = useState("High");
  const [prd, setPrd] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");

  const currentIssue = issues.find((item) => item.name === selectedIssue);

  const handleGenerate = () => {
    if (!currentIssue) return;

    setPrd(
      makePRD({
        productName,
        issue: currentIssue,
        objective,
        targetUsers,
        priority,
      })
    );

    setActiveSection("overview");
  };

  const updatePrd = (field, value) => {
    setPrd((previous) => ({ ...previous, [field]: value }));
  };

  const downloadPRD = () => {
    if (!prd) return;

    const content = `# Product Requirements Document

## Product
${productName}

## Priority
${prd.priority}

## Problem Overview
${prd.overview}

## Problem Statement
${prd.problem}

## Objective
${prd.objective}

## Target Users
${prd.users}

## Proposed Solution
${prd.solution}

## User Stories
${prd.stories.map((item) => `- ${item}`).join("\n")}

## Functional Requirements
${prd.requirements.map((item, index) => `${index + 1}. ${item}`).join("\n")}

## Acceptance Criteria
${prd.acceptance.map((item) => `- [ ] ${item}`).join("\n")}

## Success Metrics
${prd.metrics.map((item) => `- ${item}`).join("\n")}
`;

    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${productName.replace(/\s+/g, "_")}_PRD.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const sections = [
    { id: "overview", label: "Overview", icon: "◈" },
    { id: "problem", label: "Problem Statement", icon: "◎" },
    { id: "objective", label: "Objective", icon: "◉" },
    { id: "solution", label: "Proposed Solution", icon: "✧" },
    { id: "stories", label: "User Stories", icon: "▤" },
    { id: "requirements", label: "Requirements", icon: "☷" },
    { id: "acceptance", label: "Acceptance Criteria", icon: "✓" },
    { id: "metrics", label: "Success Metrics", icon: "↗" },
  ];

  return (
    <div className="prd-page">
      <div className="prd-heading">
        <div>
          <div className="prd-eyebrow">PRODUCT PLANNING WORKSPACE</div>
          <h1>PRD Generator</h1>
          <p>
            Transform customer feedback into structured product requirements.
          </p>
        </div>

        <button className="prd-refresh" onClick={onRefresh} disabled={!onRefresh}>
          ↻ Refresh Data
        </button>
      </div>

      <div className="prd-intro">
        <div className="prd-intro-icon">✧</div>
        <div>
          <h3>From customer problems to product requirements</h3>
          <p>
            Select an issue identified from your feedback data. ProductPulse
            will prepare an editable PRD draft using your actual feedback.
          </p>
        </div>
        <div className="prd-intro-tag">LOCAL GENERATION</div>
      </div>

      {error && <div className="prd-error">{error}</div>}

      <div className="prd-workspace">
        <section className="prd-config-panel">
          <div className="prd-panel-heading">
            <div>
              <span className="prd-step">STEP 01</span>
              <h2>Configure your PRD</h2>
              <p>Define the product and problem to solve.</p>
            </div>
            <span className="prd-panel-icon">⚙</span>
          </div>

          <div className="prd-form-group">
            <label>PRODUCT NAME</label>
            <input
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Enter product name"
            />
          </div>

          <div className="prd-form-group">
            <label>SELECT PROBLEM / ISSUE</label>
            <select
              value={selectedIssue}
              onChange={(e) => {
                setSelectedIssue(e.target.value);
                setPrd(null);
              }}
              disabled={loading || issues.length === 0}
            >
              <option value="">Choose an identified issue</option>
              {issues.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name} ({item.count} mentions)
                </option>
              ))}
            </select>
            {issues.length === 0 && !loading && (
              <small>No issues found in the current feedback data.</small>
            )}
          </div>

          {currentIssue && (
            <div className="prd-issue-summary">
              <div className="prd-issue-summary-top">
                <span>SELECTED ISSUE</span>
                <span className="prd-live-dot">● LIVE DATA</span>
              </div>
              <h3>{currentIssue.name}</h3>
              <div className="prd-issue-stats">
                <div>
                  <strong>{currentIssue.count}</strong>
                  <span>Mentions</span>
                </div>
                <div>
                  <strong>{currentIssue.negative}</strong>
                  <span>Negative</span>
                </div>
                <div>
                  <strong>
                    {currentIssue.count
                      ? Math.round(
                          (currentIssue.negative / currentIssue.count) * 100
                        )
                      : 0}
                    %
                  </strong>
                  <span>Negative rate</span>
                </div>
              </div>
            </div>
          )}

          <div className="prd-form-group">
            <label>PRODUCT OBJECTIVE</label>
            <textarea
              rows="3"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="What do you want to achieve?"
            />
          </div>

          <div className="prd-form-group">
            <label>TARGET USERS</label>
            <textarea
              rows="2"
              value={targetUsers}
              onChange={(e) => setTargetUsers(e.target.value)}
              placeholder="Who will benefit from this improvement?"
            />
          </div>

          <div className="prd-form-group">
            <label>PRIORITY</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </div>

          <button
            className="prd-generate-btn"
            onClick={handleGenerate}
            disabled={!currentIssue || loading}
          >
            <span>✧</span> Generate PRD Draft
          </button>

          <p className="prd-local-note">
            ✦ Generated locally from your feedback data. No external AI API.
          </p>
        </section>

        <section className="prd-preview-panel">
          <div className="prd-preview-heading">
            <div>
              <span className="prd-step">STEP 02</span>
              <h2>PRD Document</h2>
              <p>Review and edit your product requirements.</p>
            </div>

            {prd && (
              <button className="prd-download-btn" onClick={downloadPRD}>
                ↓ Export PRD
              </button>
            )}
          </div>

          {!prd ? (
            <div className="prd-empty-state">
              <div className="prd-empty-illustration">
                <div className="prd-empty-glow"></div>
                <div className="prd-empty-document">
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <div className="prd-empty-sparkle">✧</div>
              </div>
              <h3>Your PRD workspace is ready</h3>
              <p>
                Select an issue and configure your requirements. Your editable
                PRD draft will appear here.
              </p>
              <div className="prd-empty-steps">
                <span>01 Select issue</span>
                <span>02 Generate draft</span>
                <span>03 Review & export</span>
              </div>
            </div>
          ) : (
            <div className="prd-document">
              <div className="prd-document-top">
                <div>
                  <span className="prd-document-label">PRODUCT REQUIREMENTS DOCUMENT</span>
                  <h2>{productName || "Untitled Product"}</h2>
                  <p>{selectedIssue}</p>
                </div>
                <span className={`prd-priority priority-${prd.priority.toLowerCase()}`}>
                  {prd.priority} Priority
                </span>
              </div>

              <div className="prd-document-meta">
                <span>✧ ProductPulse Draft</span>
                <span>Editable document</span>
              </div>

              <div className="prd-document-body">
                <nav className="prd-section-nav">
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      className={activeSection === section.id ? "active" : ""}
                      onClick={() => setActiveSection(section.id)}
                    >
                      <span>{section.icon}</span>
                      {section.label}
                    </button>
                  ))}
                </nav>

                <div className="prd-section-content">
                  {activeSection === "overview" && (
                    <>
                      <h3>Problem Overview</h3>
                      <textarea
                        value={prd.overview}
                        onChange={(e) => updatePrd("overview", e.target.value)}
                        rows="9"
                      />
                      <div className="prd-section-hint">
                        A summary of the issue and the reason this PRD exists.
                      </div>
                    </>
                  )}

                  {activeSection === "problem" && (
                    <>
                      <h3>Problem Statement</h3>
                      <textarea
                        value={prd.problem}
                        onChange={(e) => updatePrd("problem", e.target.value)}
                        rows="12"
                      />
                    </>
                  )}

                  {activeSection === "objective" && (
                    <>
                      <h3>Product Objective</h3>
                      <textarea
                        value={prd.objective}
                        onChange={(e) => updatePrd("objective", e.target.value)}
                        rows="8"
                      />
                      <h3 className="prd-subheading">Target Users</h3>
                      <textarea
                        value={prd.users}
                        onChange={(e) => updatePrd("users", e.target.value)}
                        rows="5"
                      />
                    </>
                  )}

                  {activeSection === "solution" && (
                    <>
                      <h3>Proposed Solution</h3>
                      <textarea
                        value={prd.solution}
                        onChange={(e) => updatePrd("solution", e.target.value)}
                        rows="12"
                      />
                    </>
                  )}

                  {activeSection === "stories" && (
                    <>
                      <h3>User Stories</h3>
                      <p className="prd-content-description">
                        Define the product improvement from the user's perspective.
                      </p>
                      {prd.stories.map((item, index) => (
                        <div className="prd-editable-item" key={index}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <textarea
                            value={item}
                            rows="3"
                            onChange={(e) => {
                              const next = [...prd.stories];
                              next[index] = e.target.value;
                              updatePrd("stories", next);
                            }}
                          />
                        </div>
                      ))}
                    </>
                  )}

                  {activeSection === "requirements" && (
                    <>
                      <h3>Functional Requirements</h3>
                      <p className="prd-content-description">
                        What the product or system must do.
                      </p>
                      {prd.requirements.map((item, index) => (
                        <div className="prd-editable-item" key={index}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <textarea
                            value={item}
                            rows="2"
                            onChange={(e) => {
                              const next = [...prd.requirements];
                              next[index] = e.target.value;
                              updatePrd("requirements", next);
                            }}
                          />
                        </div>
                      ))}
                    </>
                  )}

                  {activeSection === "acceptance" && (
                    <>
                      <h3>Acceptance Criteria</h3>
                      <p className="prd-content-description">
                        Conditions that must be satisfied before the feature is accepted.
                      </p>
                      {prd.acceptance.map((item, index) => (
                        <div className="prd-editable-item" key={index}>
                          <span>✓</span>
                          <textarea
                            value={item}
                            rows="2"
                            onChange={(e) => {
                              const next = [...prd.acceptance];
                              next[index] = e.target.value;
                              updatePrd("acceptance", next);
                            }}
                          />
                        </div>
                      ))}
                    </>
                  )}

                  {activeSection === "metrics" && (
                    <>
                      <h3>Success Metrics</h3>
                      <p className="prd-content-description">
                        Measures to evaluate whether the solution works.
                      </p>
                      {prd.metrics.map((item, index) => (
                        <div className="prd-editable-item" key={index}>
                          <span>↗</span>
                          <textarea
                            value={item}
                            rows="2"
                            onChange={(e) => {
                              const next = [...prd.metrics];
                              next[index] = e.target.value;
                              updatePrd("metrics", next);
                            }}
                          />
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              <div className="prd-document-footer">
                <span>PRODUCTPULSE AI</span>
                <span>Review all sections before sharing this PRD.</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}