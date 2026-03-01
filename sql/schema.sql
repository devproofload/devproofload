-- ============================================================
-- Budgeting App - Supabase Database Schema
-- Run this in the Supabase SQL Editor to set up your database
-- ============================================================

-- 1. Profiles table (extends Supabase Auth users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'standard' CHECK (role IN ('admin', 'standard')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'role', 'standard')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2. Bills table
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    payee TEXT NOT NULL,
    description TEXT DEFAULT '',
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    recurring BOOLEAN NOT NULL DEFAULT FALSE,
    frequency TEXT CHECK (frequency IN ('daily', 'weekly', 'fortnightly', 'monthly', '3-monthly', '6-monthly', '12-monthly')),
    category TEXT NOT NULL DEFAULT 'unpaid' CHECK (category IN ('unpaid', 'paid', 'overdue')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
    bill_type TEXT NOT NULL DEFAULT 'fixed' CHECK (bill_type IN ('fixed', 'estimated')),
    comments TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    attachment_path TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Income table
CREATE TABLE income (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    payer TEXT NOT NULL,
    description TEXT DEFAULT '',
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    recurring BOOLEAN NOT NULL DEFAULT FALSE,
    frequency TEXT CHECK (frequency IN ('daily', 'weekly', 'fortnightly', 'monthly', '3-monthly', '6-monthly', '12-monthly')),
    category TEXT NOT NULL DEFAULT 'unpaid' CHECK (category IN ('unpaid', 'paid')),
    comments TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    attachment_path TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Optionals table
CREATE TABLE optionals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    company TEXT NOT NULL,
    description TEXT DEFAULT '',
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    comments TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    attachment_path TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bills_updated_at BEFORE UPDATE ON bills FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER income_updated_at BEFORE UPDATE ON income FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER optionals_updated_at BEFORE UPDATE ON optionals FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 6. Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE income ENABLE ROW LEVEL SECURITY;
ALTER TABLE optionals ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read own, admins can read all
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can update all profiles" ON profiles FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can delete profiles" ON profiles FOR DELETE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Bills: users can manage own bills
CREATE POLICY "Users can view own bills" ON bills FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own bills" ON bills FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own bills" ON bills FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own bills" ON bills FOR DELETE USING (auth.uid() = user_id);

-- Income: users can manage own income
CREATE POLICY "Users can view own income" ON income FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own income" ON income FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own income" ON income FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own income" ON income FOR DELETE USING (auth.uid() = user_id);

-- Optionals: users can manage own optionals
CREATE POLICY "Users can view own optionals" ON optionals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own optionals" ON optionals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own optionals" ON optionals FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own optionals" ON optionals FOR DELETE USING (auth.uid() = user_id);

-- 7. Storage bucket for attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('attachments', 'attachments', false);

CREATE POLICY "Users can upload own attachments" ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'attachments' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can view own attachments" ON storage.objects FOR SELECT
    USING (bucket_id = 'attachments' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can delete own attachments" ON storage.objects FOR DELETE
    USING (bucket_id = 'attachments' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 8. Create indexes for performance
CREATE INDEX idx_bills_user_id ON bills(user_id);
CREATE INDEX idx_bills_category ON bills(category);
CREATE INDEX idx_bills_due_date ON bills(due_date);
CREATE INDEX idx_income_user_id ON income(user_id);
CREATE INDEX idx_income_due_date ON income(due_date);
CREATE INDEX idx_optionals_user_id ON optionals(user_id);
CREATE INDEX idx_optionals_amount ON optionals(amount);
