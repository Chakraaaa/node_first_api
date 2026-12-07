-- Migration de la table tasks du TP « début » (sans colonne user_id).
-- Dans phpMyAdmin, exécuter les étapes séparément.
USE task_manager;

-- 1. Vérifier la structure avant la migration.
SHOW CREATE TABLE tasks;
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SHOW CREATE TABLE users;

-- 2. Exécuter une seule fois si user_id est absent.
-- Les deux tables doivent être InnoDB et users.id doit être un INT signé.
ALTER TABLE tasks
    ADD COLUMN user_id INT NULL,
    ADD CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users (id);

-- 3. Créer les comptes avec POST /signup, puis identifier les propriétaires.
SELECT id, username FROM users;
SELECT id, title FROM tasks WHERE user_id IS NULL ORDER BY id;

-- Exemple à adapter et à exécuter pour chaque groupe de tâches.
-- UPDATE tasks SET user_id = 1 WHERE user_id IS NULL AND id IN (2, 3);

-- 4. Vérifier que le compte vaut 0 avant d'exécuter l'ALTER final.
SELECT COUNT(*) AS tasks_without_owner FROM tasks WHERE user_id IS NULL;
-- ALTER TABLE tasks MODIFY COLUMN user_id INT NOT NULL;
