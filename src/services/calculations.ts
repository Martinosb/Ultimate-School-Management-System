import { Subject, Grade } from '@/types'
import { 
  GRADE_BOUNDARIES, 
  SCORE_LIMITS, 
  DEFAULT_CALCULATION_PARAMS,
  SUBJECTS 
} from '@/constants'

class CalculationService {
  // Calculate grade based on total score
  calculateGrade(total: number): Grade {
    if (total >= GRADE_BOUNDARIES.A.min) return Grade.A
    if (total >= GRADE_BOUNDARIES.B.min) return Grade.B
    if (total >= GRADE_BOUNDARIES.C.min) return Grade.C
    if (total >= GRADE_BOUNDARIES.D.min) return Grade.D
    if (total >= GRADE_BOUNDARIES.E.min) return Grade.E
    return Grade.F
  }

  // Calculate subject scores with parameters
  calculateSubjectScores(
    subjects: Subject[],
    calculationParams = DEFAULT_CALCULATION_PARAMS
  ): Subject[] {
    return subjects.map(subject => {
      // Convert raw scores to percentages based on parameters
      const classScorePercentage = (subject.raw_class_score / SCORE_LIMITS.CLASS_SCORE.max) * calculationParams.class_score_percentage
      const examScorePercentage = (subject.raw_exam_score / SCORE_LIMITS.EXAM_SCORE.max) * calculationParams.exam_score_percentage
      const total = classScorePercentage + examScorePercentage
      
      return {
        ...subject,
        class_score_percentage: Math.round(classScorePercentage * 100) / 100,
        exam_score_percentage: Math.round(examScorePercentage * 100) / 100,
        total: Math.round(total * 100) / 100,
        grade: this.calculateGrade(total)
      }
    })
  }

  // Calculate class positions for subjects
  calculateSubjectPositions(allStudentsSubjects: Subject[][]): Subject[][] {
    return allStudentsSubjects.map(studentSubjects => {
      return studentSubjects.map(subject => {
        // Get all scores for this subject across all students
        const subjectScores = allStudentsSubjects
          .map(student => student.find(s => s.name === subject.name))
          .filter(s => s !== undefined)
          .map(s => s!.total)
          .sort((a, b) => b - a) // Descending order

        // Find position (1-based)
        const position = subjectScores.indexOf(subject.total) + 1

        return {
          ...subject,
          position
        }
      })
    })
  }

  // Calculate overall class position
  calculateOverallPosition(studentTotal: number, allStudentTotals: number[]): number {
    const sortedTotals = [...allStudentTotals].sort((a, b) => b - a)
    return sortedTotals.indexOf(studentTotal) + 1
  }

  // Calculate average score
  calculateAverage(scores: number[]): number {
    if (scores.length === 0) return 0
    const sum = scores.reduce((acc, score) => acc + score, 0)
    return Math.round((sum / scores.length) * 100) / 100
  }

  // Calculate student's overall average
  calculateStudentAverage(subjects: Subject[]): number {
    const totals = subjects.map(s => s.total)
    return this.calculateAverage(totals)
  }

  // Calculate attendance percentage
  calculateAttendancePercentage(present: number, totalDays: number): number {
    if (totalDays === 0) return 0
    return Math.round((present / totalDays) * 100 * 100) / 100
  }

  // Validate scores
  validateScore(score: number, type: 'class' | 'exam'): boolean {
    const limits = type === 'class' ? SCORE_LIMITS.CLASS_SCORE : SCORE_LIMITS.EXAM_SCORE
    return score >= limits.min && score <= limits.max
  }

  // Initialize empty subjects array
  initializeSubjects(): Subject[] {
    return SUBJECTS.map((subject: string) => ({
      name: subject,
      raw_class_score: 0,
      raw_exam_score: 0,
      class_score_percentage: 0,
      exam_score_percentage: 0,
      total: 0,
      grade: Grade.F,
      position: 0
    }))
  }

