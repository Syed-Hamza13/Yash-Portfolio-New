-- =============================================
-- Migration: Add Portfolio Artwork fields to projects table
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql
-- =============================================

-- 1. Add portfolio item columns to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS tag TEXT DEFAULT 'MARK';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS subtag TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS aspect_ratio TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS likes TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS comments TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS handle TEXT;

-- 2. Ensure portfolio storage bucket exists and is public
INSERT INTO storage.buckets (id, name, public) 
VALUES ('portfolio', 'portfolio', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Storage Policies (Allow public read, authenticated upload/delete)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Public can read portfolio files' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Public can read portfolio files" ON storage.objects FOR SELECT USING (bucket_id = 'portfolio');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Admin can upload portfolio files' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Admin can upload portfolio files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'portfolio' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Admin can update portfolio files' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Admin can update portfolio files" ON storage.objects FOR UPDATE USING (bucket_id = 'portfolio' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Admin can delete portfolio files' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Admin can delete portfolio files" ON storage.objects FOR DELETE USING (bucket_id = 'portfolio' AND auth.role() = 'authenticated');
  END IF;
END $$;
