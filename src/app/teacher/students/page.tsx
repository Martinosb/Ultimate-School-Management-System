"use client"

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { Edit, Trash2, Plus, Users, ArrowLeft, TrendingUp } from "lucide-react";
import ThemeToggle from '@/components/ThemeToggle';

interface StudentReport {
  id: string;
  student_name: string;
  class_score: number;
  total_attendance: number;
  present: number;
  absent: number;
  interest: string | null;
  promoted_to_class_id: string | null;
  subjects_data: any;
  calculated_grades: any;
  position_in_class: number | null;
  report_pdf_url: string | null;
  created_at: string;
  academic_year?: string; // Format: "2025/2026"
  term_number?: number;
  term_name?: string;
}

interface AcademicTerm {
  id: string;
  academic_year: string;
  term_number: number;
  term_name: string;
  is_active: boolean;
}

export default function EditStudentsPage() {
  const [students, setStudents] = useState<StudentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTerm, setActiveTerm] = useState<AcademicTerm | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchActiveTerm();
  }, []);

  // Fetch students when active term is available
  useEffect(() => {
    if (activeTerm) {
      fetchStudents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTerm]);

  const fetchActiveTerm = async () => {
    try {
      // First try to get the active term
      const { data: activeData, error: activeError } = await supabase
        .from("academic_terms")
        .select("*")
        .eq("is_active", true)
        .single();

      if (activeError) {
        // If no active term, try to get the most recent term
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("academic_terms")
          .select("*")
          .order("academic_year", { ascending: false })
          .order("term_number", { ascending: false })
          .limit(1)
          .single();

        if (!fallbackError && fallbackData) {
          setActiveTerm(fallbackData);
        } else {
          console.error("No academic terms found");
          setLoading(false);
        }
      } else if (activeData) {
        setActiveTerm(activeData);
      }
    } catch (error) {
      console.error("Error fetching active term:", error);
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    if (!activeTerm) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const teacherClassId = sessionStorage.getItem("teacherClassId");
    if (!teacherClassId) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("student_report")
        .select("*")
        .eq("class_level_id", teacherClassId)
        .eq("academic_year", activeTerm.academic_year)
        .eq("term_number", activeTerm.term_number)
        .order("student_name");

      if (!error) {
        setStudents(data || []);
      } else {
        console.error("Error fetching students:", error);
      }
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this student?")) return;
    const { error } = await supabase.from("student_report").delete().eq("id", id);
    if (!error) setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-4 sm:py-6 gap-3 sm:gap-0">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
              <Link href="/teacher/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-gray-500 to-gray-700 rounded-xl flex items-center justify-center flex-shrink-0 hover:from-gray-600 hover:to-gray-800 transition-all duration-200"
                >
                  <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </motion.button>
              </Link>
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 dark:text-gray-100 truncate">Student Management</h1>
                {activeTerm && (
                  <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base truncate">
                    {activeTerm.academic_year} - {activeTerm.term_name}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <ThemeToggle />
              <Link href="/teacher/students/add">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200 shadow-lg min-h-[44px] w-full sm:w-auto justify-center"
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="text-sm sm:text-base">Add Student</span>
                </motion.button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl mb-8"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Total Students</p>
                <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{students.length}</h2>
              </div>
            </div>
            {activeTerm && (
              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-300">Active Term</p>
                <p className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                  {activeTerm.academic_year}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{activeTerm.term_name}</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Students List */}
        {!activeTerm ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="text-center text-gray-500">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-2"></div>
              Loading academic term...
            </div>
          </motion.div>
        ) : students.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-12 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">No Students Found</h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                No students found for {activeTerm.academic_year} - {activeTerm.term_name}.
              </p>
              <Link href="/teacher/students/add">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl font-medium hover:from-green-600 hover:to-teal-700 transition-all duration-200"
                >
                  <Plus className="w-5 h-5" />
                  <span>Add Your First Student</span>
                </motion.button>
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-6 border border-white/30 dark:border-gray-700/30 shadow-2xl"
          >
            <div className="grid gap-4">
              {students.map((student, index) => (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="bg-white/40 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-white/30 dark:border-gray-700/30 hover:bg-white/60 transition-all duration-200 hover:shadow-lg"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center space-x-4 flex-1 min-w-0">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-lg sm:text-xl">
                          {student.student_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 truncate mb-1">
                          {student.student_name}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm sm:text-base">
                          <TrendingUp className="w-4 h-4 text-green-600 flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-300">
                            Class Score: <span className="font-semibold text-gray-800 dark:text-gray-100">{student.class_score}%</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                      <Link href={`/teacher/students/${student.id}/edit`}>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="p-2 sm:p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-md min-w-[44px] min-h-[44px] flex items-center justify-center"
                          title="Edit Student"
                        >
                          <Edit className="w-4 h-4 sm:w-5 sm:h-5" />
                        </motion.button>
                      </Link>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-2 sm:p-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-md min-w-[44px] min-h-[44px] flex items-center justify-center"
                        title="Delete Student"
                        onClick={() => handleDelete(student.id)}
                      >
                        <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