  // Get grade color for UI
  getGradeColor(grade: Grade): string {
    switch (grade) {
      case Grade.A:
        return 'text-green-600 bg-green-100'
      case Grade.B:
        return 'text-blue-600 bg-blue-100'
      case Grade.C:
        return 'text-yellow-600 bg-yellow-100'
      case Grade.D:
        return 'text-orange-600 bg-orange-100'
      case Grade.E:
        return 'text-red-600 bg-red-100'
      case Grade.F:
        return 'text-red-800 bg-red-200'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  // Get performance status
  getPerformanceStatus(average: number): {
    status: string
    color: string
    message: string
  } {
    if (average >= 80) {
      return {
        status: 'Excellent',
        color: 'text-green-600',
        message: 'Outstanding performance! Keep up the excellent work.'
      }
    } else if (average >= 70) {
      return {
        status: 'Very Good',
        color: 'text-blue-600',
        message: 'Very good performance. Continue working hard.'
      }
    } else if (average >= 60) {
      return {
        status: 'Good',
        color: 'text-yellow-600',
        message: 'Good performance. There is room for improvement.'
      }
    } else if (average >= 50) {
      return {
        status: 'Satisfactory',
        color: 'text-orange-600',
        message: 'Satisfactory performance. More effort needed.'
      }
    } else if (average >= 40) {
      return {
        status: 'Needs Improvement',
        color: 'text-red-600',
        message: 'Performance needs significant improvement.'
      }
    } else {
      return {
        status: 'Poor',
        color: 'text-red-800',
        message: 'Poor performance. Immediate attention required.'
      }
    }
  }

  // Bulk calculation for entire class
  calculateClassResults(studentsData: {
    subjects: Subject[]
    attendance: { present: number; total: number }
  }[]): {
    processedStudents: {
      subjects: Subject[]
      average: number
      position: number
      attendancePercentage: number
    }[]
    classAverage: number
    classStats: {
      totalStudents: number
      passRate: number
      topPerformer: number
      averageAttendance: number
    }
  } {
    // Calculate individual scores
    const processedStudents = studentsData.map(student => ({
      subjects: this.calculateSubjectScores(student.subjects),
      average: this.calculateStudentAverage(student.subjects),
      position: 0, // Will be calculated after all averages are known
      attendancePercentage: this.calculateAttendancePercentage(
        student.attendance.present,
        student.attendance.total
      )
    }))

    // Calculate positions
    const averages = processedStudents.map(s => s.average)
    processedStudents.forEach((student) => {
      student.position = this.calculateOverallPosition(student.average, averages)
    })

    // Calculate class statistics
    const classAverage = this.calculateAverage(averages)
    const passCount = processedStudents.filter(s => s.average >= 50).length
    const passRate = Math.round((passCount / processedStudents.length) * 100)
    const topPerformer = Math.max(...averages)
    const attendancePercentages = processedStudents.map(s => s.attendancePercentage)
    const averageAttendance = this.calculateAverage(attendancePercentages)

    return {
      processedStudents,
      classAverage,
      classStats: {
        totalStudents: processedStudents.length,
        passRate,
        topPerformer,
        averageAttendance
      }
    }
  }
}

// Export singleton instance
export const calculationService = new CalculationService()

// Utility functions for direct use
export const calculateGrade = (total: number): Grade => 
  calculationService.calculateGrade(total)

export const calculateSubjectScores = (subjects: Subject[], params = DEFAULT_CALCULATION_PARAMS): Subject[] =>
  calculationService.calculateSubjectScores(subjects, params)

export const calculateAverage = (scores: number[]): number =>
  calculationService.calculateAverage(scores)

export const validateScore = (score: number, type: 'class' | 'exam'): boolean =>
  calculationService.validateScore(score, type)

export const initializeSubjects = (): Subject[] =>
  calculationService.initializeSubjects()

export const getGradeColor = (grade: Grade): string =>
  calculationService.getGradeColor(grade)

export const getPerformanceStatus = (average: number) =>
  calculationService.getPerformanceStatus(average)
