CREATE TABLE orders (
 id TEXT PRIMARY KEY NOT NULL, owner TEXT NOT NULL, email TEXT NOT NULL,
 created INTEGER NOT NULL, items TEXT NOT NULL, amount INTEGER NOT NULL,
 shipping TEXT NOT NULL, mode TEXT NOT NULL, state TEXT NOT NULL,
 link TEXT UNIQUE, url TEXT
);
--> statement-breakpoint
CREATE INDEX orders_by_owner ON orders(owner,created);
