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
    const { classId, className, academicYear, termNumber } = await request.json()

    if (!classId || !className) {
      return NextResponse.json(
        { error: 'Class ID and Class Name are required' },
        { status: 400 }
      )
    }

    // Fetch all students for the class and term
    let query = supabase
      .from('student_report')
      .select('*')
      .eq('class_level_id', classId)

    // Add academic year and term filters if provided
    if (academicYear) {
      query = query.eq('academic_year', academicYear)
    }
    if (termNumber !== undefined && termNumber !== null) {
      query = query.eq('term_number', termNumber)
    }

    query = query.order('student_name')

    const { data: students, error: studentsError } = await query

    if (studentsError) {
      console.error('Error fetching students:', studentsError)
      return NextResponse.json(
        { error: 'Failed to fetch students' },
        { status: 500 }
      )
    }

    if (!students || students.length === 0) {
      return NextResponse.json(
        { error: 'No students found for this class' },
        { status: 404 }
      )
    }

    // Fetch class level information
    const { data: classLevel, error: classError } = await supabase
      .from('class_levels')
      .select('*')
      .eq('id', classId)
      .single()

    if (classError) {
      console.error('Error fetching class level:', classError)
      return NextResponse.json(
        { error: 'Failed to fetch class information' },
        { status: 500 }
      )
    }

    // Fetch school settings
    const { data: schoolSettings, error: schoolError } = await supabase
      .from('school_settings')
      .select('*')
      .single()

    if (schoolError) {
      console.error('Error fetching school settings:', schoolError)
    }

    // Create zip file
    const zip = new JSZip()
    
    // Process each student and generate PDF
    for (const student of students) {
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
        const studentPosition = student.position_in_class || 1;

        // Get class statistics
        const classStatistics = student.calculated_grades?.class_statistics || {
          total_students: students.length,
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
          academic_year: student.academic_year || schoolSettings?.academic_year || '2025',
          position_in_class: studentPosition, // Always use stored value
          registered_class: classLevel.class_name,
          vac_date: student.vac_date || schoolSettings?.vacation_date || 'TBD',
          term: student.term_name || student.term || schoolSettings?.current_term || '1st Term',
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
        
        // Add PDF to zip with proper filename
        const safeStudentName = student.student_name.replace(/[^a-zA-Z0-9]/g, '_')
        const filename = `${safeStudentName}_Report.pdf`
        zip.file(filename, arrayBuffer)

      } catch (error) {
        console.error(`Error generating PDF for student ${student.student_name}:`, error)
        // Continue with other students even if one fails
      }
    }

    // Generate zip file
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    
    // Convert to array buffer for response
    const zipArrayBuffer = await zipBlob.arrayBuffer()
    const buffer = Buffer.from(zipArrayBuffer)

    // Return zip file
    const safeClassName = className.replace(/[^a-zA-Z0-9]/g, '_')
    const zipFilename = `${safeClassName}_Reports_${new Date().toISOString().split('T')[0]}.zip`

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
      { error: 'Failed to generate bulk reports' },
      { status: 500 }
    )
  }
}
