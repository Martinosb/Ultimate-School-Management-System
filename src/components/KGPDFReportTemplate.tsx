import React from 'react'
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer'

// Define interfaces for KG report
interface KGSubjectData {
  name: string
  total: number
  grade: number // 1-9 for KG classes
  position: number
}

interface KGStudentReportData {
  student_name: string
  class_name: string
  academic_year: string
  position_in_class: number
  vac_date: string
  term: string
  promoted_to: string
  no_on_roll: number
  next_term_begins: string
  subjects_data: KGSubjectData[]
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
const LongLine = () => '____'

// KG-specific styles matching the attached template
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 15,
    fontSize: 9,
    fontFamily: 'Helvetica',
  },
  report: {
    flex: 1,
    border: '3px solid #800080', // Purple decorative border
    padding: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '2px solid #000',
    paddingBottom: 8,
    marginBottom: 8,
  },
  logo: {
    width: 60,
    height: 60,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  schoolDetails: {
    textAlign: 'center',
    flex: 1,
    marginHorizontal: 10,
  },
  schoolName: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#800080',
    textDecoration: 'underline',
    marginBottom: 3,
  },
  schoolInfo: {
    fontSize: 9,
    marginBottom: 1,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  photo: {
    width: 80,
    height: 100,
    backgroundColor: 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImage: {
    width: 76,
    height: 96,
    objectFit: 'cover',
  },
  photoPlaceholder: {
    width: 76,
    height: 96,
    backgroundColor: '#f0f0f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholderText: {
    fontSize: 7,
    color: '#666',
    textAlign: 'center',
  },
  reportTitle: {
    backgroundColor: '#800080',
    color: '#ffffff',
    textAlign: 'center',
    padding: 4,
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  // Student info section with structured layout
  studentInfoSection: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 3,
    fontSize: 8,
  },
  infoGroup: {
    flexDirection: 'row',
    marginRight: 15,
  },
  infoLabel: {
    fontWeight: 'bold',
    marginRight: 5,
    color: '#000',
  },
  infoValue: {
    minWidth: 80,
    color: '#000',
    paddingBottom: 1,
  },
  // Table styles matching the KG template
  table: {
    border: '2px solid #000',
    marginBottom: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#d3c3a3', // Light brown header
    borderBottom: '1px solid #000',
    padding: 3,
  },
  tableHeaderText: {
    fontWeight: 'bold',
    fontSize: 7,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    minHeight: 16,
  },
  tableCell: {
    padding: 2,
    textAlign: 'center',
    borderRight: '1px solid #000',
    fontSize: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableCellSN: { width: '6%' },
  tableCellSubject: { width: '35%', textAlign: 'left', paddingLeft: 4 },
  tableCellScore: { width: '15%' },
  tableCellGrade: { width: '10%' },
  tableCellPosition: { width: '12%' },
  tableCellRemarks: { width: '22%', textAlign: 'left', paddingLeft: 4 },
  
  // Special row colors for subjects
  subjectRowHighest: { backgroundColor: '#ffcccc' }, // Light red for highest
  subjectRowHigh: { backgroundColor: '#ffffcc' }, // Light yellow for high
  
  // Class teacher remarks section
  teacherRemarksSection: {
    marginBottom: 6,
  },
  teacherRemarksLabel: {
    fontSize: 8,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  teacherRemarksBox: {
    border: '1px solid #000',
    padding: 4,
    minHeight: 20,
    fontSize: 7,
  },
  // Two-column layout for personality and grades
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  personalitySection: {
    width: '48%',
  },
  personalityTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    marginBottom: 3,
    textAlign: 'center',
    backgroundColor: '#f0f0f0',
    padding: 2,
  },
  personalityTable: {
    border: '1px solid #000',
    fontSize: 6,
  },
  personalityHeader: {
    flexDirection: 'row',
    backgroundColor: '#d3c3a3',
    borderBottom: '1px solid #000',
    padding: 2,
  },
  personalityHeaderCell: {
    fontWeight: 'bold',
    textAlign: 'center',
    borderRight: '1px solid #000',
  },
  personalityRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    padding: 2,
    minHeight: 12,
  },
  personalityCell: {
    textAlign: 'center',
    borderRight: '1px solid #000',
    fontSize: 6,
  },
  personalityLabel: { width: '25%', textAlign: 'left', paddingLeft: 2 },
  personalityCheck: { width: '25%' },
  
  // Grades criteria section
  gradesSection: {
    width: '48%',
  },
  gradesTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    marginBottom: 3,
    textAlign: 'center',
    backgroundColor: '#f0f0f0',
    padding: 2,
  },
  gradesTable: {
    border: '1px solid #000',
    fontSize: 6,
  },
  gradesHeader: {
    flexDirection: 'row',
    backgroundColor: '#d3c3a3',
    borderBottom: '1px solid #000',
    padding: 2,
  },
  gradesHeaderCell: {
    fontWeight: 'bold',
    textAlign: 'center',
    borderRight: '1px solid #000',
  },
  gradesRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #000',
    padding: 1,
    minHeight: 10,
  },
  gradesCell: {
    textAlign: 'center',
    borderRight: '1px solid #000',
    fontSize: 6,
  },
  // Attendance and school bill sections
  attendanceSection: {
    marginTop: 8,
    marginBottom: 6,
  },
  attendanceTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  attendanceRow: {
    flexDirection: 'row',
    marginBottom: 2,
    fontSize: 7,
  },
  attendanceLabel: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  attendanceValue: {
    borderBottom: '1px solid #000',
    minWidth: 30,
    paddingBottom: 1,
  },
  
  // School bill table
  billSection: {
    marginTop: 6,
    marginBottom: 6,
  },
  billTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    marginBottom: 3,
    textAlign: 'center',
    backgroundColor: '#f0f0f0',
    padding: 2,
  },
  billTable: {
    border: '1px solid #000',
    marginBottom: 6,
  },
  billHeader: {
    flexDirection: 'row',
    backgroundColor: '#d3c3a3',
    borderBottom: '1px solid #000',
    padding: 3,
  },
  billHeaderCell: {
    width: '25%',
    fontWeight: 'bold',
    textAlign: 'center',
    borderRight: '1px solid #000',
    fontSize: 7,
  },
  billRow: {
    flexDirection: 'row',
    padding: 3,
    minHeight: 18,
  },
  billCell: {
    width: '25%',
    textAlign: 'center',
    borderRight: '1px solid #000',
    fontSize: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Footer with signature
  footer: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  signatureSection: {
    alignItems: 'center',
    width: '40%',
  },
  signatureBox: {
    width: 60,
    height: 30,
    marginBottom: 2,
  },
  signatureLabel: {
    fontSize: 7,
    textAlign: 'center',
    borderTop: '1px solid #000',
    paddingTop: 1,
  },
  
  // Note at bottom
  note: {
    fontSize: 6,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },
})

