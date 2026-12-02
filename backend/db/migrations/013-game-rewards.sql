-- Recompensas del minijuego, independientes del personaje que se muestre.
CREATE TABLE IF NOT EXISTS game_reward_ledger (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    reward_date DATE NOT NULL,
    amount INTEGER NOT NULL DEFAULT 10,
    reward_type VARCHAR(32) NOT NULL DEFAULT 'daily_game',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, reward_date)
);
