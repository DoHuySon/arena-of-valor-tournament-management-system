-- Arena of Valor Management System - Database Schema
-- Generated for ERD visualization and database creation

-- ============================================
-- User Management
-- ============================================

CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL
);

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255),
    is_enabled TINYINT(1) DEFAULT 0,
    refresh_token TEXT,
    is_account_non_expired TINYINT(1) DEFAULT 1,
    is_account_non_locked TINYINT(1) DEFAULT 1,
    is_credentials_non_expired TINYINT(1) DEFAULT 1,
    phone_number VARCHAR(20),
    gender ENUM('MALE', 'FEMALE', 'OTHER'),
    identity_card VARCHAR(20) UNIQUE,
    avatar_url VARCHAR(500),
    date_of_birth DATE,
    identity_card_issue_date DATE,
    identity_card_issue_place VARCHAR(255),
    identity_card_front_image VARCHAR(500),
    identity_card_back_image VARCHAR(500),
    student_card_image VARCHAR(500),
    role_id BIGINT,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- ============================================
-- Season and Tournament
-- ============================================

CREATE TABLE seasons (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL
);

CREATE TABLE tournaments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    season_id BIGINT,
    organization_unit VARCHAR(255),
    banner_url VARCHAR(255),
    description LONGTEXT NOT NULL,
    number_of_team INT NOT NULL,
    competition_location VARCHAR(255),
    registration_fee BIGINT,
    status ENUM('DRAFT', 'PENDING_APPROVAL', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'ONGOING', 'COMPLETED', 'CANCELLED') NOT NULL,
    publish_date TIMESTAMP,
    registration_open_date TIMESTAMP,
    registration_close_date TIMESTAMP,
    cancelled_date TIMESTAMP,
    request_date TIMESTAMP,
    cancellation_reason VARCHAR(1000),
    created_by_user_id BIGINT,
    FOREIGN KEY (season_id) REFERENCES seasons(id),
    FOREIGN KEY (created_by_user_id) REFERENCES users(id)
);

CREATE TABLE tournament_regulations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
);

CREATE TABLE tournament_timelines (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_date TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
);

CREATE TABLE tournament_prizes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    prize_rank INT NOT NULL,
    prize_name VARCHAR(255) NOT NULL,
    amount BIGINT,
    description VARCHAR(1000),
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
);

CREATE TABLE tournament_rules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    rule_name VARCHAR(255),
    rule_content TEXT,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
);

-- ============================================
-- Team Management
-- ============================================

CREATE TABLE teams (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status ENUM('ACTIVE', 'INACTIVE', 'DISBANDED') NOT NULL DEFAULT 'ACTIVE',
    logo_url VARCHAR(500),
    max_member INT DEFAULT 7,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE team_members (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role ENUM('OFFICIAL', 'SUBSTITUTE', 'CAPTAIN') NOT NULL DEFAULT 'OFFICIAL',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('ACTIVE', 'INACTIVE', 'REMOVED') NOT NULL DEFAULT 'ACTIVE',
    position ENUM('TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'),
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY unique_team_user (team_id, user_id)
);

-- ============================================
-- Tournament Registration
-- ============================================

CREATE TABLE tournament_registrations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    team_name VARCHAR(255),
    team_id BIGINT NOT NULL,
    registration_date TIMESTAMP NOT NULL,
    status ENUM('PENDING', 'RECRUITING', 'REJECTED', 'CANCELLED', 'CONFIRMED') NOT NULL,
    admin_notes VARCHAR(1000),
    registration_fee BIGINT,
    team_logo_url VARCHAR(500),
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id),
    FOREIGN KEY (team_id) REFERENCES teams(id)
);

