import React from 'react'
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer'

// Define interfaces for type safety
interface SubjectData {
  name: string
  class_score: number
  exam_score: number
  total: number
  grade: string
  position: number
}

interface StudentReportData {
  student_name: string
  student_id_number: string
  class_name: string
  academic_year: string
  position_in_class: number
  registered_class: string
  vac_date: string
  term: string
  promoted_to: string
  no_on_roll: number
  next_term_begins: string
  subjects_data: any[]
  total_attendance: number
  present: number
  absent: number
  interest: string
  passport_photo_url?: string
  school_logo_url?: string
  class_statistics: {
    total_students: number
    class_average: number
    highest_score: number
    lowest_score: number
  }
  // School information
  school_name?: string
  school_address?: string
  school_tel?: string
  // Fees information
  fees_for_next_term?: number
  arrears?: number
  cadet_dues?: number
  total_fees?: number
  // Comments and signature
  headteacher_comments?: string
  headteacher_signature_url?: string
  // Calculation parameters
  calculation_parameters?: {
    class_score_percentage: number
    exam_score_percentage: number
    total_percentage: number
  }
}

// Define styles for PDF
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 15,
    fontFamily: 'Helvetica',
    fontSize: 9,
  },
  report: {
    border: '3px solid #800080',
    padding: 12,
    minHeight: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '2px solid #cccccc',
    paddingBottom: 8,
    marginBottom: 8,
  },
  logo: {
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  logoWithBg: {
    backgroundColor: 'transparent',
  },
  schoolDetails: {
    textAlign: 'center',
    flex: 1,
    marginHorizontal: 15,
  },
  schoolName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#800080',
    textDecoration: 'underline',
    marginBottom: 3,
  },
  schoolInfo: {
    fontSize: 9,
    marginBottom: 1,
  },
  photo: {
    width: 70,
    height: 85,
    backgroundColor: 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImage: {
    width: 68,
    height: 83,
    objectFit: 'cover',
  },
  photoPlaceholder: {
    width: 68,
    height: 83,
    backgroundColor: '#f0f0f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    fontSize: 8,
    color: '#666',
    textAlign: 'center',
  },
  reportTitle: {
    backgroundColor: '#800080',
    color: '#ffffff',
    textAlign: 'center',
    padding: 6,
    fontSize: 11,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  infoRow: {
    flexDirection: 'column',
    marginVertical: 3,
    fontSize: 9,
    borderBottom: '2px solid #000000',
    paddingBottom: 3,
  },
  infoRowContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabel: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  infoValue: {
    paddingLeft: 2,
  },
  infoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  table: {
    marginVertical: 8,
    fontSize: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#d3c3a3',
    borderBottom: '1px solid #000',
    borderTop: '1px solid #000',
    borderLeft: '1px solid #000',
    borderRight: '1px solid #000',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    borderLeft: '1px solid #000',
    borderRight: '1px solid #000',
  },
  tableCell: {
    padding: 3,
    textAlign: 'center',
    borderRight: '1px solid #000',
  },
  tableCellSN: { width: '8%' },
  tableCellSubject: { width: '28%', textAlign: 'left' },
  tableCellScore: { width: '14%' },
  tableCellGrade: { width: '10%' },
  tableCellPosition: { width: '12%' },
  tableCellRemarks: { width: '18%', textAlign: 'left' },
  // KG-specific column widths (without class score, exam score, and remarks)
  kgTableCellSN: { width: '8%' },
  kgTableCellSubject: { width: '40%', textAlign: 'left' },
  kgTableCellScore: { width: '20%' },
  kgTableCellGrade: { width: '12%' },
  kgTableCellPosition: { width: '20%' },
  tableHeaderText: {
    fontWeight: 'bold',
    fontSize: 7,
  },
  totalRow: {
    backgroundColor: '#f0f0f0',
    fontWeight: 'bold',
  },
  remarks: {
    marginTop: 8,
    fontSize: 9,
  },
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  personalitySection: {
    width: '48%',
  },
  criteriaSection: {
    width: '48%',
  },
  sectionTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
    backgroundColor: '#f0f0f0',
    padding: 3,
  },
  personalityTable: {
    fontSize: 7,
  },
  personalityRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    borderLeft: '1px solid #000',
    borderRight: '1px solid #000',
  },
  personalityCell: {
    padding: 2,
    borderRight: '1px solid #000',
    textAlign: 'center',
  },
  personalityLabel: {
    width: '25%',
    textAlign: 'left',
  },
  personalityCheck: {
    width: '25%',
  },
  criteriaTable: {
    fontSize: 7,
  },
  criteriaRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    borderLeft: '1px solid #000',
    borderRight: '1px solid #000',
  },
  criteriaCell: {
    padding: 2,
    borderRight: '1px solid #000',
    textAlign: 'center',
  },
  criteriaScore: { width: '30%' },
  criteriaGrade: { width: '25%' },
  criteriaRemark: { width: '45%', textAlign: 'left' },
  // KG-specific styles for compact layout
  kgTableRow: {
    height: 14,
  },
  kgCriteriaSection: {
    marginTop: 4,
  },
  kgText: {
    fontSize: 7,
  },
  attendance: {
    marginTop: 8,
    fontSize: 9,
  },
  billTable: {
    marginTop: 8,
    fontSize: 9,
  },
  billHeader: {
    backgroundColor: '#800080',
    color: '#ffffff',
    fontWeight: 'bold',
  },
  note: {
    fontSize: 7,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
})

