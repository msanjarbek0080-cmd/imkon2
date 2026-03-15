PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE users (
	id INTEGER NOT NULL, 
	email VARCHAR NOT NULL, 
	full_name VARCHAR NOT NULL, 
	phone VARCHAR, 
	hashed_password VARCHAR NOT NULL, 
	role VARCHAR(7) NOT NULL, 
	active BOOLEAN, 
	mentor_share FLOAT, 
	deleted_at DATETIME, 
	PRIMARY KEY (id)
);
INSERT INTO users VALUES(1,'admin@example.com','Default Admin',NULL,'$pbkdf2-sha256$29000$Y.y9t1bq3ds7B8CYU2rtHQ$9I2rEGM0ztPo9EHVVS63WQfyPzf/I02lgePtbYakE1M','admin',1,0.4000000000000000222,NULL);
INSERT INTO users VALUES(2,'aynur','Aynur','+998907088642','$pbkdf2-sha256$29000$x7hXilGKsdY6pzTGeE8JgQ$QcukEKxPLurjZylIPOSNx74C4.p/eFfMTZXv2/AanKw','mentor',1,0.5,NULL);
INSERT INTO users VALUES(3,'mashxura','Mashxura','+998827391483','$pbkdf2-sha256$29000$/h.DsFbq3bv3fo.x1tpbCw$ORnaFPF5U63CqGxAvxi2EC4MhVXNspBFQUPEhHmE.nQ','mentor',1,0.4000000000000000222,NULL);
INSERT INTO users VALUES(4,'kamila','Kamila','+998837149324','$pbkdf2-sha256$29000$mHMOAQBgTMnZW4tRCqHU2g$Rb7VhWQSe/RB/dNDARm.2uu47J4q7f1B1kXGALDjq5s','mentor',1,0.5999999999999999778,NULL);
INSERT INTO users VALUES(5,'mentor_updated@test.com','Updated Mentor','+998989876543','$pbkdf2-sha256$29000$HyNE6H1vbY0RojRGSCmldA$0VnjmQxF57TNGRu7Y8n8to4uGJNSbif0AGpCztCVEDU','mentor',1,0.5,NULL);
INSERT INTO users VALUES(6,'mentor@test.com','Test Mentor','+998901234567','$pbkdf2-sha256$29000$A8BYq/X.HwNAqNW61/rf2w$Md0uXqD0aT4012diFrfxyRZ7aafVwzpHjPgnLRF0Cjc','mentor',1,0.4000000000000000222,NULL);
INSERT INTO users VALUES(7,'mentor@example.com','Mentor User','+998911234567','$pbkdf2-sha256$29000$LWXM.Z.Tcm4txZjT2vufsw$cFirgpzYhRMH43tLQvcUrniCIpye16/qAXSimq8Ldtc','mentor',1,0.4000000000000000222,NULL);
INSERT INTO users VALUES(8,'manager@example.com','Manager User','+998921234567','$pbkdf2-sha256$29000$0hrD.F/L.R8DwBgjhFCKEQ$LIqVVFV6eICYpqNGSgHSAOj3GQUy7xGFJ1qgA73Sc2A','manager',1,0.4000000000000000222,NULL);
CREATE TABLE students (
	id INTEGER NOT NULL, 
	full_name VARCHAR NOT NULL, 
	phone VARCHAR NOT NULL, 
	balance FLOAT, 
	monthly_rate FLOAT, 
	created_at DATETIME, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	UNIQUE (phone)
);
INSERT INTO students VALUES(1,'Jahon','+998889787878',200000.0,300000.0,'2026-02-11 07:28:54.868913',NULL);
INSERT INTO students VALUES(2,'Aziz','+998237873813',-3846.14999999999418,300000.0,'2026-02-11 07:29:15.764617',NULL);
INSERT INTO students VALUES(3,'Davran','+998938983848',7692.309999999997672,250000.0,'2026-02-11 07:29:34.132461',NULL);
INSERT INTO students VALUES(4,'Aziza','+998787829323',-75000.0,275000.0,'2026-02-11 07:30:27.176301',NULL);
INSERT INTO students VALUES(5,'Zilol','+998980786897',769.2300000000104773,200000.0,'2026-02-11 07:31:10.914526',NULL);
INSERT INTO students VALUES(6,'Sdfgdhj','+998987897875',0.0,200000.0,'2026-02-12 06:50:36.573209',NULL);
INSERT INTO students VALUES(7,'Aga','+998983891249',8076.919999999983701,300000.0,'2026-02-17 10:54:06.069008',NULL);
INSERT INTO students VALUES(8,'Bek','+998898391382',0.0,300000.0,'2026-02-17 10:54:28.915288',NULL);
INSERT INTO students VALUES(9,'Student 1','+998910000001',0.0,0.0,'2026-02-23 09:45:45.056867',NULL);
INSERT INTO students VALUES(10,'Student 2','+998910000002',0.0,0.0,'2026-02-23 09:45:45.057365',NULL);
INSERT INTO students VALUES(11,'Student 3','+998910000003',0.0,0.0,'2026-02-23 09:45:45.057621',NULL);
INSERT INTO students VALUES(12,'Student 4','+998910000004',0.0,0.0,'2026-02-23 09:45:45.057857',NULL);
INSERT INTO students VALUES(13,'Student 5','+998910000005',0.0,0.0,'2026-02-23 09:45:45.058088',NULL);
CREATE TABLE branches (
	id INTEGER NOT NULL, 
	name VARCHAR NOT NULL, 
	center VARCHAR NOT NULL, 
	address VARCHAR, 
	phone VARCHAR, 
	created_at DATETIME, 
	deleted_at DATETIME, 
	PRIMARY KEY (id)
);
INSERT INTO branches VALUES(1,'Muqimiy','Imkon Education','kjfnkjffk-4','+998911111111',NULL,NULL);
INSERT INTO branches VALUES(2,'Center','Imkon','jkwfnkwfn-9','+998222222222',NULL,NULL);
INSERT INTO branches VALUES(3,'Navoiy','Imkon','jkfnefj2f','+998333333653',NULL,NULL);
INSERT INTO branches VALUES(4,'Imkon Education','Tashkent','Tashkent City',NULL,NULL,NULL);
CREATE TABLE payments (
	id INTEGER NOT NULL, 
	student_id INTEGER NOT NULL, 
	amount FLOAT NOT NULL, 
	method VARCHAR(4) NOT NULL, 
	receipt_number VARCHAR, 
	created_by INTEGER NOT NULL, 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
	deleted_at DATETIME, 
	edited_by INTEGER, 
	edited_at DATETIME, 
	deleted_by INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES students (id), 
	FOREIGN KEY(created_by) REFERENCES users (id), 
	FOREIGN KEY(edited_by) REFERENCES users (id), 
	FOREIGN KEY(deleted_by) REFERENCES users (id)
);
INSERT INTO payments VALUES(1,1,300000.0,'cash',NULL,1,'2026-02-11 07:31:23',NULL,1,'2026-02-18 09:41:33.558012',NULL);
INSERT INTO payments VALUES(2,4,200000.0,'cash',NULL,1,'2026-02-11 07:31:34',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(3,1,200000.0,'cash',NULL,2,'2026-02-11 07:53:55',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(4,2,250000.0,'cash',NULL,2,'2026-02-11 07:54:05',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(5,5,170000.0,'cash',NULL,2,'2026-02-11 07:54:16',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(6,3,200000.0,'cash',NULL,2,'2026-02-11 07:54:24',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(7,6,200000.0,'cash',NULL,1,'2026-02-12 06:50:56',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(8,7,275000.0,'cash',NULL,1,'2026-02-17 10:54:45',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(9,8,300000.0,'cash',NULL,1,'2026-02-17 10:54:51',NULL,NULL,NULL,NULL);
INSERT INTO payments VALUES(10,7,10000.0,'cash',NULL,4,'2026-02-17 10:56:48',NULL,NULL,NULL,NULL);
CREATE TABLE activity_logs (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	user_name VARCHAR(100) NOT NULL, 
	user_role VARCHAR(20) NOT NULL, 
	action VARCHAR(100) NOT NULL, 
	resource_type VARCHAR(50) NOT NULL, 
	resource_id INTEGER, 
	details TEXT, 
	ip_address VARCHAR(45), 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);
INSERT INTO activity_logs VALUES(1,1,'Default Admin','admin','CREATE','student',1,'{"student_name": "Jahon", "student_phone": "+998889787878", "course_name": "ILETS", "starting_lesson": 1, "initial_debt": 300000.0, "monthly_rate": 300000.0}','127.0.0.1','2026-02-11 07:28:54');
INSERT INTO activity_logs VALUES(2,1,'Default Admin','admin','CREATE','student',2,'{"student_name": "Aziz", "student_phone": "+998237873813", "course_name": "ILETS", "starting_lesson": 3, "initial_debt": 253846.15, "monthly_rate": 300000.0}','127.0.0.1','2026-02-11 07:29:15');
INSERT INTO activity_logs VALUES(3,1,'Default Admin','admin','CREATE','student',3,'{"student_name": "Davran", "student_phone": "+998938983848", "course_name": "ILETS", "starting_lesson": 4, "initial_debt": 192307.69, "monthly_rate": 250000.0}','127.0.0.1','2026-02-11 07:29:34');
INSERT INTO activity_logs VALUES(4,1,'Default Admin','admin','CREATE','student',4,'{"student_name": "Aziza", "student_phone": "+998787829323", "course_name": "ILETS", "starting_lesson": 0, "initial_debt": 275000.0, "monthly_rate": 275000.0}','127.0.0.1','2026-02-11 07:30:27');
INSERT INTO activity_logs VALUES(5,1,'Default Admin','admin','CREATE','student',5,'{"student_name": "Zilol", "student_phone": "+998980786897", "course_name": "ILETS", "starting_lesson": 3, "initial_debt": 169230.77, "monthly_rate": 200000.0}','127.0.0.1','2026-02-11 07:31:10');
INSERT INTO activity_logs VALUES(6,1,'Default Admin','admin','CREATE','payment',1,'{"student_name": "Jahon", "amount": 200000.0, "method": "cash", "old_balance": -300000.0, "new_balance": -100000.0}','127.0.0.1','2026-02-11 07:31:23');
INSERT INTO activity_logs VALUES(7,1,'Default Admin','admin','CREATE','payment',2,'{"student_name": "Aziza", "amount": 200000.0, "method": "cash", "old_balance": -275000.0, "new_balance": -75000.0}','127.0.0.1','2026-02-11 07:31:34');
INSERT INTO activity_logs VALUES(8,1,'Default Admin','admin','UPDATE','user',NULL,'{"user_id": 5, "changes": {"full_name": "Updated Mentor", "phone": "+998989876543", "email": "mentor_updated@test.com", "mentor_share": "40% → 50%"}, "user_name": "Updated Mentor"}',NULL,'2026-02-11 07:38:58');
INSERT INTO activity_logs VALUES(9,1,'Default Admin','admin','UPDATE','user',NULL,'{"user_id": 2, "changes": {"full_name": "Aynur", "email": "aynur", "mentor_share": "50% → 55%"}, "user_name": "Aynur"}',NULL,'2026-02-11 07:53:16');
INSERT INTO activity_logs VALUES(10,2,'Aynur','mentor','CREATE','payment',3,'{"student_name": "Jahon", "amount": 200000.0, "method": "cash", "old_balance": -100000.0, "new_balance": 100000.0}','127.0.0.1','2026-02-11 07:53:55');
INSERT INTO activity_logs VALUES(11,2,'Aynur','mentor','CREATE','payment',4,'{"student_name": "Aziz", "amount": 250000.0, "method": "cash", "old_balance": -253846.15, "new_balance": -3846.149999999994}','127.0.0.1','2026-02-11 07:54:05');
INSERT INTO activity_logs VALUES(12,2,'Aynur','mentor','CREATE','payment',5,'{"student_name": "Zilol", "amount": 170000.0, "method": "cash", "old_balance": -169230.77, "new_balance": 769.2300000000105}','127.0.0.1','2026-02-11 07:54:16');
INSERT INTO activity_logs VALUES(13,2,'Aynur','mentor','CREATE','payment',6,'{"student_name": "Davran", "amount": 200000.0, "method": "cash", "old_balance": -192307.69, "new_balance": 7692.309999999998}','127.0.0.1','2026-02-11 07:54:24');
INSERT INTO activity_logs VALUES(14,1,'Default Admin','admin','UPDATE','user',NULL,'{"user_id": 2, "changes": {"full_name": "Aynur", "email": "aynur", "mentor_share": "55% → 60%"}, "user_name": "Aynur"}',NULL,'2026-02-11 07:58:06');
INSERT INTO activity_logs VALUES(15,1,'Default Admin','admin','CREATE','student',6,'{"student_name": "Sdfgdhj", "student_phone": "+998987897875", "course_name": "Math", "starting_lesson": 1, "initial_debt": 200000.0, "monthly_rate": 200000.0}','127.0.0.1','2026-02-12 06:50:36');
INSERT INTO activity_logs VALUES(16,1,'Default Admin','admin','CREATE','payment',7,'{"student_name": "Sdfgdhj", "amount": 200000.0, "method": "cash", "old_balance": -200000.0, "new_balance": 0.0}','127.0.0.1','2026-02-12 06:50:56');
INSERT INTO activity_logs VALUES(17,1,'Default Admin','admin','CREATE','student',7,'{"student_name": "Aga", "student_phone": "+998983891249", "course_name": "Rus tili", "starting_lesson": 2, "initial_debt": 276923.08, "monthly_rate": 300000.0}','127.0.0.1','2026-02-17 10:54:06');
INSERT INTO activity_logs VALUES(18,1,'Default Admin','admin','CREATE','student',8,'{"student_name": "Bek", "student_phone": "+998898391382", "course_name": "Rus tili", "starting_lesson": 1, "initial_debt": 300000.0, "monthly_rate": 300000.0}','127.0.0.1','2026-02-17 10:54:28');
INSERT INTO activity_logs VALUES(19,1,'Default Admin','admin','CREATE','payment',8,'{"student_name": "Aga", "amount": 275000.0, "method": "cash", "old_balance": -276923.08, "new_balance": -1923.0800000000163}','127.0.0.1','2026-02-17 10:54:45');
INSERT INTO activity_logs VALUES(20,1,'Default Admin','admin','CREATE','payment',9,'{"student_name": "Bek", "amount": 300000.0, "method": "cash", "old_balance": -300000.0, "new_balance": 0.0}','127.0.0.1','2026-02-17 10:54:51');
INSERT INTO activity_logs VALUES(21,4,'Kamila','mentor','CREATE','payment',10,'{"student_name": "Aga", "amount": 10000.0, "method": "cash", "old_balance": -1923.0800000000163, "new_balance": 8076.919999999984}','127.0.0.1','2026-02-17 10:56:48');
INSERT INTO activity_logs VALUES(22,1,'Default Admin','admin','UPDATE','payment',1,'{"student_name": "Jahon", "old_amount": 200000.0, "new_amount": 300000.0, "old_method": "cash", "new_method": "cash", "balance_after": 200000.0}','127.0.0.1','2026-02-18 09:41:33');
INSERT INTO activity_logs VALUES(23,1,'Default Admin','admin','UPDATE','user',NULL,'{"user_id": 2, "changes": {"full_name": "Aynur", "phone": "+998907088642", "email": "aynur", "mentor_share": "60% → 60%"}, "user_name": "Aynur"}',NULL,'2026-02-18 10:34:13');
INSERT INTO activity_logs VALUES(24,1,'Default Admin','admin','UPDATE','user',NULL,'{"user_id": 2, "changes": {"full_name": "Aynur", "email": "aynur", "mentor_share": "60% → 50%"}, "user_name": "Aynur"}',NULL,'2026-02-18 10:34:55');
CREATE TABLE rooms (
	id INTEGER NOT NULL, 
	name VARCHAR, 
	branch_id INTEGER, 
	capacity INTEGER, 
	description VARCHAR, 
	created_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);
INSERT INTO rooms VALUES(1,'101',1,20,NULL,'2026-02-11 07:25:18.745823');
INSERT INTO rooms VALUES(2,'201',2,15,NULL,'2026-02-11 07:26:16.869467');
INSERT INTO rooms VALUES(3,'202',2,25,NULL,'2026-02-11 07:26:16.869475');
INSERT INTO rooms VALUES(4,'203',2,30,NULL,'2026-02-11 07:26:16.869476');
INSERT INTO rooms VALUES(5,'301',3,30,NULL,'2026-02-11 07:27:05.719276');
INSERT INTO rooms VALUES(6,'302',3,30,NULL,'2026-02-11 07:27:05.719283');
INSERT INTO rooms VALUES(7,'101',3,30,NULL,'2026-02-11 07:27:05.719284');
INSERT INTO rooms VALUES(8,'24',3,30,NULL,'2026-02-11 07:27:05.719285');
INSERT INTO rooms VALUES(9,'1',3,30,NULL,'2026-02-11 07:27:05.719286');
CREATE TABLE courses (
	id INTEGER NOT NULL, 
	name VARCHAR NOT NULL, 
	total_lessons INTEGER, 
	price FLOAT, 
	mentor_id INTEGER, 
	room_id INTEGER, 
	center VARCHAR, 
	branch VARCHAR, 
	lesson_days VARCHAR, 
	start_time TIME, 
	end_time TIME, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	FOREIGN KEY(mentor_id) REFERENCES users (id), 
	FOREIGN KEY(room_id) REFERENCES rooms (id)
);
INSERT INTO courses VALUES(1,'ILETS',13,0.0,2,3,'Imkon','Center','2-4-6','09:00:00.000000','10:30:00.000000',NULL);
INSERT INTO courses VALUES(2,'Math',13,0.0,2,3,'Imkon','Center','1-3-5','11:00:00.000000','13:00:00.000000',NULL);
INSERT INTO courses VALUES(3,'Basic English',13,0.0,2,3,'Imkon','Center','1-3-5','09:00:00.000000','10:30:00.000000',NULL);
INSERT INTO courses VALUES(4,'Matem-1',13,0.0,3,1,'Imkon Education','Muqimiy','1-3-5','09:00:00.000000','10:30:00.000000',NULL);
INSERT INTO courses VALUES(5,'Rus tili',13,0.0,4,3,'Imkon','Center','1-3-5','09:00:00.000000','10:30:00.000000',NULL);
INSERT INTO courses VALUES(6,'Rus tili',13,0.0,4,3,'Imkon','Center','1-3-5','13:00:00.000000','14:30:00.000000',NULL);
INSERT INTO courses VALUES(7,'Rus tili-2',13,0.0,4,1,'Imkon Education','Muqimiy','2-4-6','11:00:00.000000','13:30:00.000000',NULL);
INSERT INTO courses VALUES(8,'Python Asoslari',8,500000.0,7,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
CREATE TABLE payment_history (
	id INTEGER NOT NULL, 
	payment_id INTEGER NOT NULL, 
	old_amount FLOAT NOT NULL, 
	old_method VARCHAR(4) NOT NULL, 
	old_student_id INTEGER, 
	action VARCHAR NOT NULL, 
	changed_by INTEGER NOT NULL, 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
	PRIMARY KEY (id), 
	FOREIGN KEY(payment_id) REFERENCES payments (id), 
	FOREIGN KEY(old_student_id) REFERENCES students (id), 
	FOREIGN KEY(changed_by) REFERENCES users (id)
);
INSERT INTO payment_history VALUES(1,1,200000.0,'cash',1,'edit',1,'2026-02-18 09:41:33');
CREATE TABLE enrollments (
	id INTEGER NOT NULL, 
	student_id INTEGER NOT NULL, 
	course_id INTEGER NOT NULL, 
	starting_lesson INTEGER, 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES students (id), 
	FOREIGN KEY(course_id) REFERENCES courses (id)
);
INSERT INTO enrollments VALUES(1,1,1,1,'2026-02-11 07:28:54');
INSERT INTO enrollments VALUES(2,2,1,3,'2026-02-11 07:29:15');
INSERT INTO enrollments VALUES(3,3,1,4,'2026-02-11 07:29:34');
INSERT INTO enrollments VALUES(4,4,1,0,'2026-02-11 07:30:27');
INSERT INTO enrollments VALUES(5,5,1,3,'2026-02-11 07:31:10');
INSERT INTO enrollments VALUES(6,6,2,1,'2026-02-12 06:50:36');
INSERT INTO enrollments VALUES(7,7,6,2,'2026-02-17 10:54:06');
INSERT INTO enrollments VALUES(8,8,6,1,'2026-02-17 10:54:28');
INSERT INTO enrollments VALUES(9,9,8,1,'2026-02-23 09:45:45');
INSERT INTO enrollments VALUES(10,10,8,1,'2026-02-23 09:45:45');
INSERT INTO enrollments VALUES(11,11,8,1,'2026-02-23 09:45:45');
INSERT INTO enrollments VALUES(12,12,8,1,'2026-02-23 09:45:45');
INSERT INTO enrollments VALUES(13,13,8,1,'2026-02-23 09:45:45');
CREATE TABLE attendance (
	id INTEGER NOT NULL, 
	student_id INTEGER NOT NULL, 
	course_id INTEGER NOT NULL, 
	lesson_date DATE NOT NULL, 
	status VARCHAR(7) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES students (id), 
	FOREIGN KEY(course_id) REFERENCES courses (id)
);
INSERT INTO attendance VALUES(1,7,6,'2026-02-17','present');
INSERT INTO attendance VALUES(2,8,6,'2026-02-17','present');
INSERT INTO attendance VALUES(3,1,1,'2026-02-18','present');
INSERT INTO attendance VALUES(4,2,1,'2026-02-18','present');
INSERT INTO attendance VALUES(5,3,1,'2026-02-18','present');
INSERT INTO attendance VALUES(6,4,1,'2026-02-18','absent');
INSERT INTO attendance VALUES(7,5,1,'2026-02-18','present');
INSERT INTO attendance VALUES(8,7,6,'2026-02-18','absent');
INSERT INTO attendance VALUES(9,8,6,'2026-02-18','present');
INSERT INTO attendance VALUES(10,7,6,'2026-02-16','present');
INSERT INTO attendance VALUES(11,8,6,'2026-02-16','present');
INSERT INTO attendance VALUES(12,7,6,'2026-02-19','present');
INSERT INTO attendance VALUES(13,8,6,'2026-02-19','absent');
INSERT INTO attendance VALUES(14,1,1,'2026-02-23','absent');
INSERT INTO attendance VALUES(15,2,1,'2026-02-23','present');
INSERT INTO attendance VALUES(16,3,1,'2026-02-23','present');
INSERT INTO attendance VALUES(17,4,1,'2026-02-23','absent');
INSERT INTO attendance VALUES(18,5,1,'2026-02-23','present');
CREATE TABLE schedules (
	id INTEGER NOT NULL, 
	course_id INTEGER NOT NULL, 
	room_id INTEGER NOT NULL, 
	branch_id INTEGER NOT NULL, 
	day_of_week VARCHAR(9) NOT NULL, 
	start_time TIME NOT NULL, 
	end_time TIME NOT NULL, 
	lesson_number INTEGER, 
	is_active INTEGER, 
	created_at DATETIME, 
	updated_at DATETIME, 
	deleted_at DATETIME, 
	PRIMARY KEY (id), 
	CONSTRAINT unique_room_time_day UNIQUE (room_id, day_of_week, start_time), 
	FOREIGN KEY(course_id) REFERENCES courses (id), 
	FOREIGN KEY(room_id) REFERENCES rooms (id), 
	FOREIGN KEY(branch_id) REFERENCES branches (id)
);
INSERT INTO schedules VALUES(1,1,3,2,'TUESDAY','09:00:00.000000','10:30:00.000000',1,1,'2026-02-11 07:28:28.377014','2026-02-11 07:28:28.377024',NULL);
INSERT INTO schedules VALUES(2,1,3,2,'THURSDAY','09:00:00.000000','10:30:00.000000',2,1,'2026-02-11 07:28:28.377025','2026-02-11 07:28:28.377026',NULL);
INSERT INTO schedules VALUES(3,1,3,2,'SATURDAY','09:00:00.000000','10:30:00.000000',3,1,'2026-02-11 07:28:28.377026','2026-02-11 07:28:28.377027',NULL);
INSERT INTO schedules VALUES(4,2,3,2,'MONDAY','11:00:00.000000','13:00:00.000000',1,1,'2026-02-11 07:32:13.702483','2026-02-11 07:32:13.702490',NULL);
INSERT INTO schedules VALUES(5,2,3,2,'WEDNESDAY','11:00:00.000000','13:00:00.000000',2,1,'2026-02-11 07:32:13.702491','2026-02-11 07:32:13.702492',NULL);
INSERT INTO schedules VALUES(6,2,3,2,'FRIDAY','11:00:00.000000','13:00:00.000000',3,1,'2026-02-11 07:32:13.702492','2026-02-11 07:32:13.702493',NULL);
INSERT INTO schedules VALUES(7,3,3,2,'MONDAY','09:00:00.000000','10:30:00.000000',1,1,'2026-02-11 07:33:02.419332','2026-02-11 07:33:02.419339',NULL);
INSERT INTO schedules VALUES(8,3,3,2,'WEDNESDAY','09:00:00.000000','10:30:00.000000',2,1,'2026-02-11 07:33:02.419340','2026-02-11 07:33:02.419340',NULL);
INSERT INTO schedules VALUES(9,3,3,2,'FRIDAY','09:00:00.000000','10:30:00.000000',3,1,'2026-02-11 07:33:02.419341','2026-02-11 07:33:02.419341',NULL);
INSERT INTO schedules VALUES(10,4,1,1,'MONDAY','09:00:00.000000','10:30:00.000000',1,1,'2026-02-11 07:34:53.818326','2026-02-11 07:34:53.818331',NULL);
INSERT INTO schedules VALUES(11,4,1,1,'WEDNESDAY','09:00:00.000000','10:30:00.000000',2,1,'2026-02-11 07:34:53.818332','2026-02-11 07:34:53.818333',NULL);
INSERT INTO schedules VALUES(12,4,1,1,'FRIDAY','09:00:00.000000','10:30:00.000000',3,1,'2026-02-11 07:34:53.818333','2026-02-11 07:34:53.818334',NULL);
INSERT INTO schedules VALUES(13,6,3,2,'MONDAY','13:00:00.000000','14:30:00.000000',1,1,'2026-02-11 07:37:15.786971','2026-02-11 07:37:15.786977',NULL);
INSERT INTO schedules VALUES(14,6,3,2,'WEDNESDAY','13:00:00.000000','14:30:00.000000',2,1,'2026-02-11 07:37:15.786978','2026-02-11 07:37:15.786978',NULL);
INSERT INTO schedules VALUES(15,6,3,2,'FRIDAY','13:00:00.000000','14:30:00.000000',3,1,'2026-02-11 07:37:15.786979','2026-02-11 07:37:15.786979',NULL);
INSERT INTO schedules VALUES(16,7,1,1,'TUESDAY','11:00:00.000000','13:30:00.000000',1,1,'2026-02-11 07:37:44.884961','2026-02-11 07:37:44.884967',NULL);
INSERT INTO schedules VALUES(17,7,1,1,'THURSDAY','11:00:00.000000','13:30:00.000000',2,1,'2026-02-11 07:37:44.884968','2026-02-11 07:37:44.884968',NULL);
INSERT INTO schedules VALUES(18,7,1,1,'SATURDAY','11:00:00.000000','13:30:00.000000',3,1,'2026-02-11 07:37:44.884969','2026-02-11 07:37:44.884970',NULL);
CREATE INDEX ix_users_id ON users (id);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE INDEX ix_students_id ON students (id);
CREATE INDEX ix_branches_id ON branches (id);
CREATE INDEX ix_payments_id ON payments (id);
CREATE INDEX ix_activity_logs_id ON activity_logs (id);
CREATE INDEX ix_rooms_id ON rooms (id);
CREATE INDEX ix_rooms_name ON rooms (name);
CREATE INDEX ix_courses_id ON courses (id);
CREATE INDEX ix_payment_history_id ON payment_history (id);
CREATE INDEX ix_enrollments_id ON enrollments (id);
CREATE INDEX ix_attendance_id ON attendance (id);
CREATE INDEX ix_schedules_id ON schedules (id);
COMMIT;
