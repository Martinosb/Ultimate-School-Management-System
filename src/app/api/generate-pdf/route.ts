import { NextRequest, NextResponse } from 'next/server'
import { pdf } from '@react-pdf/renderer'
import { createClient } from '@supabase/supabase-js'
import React from 'react'
import { PDFReportTemplate } from '@/components/PDFReportTemplate'
import KGPDFReportTemplate from '@/components/KGPDFReportTemplate'

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')
    const classId = searchParams.get('classId')

    if (!studentId || !classId) {
      return NextResponse.json(
        { error: 'Student ID and Class ID are required' },
        { status: 400 }
      )
    }

    // Fetch student data
    const { data: student, error: studentError } = await supabase
      .from('student_report')
      .select('*')
      .eq('id', studentId)
      .eq('class_level_id', classId)
      .single()

    if (studentError || !student) {
      console.error('Student fetch error:', studentError)
      return NextResponse.json(
        { error: 'Student not found' },
        { status: 404 }
      )
    }

    // Fetch class level data
    const { data: classLevel, error: classError } = await supabase
      .from('class_levels')
      .select('class_name, fees, calculation_parameters')
      .eq('id', classId)
      .single()

    if (classError || !classLevel) {
      console.error('Class fetch error:', classError)
      return NextResponse.json(
        { error: 'Class not found' },
        { status: 404 }
      )
    }

    // Fetch promoted class data if exists
    let promotedClassName = 'Same Class'
    if (student.promoted_to_class_id) {
      const { data: promotedClass } = await supabase
        .from('class_levels')
        .select('class_name')
        .eq('id', student.promoted_to_class_id)
        .single()
      
      if (promotedClass) {
        promotedClassName = promotedClass.class_name
      }
    }

    // Fetch school settings for additional info
    const { data: schoolSettings } = await supabase
      .from('school_settings')
      .select('*')
      .single()

    // Prepare passport photo URL if exists
    let passportPhotoUrl = undefined
    if (student.passport_photo_url) {
      // Check if it's already a full URL or just a filename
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
      // Check if it's already a full URL or just a filename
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
      // Check if it's already a full URL or just a filename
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
    // Generate student ID based on stored position
    const getOrdinalPosition = (position: number) => {
      const j = position % 10;
      const k = position % 100;
      if (j === 1 && k !== 11) return position + "ST";
      if (j === 2 && k !== 12) return position + "ND";
      if (j === 3 && k !== 13) return position + "RD";
      return position + "TH";
    };
    const studentIdNumber = getOrdinalPosition(studentPosition);

    // Get class statistics from calculated_grades or generate default
    const classStatistics = student.calculated_grades?.class_statistics || {
      total_students: 1,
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
      academic_year: schoolSettings?.academic_year || '2025',
      position_in_class: studentPosition, // Always use stored value
      registered_class: classLevel.class_name,
      vac_date: schoolSettings?.vacation_date ? new Date(schoolSettings.vacation_date).toLocaleDateString() : 'TBD',
      term: schoolSettings?.current_term || 'Term 1',
      promoted_to: promotedClassName,
      no_on_roll: student.number_on_roll || classLevel.calculation_parameters?.default_no_on_roll || classStatistics.total_students,
      next_term_begins: schoolSettings?.next_term_begin ? new Date(schoolSettings.next_term_begin).toLocaleDateString() : 'TBD',
      subjects_data: student.subjects_data || [],
      total_attendance: student.total_attendance || 0,
      present: student.present || 0,
      absent: student.absent || 0,
      interest: student.interest || 'All Subjects',
      passport_photo_url: passportPhotoUrl,
      school_logo_url: schoolLogoUrl,
      class_statistics: classStatistics,
      // School information
      school_name: schoolSettings?.school_name || 'HERVA-NATHS MISSION SCHOOL',
      school_address: `${schoolSettings?.post_office_box || 'P.O BOX 81'}, ${schoolSettings?.location || 'MAMPONG ASHANTI'}`,
      school_tel: schoolSettings?.tel || '0247212654 | 0249864319',
      // Fees information
      fees_for_next_term: feesForNextTerm,
      arrears: arrears,
      cadet_dues: cadetDues,
      total_fees: totalFees,
      // Comments and signature
      headteacher_comments: student.headteacher_comments || 'Excellent performance, you made it.',
      headteacher_signature_url: headteacherSignatureUrl,
      // Calculation parameters
      calculation_parameters: classLevel.calculation_parameters || {
        class_score_percentage: 50,
        exam_score_percentage: 50,
        total_percentage: 100
      }
    }

    // Check if this is a KG class
    const className = classLevel.class_name.toUpperCase()
    const isKGClass = className.includes('KG 1') || className.includes('KG1') || className.includes('KG 2') || className.includes('KG2')

    // Generate PDF using appropriate template
    const pdfDocument = isKGClass 
      ? React.createElement(KGPDFReportTemplate, { studentData: reportData })
      : React.createElement(PDFReportTemplate, { studentData: reportData })
    
    // Generate the PDF and get the blob
    const pdfBlob = await pdf(pdfDocument as any).toBlob()
    
    // Convert blob to array buffer
    const arrayBuffer = await pdfBlob.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Return PDF as response
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${student.student_name}_Report.pdf"`,
      },
    })

  } catch (error) {
    console.error('Error generating PDF:', error)
    return NextResponse.json(
      { error: 'Internal server error while generating PDF', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { studentData, reportId, studentId, preview } = body

    let finalStudentData = null
    
    if (studentId || reportId) {
      // Fetch student data from database
      const { data: student, error: studentError } = await supabase
        .from('student_report')
        .select('*')
        .eq('id', studentId || reportId)
        .single()

      if (studentError || !student) {
        console.error('Student fetch error:', studentError)
        return NextResponse.json(
          { error: 'Student not found' },
          { status: 404 }
        )
      }

      // Fetch class level data
      const { data: classLevel, error: classError } = await supabase
        .from('class_levels')
        .select('class_name, fees, calculation_parameters')
        .eq('id', student.class_level_id)
        .single()

      if (classError || !classLevel) {
        console.error('Class fetch error:', classError)
        return NextResponse.json(
          { error: 'Class not found' },
          { status: 404 }
        )
      }

      // Fetch promoted class data if exists
      let promotedClassName = 'Same Class'
      if (student.promoted_to_class_id) {
        const { data: promotedClass } = await supabase
          .from('class_levels')
          .select('class_name')
          .eq('id', student.promoted_to_class_id)
          .single()
        
        if (promotedClass) {
          promotedClassName = promotedClass.class_name
        }
      }

      // Fetch school settings for additional info
      const { data: schoolSettings } = await supabase
        .from('school_settings')
        .select('*')
        .single()

      // Prepare passport photo URL if exists
      let passportPhotoUrl = undefined
      if (student.passport_photo_url) {
        try {
          if (student.passport_photo_url.startsWith('http')) {
            passportPhotoUrl = student.passport_photo_url
          } else {
            const { data: photoData } = supabase.storage
              .from('student-documents')
              .getPublicUrl(student.passport_photo_url)
            passportPhotoUrl = photoData.publicUrl
          }
        } catch (error) {
          console.warn('Error handling passport photo URL:', error)
        }
      }

      // Prepare school logo URL if exists
      let schoolLogoUrl = undefined
      if (schoolSettings?.school_logo_url) {
        try {
          if (schoolSettings.school_logo_url.startsWith('http')) {
            schoolLogoUrl = schoolSettings.school_logo_url
          } else {
            const { data: logoData } = supabase.storage
              .from('school-assets')
              .getPublicUrl(schoolSettings.school_logo_url)
            schoolLogoUrl = logoData.publicUrl
          }
        } catch (error) {
          console.warn('Error handling school logo URL:', error)
        }
      }

      // Prepare headteacher signature URL if exists
      let headteacherSignatureUrl = undefined
      if (schoolSettings?.headteacher_signature_url) {
        try {
          if (schoolSettings.headteacher_signature_url.startsWith('http')) {
            headteacherSignatureUrl = schoolSettings.headteacher_signature_url
          } else {
            const { data: signatureData } = supabase.storage
              .from('school-assets')
              .getPublicUrl(schoolSettings.headteacher_signature_url)
            headteacherSignatureUrl = signatureData.publicUrl
          }
        } catch (error) {
          console.warn('Error handling signature URL:', error)
        }
      }

      // Use stored position_in_class from the student_report table
      const studentPosition = student.position_in_class || 1;
      // Helper function to convert position to ordinal format
      const getOrdinalPosition = (position: number): string => {
        if (position <= 0) return '0';
        const lastDigit = position % 10;
        const lastTwoDigits = position % 100;
        if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
          return `${position}TH`;
        }
        switch (lastDigit) {
          case 1: return `${position}ST`;
          case 2: return `${position}ND`;
          case 3: return `${position}RD`;
          default: return `${position}TH`;
        }
      };
      const studentIdNumber = getOrdinalPosition(studentPosition);

      // Transform the database data to match the PDF template interface
      finalStudentData = {
        student_name: student.student_name,
        student_id_number: studentIdNumber,
        class_name: classLevel.class_name,
        academic_year: schoolSettings?.academic_year || '2024/2025',
        position_in_class: studentPosition, // Always use stored value
        registered_class: classLevel.class_name,
        vac_date: schoolSettings?.vacation_date ? new Date(schoolSettings.vacation_date).toLocaleDateString() : 'TBD',
        term: schoolSettings?.current_term || 'FIRST TERM',
        promoted_to: promotedClassName,
        no_on_roll: student.number_on_roll || classLevel.calculation_parameters?.default_no_on_roll || 1,
        next_term_begins: schoolSettings?.next_term_begin ? new Date(schoolSettings.next_term_begin).toLocaleDateString() : 'TBD',
        subjects_data: student.subjects_data || [],
        total_attendance: student.total_attendance || 0,
        present: student.present || 0,
        absent: student.absent || 0,
        interest: student.interest || 'General Studies',
        passport_photo_url: passportPhotoUrl,
        school_logo_url: schoolLogoUrl,
        class_statistics: {
          total_students: 1, // Could be improved if needed
          class_average: student.class_score || 0,
          highest_score: student.class_score || 0,
          lowest_score: student.class_score || 0
        },
        school_name: schoolSettings?.school_name || 'HERVA-NATHS MISSION SCHOOL',
        school_address: schoolSettings?.school_address || 'POST OFFICE BOX 81, MAMPONG ASHANTI',
        school_tel: schoolSettings?.school_tel || '0247212654 | 0249864319',
        fees_for_next_term: classLevel.fees || 400,
        arrears: 0,
        cadet_dues: 0,
        total_fees: classLevel.fees || 400,
        headteacher_comments: student.interest || 'Good performance overall.',
        headteacher_signature_url: headteacherSignatureUrl,
        calculation_parameters: classLevel.calculation_parameters
      }
    } else if (studentData) {
      // Use provided student data
      finalStudentData = studentData
    } else {
      return NextResponse.json(
        { error: 'Student ID, Report ID, or Student Data is required' },
        { status: 400 }
      )
    }

    // Check if this is a KG class
    const className = finalStudentData.class_name.toUpperCase()
    const isKGClass = className.includes('KG 1') || className.includes('KG1') || 
                      className.includes('KG 2') || className.includes('KG2')

    // Generate PDF using appropriate template
    const pdfDocument = isKGClass 
      ? React.createElement(KGPDFReportTemplate, { studentData: finalStudentData })
      : React.createElement(PDFReportTemplate, { studentData: finalStudentData })

    const pdfBlob = await pdf(pdfDocument as any).toBlob()
    
    // Convert to buffer for response
    const arrayBuffer = await pdfBlob.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Return PDF as blob for download/viewing
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${preview ? 'inline' : 'attachment'}; filename="${finalStudentData.student_name.replace(/[^a-zA-Z0-9]/g, '_')}_Report.pdf"`
      }
    })

  } catch (error) {
    console.error('Error generating PDF:', error)
    return NextResponse.json(
      { error: 'Internal server error while generating PDF', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
