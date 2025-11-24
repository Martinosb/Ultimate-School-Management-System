import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { pdf } from '@react-pdf/renderer'
import React from 'react'
import PDFReportTemplate from '@/components/PDFReportTemplate'
import KGPDFReportTemplate from '@/components/KGPDFReportTemplate'
import JSZip from 'jszip'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Interface matching the PDF generation route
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

export async function POST(request: NextRequest) {
  try {
    const { academicYear, termNumber, termName } = await request.json()

    if (!academicYear || termNumber === undefined || termNumber === null) {
      return NextResponse.json(
        { error: 'Academic year and term number are required' },
        { status: 400 }
      )
    }

    console.log(`Starting bulk download for ${academicYear} Term ${termNumber}...`)

    // Fetch all students for the specified term across all classes
    const { data: students, error: studentsError } = await supabase
      .from('student_report')
      .select('*')
      .eq('academic_year', academicYear)
      .eq('term_number', termNumber)
      .order('class_level_id')
      .order('student_name')

    if (studentsError) {
      console.error('Error fetching students:', studentsError)
      return NextResponse.json(
        { error: 'Failed to fetch student reports' },
        { status: 500 }
      )
    }

    if (!students || students.length === 0) {
      return NextResponse.json(
        { error: 'No student reports found for this academic term' },
        { status: 404 }
      )
    }

    console.log(`Found ${students.length} student reports`)

    // Fetch all class levels
    const classIds = [...new Set(students.map(s => s.class_level_id))]
    const { data: classLevels, error: classError } = await supabase
      .from('class_levels')
      .select('*')
      .in('id', classIds)

    if (classError) {
      console.error('Error fetching class levels:', classError)
      return NextResponse.json(
        { error: 'Failed to fetch class information' },
        { status: 500 }
      )
    }

    // Create a map for easy class lookup
    const classMap = new Map(classLevels?.map(c => [c.id, c]) || [])

    // Fetch school settings
    const { data: schoolSettings, error: schoolError } = await supabase
      .from('school_settings')
      .select('*')
      .single()

    if (schoolError) {
      console.error('Error fetching school settings:', schoolError)
    }

    // Create main zip file
    const zip = new JSZip()
    
    // Group students by class for organization
    const studentsByClass = new Map<string, any[]>()
    
    for (const student of students) {
      const classId = student.class_level_id
      if (!studentsByClass.has(classId)) {
        studentsByClass.set(classId, [])
      }
      studentsByClass.get(classId)!.push(student)
    }

    console.log(`Processing ${studentsByClass.size} classes...`)

    // Process each class
    let processedCount = 0
    let failedCount = 0

    for (const [classId, classStudents] of studentsByClass) {
      const classLevel = classMap.get(classId)
      if (!classLevel) {
        console.warn(`Class level not found for ID: ${classId}`)
        failedCount += classStudents.length
        continue
      }

      // Create a folder for each class in the zip
      const safeClassName = classLevel.class_name.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_')
      const classFolder = zip.folder(safeClassName)

      if (!classFolder) {
        console.error(`Failed to create folder for class: ${classLevel.class_name}`)
        failedCount += classStudents.length
        continue
      }

      console.log(`Processing ${classStudents.length} students in ${classLevel.class_name}...`)

      // Process each student in the class
      for (const student of classStudents) {
        try {
          // Generate student ID number
          const studentIdNumber = `${classLevel.class_name.replace(/\s+/g, '').toUpperCase()}/${student.student_name.substring(0, 3).toUpperCase()}/${new Date().getFullYear().toString().slice(-2)}`

          // Prepare passport photo URL if exists
          let passportPhotoUrl = undefined
          if (student.passport_photo_url) {
            if (student.passport_photo_url.startsWith('http')) {
              passportPhotoUrl = student.passport_photo_url
            } else {
              const { data: photoData } = supabase.storage
                .from('student-documents')
                .getPublicUrl(student.passport_photo_url)
              passportPhotoUrl = photoData.publicUrl
            }
          }

          // Prepare school logo URL if exists
          let schoolLogoUrl = undefined
          if (schoolSettings?.school_logo_url) {
            if (schoolSettings.school_logo_url.startsWith('http')) {
              schoolLogoUrl = schoolSettings.school_logo_url
            } else {
              const { data: logoData } = supabase.storage
                .from('student-documents')
                .getPublicUrl(schoolSettings.school_logo_url)
              schoolLogoUrl = logoData.publicUrl
            }
          }

          // Prepare headteacher signature URL if exists
          let headteacherSignatureUrl = undefined
          if (student.headteacher_signature_url || schoolSettings?.headteacher_signature_url) {
            const signatureUrl = student.headteacher_signature_url || schoolSettings?.headteacher_signature_url
            if (signatureUrl.startsWith('http')) {
              headteacherSignatureUrl = signatureUrl
            } else {
              const { data: signatureData } = supabase.storage
                .from('student-documents')
                .getPublicUrl(signatureUrl)
              headteacherSignatureUrl = signatureData.publicUrl
            }
          }

          // Use stored position_in_class from the student_report table
          const studentPosition = student.position_in_class || 1

          // Get class statistics
          const classStatistics = student.calculated_grades?.class_statistics || {
            total_students: classStudents.length,
            class_average: 0,
            highest_score: 0,
            lowest_score: 0
          }

          // Calculate total fees
          const feesForNextTerm = student.fees_for_next_term || classLevel.fees || 0
          const arrears = student.arrears || 0
          const cadetDues = student.cadet_dues || 0
          const totalFees = feesForNextTerm + arrears + cadetDues

          // Prepare student data for PDF
          const reportData: StudentReportData = {
            student_name: student.student_name,
            student_id_number: studentIdNumber,
            class_name: classLevel.class_name,
            academic_year: student.academic_year || schoolSettings?.academic_year || academicYear.toString(),
            position_in_class: studentPosition,
            registered_class: classLevel.class_name,
            vac_date: student.vac_date || schoolSettings?.vacation_date || 'TBD',
            term: student.term_name || termName || `Term ${termNumber}`,
            promoted_to: student.promoted_to || '',
            no_on_roll: student.number_on_roll || classLevel.calculation_parameters?.default_no_on_roll || classStatistics.total_students,
            next_term_begins: student.next_term_begins || schoolSettings?.next_term_begins || 'TBD',
            subjects_data: student.subjects_data || [],
            total_attendance: student.total_attendance || 0,
            present: student.present || 0,
            absent: student.absent || 0,
            interest: student.interest || '',
            passport_photo_url: passportPhotoUrl,
            school_logo_url: schoolLogoUrl,
            class_statistics: classStatistics,
            school_name: schoolSettings?.school_name || 'HERVA-NATHS MISSION SCHOOL',
            school_address: schoolSettings?.school_address || 'POST OFFICE BOX 81, MAMPONG ASHANTI',
            school_tel: schoolSettings?.school_tel || '0247212654 | 0249864319',
            fees_for_next_term: feesForNextTerm,
            arrears: arrears,
            cadet_dues: cadetDues,
            total_fees: totalFees,
            headteacher_comments: student.headteacher_comments || '',
            headteacher_signature_url: headteacherSignatureUrl,
            calculation_parameters: student.calculation_parameters || {
              class_score_percentage: 50,
              exam_score_percentage: 50,
              total_percentage: 100
            }
          }

          // Check if this is a KG class
          const className = classLevel.class_name.toUpperCase()
          const isKGClass = className.includes('KG 1') || className.includes('KG1') || className.includes('KG 2') || className.includes('KG2')

          // Generate PDF with appropriate template
          const pdfDocument = isKGClass 
            ? React.createElement(KGPDFReportTemplate, { studentData: reportData })
            : React.createElement(PDFReportTemplate, { studentData: reportData })

          // Convert PDF to blob
          const pdfBlob = await pdf(pdfDocument as any).toBlob()
          
          // Convert blob to array buffer for zip
          const arrayBuffer = await pdfBlob.arrayBuffer()
          
          // Add PDF to class folder in zip with proper filename
          const safeStudentName = student.student_name.replace(/[^a-zA-Z0-9]/g, '_')
          const filename = `${safeStudentName}_Report.pdf`
          classFolder.file(filename, arrayBuffer)

          processedCount++
          
          // Log progress every 10 students
          if (processedCount % 10 === 0) {
            console.log(`Progress: ${processedCount}/${students.length} reports generated`)
          }

        } catch (error) {
          console.error(`Error generating PDF for student ${student.student_name}:`, error)
          failedCount++
          // Continue with other students even if one fails
        }
      }
    }

    console.log(`Completed: ${processedCount} successful, ${failedCount} failed`)
    console.log('Generating zip file...')

    // Generate zip file
    const zipBlob = await zip.generateAsync({ 
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    })
    
    // Convert to array buffer for response
    const zipArrayBuffer = await zipBlob.arrayBuffer()
    const buffer = Buffer.from(zipArrayBuffer)

    // Create filename with academic year and term number
    const zipFilename = `${academicYear}_Term${termNumber}_All_Reports.zip`

    console.log(`Sending zip file: ${zipFilename} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`)

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipFilename}"`,
        'Content-Length': buffer.length.toString(),
      },
    })

  } catch (error) {
    console.error('Error generating bulk reports:', error)
    return NextResponse.json(
      { error: 'Failed to generate bulk reports', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

