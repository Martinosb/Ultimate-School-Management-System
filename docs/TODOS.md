
Objectives for this web app
1. Teachers should be able to enter student's academic record
2. The reports should be generated in a professional downloadable pdf
3. Admins and teacher should be able to to edit student's report, view them, download in bulk and send them to parents via email. 

Teach stacks
NEXTJS 
supabase via supabase mcp
sequential thinking mcp






Create an automated report generation web app.
The web app should allow teachers to enter class score and exam score of their class then based on the grading system found in the report_card_emplate.pdf , the appropriate fields will be calculated, such as the grade per subject, position  per subject , position in class.

This should be the flow of the app

the landing page be very beautiful with beautiful gradient moving slowly, with a greeting " Hi, Nice Meeting You. I am an automated report generation application. I can help you create reports for your students. To begin, kindly click on your row"

There should be three glass cards " Administrator" , "Teacher"

To login as an admin you need to enter the password "ILOVEJESUS@2025" -- store the password in the supabase then you compare the user input to it

if verfied As Admin
    1. admins can create classes for each class the following data must be taken and stored  in the  class_levels table  (class name, class_password, update class password, Fees for that class)
     2. Admins are also to enter  data that apply to all students. create a table school_settings for these info. This include academic year, vacation date, next_term_begin, current term, name of school, post office box, location, tel,school logo (to be uploaded and stored in supabase storage with the appropriate link in the school_setting table in the database)
     3. View class reports 
        a. when a class is selected { 
      
	       i. There shold be a table containing students name and a button to view their report, dowload report or send to parents--->(
	   to send report to parents, parents email should be entered, then the pdf version of the students report should used as an Attachemnt, when onpress send, open the necessary email in another browser tab with the attached student's report 
	   
	   ).
	   ii. there should also be a "download report in  bulk glass card ", which will zip and download all the report for that class with the appropriate name. 
      
      }
     
To login as a teacher , there will be a dropdown to select your class. Then you will enter the class password that the admin has set . 

if verifed As a class teacher
	1.There should be a glass card to enter student's   academic record
			create a form that teachers will use to enter the students record. The form should contain the subjects that are found in the report_template.pdf . the form should include a column for class score (50%)  , 
			 Total attendance,
			 present,
			 absent
			 Interest,
			 Promoted to (There should be a drop down of all the classes stored in the class_levels table )
			 
			 NOTE: create a **student_report** table in the database that  will store all the information in about the student report. the table should also include class_level column which will be automatically filled based on the class the teacher chose when login in 

	2.There should be an edit student's report glasscard. This give the option to choose the student to edit his report, the list should only include students that are in that class. 
	
	3. There should be a generate students report glass card. this should triger all the calculations for all the students whose academic data has been taken. all necessary calculation such as position in subject, grades(based on the grading system found in the report_template.pdf), remarks should be calculated for the students in that class and they should be stored in the student_report table with timestamp
	   NOTE: TAKE YOUR TIME AND DESIN EXACLTY an empty, modifiyable version of the report_template.pdf so that  after the calculations you fill generate a downloable version of the report and store them in supabase storage in the format {student name,class..., term .... report}.pdf 
	4. There shold be a table containing students name and a button to view their report, dowload report or send to parents(
	   to send report to parents, parents email should be entered, then the pdf version of the students report should used as an Attachemnt, when onpress send, open the necessary email in another browser tab with the attached student's report 
	   
	   ).
	   5. there should also be a "download report in  bulk glass card ", which will zip and download all the report for that class with the appropriate name. 
	 