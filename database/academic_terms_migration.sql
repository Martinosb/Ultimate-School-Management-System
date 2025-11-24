-- Create academic_terms table
CREATE TABLE IF NOT EXISTS academic_terms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  academic_year INTEGER NOT NULL,
  term_number INTEGER NOT NULL CHECK (term_number IN (1, 2, 3)),
  term_name VARCHAR(20) NOT NULL CHECK (term_name IN ('1st term', '2nd term', '3rd term')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique year-term combinations
  UNIQUE(academic_year, term_number),
  
  -- Ensure end_date is after start_date
  CHECK (end_date > start_date)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_academic_terms_year_term ON academic_terms(academic_year, term_number);
CREATE INDEX IF NOT EXISTS idx_academic_terms_dates ON academic_terms(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_academic_terms_active ON academic_terms(is_active);

-- Function to determine current term based on date
CREATE OR REPLACE FUNCTION get_current_term(check_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE(
  id UUID,
  academic_year INTEGER,
  term_number INTEGER,
  term_name VARCHAR(20)
) AS $$
BEGIN
  RETURN QUERY
  SELECT at.id, at.academic_year, at.term_number, at.term_name
  FROM academic_terms at
  WHERE check_date BETWEEN at.start_date AND at.end_date
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Add academic_year and term columns to student_report table
ALTER TABLE student_report 
ADD COLUMN IF NOT EXISTS academic_year INTEGER,
ADD COLUMN IF NOT EXISTS term_number INTEGER,
ADD COLUMN IF NOT EXISTS term_name VARCHAR(20);

-- Add index for better performance on student_report queries
CREATE INDEX IF NOT EXISTS idx_student_report_year_term ON student_report(academic_year, term_number, class_level_id);

-- Update existing student_report records with current year (2025) and term 1 as default
UPDATE student_report 
SET academic_year = 2025, 
    term_number = 1, 
    term_name = '1st term'
WHERE academic_year IS NULL;

-- Add comment for documentation
COMMENT ON TABLE academic_terms IS 'Stores academic year and term information with date ranges for automatic term detection';
COMMENT ON FUNCTION get_current_term IS 'Returns the current academic term based on the provided date (defaults to today)';