// Helper function to get grade based on score
const getGrade = (score: number): number => {
  if (score >= 90) return 1
  if (score >= 80) return 2
  if (score >= 70) return 3
  if (score >= 60) return 4
  if (score >= 55) return 5
  if (score >= 50) return 6
  if (score >= 40) return 7
  if (score >= 35) return 8
  return 9
}

// Helper function to get remarks based on score
const getRemarks = (score: number): string => {
  if (score >= 90) return 'Highest'
  if (score >= 80) return 'Higher'
  if (score >= 70) return 'High'
  if (score >= 60) return 'High Average'
  if (score >= 55) return 'Average'
  if (score >= 50) return 'Low Average'
  if (score >= 40) return 'Low'
  if (score >= 35) return 'Lower'
  return 'Lowest'
}

// Helper function to get ordinal suffix for positions
const getOrdinalSuffix = (num: number): string => {
  if (num <= 0) return `${num}`
  
  const lastDigit = num % 10
  const lastTwoDigits = num % 100
  
  // Special cases for 11th, 12th, 13th
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
    return `${num}TH`
  }
  
  // Regular cases
  switch (lastDigit) {
    case 1:
      return `${num}ST`
    case 2:
      return `${num}ND`
    case 3:
      return `${num}RD`
    default:
      return `${num}TH`
  }
}

// Helper component for long line placeholder
const LongLine = () => '________________'

interface PDFReportTemplateProps {
  studentData: StudentReportData
}

