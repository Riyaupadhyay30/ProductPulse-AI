import { useState } from "react";
import {
  CircleHelp, BookOpen, MessageCircle,
  Lightbulb, Target, FileText,
  LayoutDashboard, ChevronDown, Search, Send,
  Mail, Sparkles, Headphones, LifeBuoy,
} from "lucide-react";
import "./Help.css";

const helpTopics = [
  {
    icon: LayoutDashboard,
    title: "Getting Started",
    description: "Learn how to navigate your ProductPulse workspace.",
    color: "blue",
  },
  {
    icon: MessageCircle,
    title: "Feedback Management",
    description: "Understand how to upload, view and manage feedback.",
    color: "purple",
  },
  {
    icon: Lightbulb,
    title: "AI Insights",
    description: "Learn how feedback is analyzed and issues are identified.",
    color: "cyan",
  },
  {
    icon: Target,
    title: "RICE Prioritization",
    description: "Understand how product ideas are prioritized.",
    color: "orange",
  },
  {
    icon: FileText,
    title: "PRD Generator",
    description: "Learn how to create product requirement documents.",
    color: "pink",
  },
  {
    icon: BookOpen,
    title: "Product Roadmap",
    description: "Organize product plans, milestones and progress.",
    color: "green",
  },
];

const faqs = [
  {
    question: "What is ProductPulse AI?",
    answer:
      "ProductPulse AI is an AI-powered product intelligence platform that helps Product Managers analyze customer feedback, identify recurring problems, prioritize product improvements and create structured product requirements.",
  },
  {
    question: "How can I upload customer feedback?",
    answer:
      "You can upload a CSV file through the Dashboard's feedback upload option. The file should contain product_name and feedback_text columns. You can also add feedback manually through the Feedback section.",
  },
  {
    question: "How does AI analyze customer feedback?",
    answer:
      "ProductPulse AI analyzes feedback using sentiment analysis and keyword-based rules to identify emotions, categories and recurring issues.",
  },
  {
    question: "What is RICE Prioritization?",
    answer:
      "RICE is a prioritization framework based on Reach, Impact, Confidence and Effort. ProductPulse uses these factors to calculate suggested priority scores for identified problems.",
  },
  {
    question: "What is a PRD?",
    answer:
      "A Product Requirements Document explains the problem, proposed solution, user stories, functional requirements and success metrics for a product improvement.",
  },
  {
    question: "Can I use ProductPulse AI without an external AI API?",
    answer:
      "Yes. The current analysis workflow uses local sentiment analysis and keyword-based rules, so it does not require a paid external AI API.",
  },
];

export default function Help() {
  const [search, setSearch] = useState("");
  const [activeFaq, setActiveFaq] = useState(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim() || !subject.trim() || !message.trim()) return;

    const supportRequest = {
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };

    const previousRequests = JSON.parse(
      localStorage.getItem("pp_support_requests") || "[]"
    );

    localStorage.setItem(
      "pp_support_requests",
      JSON.stringify([...previousRequests, supportRequest])
    );

    setSubmitted(true);
    setEmail("");
    setSubject("");
    setMessage("");
  };

  return (
    <div className="help-page">
      {/* HERO */}
      <section className="help-hero">
        <div className="help-hero-content">
          <div className="help-eyebrow">
            <Sparkles size={14} />
            PRODUCTPULSE SUPPORT CENTER
          </div>

          <h1>
            How can we <span>help you?</span>
          </h1>

          <p>
            Find answers, explore resources and learn how to get
            the most out of ProductPulse AI.
          </p>

          <div className="help-search">
            <Search size={19} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search frequently asked questions..."
            />
            <span>FAQ</span>
          </div>
        </div>

        <div className="help-hero-visual">
          <div className="help-orbit orbit-one" />
          <div className="help-orbit orbit-two" />
          <div className="help-hero-icon">
            <LifeBuoy size={65} strokeWidth={1.2} />
          </div>
          <div className="help-floating-icon floating-one">
            <MessageCircle size={21} />
          </div>
          <div className="help-floating-icon floating-two">
            <BookOpen size={21} />
          </div>
          <div className="help-floating-icon floating-three">
            <Sparkles size={21} />
          </div>
        </div>
      </section>

      {/* TOPIC CARDS */}
      <section className="help-section">
        <div className="help-section-heading">
          <div>
            <span className="help-section-label">EXPLORE RESOURCES</span>
            <h2>How can we assist you?</h2>
            <p>Choose a topic to understand different platform features.</p>
          </div>
          <div className="help-heading-icon">
            <BookOpen size={22} />
          </div>
        </div>

        <div className="help-topics-grid">
          {helpTopics.map((topic, index) => {
            const Icon = topic.icon;

            return (
              <div className="help-topic-card" key={topic.title}>
                <div className={`help-topic-icon ${topic.color}`}>
                  <Icon size={23} />
                </div>

                <h3>{topic.title}</h3>
                <p>{topic.description}</p>

                <span className="help-topic-number">
                  0{index + 1}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="help-section faq-section">
        <div className="help-section-heading">
          <div>
            <span className="help-section-label">QUICK ANSWERS</span>
            <h2>Frequently Asked Questions</h2>
            <p>Find answers to common ProductPulse questions.</p>
          </div>
          <div className="help-heading-icon">
            <CircleHelp size={22} />
          </div>
        </div>

        <div className="help-faq-list">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq, index) => (
              <div
                className={`help-faq-item ${
                  activeFaq === index ? "active" : ""
                }`}
                key={faq.question}
              >
                <button
                  className="help-faq-question"
                  onClick={() =>
                    setActiveFaq(activeFaq === index ? null : index)
                  }
                >
                  <span>{faq.question}</span>
                  <ChevronDown size={19} />
                </button>

                {activeFaq === index && (
                  <div className="help-faq-answer">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="help-empty">
              No matching questions found. Try another search.
            </div>
          )}
        </div>
      </section>

      {/* CONTACT SUPPORT */}
      <section className="help-contact-section">
        <div className="help-contact-info">
          <div className="help-contact-icon">
            <Headphones size={28} />
          </div>

          <span className="help-section-label">NEED MORE HELP?</span>
          <h2>Still have questions?</h2>
          <p>
            Tell us what you need help with. Submit your query
            using the support form.
          </p>

          <div className="help-contact-feature">
            <Mail size={17} />
            <span>Support request form</span>
          </div>

          <div className="help-contact-feature">
            <MessageCircle size={17} />
            <span>Share your feedback or issue</span>
          </div>
        </div>

        <form className="help-contact-form" onSubmit={handleSubmit}>
          <h3>Contact Support</h3>
          <p>Describe your query below.</p>

          {submitted && (
            <div className="help-success">
              Your support request has been saved successfully!
            </div>
          )}

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Subject</label>
          <input
            type="text"
            placeholder="What do you need help with?"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <label>Your Message</label>
          <textarea
            placeholder="Describe your question or issue..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            required
          />

          <button type="submit" className="help-submit-btn">
            Submit Request
            <Send size={16} />
          </button>

          <span className="help-form-note">
            <Sparkles size={13} />
            Your request will be stored locally in this browser.
          </span>
        </form>
      </section>
    </div>
  );
}