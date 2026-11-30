import { useEffect, useMemo, useState } from "react";
import {
  Map, Plus, CalendarDays, Target, Clock3,
  CircleCheck, CircleDot, Search, X, Pencil, Trash2,
  Sparkles, Flag, Layers3, TrendingUp,
  CheckCircle2, AlertCircle, ChevronDown, Rocket,
} from "lucide-react";

import "./Roadmap.css";

const DEFAULT_INITIATIVES = [
  {
    id: 1,
    title: "Improve Login Experience",
    description:
      "Resolve login failures and simplify the authentication flow to reduce customer friction.",
    category: "Bug Fix",
    priority: "High",
    status: "In Progress",
    timeline: "Now",
    quarter: "Q1 2027",
    progress: 65,
    impact: "High",
    source: "Customer Feedback",
  },
  {
    id: 2,
    title: "Optimize App Performance",
    description:
      "Improve application loading speed and reduce slow response times across major screens.",
    category: "Performance",
    priority: "High",
    status: "Planned",
    timeline: "Now",
    quarter: "Q1 2027",
    progress: 0,
    impact: "High",
    source: "Customer Feedback",
  },
  {
    id: 3,
    title: "Fix Payment Failures",
    description:
      "Improve payment reliability and handle failed transactions with better error recovery.",
    category: "Bug Fix",
    priority: "High",
    status: "In Progress",
    timeline: "Now",
    quarter: "Q1 2027",
    progress: 40,
    impact: "High",
    source: "Customer Feedback",
  },
  {
    id: 4,
    title: "Dark Mode Support",
    description:
      "Introduce a consistent dark mode experience across the application.",
    category: "Feature",
    priority: "Medium",
    status: "Planned",
    timeline: "Next",
    quarter: "Q2 2027",
    progress: 0,
    impact: "Medium",
    source: "Feature Request",
  },
  {
    id: 5,
    title: "Smart Notification Controls",
    description:
      "Allow customers to customize notification frequency and notification categories.",
    category: "Feature",
    priority: "Medium",
    status: "Planned",
    timeline: "Next",
    quarter: "Q2 2027",
    progress: 0,
    impact: "Medium",
    source: "Customer Feedback",
  },
  {
    id: 6,
    title: "Advanced Product Analytics",
    description:
      "Provide richer usage insights and product engagement analytics for product teams.",
    category: "Enhancement",
    priority: "Low",
    status: "Planned",
    timeline: "Later",
    quarter: "Q3 2027",
    progress: 0,
    impact: "Medium",
    source: "Product Strategy",
  },
];

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "Feature",
  priority: "Medium",
  status: "Planned",
  timeline: "Next",
  quarter: "Q2 2027",
  progress: 0,
  impact: "Medium",
  source: "Customer Feedback",
};

const getStorageKey = (userId) =>
  `pp_roadmap_${userId || "default"}`;

const getStatusClass = (status) =>
  String(status || "Planned")
    .toLowerCase()
    .replace(/\s+/g, "-");

const getPriorityClass = (priority) =>
  String(priority || "Medium").toLowerCase();

