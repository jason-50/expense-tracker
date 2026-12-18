CREATE TABLE categories (
category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL UNIQUE
);

CREATE TABLE expenses(
expense_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
name TEXT NOT NULL,
amount NUMERIC(7,2) NOT NULL,
date DATE NOT NULL,
category_id UUID NOT NULL,
FOREIGN KEY (category_id)
REFERENCES categories (category_id)
);
