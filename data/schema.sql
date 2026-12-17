-- Схема базы данных предметной области школы танцев «Ритм жизни».
-- Заявка на пробное занятие не является ещё оформленным абонементом.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS directions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  consent INTEGER NOT NULL CHECK (consent = 1),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS managers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT,
  email TEXT
);

CREATE TABLE IF NOT EXISTS teachers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  lesson_type TEXT NOT NULL CHECK (lesson_type IN ('group', 'individual')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- Один педагог может вести несколько направлений; направление могут вести разные педагоги.
CREATE TABLE IF NOT EXISTS teacher_directions (
  teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  direction_id TEXT NOT NULL REFERENCES directions(id) ON DELETE RESTRICT,
  PRIMARY KEY (teacher_id, direction_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  manager_id INTEGER NOT NULL REFERENCES managers(id) ON DELETE RESTRICT,
  teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  direction_id TEXT NOT NULL REFERENCES directions(id) ON DELETE RESTRICT,
  preparation_level TEXT NOT NULL CHECK (preparation_level IN ('beginner', 'basic', 'advanced')),
  lesson_format TEXT NOT NULL CHECK (lesson_format IN ('group', 'mini_group', 'individual')),
  validity_period TEXT NOT NULL CHECK (validity_period IN ('single', 'month')),
  lessons_count INTEGER NOT NULL,
  price REAL NOT NULL CHECK (price > 0),
  issued_at TEXT NOT NULL,
  CHECK (
    (preparation_level = 'beginner' AND lesson_format = 'group') OR
    (preparation_level = 'basic' AND lesson_format = 'mini_group') OR
    (preparation_level = 'advanced' AND lesson_format = 'individual')
  ),
  CHECK (
    (validity_period = 'single' AND lessons_count = 1) OR
    (validity_period = 'month' AND lessons_count BETWEEN 6 AND 14)
  )
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_method TEXT,
  paid_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  direction_id TEXT NOT NULL REFERENCES directions(id) ON DELETE RESTRICT,
  consent INTEGER NOT NULL CHECK (consent = 1),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_client_id ON subscriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_subscription_id ON payments(subscription_id);

-- Перед выдачей абонемента проверяем, что педагог ведёт выбранное направление
-- и соответствует формату занятий (группа/мини-группа или индивидуально).
CREATE TRIGGER IF NOT EXISTS validate_subscription_teacher
BEFORE INSERT ON subscriptions
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM teachers AS t
  JOIN teacher_directions AS td ON td.teacher_id = t.id
  WHERE t.id = NEW.teacher_id
    AND td.direction_id = NEW.direction_id
    AND (
      (NEW.lesson_format IN ('group', 'mini_group') AND t.lesson_type = 'group') OR
      (NEW.lesson_format = 'individual' AND t.lesson_type = 'individual')
    )
)
BEGIN
  SELECT RAISE(ABORT, 'Педагог не подходит для выбранного направления или формата занятий.');
END;
