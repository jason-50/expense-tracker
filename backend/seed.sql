INSERT INTO expenses (name, amount, date, category_id)
VALUES ('Lunch', 25.50, '2026-12-09', (SELECT category_id FROM categories WHERE name = 'Food'));
INSERT INTO expenses (name, amount, date, category_id)
VALUES ('Taxi', 30.00, '2026-12-10', (SELECT category_id FROM categories WHERE name = 'Transport'));