
CREATE TABLE IF NOT EXISTS algox_imported_problems (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    external_id VARCHAR(255) NOT NULL UNIQUE,
    title VARCHAR(500),
    description LONGTEXT,
    difficulty VARCHAR(50),
    tags LONGTEXT,
    starter_code LONGTEXT,
    sample_input_output LONGTEXT,
    source_name VARCHAR(100),
    source_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

SHOW TABLES LIKE 'algox_imported_problems';