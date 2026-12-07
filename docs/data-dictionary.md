# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-04, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `player_id` | integer | no |  | ; FK REFERENCES players(id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | Player who owns the record |
| `question_id` | integer | no |  | ; FK REFERENCES questions(id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | Question being answered or served |
| `choice_id` | integer | yes |  | FK REFERENCES choices(id) ON DELETE SET NULL | Selected choice, or null for timeout |
| `is_correct` | boolean | no |  |  | Whether the submitted choice is correct |
| `answer_time_ms` | integer | no |  |  | Milliseconds taken to answer |
| `stars_earned` | integer | no | `0` |  | Stars awarded for this answer |
| `streak_after` | integer | no | `0` |  | Player streak after the answer |
| `double_star_used` | boolean | no | `false` |  | Whether Double Star doubled the reward |
| `protection_used` | boolean | no | `false` |  | Whether Protection Card prevented a star loss |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp |

### `chest_offers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `answer_id` | integer | no |  | ; UNIQUE (chest_offers_answer_id_key); FK REFERENCES answers(id) ON DELETE CASCADE | Answer that earned this chest offer |
| `player_id` | integer | no |  | ; FK REFERENCES players(id) ON DELETE CASCADE | Player who owns the record |
| `status` | character varying(50) | no | `'PENDING'` | ; CHECK (ck_chest_status) | Current lifecycle status |
| `picked_slot` | integer | yes |  |  | Chest slot selected by the player |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp |
| `opened_at` | timestamp with time zone | yes |  |  | Timestamp when the chest was opened |

### `chest_slots`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `chest_offer_id` | integer | no |  | ; FK REFERENCES chest_offers(id) ON DELETE CASCADE; UNIQUE (uq_chest_slot_number) | Chest offer containing this slot |
| `slot_number` | integer | no |  | ; UNIQUE (uq_chest_slot_number); CHECK (ck_slot_number_1_to_3) | Slot position within the offer, from 1 to 3 |
| `reward_type` | character varying(50) | no |  |  | Mystery reward provided by this slot |

### `choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `question_id` | integer | no |  | ; FK REFERENCES questions(id) ON DELETE CASCADE; UNIQUE (uq_choice_index) | Question being answered or served |
| `choice_index` | integer | no |  | ; UNIQUE (uq_choice_index) | Display position of this choice |
| `text` | text | no |  |  | Visible question or answer text |
| `is_correct` | boolean | no | `false` |  | Whether the submitted choice is correct |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE CASCADE | User who owns or hosts the record |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(id) ON DELETE RESTRICT | Question set used by the session or question |
| `join_code` | character varying(10) | no |  | ; UNIQUE (game_sessions_join_code_key) | Unique six-digit game join code |
| `status` | character varying(50) | no | `'WAITING'` | ; CHECK (ck_session_status) | Current lifecycle status |
| `duration_sec` | integer | no |  |  | Configured session length in seconds |
| `started_at` | timestamp with time zone | yes |  |  | Timestamp when the session started |
| `ends_at` | timestamp with time zone | yes |  |  | Calculated server end timestamp |
| `ended_at` | timestamp with time zone | yes |  |  | Timestamp when the session ended |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp |
| `current_position` | integer | no | `0` |  | Independent gameplay position |
| `question_started_at` | timestamp with time zone | yes |  |  | Timestamp when the current question timer started |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | Game session containing this player |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | User account represented by the player seat |
| `nickname` | character varying(50) | no |  | ; UNIQUE (uq_player_nickname) | Unique nickname within the session |
| `stars` | integer | no | `0` | ; CHECK (ck_stars_not_negative) | Current star balance, never negative |
| `current_streak` | integer | no | `0` |  | Consecutive correct answers in the current streak |
| `best_streak` | integer | no | `0` |  | Highest streak reached by the player |
| `correct_count` | integer | no | `0` |  | Number of correct answers submitted |
| `answer_count` | integer | no | `0` |  | Number of submitted answers or timeouts |
| `total_answer_ms` | bigint | no | `0` |  | Cumulative answer time used for rankings |
| `double_star_ready` | boolean | no | `false` |  | Whether Double Star is available |
| `protection_ready` | boolean | no | `false` |  | Whether Protection Card is available |
| `current_question_id` | integer | yes |  | FK REFERENCES questions(id) ON DELETE SET NULL | Question currently assigned to this player |
| `question_served_at` | timestamp with time zone | yes |  |  | Timestamp when the current question was assigned |
| `joined_at` | timestamp with time zone | no | `now()` |  | Timestamp when the player joined |
| `current_position` | integer | no | `0` |  | Independent gameplay position |
| `question_started_at` | timestamp with time zone | yes |  |  | Timestamp when the current question timer started |
| `pending_chest` | boolean | no | `false` |  | Whether the player must open a pending chest |
| `finished_at` | timestamp with time zone | yes |  |  | Timestamp when the player completed or stopped |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE CASCADE | User who owns or hosts the record |
| `title` | character varying(255) | no |  |  | Question-set title |
| `description` | text | yes |  |  | Optional question-set description |
| `subject` | character varying(100) | yes |  |  | Optional subject category |
| `grade_level` | character varying(50) | yes |  |  | Optional grade or level label |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp |
| `picture` | character varying(500) | yes |  |  | Optional uploaded cover image path |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Surrogate primary key |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(id) ON DELETE CASCADE; UNIQUE (uq_question_position) | Question set used by the session or question |
| `position` | integer | no |  | ; UNIQUE (uq_question_position) | Ordered position within the question set |
| `text` | text | no |  |  | Visible question or answer text |
| `type` | character varying(50) | no |  |  | Question type |
| `time_limit_sec` | integer | no | `30` | ; CHECK (ck_question_time_positive) | Per-question answer time limit |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | User account represented by the player seat |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Unique school identifier used for login |
| `username` | character varying(50) | no |  | ; UNIQUE (users_username_key) | Unique account username |
| `password_hash` | character varying(60) | yes |  |  | bcrypt password hash |
| `full_name` | character varying(100) | no |  |  | Account holder display name |
| `email` | character varying(100) | no |  | ; UNIQUE (uq_users_email) | Unique account email address |
| `role` | character varying(10) | no | `'PLAYER'` | ; CHECK (ck_users_role) | Account role: HOST or PLAYER |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp |

