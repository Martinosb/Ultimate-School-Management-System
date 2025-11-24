import { supabase } from '@/lib/supabase'

export interface StudentData {
  id: string
  student_name: string
  class_level_id: string
  subjects_data: SubjectData[]
  calculated_grades: Record<string, unknown>
  class_score: number
}

export interface SubjectData {
  name: string
  class_score: number
  exam_score: number
  total: number
  grade: string | number // Support both string (A-F) and number (1-9) grades
  position: number
}

export interface RankingResult {
  student_id: string
  student_name: string
  subjects_with_positions: SubjectData[]
  overall_position: number
  overall_total: number
  class_average: number
}

/**
 * Calculate positions for all students in a class
 * @param classId - The class level ID
 * @param academicYear - Optional academic year to filter by
 * @param termNumber - Optional term number to filter by
 * @returns Array of students with calculated positions
 */
export async function calculateClassPositions(classId: string, academicYear?: string, termNumber?: number): Promise<RankingResult[]> {
  try {
    // Fetch class information to determine if it's a KG class
    const { data: classLevel, error: classError } = await supabase
      .from('class_levels')
      .select('class_name')
      .eq('id', classId)
      .single()

    if (classError) throw classError

    // Check if this is a KG class
    const className = classLevel.class_name.toUpperCase()
    const isKGClass = className.includes('KG 1') || className.includes('KG1') || className.includes('KG 2') || className.includes('KG2')

    // Build query with optional term filtering
    let query = supabase
      .from('student_report')
      .select('id, student_name, class_level_id, subjects_data, calculated_grades, class_score')
      .eq('class_level_id', classId)
    
    if (academicYear) {
      query = query.eq('academic_year', academicYear)
    }
    
    if (termNumber !== undefined) {
      query = query.eq('term_number', termNumber)
    }
    
    const { data: students, error } = await query.order('student_name')

    if (error) throw error
    if (!students || students.length === 0) return []

    // Get all unique subjects from all students
    const allSubjects = new Set<string>()
    students.forEach(student => {
      if (student.subjects_data) {
        student.subjects_data.forEach((subject: SubjectData) => {
          if (subject.name && subject.total > 0) {
            allSubjects.add(subject.name)
          }
        })
      }
    })

    const subjectNames = Array.from(allSubjects)

    // Calculate positions for each subject
    const studentsWithPositions: RankingResult[] = students.map(student => {
      const subjectsWithPositions: SubjectData[] = []
      let totalScore = 0
      let subjectCount = 0

      // Process each subject for this student
      subjectNames.forEach(subjectName => {
        const studentSubject = student.subjects_data?.find((s: SubjectData) => s.name === subjectName)
        
        if (studentSubject && studentSubject.total > 0) {
          // Get all students' scores for this subject to calculate position
          const subjectScores = students
            .map(s => {
              const subject = s.subjects_data?.find((sub: SubjectData) => sub.name === subjectName)
              return {
                student_id: s.id,
                student_name: s.student_name,
                score: subject?.total || 0
              }
            })
            .filter(s => s.score > 0)
            .sort((a, b) => b.score - a.score) // Sort descending

          // Find position (rank) for current student
          const position = subjectScores.findIndex(s => s.student_id === student.id) + 1

          subjectsWithPositions.push({
            ...studentSubject,
            position: position > 0 ? position : 0
          })

          totalScore += studentSubject.total
          subjectCount++
        }
      })

      return {
        student_id: student.id,
        student_name: student.student_name,
        subjects_with_positions: subjectsWithPositions,
        overall_position: 0, // Will be calculated below
        overall_total: totalScore,
        class_average: subjectCount > 0 ? Math.round((totalScore / subjectCount) * 100) / 100 : 0
      }
    })

    // Calculate overall positions based on total scores
    const sortedForOverallPosition = [...studentsWithPositions]
      .sort((a, b) => b.overall_total - a.overall_total)

    sortedForOverallPosition.forEach((student, index) => {
      student.overall_position = index + 1
    })

    return studentsWithPositions

  } catch (error) {
    console.error('Error calculating class positions:', error)
    throw error
  }
}

/**
 * Update student records with calculated positions
 * @param classId - The class level ID
 * @param academicYear - Optional academic year to filter by
 * @param termNumber - Optional term number to filter by
 * @returns Success status
 */
export async function updateStudentPositions(classId: string, academicYear?: string, termNumber?: number): Promise<boolean> {
  try {
    const rankings = await calculateClassPositions(classId, academicYear, termNumber)
    
    // Update each student's record with new positions
    const updates = rankings.map(ranking => {
      let updateQuery = supabase
        .from('student_report')
        .update({
          subjects_data: ranking.subjects_with_positions,
          position_in_class: ranking.overall_position,
          calculated_grades: {
            ...ranking,
            position: ranking.overall_position,
            total_students: rankings.length,
            generated_at: new Date().toISOString()
          }
        })
        .eq('id', ranking.student_id)
      
      // Add term filters if provided
      if (academicYear) {
        updateQuery = updateQuery.eq('academic_year', academicYear)
      }
      if (termNumber !== undefined) {
        updateQuery = updateQuery.eq('term_number', termNumber)
      }
      
      return updateQuery
    })

    await Promise.all(updates)
    return true

  } catch (error) {
    console.error('Error updating student positions:', error)
    return false
  }
}

/**
 * Get class statistics
 * @param classId - The class level ID
 * @returns Class statistics including averages and top performers
 */
export async function getClassStatistics(classId: string) {
  try {
    const rankings = await calculateClassPositions(classId)
    
    if (rankings.length === 0) {
      return {
        total_students: 0,
        class_average: 0,
        highest_score: 0,
        lowest_score: 0,
        top_student: null,
        subject_averages: {}
      }
    }

    const totalScores = rankings.map(r => r.overall_total)
    const classAverage = totalScores.reduce((sum, score) => sum + score, 0) / totalScores.length

    // Calculate subject averages
    const subjectAverages: Record<string, number> = {}
    const allSubjects = new Set<string>()
    rankings.forEach(student => {
      student.subjects_with_positions.forEach(subject => {
        allSubjects.add(subject.name)
      })
    })

    Array.from(allSubjects).forEach(subjectName => {
      const subjectScores = rankings
        .flatMap(student => student.subjects_with_positions)
        .filter(subject => subject.name === subjectName && subject.total > 0)
        .map(subject => subject.total)

      if (subjectScores.length > 0) {
        subjectAverages[subjectName] = Math.round(
          (subjectScores.reduce((sum, score) => sum + score, 0) / subjectScores.length) * 100
        ) / 100
      }
    })

    return {
      total_students: rankings.length,
      class_average: Math.round(classAverage * 100) / 100,
      highest_score: Math.max(...totalScores),
      lowest_score: Math.min(...totalScores),
      top_student: rankings.find(r => r.overall_position === 1),
      subject_averages: subjectAverages
    }

  } catch (error) {
    console.error('Error getting class statistics:', error)
    throw error
  }
}