CREATE TABLE tournament_rosters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_registration_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    real_name VARCHAR(255) NOT NULL,
    position ENUM('TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT') NOT NULL,
    role ENUM('OFFICIAL', 'SUBSTITUTE', 'CAPTAIN') NOT NULL,
    game_id VARCHAR(100),
    in_game_name VARCHAR(100),
    FOREIGN KEY (tournament_registration_id) REFERENCES tournament_registrations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    registration_id BIGINT NOT NULL,
    amount BIGINT NOT NULL,
    vnp_txn_ref VARCHAR(100),
    vnp_transaction_no VARCHAR(100),
    order_code BIGINT,
    vnp_response_code ENUM('00', '07', '09', '10', '11', '12', '13', '24', '51', '65', '75', '79', '99'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    pay_date TIMESTAMP,
    expired_at TIMESTAMP,
    status ENUM('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED'),
    transaction_type ENUM('PAYMENT', 'REFUND') NOT NULL,
    original_transaction_id BIGINT,
    retry_count INT DEFAULT 0,
    description VARCHAR(500),
    FOREIGN KEY (registration_id) REFERENCES tournament_registrations(id),
    FOREIGN KEY (original_transaction_id) REFERENCES transactions(id)
);

-- ============================================
-- Bracket System
-- ============================================

CREATE TABLE bracket_rules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    bracket_type ENUM('SINGLE_ELIMINATION', 'DOUBLE_ELIMINATION', 'ROUND_ROBIN', 'SWISS'),
    third_place_match TINYINT(1) DEFAULT 0,
    reseeding TINYINT(1) DEFAULT 0,
    number_of_teams INT
);

CREATE TABLE schedule_rules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    description TEXT,
    default_match_duration INT,
    break_between_matches INT,
    max_matches_per_day INT,
    preferred_start_time TIME,
    preferred_end_time TIME
);

CREATE TABLE brackets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    name VARCHAR(255),
    format ENUM('BO1', 'BO3', 'BO5', 'BO7'),
    status ENUM('DRAFT', 'PUBLISHED', 'IN_PROGRESS', 'COMPLETED'),
    bracket_version_id BIGINT,
    schedule_version_id BIGINT,
    is_bracket_published TINYINT(1) DEFAULT 0,
    is_locked_bracket_version TINYINT(1) DEFAULT 0,
    is_schedule_published TINYINT(1) DEFAULT 0,
    bracket_auto_publish_at TIMESTAMP,
    schedule_auto_publish_at TIMESTAMP,
    last_bracket_auto_publish_attempt_at TIMESTAMP,
    last_schedule_auto_publish_attempt_at TIMESTAMP,
    bracket_auto_publish_status ENUM('PENDING', 'SUCCESS', 'FAILED'),
    schedule_auto_publish_status ENUM('PENDING', 'SUCCESS', 'FAILED'),
    bracket_auto_publish_message VARCHAR(500),
    schedule_auto_publish_message VARCHAR(500),
    total_rounds INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
);

CREATE TABLE bracket_versions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    version_number INT,
    bracket_id BIGINT NOT NULL,
    bracket_rule_id BIGINT NOT NULL,
    FOREIGN KEY (bracket_id) REFERENCES brackets(id),
    FOREIGN KEY (bracket_rule_id) REFERENCES bracket_rules(id)
);

CREATE TABLE schedule_versions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    version_number INT,
    name VARCHAR(255),
    bracket_id BIGINT NOT NULL,
    schedule_rule_id BIGINT NOT NULL,
    FOREIGN KEY (bracket_id) REFERENCES brackets(id),
    FOREIGN KEY (schedule_rule_id) REFERENCES schedule_rules(id)
);

CREATE TABLE bracket_rounds (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bracket_id BIGINT NOT NULL,
    bracket_version_id BIGINT NOT NULL,
    round_number INT,
    name VARCHAR(255),
    match_count INT,
    is_completed TINYINT(1) DEFAULT 0,
    FOREIGN KEY (bracket_id) REFERENCES brackets(id),
    FOREIGN KEY (bracket_version_id) REFERENCES bracket_versions(id)
);

