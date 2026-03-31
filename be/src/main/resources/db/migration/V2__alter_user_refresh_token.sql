-- Increase refresh_token column length to support JWT tokens
ALTER TABLE users MODIFY COLUMN refresh_token VARCHAR(1000);
