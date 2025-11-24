-- SQL script to create KG1 and KG2 test classes
-- Run this in your Supabase SQL editor

INSERT INTO class_levels (class_name, class_password, fees, calculation_parameters) VALUES
('KG 1', 'kg1pass', 500.00, '{"class_score_percentage": 0, "exam_score_percentage": 100, "total_percentage": 100}'),
('KG 2', 'kg2pass', 500.00, '{"class_score_percentage": 0, "exam_score_percentage": 100, "total_percentage": 100}')
ON CONFLICT (class_name) DO NOTHING;
