-- SQL Šema za SmartPM (Trello Clone sa pametnim PM asistentom)
-- Kreirano za PostgreSQL (Supabase ili lokalni Postgres)
-- Jezik: Srpski / Standardni IT termini

-- 1. Tabela za Table (Boards)
CREATE TABLE IF NOT EXISTS boards (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(100), -- Identifikator korisnika za integraciju sa Auth sistemom
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabela za Kolone (Columns)
CREATE TABLE IF NOT EXISTS columns (
    id VARCHAR(50) PRIMARY KEY,
    board_id VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    position INTEGER NOT NULL, -- Za perzistenciju redosleda kolona
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_board FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
);

-- 3. Tabela za Kartice (Cards)
CREATE TABLE IF NOT EXISTS cards (
    id VARCHAR(50) PRIMARY KEY,
    column_id VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    story_points INTEGER, -- Procena kompleksnosti (1, 2, 3, 5, 8)
    difficulty VARCHAR(20), -- 'Easy', 'Medium', 'Hard'
    tags TEXT[], -- Niz tagova/kategorija (PostgreSQL array tip)
    due_date DATE, -- Rok za završetak zadatka
    position INTEGER NOT NULL, -- Pozicija kartice unutar kolone za drag-and-drop
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_column FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE
);

-- 4. Tabela za Podzadatke (Subtasks)
CREATE TABLE IF NOT EXISTS subtasks (
    id VARCHAR(50) PRIMARY KEY,
    card_id VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_card FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- ==========================================
-- INDEKSI ZA OPTIMIZACIJU PRETRAGE I UPITA
-- ==========================================

-- Optimizacija pretrage tabli po korisniku
CREATE INDEX IF NOT EXISTS idx_boards_user_id ON boards(user_id);

-- Optimizacija dohvatanja kolona za određenu tablu unutar sortiranog poretka (position)
CREATE INDEX IF NOT EXISTS idx_columns_board_id_position ON columns(board_id, position);

-- Optimizacija dohvatanja kartica za određenu kolonu unutar sortiranog poretka (position)
CREATE INDEX IF NOT EXISTS idx_cards_column_id_position ON cards(column_id, position);

-- Optimizacija dohvatanja podzadataka za specifičnu karticu
CREATE INDEX IF NOT EXISTS idx_subtasks_card_id ON subtasks(card_id);
