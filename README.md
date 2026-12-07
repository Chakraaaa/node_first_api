# Task Manager API

API REST pour gérer les tâches de chaque utilisateur avec Node.js, Express et MySQL.

## Installation

Prérequis : Node.js 24 et npm, MySQL et phpMyAdmin (par exemple via XAMPP).

1. Démarrez MySQL et importez [schema.sql](schema.sql) dans phpMyAdmin pour créer la base `task_manager`. Pour une table `tasks` issue du début du TP, suivez [migration.sql](migration.sql).
2. Copiez [`.env.example`](.env.example) en `.env`. Renseignez les paramètres `DB_*` et choisissez une clé aléatoire pour `JWT_SECRET`. Par défaut, MySQL est accessible sur `127.0.0.1:3306`.
3. Depuis la racine du projet, lancez :

   ```sh
   npm ci
   npm start
   ```

L’API écoute sur `http://localhost:3000`.

## Routes

| Méthode et route | Utilisation |
| --- | --- |
| `GET /` | Afficher le message d’accueil |
| `POST /signup` | Créer un compte avec `username` et `password` |
| `POST /login` | Obtenir un jeton JWT valable une heure |
| `GET /tasks` | Lister ses tâches |
| `POST /tasks` | Créer une tâche avec un `title` |
| `GET /tasks/:id` | Consulter une tâche |
| `PUT /tasks/:id` | Modifier une tâche avec un `title` et un `status` |
| `DELETE /tasks/:id` | Supprimer une tâche |

Les routes `/tasks` exigent l’en-tête `Authorization: Bearer <token>`. Les statuts possibles sont `todo`, `in_progress` et `done`.

[Captures d’écran](captures/)