interface KGPDFReportTemplateProps {
  studentData: KGStudentReportData
}

const KGPDFReportTemplate: React.FC<KGPDFReportTemplateProps> = ({ studentData }) => {
  // Get the remarks based on grade
  const getRemarks = (grade: number): string => {
    switch (grade) {
      case 1: return 'HIGHEST'
      case 2: return 'HIGHER'
      case 3: return 'HIGH'
      case 4: return 'HIGH AVERAGE'
      case 5: return 'AVERAGE'
      case 6: return 'LOW AVERAGE'
      case 7: return 'LOW'
      case 8: return 'LOWER'
      case 9: return 'LOWEST'
      default: return '--'
    }
  }

  // Calculate totals and averages
  const validSubjects = studentData.subjects_data.filter(subject => subject.total > 0)
  const totalScore = validSubjects.reduce((sum, subject) => sum + subject.total, 0)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.report}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logo}>
              {studentData.school_logo_url ? (
                <Image src={studentData.school_logo_url} style={styles.logo} />
              ) : (
                <Text style={{ fontSize: 7, color: '#666' }}>School Logo</Text>
              )}
            </View>
            <View style={styles.schoolDetails}>
              <Text style={styles.schoolName}>
                {studentData.school_name || 'HERVA-NATHS MISSION SCHOOL'}
              </Text>
              <Text style={styles.schoolInfo}>
                {studentData.school_address || 'P.O. BOX 81, MAMPONG ASHANTI'}
              </Text>
              <Text style={styles.schoolInfo}>
                TEL: {studentData.school_tel || '0247212654 | 0249864319'}
              </Text>
            </View>
            <View style={styles.photo}>
              {studentData.passport_photo_url ? (
                <Image src={studentData.passport_photo_url} style={styles.photoImage} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderText}>Student Photo</Text>
                </View>
              )}
            </View>
          </View>

          {/* Report Title */}
          <View style={styles.reportTitle}>
            <Text>{studentData.class_name} PROGRESS REPORT</Text>
          </View>

          {/* Student Information in structured format */}
          <View style={styles.studentInfoSection}>
            <View style={styles.infoRow}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>NAME:</Text>
                <Text style={styles.infoValue}>{studentData.student_name}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>ACADEMIC YEAR:</Text>
                <Text style={styles.infoValue}>{studentData.academic_year}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>POSITION:</Text>
                <Text style={styles.infoValue}>{getOrdinalSuffix(studentData.position_in_class)}</Text>
              </View>
            </View>
            
            <View style={styles.infoRow}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>REGISTERED CLASS:</Text>
                <Text style={styles.infoValue}>{studentData.class_name}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>VAC DATE:</Text>
                <Text style={styles.infoValue}>{studentData.vac_date}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>TERM:</Text>
                <Text style={styles.infoValue}>{studentData.term}</Text>
              </View>
            </View>
            
            <View style={styles.infoRow}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>PROMOTED TO:</Text>
                <Text style={styles.infoValue}>{studentData.promoted_to || LongLine()}</Text>
              </View>
              <View style={styles.infoGroup}>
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
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, styles.tableCellSN]}>SN</Text>
              <Text style={[styles.tableHeaderText, styles.tableCellSubject]}>SUBJECTS</Text>
              <Text style={[styles.tableHeaderText, styles.tableCellScore]}>EXAMS SCORE 100%</Text>
              <Text style={[styles.tableHeaderText, styles.tableCellGrade]}>GRADE</Text>
              <Text style={[styles.tableHeaderText, styles.tableCellPosition]}>POSITION</Text>
              <Text style={[styles.tableHeaderText, styles.tableCellRemarks]}>REMARKS</Text>
            </View>

            {/* Subject Rows */}
            {validSubjects.map((subject, index) => (
              <View key={index} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.tableCellSN]}>{index + 1}.</Text>
                <Text style={[styles.tableCell, styles.tableCellSubject]}>{subject.name}</Text>
                <Text style={[styles.tableCell, styles.tableCellScore]}>{subject.total}</Text>
                <Text style={[styles.tableCell, styles.tableCellGrade]}>{subject.grade}</Text>
                <Text style={[styles.tableCell, styles.tableCellPosition]}>{getOrdinalSuffix(subject.position)}</Text>
                <Text style={[styles.tableCell, styles.tableCellRemarks]}>{getRemarks(subject.grade)}</Text>
              </View>
            ))}

            {/* Total Row */}
            <View style={[styles.tableRow, { backgroundColor: '#f0f0f0' }]}>
              <Text style={[styles.tableCell, styles.tableCellSN]}></Text>
              <Text style={[styles.tableCell, styles.tableCellSubject, { fontWeight: 'bold' }]}>TOTAL</Text>
              <Text style={[styles.tableCell, styles.tableCellScore, { fontWeight: 'bold' }]}>{totalScore}</Text>
              <Text style={[styles.tableCell, styles.tableCellGrade]}>{LongLine()}</Text>
              <Text style={[styles.tableCell, styles.tableCellPosition]}>{LongLine()}</Text>
              <Text style={[styles.tableCell, styles.tableCellRemarks]}>{LongLine()}</Text>
            </View>
          </View>

          {/* Class Teacher's Remarks */}
          <View style={styles.teacherRemarksSection}>
            <Text style={styles.teacherRemarksLabel}>CLASS TEACHER'S REMARKS:</Text>
            <View style={styles.teacherRemarksBox}>
              <Text>{studentData.interest || studentData.headteacher_comments || 'Good performance overall.'}</Text>
            </View>
          </View>

          {/* Two-column layout for Personality and Grades */}
          <View style={styles.bottomSection}>
            {/* Personality Development */}
            <View style={styles.personalitySection}>
              <Text style={styles.personalityTitle}>PERSONALITY DEVELOPMENT</Text>
              <View style={styles.personalityTable}>
                <View style={styles.personalityHeader}>
                  <Text style={[styles.personalityHeaderCell, styles.personalityLabel]}>TRAIT</Text>
                  <Text style={[styles.personalityHeaderCell, styles.personalityCheck]}>COMMENDABLE</Text>
                  <Text style={[styles.personalityHeaderCell, styles.personalityCheck]}>NOT ENCOURAGING</Text>
                  <Text style={[styles.personalityHeaderCell, styles.personalityCheck]}>NEEDS ATTENTION</Text>
                </View>
                
                {['WORK HABIT', 'HONESTY', 'SOCIABILITY', 'NEATNESS', 'COURTESY', 'INITIATIVE', 'PUNCTUALITY'].map((trait, index) => (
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
            <View style={styles.gradesSection}>
              <Text style={styles.gradesTitle}>GRADES CRITERIA</Text>
              <View style={styles.gradesTable}>
                <View style={styles.gradesHeader}>
                  <Text style={[styles.gradesHeaderCell, { width: '30%' }]}>SCORES</Text>
                  <Text style={[styles.gradesHeaderCell, { width: '25%' }]}>GRADE</Text>
                  <Text style={[styles.gradesHeaderCell, { width: '45%' }]}>REMARKS</Text>
                </View>
                
                {[
                  ['90 - 100', '1', 'HIGHEST'],
                  ['80 - 89', '2', 'HIGHER'],
                  ['70 - 79', '3', 'HIGH'],
                  ['65 - 69', '4', 'HIGH AVERAGE'],
                  ['55 - 64', '5', 'AVERAGE'],
                  ['50 - 54', '6', 'LOW AVERAGE'],
                  ['45 - 49', '7', 'LOW'],
                  ['35 - 44', '8', 'LOWER'],
                  ['0 - 34', '9', 'LOWEST'],
                ].map(([score, grade, remark], index) => (
                  <View key={index} style={styles.gradesRow}>
                    <Text style={[styles.gradesCell, { width: '30%' }]}>{score}</Text>
                    <Text style={[styles.gradesCell, { width: '25%' }]}>{grade}</Text>
                    <Text style={[styles.gradesCell, { width: '45%' }]}>{remark}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Attendance */}
          <View style={styles.attendanceSection}>
            <Text style={styles.attendanceTitle}>
              TOTAL ATTENDANCE: {studentData.total_attendance} | PRESENT: {studentData.present} | 
              ABSENT: {studentData.absent} | INTEREST(S): {studentData.interest || 'FOOTBALL'}
            </Text>
          </View>

          {/* School Bill */}
          <View style={styles.billSection}>
            <Text style={styles.billTitle}>SCHOOL BILL</Text>
            <View style={styles.billTable}>
              <View style={styles.billHeader}>
                <Text style={styles.billHeaderCell}>FEES FOR NEXT TERM</Text>
                <Text style={styles.billHeaderCell}>ARREARS</Text>
                <Text style={styles.billHeaderCell}>CADET DUES</Text>
                <Text style={styles.billHeaderCell}>TOTAL</Text>
              </View>
              <View style={styles.billRow}>
                <Text style={styles.billCell}>GHC {studentData.fees_for_next_term?.toFixed(2) || '400.00'}</Text>
                <Text style={styles.billCell}>GHC {studentData.arrears?.toFixed(2) || '0.00'}</Text>
                <Text style={styles.billCell}>GHC {studentData.cadet_dues?.toFixed(2) || '0.00'}</Text>
                <Text style={styles.billCell}>GHC {(
                  (studentData.fees_for_next_term || 400) + 
                  (studentData.arrears || 0) + 
                  (studentData.cadet_dues || 0)
                ).toFixed(2)}</Text>
              </View>
            </View>
          </View>

          {/* Footer with Headmistress signature */}
          <View style={styles.footer}>
            <View style={styles.signatureSection}>
              <Text style={styles.attendanceTitle}>HEADMISTRESS'S COMMENTS / SIGNATURE</Text>
              {studentData.headteacher_signature_url && (
                <Image 
                  src={studentData.headteacher_signature_url} 
                  style={styles.signatureBox}
                />
              )}
              <Text style={styles.signatureLabel}>HEADMISTRESS'S SIGNATURE</Text>
            </View>
          </View>

          {/* Footer Note */}
          <View style={styles.note}>
            <Text>NOTE: PUPIL WHO FAIL (BELOW 50%) IN ANY OF THE ABOVE SUBJECTS IN THE END-OF-YEAR PROMOTIONAL EXAMS WILL NOT BE PROMOTED TO THE NEXT CLASS</Text>
            <Text style={{ marginTop: 2 }}>AUTOMATED REPORT SHEETS TEMPLATE BY DeepCoders | 0530092177</Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export default KGPDFReportTemplate