-- ============================================
-- Referee System
-- ============================================

CREATE TABLE tournament_referees (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    tournament_id BIGINT,
    status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL,
    phone_number VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
);

-- ============================================
-- Match System
-- ============================================

CREATE TABLE matches (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bracket_round_id BIGINT NOT NULL,
    team_a_id BIGINT,
    team_b_id BIGINT,
    status ENUM('PENDING', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED'),
    winner_id BIGINT,
    match_order INT,
    score_team_a INT,
    score_team_b INT,
    finish_type ENUM('NORMAL', 'FORFEIT', 'WALKOVER', 'DISQUALIFICATION'),
    tournament_referee_id BIGINT,
    next_slot ENUM('WINNER', 'LOSER'),
    format ENUM('BO1', 'BO3', 'BO5', 'BO7'),
    is_bye TINYINT(1) DEFAULT 0,
    is_placeholder TINYINT(1) DEFAULT 0,
    is_third_place TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (bracket_round_id) REFERENCES bracket_rounds(id),
    FOREIGN KEY (team_a_id) REFERENCES tournament_registrations(id),
    FOREIGN KEY (team_b_id) REFERENCES tournament_registrations(id),
    FOREIGN KEY (winner_id) REFERENCES tournament_registrations(id),
    FOREIGN KEY (tournament_referee_id) REFERENCES tournament_referees(id)
);

CREATE TABLE match_relations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    parent_match_id BIGINT NOT NULL,
    child_match_id BIGINT NOT NULL,
    child_position ENUM('TEAM_A', 'TEAM_B'),
    FOREIGN KEY (parent_match_id) REFERENCES matches(id),
    FOREIGN KEY (child_match_id) REFERENCES matches(id),
    UNIQUE KEY unique_parent_child_position (parent_match_id, child_position)
);

CREATE TABLE venues (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    max_concurrent_matches INT,
    location VARCHAR(500),
    capacity INT
);

CREATE TABLE match_schedules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    match_id BIGINT NOT NULL,
    match_date DATE,
    start_time TIME,
    end_time TIME,
    actual_start_time TIMESTAMP,
    actual_end_time TIMESTAMP,
    venue_id BIGINT,
    status ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'POSTPONED'),
    note VARCHAR(1000),
    location VARCHAR(500),
    schedule_version_id BIGINT NOT NULL,
    FOREIGN KEY (match_id) REFERENCES matches(id),
    FOREIGN KEY (venue_id) REFERENCES venues(id),
    FOREIGN KEY (schedule_version_id) REFERENCES schedule_versions(id),
    UNIQUE KEY unique_match_schedule_version (match_id, schedule_version_id)
);

-- ============================================
-- Notification System
-- ============================================

CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data_json TEXT NOT NULL,
    action_url VARCHAR(500) NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    is_deleted TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_user_read (user_id, is_read, created_at DESC)
);

-- ============================================
-- Additional Indexes for Performance
-- ============================================

CREATE INDEX idx_tournaments_status ON tournaments(status);
CREATE INDEX idx_tournaments_created_by ON tournaments(created_by_user_id);
CREATE INDEX idx_tournament_registrations_status ON tournament_registrations(status);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_bracket_round ON matches(bracket_round_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);

-- ============================================
-- Sample Data Insertion (Optional)
-- ============================================

-- Insert default roles
INSERT INTO roles (name) VALUES
('ADMIN'),
('USER'),
('TOURNAMENT_LEADER'),
('REFEREE');

-- Insert default admin user (password should be hashed in production)
INSERT INTO users (name, email, password, is_enabled, role_id) VALUES
('System Admin', 'admin@aov.com', '$2a$10$example_hashed_password', 1, 1);

-- Insert default season
INSERT INTO seasons (name, start_date, end_date) VALUES
('Season 2025', '2025-01-01', '2025-12-31');
