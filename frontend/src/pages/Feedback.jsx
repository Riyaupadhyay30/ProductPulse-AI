import { useMemo, useState } from "react";
import {
  Search, MessageSquare,ThumbsUp,
  ThumbsDown, Minus, ChevronLeft, ChevronRight, X,
  AlertTriangle, ArrowUpDown, Eye,
  Check, Flag, FileSpreadsheet, RefreshCw, Sparkles,
  Lightbulb, AlertCircle, CalendarDays,
} from "lucide-react";

import "./Feedback.css";

const PAGE_SIZE = 8;

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const sentimentClass = (value = "") => {
  const sentiment = String(value).toLowerCase();

  if (sentiment.includes("positive")) return "positive";
  if (sentiment.includes("negative")) return "negative";

  return "neutral";
};

const getPriority = (record) => {
  const issues = Array.isArray(record.detected_issues)
    ? record.detected_issues
    : [];

  if (record.sentiment === "Negative" && issues.length > 0) {
    return "High";
  }

  if (record.sentiment === "Negative") return "Medium";

  return "Low";
};

export default function Feedback({
  user,
  userId,
  feedback = [],
  allFeedback = [],
  loading = false,
  refreshing = false,
  error = "",
  onRefresh,
}) {
  // =========================================
  // LOCAL PAGE STATES
  // =========================================

  const [selectedId, setSelectedId] = useState(null);

  const [search, setSearch] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [page, setPage] = useState(1);

  const [localStatuses, setLocalStatuses] = useState({});

  // =========================================
  // PARENT DATA
  // =========================================

  // Dashboard controls the data and its date filters.
  // Feedback only displays and locally filters the received records.

  const records = Array.isArray(feedback)
    ? feedback
    : Array.isArray(allFeedback)
      ? allFeedback
      : [];

  const enriched = useMemo(
    () =>
      records.map((record) => ({
        ...record,
        _id: String(record.feedback_id ?? record.id),
        _priority: getPriority(record),
        _status:
          localStatuses[String(record.feedback_id ?? record.id)] ||
          record._localStatus ||
          "New",
      })),
    [records, localStatuses]
  );

  // =========================================
  // CATEGORY OPTIONS
  // =========================================

  const categories = useMemo(
    () =>
      [
        ...new Set(
          enriched
            .map((item) => item.category)
            .filter(Boolean)
        ),
      ].sort(),
    [enriched]
  );

  // =========================================
  // SEARCH AND LOCAL FILTERS
  // =========================================

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();

    const result = enriched.filter((item) => {
      const searchable = [
        item.feedback_id,
        item.feedback_text,
        item.product_name,
        item.sentiment,
        item.emotion,
        item.category,
        item.source,
        item.summary,
        ...(Array.isArray(item.detected_issues)
          ? item.detected_issues
          : []),
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(query) &&
        (sentimentFilter === "All" ||
          String(item.sentiment || "").toLowerCase() ===
            sentimentFilter.toLowerCase()) &&
        (categoryFilter === "All" ||
          item.category === categoryFilter)
      );
    });

    result.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime() || 0;
      const dateB = new Date(b.created_at).getTime() || 0;

      return sortOrder === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

    return result;
  }, [
    enriched,
    search,
    sentimentFilter,
    categoryFilter,
    sortOrder,
  ]);

  // =========================================
  // STATISTICS
  // =========================================

  const counts = useMemo(
    () => ({
      total: records.length,

      positive: records.filter(
        (item) =>
          sentimentClass(item.sentiment) === "positive"
      ).length,

      negative: records.filter(
        (item) =>
          sentimentClass(item.sentiment) === "negative"
      ).length,

      neutral: records.filter(
        (item) =>
          sentimentClass(item.sentiment) === "neutral"
      ).length,
    }),
    [records]
  );

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleRecords = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // =========================================
  // SELECTED FEEDBACK
  // =========================================

  const selected =
    enriched.find((item) => item._id === selectedId) ||
    visibleRecords[0] ||
    null;

  // =========================================
  // LOCAL STATUS ACTIONS
  // =========================================

  const updateLocalStatus = (id, status) => {
    setLocalStatuses((previous) => ({
      ...previous,
      [String(id)]: status,
    }));
  };

  // =========================================
  // CLEAR FILTERS
  // =========================================

  const clearFilters = () => {
    setSearch("");
    setSentimentFilter("All");
    setCategoryFilter("All");
    setSortOrder("newest");
    setPage(1);
  };

  // =========================================
  // REFRESH THROUGH PARENT
  // =========================================

  const handleRefresh = () => {
    if (typeof onRefresh === "function") {
      onRefresh();
    }
  };

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="pp-feedback">

      {/* PAGE HEADER */}

      <div className="fb-page-heading">
        <div>
          <div className="fb-eyebrow">
            <span />
            CUSTOMER VOICE CENTER
          </div>

          <h1>
            Feedback Management
          </h1>

          <p>
            Understand your customers. Discover what matters. Build better products.
          </p>
        </div>

        <div className="fb-heading-actions">
          <button
            className="fb-refresh-btn"
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "fb-spinning" : ""
              }
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* ERROR FROM PARENT */}

      {error && (
        <div className="fb-alert error">
          <AlertTriangle size={17} />

          <span>{error}</span>

          <button onClick={handleRefresh}>
            Retry
          </button>
        </div>
      )}

      {/* STATS */}

      <section className="fb-stats-grid">
        <StatCard
          label="Total Feedback"
          value={counts.total}
          icon={<MessageSquare />}
          tone="blue"
          hint="Dashboard selected records"
        />

        <StatCard
          label="Positive"
          value={counts.positive}
          icon={<ThumbsUp />}
          tone="green"
          hint="Positive sentiment"
        />

        <StatCard
          label="Negative"
          value={counts.negative}
          icon={<ThumbsDown />}
          tone="red"
          hint="Needs attention"
        />

        <StatCard
          label="Neutral"
          value={counts.neutral}
          icon={<Minus />}
          tone="violet"
          hint="Neutral sentiment"
        />
      </section>

      {/* MAIN WORKSPACE */}

      <div className="fb-workspace">

        {/* FEEDBACK LIST */}

        <section className="fb-main-panel">

          <div className="fb-panel-heading">
            <div>
              <h2>Customer Feedback</h2>

              <p>
                {filtered.length} matching records ·
                Synced with Dashboard
              </p>
            </div>

            <div className="fb-sort-control">
              <ArrowUpDown size={15} />

              <select
                value={sortOrder}
                onChange={(event) => {
                  setSortOrder(event.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          {/* SEARCH */}

          <div className="fb-search-box">
            <Search size={18} />

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search feedback, product, category or ID..."
            />

            {search && (
              <button onClick={() => setSearch("")}>
                <X size={15} />
              </button>
            )}
          </div>

          {/* FILTERS */}

          <div className="fb-filter-row">
            <select
              value={sentimentFilter}
              onChange={(event) => {
                setSentimentFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Sentiments</option>
              <option value="Positive">Positive</option>
              <option value="Negative">Negative</option>
              <option value="Neutral">Neutral</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Categories</option>

              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <button
              className="fb-clear-btn"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>

          {/* RECORDS */}

          <div className="fb-record-list">

            {loading ? (
              <div className="fb-loading-state">
                <RefreshCw
                  size={27}
                  className="fb-spinning"
                />

                <h3>Loading feedback...</h3>

                <p>
                  Dashboard is fetching records from your database.
                </p>
              </div>
            ) : visibleRecords.length > 0 ? (
              visibleRecords.map((record) => (
                <article
                  key={record._id}
                  className={`fb-record-card ${
                    selected?._id === record._id
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => setSelectedId(record._id)}
                >
                  <div className="fb-record-top">
                    <div className="fb-customer">
                      <div className="fb-avatar">
                        {(record.product_name || "P")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div>
                        <strong>
                          {record.product_name || "Unknown Product"}
                        </strong>

                        <span>
                          FB-{record.feedback_id} ·{" "}
                          {formatDate(record.created_at)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`fb-sentiment ${sentimentClass(
                        record.sentiment
                      )}`}
                    >
                      {sentimentClass(record.sentiment) ===
                      "positive" ? (
                        <ThumbsUp size={12} />
                      ) : sentimentClass(record.sentiment) ===
                        "negative" ? (
                        <ThumbsDown size={12} />
                      ) : (
                        <Minus size={12} />
                      )}

                      {record.sentiment || "Neutral"}
                    </span>
                  </div>

                  <p className="fb-record-text">
                    {record.feedback_text ||
                      "No feedback text available."}
                  </p>

                  <div className="fb-record-bottom">
                    <div className="fb-tags">
                      <span>
                        {record.category || "General Feedback"}
                      </span>

                      <span>
                        {record.emotion || "Neutral"}
                      </span>

                      <span>
                        {record.source || "Unknown source"}
                      </span>
                    </div>

                    <span
                      className={`fb-priority ${record._priority.toLowerCase()}`}
                    >
                      {record._priority}
                    </span>
                  </div>
                </article>
              ))
            ) : (
              <div className="fb-empty-state">
                <div>
                  <Search size={27} />
                </div>

                <h3>
                  {records.length
                    ? "No feedback found"
                    : "No feedback available"}
                </h3>

                <p>
                  {records.length
                    ? "Try changing your search or filters."
                    : "Feedback records will appear here after uploading them from the Dashboard."}
                </p>

                {records.length > 0 && (
                  <button onClick={clearFilters}>
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* PAGINATION */}

          <div className="fb-pagination">
            <span>
              Showing{" "}
              {filtered.length
                ? (currentPage - 1) * PAGE_SIZE + 1
                : 0}
              –
              {Math.min(
                currentPage * PAGE_SIZE,
                filtered.length
              )}
              {" of "}
              {filtered.length}
            </span>

            <div>
              <button
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
              >
                <ChevronLeft size={17} />
              </button>

              <span>
                {currentPage} / {totalPages}
              </span>

              <button
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>

        {/* DETAILS PANEL */}

        <aside className="fb-detail-panel">

          <div className="fb-detail-heading">
            <div>
              <span className="fb-eyebrow">
                AI FEEDBACK INSIGHT
              </span>

              <h2>Feedback Details</h2>
            </div>

            <Eye size={19} />
          </div>

          {selected ? (
            <>
              <div className="fb-detail-customer">
                <div className="fb-detail-avatar">
                  {(selected.product_name || "P")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <h3>
                    {selected.product_name || "Unknown Product"}
                  </h3>

                  <p>FB-{selected.feedback_id}</p>
                </div>
              </div>

              <div className="fb-detail-sentiment">
                <span
                  className={`fb-sentiment ${sentimentClass(
                    selected.sentiment
                  )}`}
                >
                  {selected.sentiment || "Neutral"}
                </span>

                <span
                  className={`fb-priority ${selected._priority.toLowerCase()}`}
                >
                  {selected._priority} Priority
                </span>
              </div>

              <div className="fb-detail-section">
                <label>CUSTOMER FEEDBACK</label>

                <p className="fb-full-text">
                  {selected.feedback_text ||
                    "No feedback text available."}
                </p>
              </div>

              <div className="fb-detail-section">
                <label>
                  <Sparkles size={14} />
                  AI ANALYSIS
                </label>

                <DetailRow
                  label="Sentiment"
                  value={selected.sentiment}
                />

                <DetailRow
                  label="Emotion"
                  value={selected.emotion}
                />

                <DetailRow
                  label="Category"
                  value={selected.category}
                />

                <DetailRow
                  label="Summary"
                  value={selected.summary}
                />
              </div>

              <div className="fb-detail-section">
                <label>
                  <AlertCircle size={14} />
                  DETECTED ISSUES
                </label>

                {Array.isArray(selected.detected_issues) &&
                selected.detected_issues.length > 0 ? (
                  <ul className="fb-insight-list issue-list">
                    {selected.detected_issues.map(
                      (issue, index) => (
                        <li key={index}>{issue}</li>
                      )
                    )}
                  </ul>
                ) : (
                  <p className="fb-muted-text">
                    No specific issues detected.
                  </p>
                )}
              </div>

              <div className="fb-detail-section">
                <label>
                  <Lightbulb size={14} />
                  AI SUGGESTIONS
                </label>

                {Array.isArray(selected.suggestions) &&
                selected.suggestions.length > 0 ? (
                  <ul className="fb-insight-list suggestion-list">
                    {selected.suggestions.map(
                      (suggestion, index) => (
                        <li key={index}>{suggestion}</li>
                      )
                    )}
                  </ul>
                ) : (
                  <p className="fb-muted-text">
                    No suggestions available.
                  </p>
                )}
              </div>

              <div className="fb-detail-section">
                <label>RECORD INFORMATION</label>

                <DetailRow
                  label="Product"
                  value={selected.product_name}
                />

                <DetailRow
                  label="Source"
                  value={selected.source}
                />

                <DetailRow
                  label="Created"
                  value={formatDate(selected.created_at)}
                />

                <DetailRow
                  label="Analyzed"
                  value={formatDate(selected.analyzed_at)}
                />

                <DetailRow
                  label="Upload Batch"
                  value={selected.upload_batch_id}
                />

                <DetailRow
                  label="User ID"
                  value={selected.user_id || userId || user?.id}
                />

                <DetailRow
                  label="Status"
                  value={selected._status}
                />
              </div>

              <div className="fb-detail-actions">
                <button
                  onClick={() =>
                    updateLocalStatus(
                      selected._id,
                      "Reviewed"
                    )
                  }
                  className="fb-review-btn"
                >
                  <Check size={16} />
                  Mark Reviewed
                </button>

                <button
                  onClick={() =>
                    updateLocalStatus(
                      selected._id,
                      "Escalated"
                    )
                  }
                  className="fb-escalate-btn"
                >
                  <Flag size={16} />
                  Escalate
                </button>
              </div>

              <p className="fb-local-note">
                Review and escalation status are currently local page actions.
              </p>
            </>
          ) : (
            <div className="fb-detail-empty">
              <MessageSquare size={32} />

              <h3>Select a feedback</h3>

              <p>
                Choose a record to explore its AI analysis.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* BOTTOM INFORMATION */}

      <div className="fb-bottom-note">
        <FileSpreadsheet size={16} />

        <span>Connected through Dashboard</span>

        <span className="fb-bottom-dot" />

        <span>{records.length} selected records</span>

        <span className="fb-bottom-dot" />

        <span>
          <CalendarDays size={13} />
          Parent date filter applied
        </span>
      </div>
    </div>
  );
}

// =========================================
// STAT CARD
// =========================================

function StatCard({ label, value, icon, tone, hint }) {
  return (
    <div className={`fb-stat-card ${tone}`}>
      <div className="fb-stat-icon">{icon}</div>

      <div className="fb-stat-copy">
        <span>{label}</span>

        <strong>
          {Number(value || 0).toLocaleString("en-IN")}
        </strong>

        <small>{hint}</small>
      </div>
    </div>
  );
}

// =========================================
// DETAIL ROW
// =========================================

function DetailRow({ label, value }) {
  return (
    <div className="fb-detail-row">
      <span>{label}</span>

      <strong>
        {value === null ||
        value === undefined ||
        value === ""
          ? "—"
          : String(value)}
      </strong>
    </div>
  );
}