export default function Roadmap({
  user,
  userId,
}) {
  const storageKey = getStorageKey(
    userId || user?.id || user?.user_id
  );

  const [initiatives, setInitiatives] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);

      return saved ? JSON.parse(saved) : DEFAULT_INITIATIVES;
    } catch {
      return DEFAULT_INITIATIVES;
    }
  });

  const [activeTimeline, setActiveTimeline] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  // Persist roadmap data
  useEffect(() => {
    localStorage.setItem(
      storageKey,
      JSON.stringify(initiatives)
    );
  }, [initiatives, storageKey]);

  // Statistics
  const stats = useMemo(() => {
    const total = initiatives.length;

    const completed = initiatives.filter(
      (item) => item.status === "Completed"
    ).length;

    const inProgress = initiatives.filter(
      (item) => item.status === "In Progress"
    ).length;

    const planned = initiatives.filter(
      (item) => item.status === "Planned"
    ).length;

    const averageProgress =
      total > 0
        ? Math.round(
            initiatives.reduce(
              (sum, item) => sum + Number(item.progress || 0),
              0
            ) / total
          )
        : 0;

    return {
      total,
      completed,
      inProgress,
      planned,
      averageProgress,
    };
  }, [initiatives]);

  // Filtering
  const filteredInitiatives = useMemo(() => {
    return initiatives.filter((item) => {
      const matchesTimeline =
        activeTimeline === "All" ||
        item.timeline === activeTimeline;

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" ||
        item.priority === priorityFilter;

      const query = searchQuery.toLowerCase().trim();

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return (
        matchesTimeline &&
        matchesStatus &&
        matchesPriority &&
        matchesSearch
      );
    });
  }, [
    initiatives,
    activeTimeline,
    statusFilter,
    priorityFilter,
    searchQuery,
  ]);

  const timelineSections = [
    {
      name: "Now",
      subtitle: "Current focus and immediate priorities",
      icon: Rocket,
      color: "now",
    },
    {
      name: "Next",
      subtitle: "Upcoming product improvements",
      icon: CalendarDays,
      color: "next",
    },
    {
      name: "Later",
      subtitle: "Future opportunities and ideas",
      icon: Sparkles,
      color: "later",
    },
  ];

  // Open add modal
  const openAddModal = (timeline = "Next") => {
    setEditingId(null);

    setFormData({
      ...EMPTY_FORM,
      timeline,
    });

    setFormError("");
    setModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (item) => {
    setEditingId(item.id);

    setFormData({
      ...EMPTY_FORM,
      ...item,
    });

    setFormError("");
    setModalOpen(true);
  };

  // Form changes
  const handleFormChange = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Save initiative
  const handleSaveInitiative = (event) => {
    event.preventDefault();

    if (!formData.title.trim()) {
      setFormError("Please enter an initiative title.");
      return;
    }

    const progress = Math.min(
      100,
      Math.max(0, Number(formData.progress || 0))
    );

    const updatedItem = {
      ...formData,
      title: formData.title.trim(),
      description: formData.description.trim(),
      progress:
        formData.status === "Completed" ? 100 : progress,
      status:
        progress === 100 ? "Completed" : formData.status,
    };

    if (editingId !== null) {
      setInitiatives((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, ...updatedItem }
            : item
        )
      );
    } else {
      setInitiatives((previous) => [
        {
          ...updatedItem,
          id: Date.now(),
        },
        ...previous,
      ]);
    }

    setModalOpen(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError("");
  };

  // Delete initiative
  const handleDeleteInitiative = () => {
    setInitiatives((previous) =>
      previous.filter((item) => item.id !== deleteId)
    );

    setDeleteId(null);
  };

  // Change status
  const handleStatusChange = (id, status) => {
    setInitiatives((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              progress:
                status === "Completed"
                  ? 100
                  : status === "Planned"
                  ? 0
                  : Math.max(10, Number(item.progress || 0)),
            }
          : item
      )
    );
  };

  // Progress update
  const handleProgressChange = (id, progress) => {
    const value = Number(progress);

    setInitiatives((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              progress: value,
              status:
                value === 100
                  ? "Completed"
                  : value > 0
                  ? "In Progress"
                  : "Planned",
            }
          : item
      )
    );
  };

  // Reset demo data
  const handleResetDemo = () => {
    setInitiatives(DEFAULT_INITIATIVES);
    setActiveTimeline("All");
    setStatusFilter("All");
    setPriorityFilter("All");
    setSearchQuery("");
  };

  const getTimelineItems = (timeline) =>
    filteredInitiatives.filter(
      (item) => item.timeline === timeline
    );

  // Render statistics
  const renderStats = () => {
    const cards = [
      {
        label: "Total Initiatives",
        value: stats.total,
        icon: Layers3,
        color: "blue",
        description: "Across all timelines",
      },
      {
        label: "In Progress",
        value: stats.inProgress,
        icon: CircleDot,
        color: "purple",
        description: "Currently being developed",
      },
      {
        label: "Planned",
        value: stats.planned,
        icon: Clock3,
        color: "orange",
        description: "Waiting to be started",
      },
      {
        label: "Completed",
        value: stats.completed,
        icon: CircleCheck,
        color: "green",
        description: "Successfully delivered",
      },
    ];

    return (
      <div className="pp-roadmap-stats">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="pp-roadmap-stat-card" key={card.label}>
              <div className={`pp-roadmap-stat-icon ${card.color}`}>
                <Icon size={20} />
              </div>

              <div className="pp-roadmap-stat-value">
                {card.value}
              </div>

              <div className="pp-roadmap-stat-label">
                {card.label}
              </div>

              <p>{card.description}</p>
            </div>
          );
        })}
      </div>
    );
  };

  // Render initiative card
  const renderInitiativeCard = (item) => (
    <article
      className="pp-roadmap-card"
      key={item.id}
    >
      <div className="pp-roadmap-card-top">
        <div className="pp-roadmap-category">
          <Flag size={12} />
          {item.category}
        </div>

        <div className="pp-roadmap-card-actions">
          <button
            type="button"
            title="Edit initiative"
            onClick={() => openEditModal(item)}
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            title="Delete initiative"
            onClick={() => setDeleteId(item.id)}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <h3>{item.title}</h3>

      <p className="pp-roadmap-card-description">
        {item.description}
      </p>

      <div className="pp-roadmap-card-tags">
        <span className={`pp-roadmap-priority ${getPriorityClass(item.priority)}`}>
          <Target size={12} />
          {item.priority} Priority
        </span>

        <span className={`pp-roadmap-status ${getStatusClass(item.status)}`}>
          {item.status}
        </span>
      </div>

      <div className="pp-roadmap-card-meta">
        <span>
          <CalendarDays size={13} />
          {item.quarter}
        </span>

        <span>
          <TrendingUp size={13} />
          {item.impact} Impact
        </span>
      </div>

      <div className="pp-roadmap-progress">
        <div className="pp-roadmap-progress-heading">
          <span>Progress</span>
          <strong>{item.progress}%</strong>
        </div>

        <div className="pp-roadmap-progress-track">
          <div
            className="pp-roadmap-progress-fill"
            style={{
              width: `${item.progress}%`,
            }}
          />
        </div>
      </div>

      <div className="pp-roadmap-card-footer">
        <label>
          <span>Status</span>

          <select
            value={item.status}
            onChange={(event) =>
              handleStatusChange(item.id, event.target.value)
            }
          >
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
          </select>
        </label>

        <label>
          <span>Progress</span>

          <select
            value={item.progress}
            onChange={(event) =>
              handleProgressChange(item.id, event.target.value)
            }
          >
            <option value={0}>0%</option>
            <option value={25}>25%</option>
            <option value={50}>50%</option>
            <option value={75}>75%</option>
            <option value={100}>100%</option>
          </select>
        </label>
      </div>
    </article>
  );

  // Timeline section
  const renderTimelineSection = (section) => {
    const Icon = section.icon;
    const items = getTimelineItems(section.name);

    return (
      <section
        className={`pp-roadmap-timeline-section ${section.color}`}
        key={section.name}
      >
        <div className="pp-roadmap-section-heading">
          <div className="pp-roadmap-section-title">
            <div className={`pp-roadmap-section-icon ${section.color}`}>
              <Icon size={18} />
            </div>

            <div>
              <h2>{section.name}</h2>
              <p>{section.subtitle}</p>
            </div>

            <span className="pp-roadmap-count">
              {items.length}
            </span>
          </div>

          <button
            className="pp-roadmap-add-small"
            type="button"
            onClick={() => openAddModal(section.name)}
          >
            <Plus size={15} />
            Add
          </button>
        </div>

        {items.length > 0 ? (
          <div className="pp-roadmap-cards-grid">
            {items.map(renderInitiativeCard)}
          </div>
        ) : (
          <div className="pp-roadmap-empty-column">
            <div className="pp-roadmap-empty-icon">
              <Map size={22} />
            </div>

            <strong>No initiatives here yet</strong>

            <p>Add a product initiative to this timeline.</p>

            <button
              type="button"
              onClick={() => openAddModal(section.name)}
            >
              <Plus size={14} />
              Add initiative
            </button>
          </div>
        )}
      </section>
    );
  };

  // Main render
  return (
    <div className="pp-roadmap-page">

      {/* PAGE HEADER */}
      <div className="pp-roadmap-header">
        <div className="pp-roadmap-heading-content">
          <div className="pp-roadmap-eyebrow">
            <Map size={14} />
            PRODUCT PLANNING
          </div>

          <h1>Product Roadmap</h1>

          <p>
            Turn product insights into a clear execution plan.
            Track what your team is building, what comes next,
            and what is planned for the future.
          </p>
        </div>

        <div className="pp-roadmap-header-actions">
          <button
            type="button"
            className="pp-roadmap-reset-btn"
            onClick={handleResetDemo}
          >
            Reset Demo
          </button>

          <button
            type="button"
            className="pp-roadmap-primary-btn"
            onClick={() => openAddModal()}
          >
            <Plus size={17} />
            Add Initiative
          </button>
        </div>
      </div>

      {/* SUMMARY STATS */}
      {renderStats()}

      {/* OVERALL PROGRESS */}
      <section className="pp-roadmap-overview-panel">
        <div className="pp-roadmap-overview-left">
          <div className="pp-roadmap-overview-icon">
            <TrendingUp size={20} />
          </div>

          <div>
            <h3>Roadmap Progress</h3>

            <p>
              Overall completion across all product initiatives
            </p>
          </div>
        </div>

        <div className="pp-roadmap-overview-right">
          <strong>{stats.averageProgress}%</strong>

          <div className="pp-roadmap-overview-track">
            <div
              className="pp-roadmap-overview-fill"
              style={{
                width: `${stats.averageProgress}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* TIMELINE FILTERS */}
      <div className="pp-roadmap-toolbar">
        <div className="pp-roadmap-view-tabs">
          {["All", "Now", "Next", "Later"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTimeline === tab ? "active" : ""}
              onClick={() => setActiveTimeline(tab)}
            >
              {tab === "All" ? "All Initiatives" : tab}
            </button>
          ))}
        </div>

        <div className="pp-roadmap-filters">
          <div className="pp-roadmap-search">
            <Search size={15} />

            <input
              type="text"
              placeholder="Search initiatives..."
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />
          </div>

          <div className="pp-roadmap-select-wrapper">
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All Status</option>
              <option value="Planned">Planned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
            </select>

            <ChevronDown size={14} />
          </div>

          <div className="pp-roadmap-select-wrapper">
            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value)
              }
            >
              <option value="All">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <ChevronDown size={14} />
          </div>
        </div>
      </div>

      {/* TIMELINE */}
      <div className="pp-roadmap-timeline">
        {activeTimeline === "All" ? (
          timelineSections.map(renderTimelineSection)
        ) : (
          timelineSections
            .filter(
              (section) => section.name === activeTimeline
            )
            .map(renderTimelineSection)
        )}
      </div>

      {/* ROADMAP FOOTNOTE */}
      <div className="pp-roadmap-footer-note">
        <Sparkles size={15} />

        <span>
          Roadmap initiatives are editable and saved locally in
          this browser. Priorities and timelines represent planning
          decisions, not automatically generated commitments.
        </span>
      </div>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="pp-roadmap-modal-overlay"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="pp-roadmap-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-roadmap-modal-header">
              <div>
                <div className="pp-roadmap-modal-icon">
                  {editingId !== null ? (
                    <Pencil size={20} />
                  ) : (
                    <Plus size={20} />
                  )}
                </div>

                <h2>
                  {editingId !== null
                    ? "Edit Initiative"
                    : "Add Initiative"}
                </h2>

                <p>
                  Define your product improvement and its delivery plan.
                </p>
              </div>

              <button
                type="button"
                className="pp-roadmap-modal-close"
                onClick={() => setModalOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveInitiative}>
              <div className="pp-roadmap-form-grid">
                <div className="pp-roadmap-form-field full">
                  <label>Initiative Title *</label>

                  <input
                    type="text"
                    placeholder="e.g. Improve onboarding experience"
                    value={formData.title}
                    onChange={(event) =>
                      handleFormChange("title", event.target.value)
                    }
                  />
                </div>

                <div className="pp-roadmap-form-field full">
                  <label>Description</label>

                  <textarea
                    rows={3}
                    placeholder="Describe what needs to be built and why..."
                    value={formData.description}
                    onChange={(event) =>
                      handleFormChange(
                        "description",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Category</label>

                  <select
                    value={formData.category}
                    onChange={(event) =>
                      handleFormChange("category", event.target.value)
                    }
                  >
                    <option>Feature</option>
                    <option>Bug Fix</option>
                    <option>Performance</option>
                    <option>Enhancement</option>
                    <option>Infrastructure</option>
                    <option>Research</option>
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Priority</label>

                  <select
                    value={formData.priority}
                    onChange={(event) =>
                      handleFormChange("priority", event.target.value)
                    }
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Status</label>

                  <select
                    value={formData.status}
                    onChange={(event) =>
                      handleFormChange("status", event.target.value)
                    }
                  >
                    <option>Planned</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                    <option>On Hold</option>
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Timeline</label>

                  <select
                    value={formData.timeline}
                    onChange={(event) =>
                      handleFormChange("timeline", event.target.value)
                    }
                  >
                    <option>Now</option>
                    <option>Next</option>
                    <option>Later</option>
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Target Quarter</label>

                  <select
                    value={formData.quarter}
                    onChange={(event) =>
                      handleFormChange("quarter", event.target.value)
                    }
                  >
                    {[
                      "Q1 2027",
                      "Q2 2027",
                      "Q3 2027",
                      "Q4 2027",
                      "Q1 2028",
                      "Q2 2028",
                      "Not Scheduled",
                    ].map((quarter) => (
                      <option key={quarter}>{quarter}</option>
                    ))}
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Expected Impact</label>

                  <select
                    value={formData.impact}
                    onChange={(event) =>
                      handleFormChange("impact", event.target.value)
                    }
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Progress ({formData.progress}%)</label>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={formData.progress}
                    onChange={(event) =>
                      handleFormChange(
                        "progress",
                        Number(event.target.value)
                      )
                    }
                  />
                </div>

                <div className="pp-roadmap-form-field">
                  <label>Source</label>

                  <select
                    value={formData.source}
                    onChange={(event) =>
                      handleFormChange("source", event.target.value)
                    }
                  >
                    <option>Customer Feedback</option>
                    <option>Feature Request</option>
                    <option>Product Strategy</option>
                    <option>Technical Debt</option>
                    <option>Business Requirement</option>
                  </select>
                </div>
              </div>

              {formError && (
                <div className="pp-roadmap-form-error">
                  <AlertCircle size={15} />
                  {formError}
                </div>
              )}

              <div className="pp-roadmap-modal-actions">
                <button
                  type="button"
                  className="pp-roadmap-cancel-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pp-roadmap-primary-btn"
                >
                  <CheckCircle2 size={16} />
                  {editingId !== null
                    ? "Save Changes"
                    : "Create Initiative"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}
      {deleteId !== null && (
        <div
          className="pp-roadmap-modal-overlay"
          onClick={() => setDeleteId(null)}
        >
          <div
            className="pp-roadmap-delete-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pp-roadmap-delete-icon">
              <Trash2 size={23} />
            </div>

            <h2>Delete Initiative?</h2>

            <p>
              This initiative will be permanently removed from your
              current roadmap.
            </p>

            <div className="pp-roadmap-modal-actions">
              <button
                type="button"
                className="pp-roadmap-cancel-btn"
                onClick={() => setDeleteId(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="pp-roadmap-delete-btn"
                onClick={handleDeleteInitiative}
              >
                <Trash2 size={15} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}