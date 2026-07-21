# Supabase Schema Migrations

This folder contains SQL migration files for your Supabase database.

## Structure
- `migrations/`: Contains versioned SQL scripts.

## How to use
You can run these scripts in two ways:

### 1. Manual (SQL Editor)
Copy the content of the `.sql` files and paste them into the [Supabase SQL Editor](https://app.supabase.com/project/_/sql).

### 2. Automated (Supabase CLI)
If you have the Supabase CLI installed, you can manage migrations more safely.

**To initialize:**
```bash
npx supabase init
```

**To link your project:**
```bash
npx supabase link --project-ref your-project-id
```

**To push changes:**
```bash
npx supabase db push
```

## Why this is safer?
- **Idempotency:** Files use `IF NOT EXISTS` and `CREATE OR REPLACE` so they can be run multiple times without breaking anything.
- **Version Control:** Your database schema is now tracked in Git along with your code.
- **Portability:** Easy to replicate your database setup for other developers or different environments (e.g., Staging vs Production).
