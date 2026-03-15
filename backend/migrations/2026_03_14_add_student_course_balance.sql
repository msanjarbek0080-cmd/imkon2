-- upgrade
CREATE TABLE IF NOT EXISTS student_course_balances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students (id),
    course_id INTEGER NOT NULL REFERENCES courses (id),
    balance FLOAT DEFAULT 0.0,
    UNIQUE (student_id, course_id)
);
-- downgrade
DROP TABLE IF EXISTS student_course_balances;