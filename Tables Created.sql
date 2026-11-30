-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Feedback table
CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    feedback_text TEXT NOT NULL,
    source VARCHAR(100) DEFAULT 'Manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Feedback analysis table
CREATE TABLE IF NOT EXISTS feedback_analysis (
    id SERIAL PRIMARY KEY,
    feedback_id INTEGER NOT NULL UNIQUE
        REFERENCES feedback(id) ON DELETE CASCADE,
    sentiment VARCHAR(50),
    emotion VARCHAR(100),
    category VARCHAR(150),
    summary TEXT,
    detected_issues JSONB DEFAULT '[]'::jsonb,
    suggestions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
