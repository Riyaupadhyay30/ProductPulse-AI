import { useState, useRef } from "react";
import {
  User, Palette, Bell, ShieldCheck,
  Settings as SettingsIcon, Save, Moon, Sun, Monitor,
  Lock, Mail, Building2, Briefcase, Check,
  MessageSquare, LayoutDashboard, RefreshCw, Sparkles,
} from "lucide-react";
import "./Settings.css";

const readStorage = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

export default function Settings({
  user,
  userId,
  theme: parentTheme,
  onThemeChange,
  autoRefreshEnabled,
  onAutoRefreshChange,
  compactViewEnabled,
  onCompactViewChange,
}) {
  const storageSuffix = userId || "default";

  const profileKey = `pp_profile_settings_${storageSuffix}`;
  const notificationKey = `pp_notification_settings_${storageSuffix}`;
  const preferenceKey = `pp_general_preferences_${storageSuffix}`;

  const toastTimerRef = useRef(null);

  const [activeSection, setActiveSection] = useState("profile");
  const [savedMessage, setSavedMessage] = useState("");

  const [profile, setProfile] = useState(() =>
    readStorage(profileKey, {
      full_name: user?.full_name || user?.name || "",
      email: user?.email || "",
      role: "Product Manager",
      company: "",
    })
  );

  const [theme, setTheme] = useState(
    () =>
      parentTheme ||
      localStorage.getItem("pp_dashboard_theme") ||
      "dark"
  );

  const [notifications, setNotifications] = useState(() =>
    readStorage(notificationKey, {
      emailUpdates: true,
      productInsights: true,
      weeklyReports: false,
      systemAlerts: true,
    })
  );

  const [preferences, setPreferences] = useState(() =>
    readStorage(preferenceKey, {
      compactView: compactViewEnabled ?? false,
      autoRefresh: autoRefreshEnabled ?? true,
    })
  );

  // SUCCESS MESSAGE
  const showSavedMessage = (message) => {
    setSavedMessage(message);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setSavedMessage("");
      toastTimerRef.current = null;
    }, 2500);
  };

  // SAVE PROFILE
  const saveProfile = () => {
    localStorage.setItem(profileKey, JSON.stringify(profile));
    showSavedMessage("Profile information saved successfully!");
  };

  // CHANGE THEME
  const changeTheme = (nextTheme) => {
    setTheme(nextTheme);

    localStorage.setItem("pp_dashboard_theme", nextTheme);

    onThemeChange?.(nextTheme);

    showSavedMessage(
      `${nextTheme === "dark" ? "Dark" : "Light"} theme applied!`
    );
  };

  // NOTIFICATION TOGGLE
  const toggleNotification = (key) => {
    setNotifications((previous) => {
      const updated = {
        ...previous,
        [key]: !previous[key],
      };

      localStorage.setItem(
        notificationKey,
        JSON.stringify(updated)
      );

      return updated;
    });

    showSavedMessage("Notification preference updated!");
  };

  // GENERAL PREFERENCES
  const togglePreference = (key) => {
    setPreferences((previous) => {
      const updated = {
        ...previous,
        [key]: !previous[key],
      };

      localStorage.setItem(
        preferenceKey,
        JSON.stringify(updated)
      );

      if (key === "autoRefresh") {
        onAutoRefreshChange?.(updated.autoRefresh);
      }

      if (key === "compactView") {
        onCompactViewChange?.(updated.compactView);
      }

      return updated;
    });

    showSavedMessage("Workspace preference updated!");
  };

  // SETTINGS NAVIGATION
  const sections = [
    { id: "profile", label: "Profile", icon: User },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "preferences", label: "Preferences", icon: SettingsIcon },
  ];

  // REUSABLE TOGGLE
  const Toggle = ({ checked, onChange }) => (
    <button
      type="button"
      className={`settings-toggle ${checked ? "active" : ""}`}
      role="switch"
      aria-checked={checked}
      onClick={onChange}
    >
      <span />
    </button>
  );

  // SECTION HEADING
  const SectionHeading = ({ icon: Icon, title, description }) => (
    <div className="settings-section-heading">
      <div className="settings-section-heading-icon">
        <Icon size={21} />
      </div>

      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );

  // PROFILE SECTION
  const renderProfile = () => (
    <div className="settings-section-content">
      <SectionHeading
        icon={User}
        title="Profile Information"
        description="Manage your personal and workspace information."
      />

      <div className="settings-profile-card">
        <div className="settings-avatar">
          {(profile.full_name || "U").charAt(0).toUpperCase()}
        </div>

        <div className="settings-profile-info">
          <h3>{profile.full_name || "Your Name"}</h3>
          <p>{profile.email || "No email available"}</p>

          <span className="settings-role-badge">
            {profile.role || "Product Manager"}
          </span>
        </div>

        <div className="settings-profile-decoration">
          <Sparkles size={23} />
        </div>
      </div>

      <div className="settings-subheading">
        <h3>Personal Details</h3>
        <p>Update your profile information below.</p>
      </div>

      <div className="settings-form-grid">
        {[
          {
            key: "full_name",
            label: "Full Name",
            placeholder: "Enter your full name",
            icon: User,
            type: "text",
          },
          {
            key: "email",
            label: "Email Address",
            placeholder: "Enter your email",
            icon: Mail,
            type: "email",
          },
          {
            key: "role",
            label: "Professional Role",
            placeholder: "Enter your role",
            icon: Briefcase,
            type: "text",
          },
          {
            key: "company",
            label: "Company / Workspace",
            placeholder: "Enter company name",
            icon: Building2,
            type: "text",
          },
        ].map((field) => {
          const Icon = field.icon;

          return (
            <div className="settings-field-card" key={field.key}>
              <label>{field.label}</label>

              <div className="settings-input-wrap">
                <Icon size={17} />

                <input
                  type={field.type}
                  value={profile[field.key] || ""}
                  placeholder={field.placeholder}
                  onChange={(e) =>
                    setProfile((previous) => ({
                      ...previous,
                      [field.key]: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="settings-bottom-actions">
        <button
          className="settings-primary-btn"
          onClick={saveProfile}
        >
          <Save size={17} />
          Save Profile
        </button>
      </div>
    </div>
  );

  // APPEARANCE SECTION
  const renderAppearance = () => (
    <div className="settings-section-content">
      <SectionHeading
        icon={Palette}
        title="Appearance"
        description="Personalize the visual experience of your workspace."
      />

      <div className="settings-subheading">
        <h3>Interface Theme</h3>
        <p>Select the theme you want to apply to ProductPulse AI.</p>
      </div>

      <div className="settings-theme-grid">
        {[
          {
            id: "dark",
            title: "Dark Mode",
            description: "Elegant dark blue interface",
            icon: Moon,
          },
          {
            id: "light",
            title: "Light Mode",
            description: "Clean and bright interface",
            icon: Sun,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`settings-theme-card ${
                theme === item.id ? "selected" : ""
              }`}
              onClick={() => changeTheme(item.id)}
            >
              <div
                className={`settings-theme-preview ${
                  item.id === "dark"
                    ? "dark-preview"
                    : "light-preview"
                }`}
              >
                <div className="preview-topbar">
                  <span />
                  <span />
                  <span />
                </div>

                <div className="preview-layout">
                  <div className="preview-sidebar">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                  <div className="preview-main">
                    <div />
                    <div />
                    <div />
                  </div>
                </div>

                <Icon
                  size={22}
                  className="preview-theme-icon"
                />
              </div>

              <div className="settings-theme-card-footer">
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                {theme === item.id && (
                  <span className="settings-selected-check">
                    <Check size={15} />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="settings-info-card">
        <Monitor size={19} />

        <div>
          <h4>Theme Preference</h4>
          <p>
            Your selected theme is saved in your browser and applied
            through the Dashboard theme setting.
          </p>
        </div>
      </div>
    </div>
  );

  // NOTIFICATION ITEMS
  const notificationItems = [
    {
      key: "emailUpdates",
      title: "Email Updates",
      description: "Important updates and announcements.",
      icon: Mail,
      tag: "COMMUNICATION",
    },
    {
      key: "productInsights",
      title: "Product Insights",
      description: "Updates when new product insights are available.",
      icon: MessageSquare,
      tag: "AI INSIGHTS",
    },
    {
      key: "weeklyReports",
      title: "Weekly Reports",
      description: "Weekly summaries of feedback and analytics.",
      icon: LayoutDashboard,
      tag: "REPORTS",
    },
    {
      key: "systemAlerts",
      title: "System Alerts",
      description: "Important system and account activity alerts.",
      icon: Bell,
      tag: "SYSTEM",
    },
  ];

  // NOTIFICATIONS SECTION
  const renderNotifications = () => (
    <div className="settings-section-content">
      <SectionHeading
        icon={Bell}
        title="Notifications"
        description="Choose the types of updates you want to receive."
      />

      <div className="settings-subheading">
        <h3>Notification Preferences</h3>
        <p>Turn each notification preference on or off.</p>
      </div>

      <div className="settings-notification-grid">
        {notificationItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className="settings-feature-card"
              key={item.key}
            >
              <div className="settings-feature-card-top">
                <div className="settings-feature-icon">
                  <Icon size={21} />
                </div>

                <span className="settings-category-tag">
                  {item.tag}
                </span>
              </div>

              <div className="settings-feature-card-body">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>

              <div className="settings-feature-card-bottom">
                <span
                  className={
                    notifications[item.key]
                      ? "status-enabled"
                      : "status-disabled"
                  }
                >
                  {notifications[item.key] ? "Enabled" : "Disabled"}
                </span>

                <Toggle
                  checked={Boolean(notifications[item.key])}
                  onChange={() => toggleNotification(item.key)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="settings-info-card">
        <Bell size={19} />

        <div>
          <h4>Notification Delivery</h4>
          <p>
            Your notification preferences are saved. Actual email
            and in-app delivery needs a notification service and
            backend integration.
          </p>
        </div>
      </div>
    </div>
  );

  // SECURITY SECTION
  const renderSecurity = () => (
    <div className="settings-section-content">
      <SectionHeading
        icon={ShieldCheck}
        title="Security & Privacy"
        description="Review the security information associated with your account."
      />

      <div className="settings-security-grid">
        <div className="settings-security-card">
          <div className="settings-security-icon">
            <Lock size={23} />
          </div>

          <span className="settings-security-tag">
            ACCOUNT SECURITY
          </span>

          <h3>Password Protection</h3>

          <p>
            Your account password is managed by the ProductPulse AI
            authentication backend.
          </p>

          <div className="settings-security-status">
            <Check size={15} />
            Password hashing enabled
          </div>
        </div>

        <div className="settings-security-card">
          <div className="settings-security-icon">
            <ShieldCheck size={23} />
          </div>

          <span className="settings-security-tag">PRIVACY</span>

          <h3>Account Privacy</h3>

          <p>
            Workspace preferences are stored in this browser.
            Login authentication is handled by the backend.
          </p>

          <div className="settings-security-status">
            <Check size={15} />
            Authentication available
          </div>
        </div>
      </div>

      <div className="settings-info-card warning">
        <Lock size={19} />

        <div>
          <h4>Password & Session Management</h4>
          <p>
            Change Password, active session management and account
            deletion are not available yet. These require secure
            backend APIs.
          </p>
        </div>
      </div>
    </div>
  );

  // PREFERENCE ITEMS
  const preferenceItems = [
    {
      key: "compactView",
      title: "Compact View",
      description: "Reduce spacing in supported workspace sections.",
      icon: LayoutDashboard,
      tag: "LAYOUT",
    },
    {
      key: "autoRefresh",
      title: "Auto Refresh",
      description: "Automatically refresh dashboard data every 30 seconds.",
      icon: RefreshCw,
      tag: "DATA",
    },
  ];

  // GENERAL PREFERENCES SECTION
  const renderPreferences = () => (
    <div className="settings-section-content">
      <SectionHeading
        icon={SettingsIcon}
        title="General Preferences"
        description="Configure your preferred workspace behavior."
      />

      <div className="settings-subheading">
        <h3>Workspace Controls</h3>
        <p>Changes are applied to the connected Dashboard.</p>
      </div>

      <div className="settings-preference-grid">
        {preferenceItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className="settings-feature-card"
              key={item.key}
            >
              <div className="settings-feature-card-top">
                <div className="settings-feature-icon">
                  <Icon size={21} />
                </div>

                <span className="settings-category-tag">
                  {item.tag}
                </span>
              </div>

              <div className="settings-feature-card-body">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>

              <div className="settings-feature-card-bottom">
                <span
                  className={
                    preferences[item.key]
                      ? "status-enabled"
                      : "status-disabled"
                  }
                >
                  {preferences[item.key] ? "Enabled" : "Disabled"}
                </span>

                <Toggle
                  checked={Boolean(preferences[item.key])}
                  onChange={() => togglePreference(item.key)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="settings-info-card">
        <SettingsIcon size={19} />

        <div>
          <h4>Workspace Preferences</h4>
          <p>
            Auto Refresh controls the Dashboard refresh interval.
            Compact View is stored and applied through the Dashboard layout.
          </p>
        </div>
      </div>
    </div>
  );

  // ACTIVE SECTION
  const renderActiveSection = () => {
    switch (activeSection) {
      case "profile":
        return renderProfile();

      case "appearance":
        return renderAppearance();

      case "notifications":
        return renderNotifications();

      case "security":
        return renderSecurity();

      case "preferences":
        return renderPreferences();

      default:
        return renderProfile();
    }
  };

  // MAIN UI
  return (
    <div className="settings-page">
      <div className="settings-page-header">
        <div>
          <div className="settings-eyebrow">
            <SettingsIcon size={15} />
            WORKSPACE CONFIGURATION
          </div>

          <h1>Settings</h1>

          <p>
            Manage your account, personalize your workspace and
            configure your preferences.
          </p>
        </div>

        <div className="settings-header-decoration">
          <SettingsIcon size={34} />
        </div>
      </div>

      {savedMessage && (
        <div className="settings-toast">
          <Check size={17} />
          {savedMessage}
        </div>
      )}

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <div className="settings-sidebar-title">
            SETTINGS MENU
          </div>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => setActiveSection(section.id)}
              >
                <Icon size={18} />

                <span>{section.label}</span>

                {activeSection === section.id && (
                  <span className="settings-nav-indicator" />
                )}
              </button>
            );
          })}

          <div className="settings-sidebar-footer">
            <div className="settings-sidebar-footer-icon">
              <ShieldCheck size={17} />
            </div>

            <div>
              <strong>Workspace</strong>
              <span>ProductPulse AI</span>
            </div>
          </div>
        </aside>

        <main className="settings-content">
          {renderActiveSection()}
        </main>
      </div>

      <div className="settings-footer-note">
        <ShieldCheck size={16} />
        ProductPulse AI · Account & Workspace Settings
      </div>
    </div>
  );
}