export const PDFReportTemplate: React.FC<PDFReportTemplateProps> = ({ studentData }) => {
  // Check if this is a KG class
  const isKGClass = studentData.class_name?.toUpperCase().includes('KG') || false

  // KG subjects list - shorter for KG classes to prevent overflow
  const kgSubjects = [
    'ENGLISH LANG.',
    'MATHEMATICS', 
    'NATURAL SCIENCE',
    'OWOP',
    'R.M.E',
    'ASANTE TWI',
    'CREATIVE ARTS'
  ]

  // Standard subjects list for regular classes
  const standardSubjects = [
    'ENGLISH LANG.',
    'MATHEMATICS', 
    'NATURAL SCIENCE',
    'OWOP',
    'R.M.E',
    'ASANTE TWI',
    'HISTORY',
    'CREATIVE ARTS',
    'COMPUTING',
    'FRENCH'
  ]

  // Use appropriate subjects list based on class type
  const subjectsList = isKGClass ? kgSubjects : standardSubjects

  // Create subject data map for easy lookup with flexible matching
  const subjectDataMap = new Map()
  studentData.subjects_data.forEach(subject => {
    // Store with exact name
    subjectDataMap.set(subject.name, subject)
    // Also store with normalized name for better matching
    const normalizedName = subject.name.toUpperCase().trim()
    subjectDataMap.set(normalizedName, subject)
  })

  // Helper function to find subject data with flexible matching
  const findSubjectData = (subjectName: string) => {
    // Try exact match first
    let data = subjectDataMap.get(subjectName)
    if (data) return data
    
    // Try normalized match
    data = subjectDataMap.get(subjectName.toUpperCase().trim())
    if (data) return data
    
    // Try partial matches for common variations
    const variations = [
      subjectName.replace('ENGLISH LANG.', 'ENGLISH LANGUAGE'),
      subjectName.replace('NATURAL SCIENCE', 'BASIC SCIENCE'),
      subjectName.replace('CREATIVE ARTS', 'CREATIVE ART'),
    ]
    
    for (const variation of variations) {
      data = subjectDataMap.get(variation)
      if (data) return data
    }
    
    return null
  }

  // Create complete subjects list with data or defaults
  const completeSubjectsData = subjectsList.map(subjectName => {
    const existingData = findSubjectData(subjectName)
    if (existingData) {
      return {
        name: subjectName,
        class_score: Math.round(existingData.class_score_percentage || existingData.class_score || 0),
        exam_score: Math.round(existingData.exam_score_percentage || existingData.exam_score || 0),
        total: Math.round(existingData.total || 0),
        grade: existingData.grade || '',
        position: existingData.position || 0
      }
    } else {
      return {
        name: subjectName,
        class_score: 0,
        exam_score: 0,
        total: 0,
        grade: '',
        position: 0
      }
    }
  })

  // Calculate totals from complete data
  const totalClassScore = completeSubjectsData.reduce((sum, subject) => sum + (subject.class_score || 0), 0)
  const totalExamScore = completeSubjectsData.reduce((sum, subject) => sum + (subject.exam_score || 0), 0)
  const totalScore = completeSubjectsData.reduce((sum, subject) => sum + (subject.total || 0), 0)
  const averageScore = completeSubjectsData.length > 0 ? totalScore / completeSubjectsData.length : 0

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.report}>
          {/* Header */}
          <View style={styles.header}>
            <View style={studentData.school_logo_url ? styles.logo : [styles.logo, styles.logoWithBg]}>
              {studentData.school_logo_url ? (
                <Image src={studentData.school_logo_url} style={styles.logo} />
              ) : (
                <Text style={{ fontSize: 7, color: '#666' }}>School Logo</Text>
              )}
            </View>
            <View style={styles.schoolDetails}>
              <Text style={styles.schoolName}>{studentData.school_name || 'HERVA-NATHS MISSION SCHOOL'}</Text>
              <Text style={styles.schoolInfo}>{studentData.school_address || 'P.O. BOX 81, MAMPONG ASHANTI'}</Text>
              <Text style={styles.schoolInfo}>TEL: {studentData.school_tel || '0247212654 | 0249864319'}</Text>
            </View>
            <View style={styles.photo}>
              {studentData.passport_photo_url ? (
                <Image 
                  src={studentData.passport_photo_url} 
                  style={styles.photoImage}
                  cache={false}
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderText}>Student Photo</Text>
                </View>
              )}
            </View>
          </View>

          {/* Report Title */}
          <View style={styles.reportTitle}>
            <Text>{studentData.class_name} | PROGRESS REPORT</Text>
          </View>

          {/* Student Information */}
          <View style={styles.infoRow}>
            <View style={styles.infoRowContent}>
              <View style={[styles.infoGroup, { marginRight: 20 }]}> 
                <Text style={styles.infoLabel}>NAME:</Text>
                <Text style={styles.infoValue}>{studentData.student_name}</Text>
              </View>
              <View style={[styles.infoGroup, { marginRight: 20 }]}> 
                <Text style={styles.infoLabel}>ACADEMIC YEAR:</Text>
                <Text style={styles.infoValue}>{studentData.academic_year}</Text>
              </View>
              <View style={styles.infoGroup}> 
                <Text style={styles.infoLabel}>POSITION:</Text>
                <Text style={styles.infoValue}>{getOrdinalSuffix(studentData.position_in_class)}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.infoRow}>
            <View style={styles.infoRowContent}>
              <View style={[styles.infoGroup, { marginRight: 20 }]}>
                <Text style={styles.infoLabel}>REGISTERED CLASS:</Text>
                <Text style={styles.infoValue}>{studentData.registered_class}</Text>
              </View>
              <View style={[styles.infoGroup, { marginRight: 20 }]}>
                <Text style={styles.infoLabel}>VAC DATE:</Text>
                <Text style={styles.infoValue}>{studentData.vac_date}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>TERM:</Text>
                <Text style={styles.infoValue}>{studentData.term}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.infoRow}>
            <View style={styles.infoRowContent}>
              <View style={[styles.infoGroup, { marginRight: 20 }]}>
                <Text style={styles.infoLabel}>PROMOTED TO:</Text>
                <Text style={styles.infoValue}>{studentData.promoted_to}</Text>
              </View>
              <View style={[styles.infoGroup, { marginRight: 20 }]}>
                <Text style={styles.infoLabel}>NO. ON ROLL:</Text>
                <Text style={styles.infoValue}>{studentData.no_on_roll}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>NEXT TERM BEGINS:</Text>
                <Text style={styles.infoValue}>{studentData.next_term_begins}</Text>
              </View>
            </View>
          </View>

          {/* Subjects Table */}
          <View style={styles.table}>
            {/* Table Header */}
            <View style={[styles.tableHeader]}>
              <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellSN : styles.tableCellSN, styles.tableHeaderText]}>SN</Text>
              <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellSubject : styles.tableCellSubject, styles.tableHeaderText]}>Subjects</Text>
              {!isKGClass && (
                <>
                  <Text style={[styles.tableCell, styles.tableCellScore, styles.tableHeaderText]}>Class Score {studentData.calculation_parameters?.class_score_percentage || 50}%</Text>
                  <Text style={[styles.tableCell, styles.tableCellScore, styles.tableHeaderText]}>Exam Score {studentData.calculation_parameters?.exam_score_percentage || 50}%</Text>
                </>
              )}
              <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellScore : styles.tableCellScore, styles.tableHeaderText]}>Total Score {studentData.calculation_parameters?.total_percentage || 100}%</Text>
              <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellGrade : styles.tableCellGrade, styles.tableHeaderText]}>Grade</Text>
              <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellPosition : styles.tableCellPosition, styles.tableHeaderText]}>Position</Text>
              {!isKGClass && (
                <Text style={[styles.tableCell, styles.tableCellRemarks, styles.tableHeaderText]}>Remarks</Text>
              )}
            </View>

            {/* Table Rows */}
            {completeSubjectsData.map((subject, index) => (
              <View key={index} style={[styles.tableRow, ...(isKGClass ? [styles.kgTableRow] : [])]}>
                <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellSN : styles.tableCellSN, ...(isKGClass ? [styles.kgText] : [])]}>{index + 1}.</Text>
                <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellSubject : styles.tableCellSubject, ...(isKGClass ? [styles.kgText] : [])]}>{subject.name}</Text>
                {!isKGClass && (
                  <>
                    <Text style={[styles.tableCell, styles.tableCellScore]}>{subject.class_score > 0 ? subject.class_score : LongLine()}</Text>
                    <Text style={[styles.tableCell, styles.tableCellScore]}>{subject.exam_score > 0 ? subject.exam_score : LongLine()}</Text>
                  </>
                )}
                <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellScore : styles.tableCellScore, ...(isKGClass ? [styles.kgText] : [])]}>{subject.total > 0 ? subject.total : LongLine()}</Text>
                <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellGrade : styles.tableCellGrade, ...(isKGClass ? [styles.kgText] : [])]}>{subject.total > 0 ? getGrade(subject.total) : LongLine()}</Text>
                <Text style={[styles.tableCell, isKGClass ? styles.kgTableCellPosition : styles.tableCellPosition, ...(isKGClass ? [styles.kgText] : [])]}>{subject.position > 0 ? subject.position : LongLine()}</Text>
                {!isKGClass && (
                  <Text style={[styles.tableCell, styles.tableCellRemarks]}>{subject.total > 0 ? getRemarks(subject.total) : LongLine()}</Text>
                )}
              </View>
            ))}

            {/* Total Row - only for non-KG classes */}
            {!isKGClass && (
              <View style={[styles.tableRow, styles.totalRow]}>
                <Text style={[styles.tableCell, styles.tableCellSN]}></Text>
                <Text style={[styles.tableCell, styles.tableCellSubject, { fontWeight: 'bold' }]}>Total</Text>
                <Text style={[styles.tableCell, styles.tableCellScore, { fontWeight: 'bold' }]}>{totalClassScore > 0 ? totalClassScore : 'NaN'}</Text>
                <Text style={[styles.tableCell, styles.tableCellScore, { fontWeight: 'bold' }]}>{totalExamScore > 0 ? totalExamScore : 'NaN'}</Text>
                <Text style={[styles.tableCell, styles.tableCellScore, { fontWeight: 'bold' }]}>{totalScore > 0 ? totalScore : '0'}</Text>
                <Text style={[styles.tableCell, styles.tableCellGrade]}>{LongLine()}</Text>
                <Text style={[styles.tableCell, styles.tableCellPosition]}>{LongLine()}</Text>
                <Text style={[styles.tableCell, styles.tableCellRemarks]}>{LongLine()}</Text>
              </View>
            )}
          </View>

          {/* Summary Remarks */}
          <View style={styles.remarks}>
            <Text>
              Summary Remarks (Academics): {studentData.headteacher_comments || 
                `Overall performance shows ${averageScore >= 70 ? 'excellent' : averageScore >= 60 ? 'good' : averageScore >= 50 ? 'satisfactory' : 'needs improvement'} academic progress with an average score of ${Math.round(averageScore)}%. Class position: ${studentData.position_in_class} out of ${studentData.class_statistics.total_students} students.`}
            </Text>
          </View>

          {/* Bottom Section - Conditional for KG vs Regular */}
          {!isKGClass ? (
            // Regular classes get full personality development and grading criteria
            <View style={styles.bottomSection}>
              {/* Personality Development */}
              <View style={styles.personalitySection}>
                <Text style={styles.sectionTitle}>Personality Development</Text>
                <View style={styles.personalityTable}>
                  <View style={[styles.personalityRow, { borderTop: '1px solid #000' }]}>
                    <Text style={[styles.personalityCell, styles.personalityLabel, { fontWeight: 'bold' }]}>Trait</Text>
                    <Text style={[styles.personalityCell, styles.personalityCheck, { fontWeight: 'bold' }]}>Commendable</Text>
                    <Text style={[styles.personalityCell, styles.personalityCheck, { fontWeight: 'bold' }]}>Not Encouraging</Text>
                    <Text style={[styles.personalityCell, styles.personalityCheck, { fontWeight: 'bold' }]}>Needs Attention</Text>
                  </View>
                  {['Work Habit', 'Honesty', 'Sociability', 'Neatness', 'Courtesy'].map((trait, index) => (
                    <View key={index} style={styles.personalityRow}>
                      <Text style={[styles.personalityCell, styles.personalityLabel]}>{trait}</Text>
                      <Text style={[styles.personalityCell, styles.personalityCheck]}>|</Text>
                      <Text style={[styles.personalityCell, styles.personalityCheck]}>|</Text>
                      <Text style={[styles.personalityCell, styles.personalityCheck]}>|</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Grades Criteria */}
              <View style={styles.criteriaSection}>
                <Text style={styles.sectionTitle}>Grades Criteria</Text>
                <View style={styles.criteriaTable}>
                  <View style={[styles.criteriaRow, { borderTop: '1px solid #000', backgroundColor: '#800080' }]}>
                    <Text style={[styles.criteriaCell, styles.criteriaScore, { color: '#ffffff', fontWeight: 'bold' }]}>Scores</Text>
                    <Text style={[styles.criteriaCell, styles.criteriaGrade, { color: '#ffffff', fontWeight: 'bold' }]}>Grade</Text>
                    <Text style={[styles.criteriaCell, styles.criteriaRemark, { color: '#ffffff', fontWeight: 'bold' }]}>Remarks</Text>
                  </View>
                  {[
                    ['90-100', '1', 'Highest'],
                    ['80-89', '2', 'Higher'],
                    ['70-79', '3', 'High'],
                    ['60-69', '4', 'High Average'],
                    ['55-59', '5', 'Average'],
                    ['50-54', '6', 'Low Average'],
                    ['40-49', '7', 'Low'],
                    ['35-39', '8', 'Lower'],
                    ['0-34', '9', 'Lowest'],
                  ].map(([score, grade, remark], index) => (
                    <View key={index} style={styles.criteriaRow}>
                      <Text style={[styles.criteriaCell, styles.criteriaScore]}>{score}</Text>
                      <Text style={[styles.criteriaCell, styles.criteriaGrade]}>{grade}</Text>
                      <Text style={[styles.criteriaCell, styles.criteriaRemark]}>{remark}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ) : (
            // KG classes get simplified grading criteria only - more compact
            <View style={{ marginTop: 6 }}>
              <Text style={[styles.sectionTitle, { fontSize: 8, marginBottom: 3 }]}>Grades Criteria</Text>
              <View style={styles.criteriaTable}>
                <View style={[styles.criteriaRow, { borderTop: '1px solid #000', backgroundColor: '#800080' }]}>
                  <Text style={[styles.criteriaCell, styles.criteriaScore, { color: '#ffffff', fontWeight: 'bold', fontSize: 7 }]}>Scores</Text>
                  <Text style={[styles.criteriaCell, styles.criteriaGrade, { color: '#ffffff', fontWeight: 'bold', fontSize: 7 }]}>Grade</Text>
                  <Text style={[styles.criteriaCell, styles.criteriaRemark, { color: '#ffffff', fontWeight: 'bold', fontSize: 7 }]}>Remarks</Text>
                </View>
                {[
                  ['90-100', '1', 'Highest'],
                  ['80-89', '2', 'Higher'],
                  ['70-79', '3', 'High'],
                  ['60-69', '4', 'High Average'],
                  ['55-59', '5', 'Average'],
                  ['50-54', '6', 'Low Average'],
                  ['40-49', '7', 'Low'],
                  ['35-39', '8', 'Lower'],
                  ['0-34', '9', 'Lowest'],
                ].map(([score, grade, remark], index) => (
                  <View key={index} style={[styles.criteriaRow, { height: 12 }]}>
                    <Text style={[styles.criteriaCell, styles.criteriaScore, { fontSize: 7 }]}>{score}</Text>
                    <Text style={[styles.criteriaCell, styles.criteriaGrade, { fontSize: 7 }]}>{grade}</Text>
                    <Text style={[styles.criteriaCell, styles.criteriaRemark, { fontSize: 7 }]}>{remark}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Attendance */}
          <View style={styles.attendance}>
            <Text>
              Total Attendance: {studentData.total_attendance} | Present: {studentData.present} | 
              Absent: {studentData.absent} | Interest(s): {studentData.interest}
            </Text>
          </View>

          {/* School Bill */}
          <View style={styles.billTable}>
            <View style={[styles.tableHeader, styles.billHeader]}>
              <Text style={[styles.tableCell, { width: '25%' }]}>Fees for Next Term</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>Arrears</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>Cadet Dues</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>Total</Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { width: '25%' }]}>GHC {studentData.fees_for_next_term?.toFixed(2) || '0.00'}</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>GHC {studentData.arrears?.toFixed(2) || '0.00'}</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>GHC {studentData.cadet_dues?.toFixed(2) || '0.00'}</Text>
              <Text style={[styles.tableCell, { width: '25%' }]}>GHC {studentData.total_fees?.toFixed(2) || '0.00'}</Text>
            </View>
          </View>

          {/* Footer Note */}
          <View style={styles.note}>
            <Text>Note: Pupils who fail (below 50%) in any subject at end-of-year promotional exams will not be promoted.</Text>
          </View>

          {/* Headteacher Signature Section */}
          {studentData.headteacher_signature_url && (
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
              <View style={{ alignItems: 'center' }}>
                <Image 
                  src={studentData.headteacher_signature_url} 
                  style={{ width: 80, height: 40, marginBottom: 5 }} 
                />
                <Text style={{ fontSize: 8, borderTop: '1px solid #000', paddingTop: 2 }}>
                  HEADTEACHER'S SIGNATURE
                </Text>
              </View>
            </View>
          )}

          {/* Footer Credits */}
          <View style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 6, textAlign: 'center', fontStyle: 'italic' }}>
              AUTOMATED REPORT SHEETS TEMPLATE BY DeepCoders | 0530092177
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export default PDFReportTemplate
