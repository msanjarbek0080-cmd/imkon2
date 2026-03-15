import React, { useEffect, useState } from 'react'
import api from './api'
import Sidebar from './components/Sidebar'
import { StatCard } from './components/Cards'
import Schedule from './components/Schedule'
import AttendanceForm from './components/MentorAttendance'
import MentorAttendanceView from './components/MentorAttendanceView'
import AdminAttendanceMonitoring from './components/AdminAttendanceMonitoring'
import MentorLocationVerify from './components/MentorLocationVerify'
import AdminVerificationMonitor from './components/AdminVerificationMonitor'
import MentorFaceManagement from './components/MentorFaceManagement'

// Telefon raqamini +998XXXXXXXXX formatida formatlash (13 ta belgidan iborat)
const formatPhoneNumber = (value) => {
  // Faqat raqamlarni saqla
  let cleaned = value.replace(/\D/g, '')
  
  // Agar 998 bilan boshlamasa qo'shish
  if (cleaned && !cleaned.startsWith('998')) {
    cleaned = '998' + cleaned
  }
  
  // 998 + 9 raqam = 12 ta raqam maksimum (+998 + 9 raqam = 13 ta belgidan)
  if (cleaned.length > 12) {
    cleaned = cleaned.slice(0, 12)
  }
  
  // Format: +998XXXXXXXXX (13 ta belgidan)
  if (cleaned.length > 0) {
    return '+' + cleaned
  }
  
  return ''
}

const initialDashboard = {
  total_income: 0,
  mentor_net_income: 0,
  mentor_share_percentage: 40,
  total_debt: 0,
  active_students: 0,
  attendance_records: 0,
  mentor_courses_count: 0,
  total_courses: 0,
  course_details: [],
  is_mentor: false,
  is_manager: false,
}

function Login({ onSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post('/api/auth/login', { email, password })
      localStorage.setItem('token', res.data.access_token)
      const profile = parseJwt(res.data.access_token)
      onSuccess({ token: res.data.access_token, role: profile.role })
    } catch (err) {
      setError('Kirish muvaffaqiyatsiz')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:p-6 w-full sm:w-80 space-y-4">
        <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">Kirish</h1>
        <div className="space-y-1">
          <label className="text-sm text-slate-600">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900" />
        </div>
        <div className="space-y-1">
          <label className="text-sm text-slate-600">Parol</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900" />
        </div>
        {error && <div className="text-sm text-red-600">{error}</div>}
        <button type="submit" className="w-full bg-slate-900 text-white py-2 rounded-md text-sm font-semibold hover:bg-slate-800 active:scale-95 transition">Kirish</button>
      </form>
    </div>
  )
}

function parseJwt(token) {
  try {
    const [, payload] = token.split('.')
    const decoded = JSON.parse(atob(payload))
    return decoded
  } catch (e) {
    return {}
  }
}

function Dashboard({ role }) {
  const [data, setData] = useState(initialDashboard)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/api/analytics/dashboard')
        setData(res.data)
      } catch (error) {
        console.error('Dashboard yuklashda xato:', error)
      }
    }
    load()
  }, [role])

  if (role === 'manager') {
    return (
      <div className="space-y-6">
        {/* Manager uchun asosiy statistikalar */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Jami tushum" value={`${Number(data.total_income).toLocaleString('uz-UZ')} sum`} />
          <StatCard title="Jami qarz" value={`${Number(data.total_debt).toLocaleString('uz-UZ')} sum`} />
          <StatCard title="Aktiv talabalar" value={data.active_students} />
          <StatCard title="Jami kurslar" value={data.total_courses} />
        </div>

        {/* Kurslar bo'yicha tafsilotlar */}
        {data.course_details && data.course_details.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Barcha Kurslar Bo'yicha Hisobot</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Kurs Nomi</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Mentor</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Talabalar</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Tushum</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Kurs Narxi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.course_details.map((course) => (
                    <tr key={course.course_id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-slate-900">{course.course_name}</p>
                          <p className="text-xs text-slate-500">{course.total_lessons} dars</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-slate-700">
                          {course.mentor_name}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {course.students_count} ta
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {Number(course.total_income).toLocaleString('uz-UZ')} sum
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-700">
                          {Number(course.course_price).toLocaleString('uz-UZ')} sum
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (role === 'mentor') {
    return (
      <div className="space-y-6">
        {/* Asosiy statistikalar */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Mening kurslarim" value={data.mentor_courses_count || 0} />
          <StatCard title="Mening talabalarim" value={data.active_students} />
          <StatCard title="Davomat yozuvlarim" value={data.attendance_records} />
          <StatCard title="Talabalar qarzi" value={`${Number(data.total_debt || 0).toLocaleString('uz-UZ')} sum`} />
        </div>

        {/* Moliyaviy hisobotlar */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-slate-900">Mening Moliyaviy Hisobotim</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-600 font-medium mb-1">Umumiy Tushum (100%)</p>
                <p className="text-2xl font-bold text-blue-800">
                  {Number(data.total_income || 0).toLocaleString('uz-UZ')} sum
                </p>
                <p className="text-xs text-blue-600 mt-1">Mening kurslarimdan</p>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-600 font-medium mb-1">
                  Mening Ulushim ({data.mentor_share_percentage || 40}%)
                </p>
                <p className="text-2xl font-bold text-green-800">
                  {Number(data.mentor_net_income || 0).toLocaleString('uz-UZ')} sum
                </p>
                <p className="text-xs text-green-600 mt-1">Sof daromadim</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-600 font-medium mb-1">O'rtacha Oylik</p>
                <p className="text-xl font-bold text-purple-800">
                  ~{Math.round((data.mentor_net_income || 0) / 12).toLocaleString('uz-UZ')} sum
                </p>
                <p className="text-xs text-purple-600 mt-1">Taxminiy oylik daromad</p>
              </div>
              
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-orange-600 font-medium mb-1">Ulush Foizi</p>
                <p className="text-xl font-bold text-orange-800">
                  {data.mentor_share_percentage || 40}%
                </p>
                <p className="text-xs text-orange-600 mt-1">Mening foizim</p>
              </div>
            </div>
          </div>
        </div>

        {/* Kurs bo'yicha daromad jadvali */}
        {data.course_details && data.course_details.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Kurs Bo'yicha Daromadim</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Kurs Nomi</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Talabalar</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Umumiy Tushum</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Mening Ulushim</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Kurs Narxi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.course_details.map((course) => (
                    <tr key={course.course_id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-slate-900">{course.course_name}</p>
                          <p className="text-xs text-slate-500">{course.total_lessons} dars</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {course.students_count} ta
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {Number(course.total_income).toLocaleString('uz-UZ')} sum
                          </p>
                          <p className="text-xs text-slate-500">100% tushum</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-semibold text-green-700">
                            {Number(course.mentor_income).toLocaleString('uz-UZ')} sum
                          </p>
                          <p className="text-xs text-green-600">
                            {data.mentor_share_percentage}% ulush
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-700">
                          {Number(course.course_price).toLocaleString('uz-UZ')} sum
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Admin statistikalar */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Jami tushum" value={`${Number(data.total_income).toLocaleString('uz-UZ')} sum`} />
        <StatCard title="Jami qarz" value={`${Number(data.total_debt).toLocaleString('uz-UZ')} sum`} />
        <StatCard title="Aktiv talabalar" value={data.active_students} />
        <StatCard title="Jami kurslar" value={data.total_courses} />
      </div>

      {/* Barcha kurslar jadvali */}
      {data.course_details && data.course_details.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-slate-900">Barcha Kurslar</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Kurs Nomi</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Mentor</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Talabalar</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Narxi</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Jami Tushum</th>
                </tr>
              </thead>
              <tbody>
                {data.course_details.map((course) => (
                  <tr key={course.course_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-slate-900">{course.course_name}</p>
                        <p className="text-xs text-slate-500">{course.total_lessons} dars</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{course.mentor_name}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {course.students_count} ta
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {Number(course.course_price).toLocaleString('uz-UZ')} sum
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {Number(course.total_income).toLocaleString('uz-UZ')} sum
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function AttendanceList({ role }) {
  const [courses, setCourses] = useState([])
  const [students, setStudents] = useState([])
  const [courseId, setCourseId] = useState('')
  const [items, setItems] = useState([])
  const [selectedStudents, setSelectedStudents] = useState({})
  const [lesson_date, setLessonDate] = useState(new Date().toISOString().split('T')[0])
  const [viewMode, setViewMode] = useState('record') // 'record' yoki 'monitoring'
  const [monitoringData, setMonitoringData] = useState({ mentors: [] })
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [lessonDetails, setLessonDetails] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadMonitoringData = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/attendance/mentor-monitoring')
      setMonitoringData(res.data)
    } catch (error) {
      console.error('Monitoring ma\'lumotlarini yuklashda xato:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadLessonDetails = async (courseId, lessonDate) => {
    try {
      const res = await api.get(`/api/attendance/lesson-details/${courseId}/${lessonDate}`)
      setLessonDetails(res.data)
    } catch (error) {
      console.error('Dars tafsilotlarini yuklashda xato:', error)
    }
  }

  const handleLessonClick = (courseId, lessonDate) => {
    setSelectedLesson({ courseId, lessonDate })
    loadLessonDetails(courseId, lessonDate)
  }

  const goBack = () => {
    setSelectedLesson(null)
    setLessonDetails(null)
  }

  const loadCourses = async () => {
    try {
      let coursesRes
      if (role === 'mentor') {
        // Mentorlar uchun faqat o'z kurslarini yuklash
        coursesRes = await api.get('/api/users/me/courses')
      } else {
        // Admin va managerlar uchun barcha kurslarni yuklash
        coursesRes = await api.get('/api/courses')
      }
      setCourses(coursesRes.data)
    } catch (e) {
      console.error(e)
    }
  }

  const loadStudentsByCourse = async (cid) => {
    if (!cid) return
    try {
      const res = await api.get(`/api/students/by-course/${cid}`)
      setStudents(res.data)
      setSelectedStudents({})
    } catch (e) {
      console.error(e)
    }
  }

  const recordAttendance = async () => {
    if (!courseId || Object.values(selectedStudents).every(v => !v)) {
      alert('Kurs va kamida bir talaba tanlang')
      return
    }
    try {
      for (const [studentId, status] of Object.entries(selectedStudents)) {
        if (status) {
          await api.post('/api/attendance', {
            student_id: parseInt(studentId),
            course_id: parseInt(courseId),
            lesson_date,
            status,
          })
        }
      }
      alert('Davomat saqlandi!')
      setSelectedStudents({})
      load()
    } catch (e) {
      alert('Xato: ' + e.response?.data?.detail || e.message)
    }
  }

  const load = async () => {
    if (!courseId) return
    try {
      const res = await api.get(`/api/attendance/course/${courseId}`)
      setItems(res.data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [])

  // Agar dars tafsilotlari tanlangan bo'lsa, detaillarni ko'rsatamiz
  if (selectedLesson && lessonDetails) {
    return (
      <div className="space-y-4">
        <button onClick={goBack} className="text-sm text-slate-600 hover:text-slate-900">
          ← Orqaga
        </button>
        
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-semibold mb-4">
            {lessonDetails.course_name} - {lessonDetails.lesson_date}
          </h2>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-slate-900">{lessonDetails.total_students}</p>
              <p className="text-sm text-slate-600">Jami talabalar</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{lessonDetails.present_count}</p>
              <p className="text-sm text-slate-600">Kelgan</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{lessonDetails.absent_count}</p>
              <p className="text-sm text-slate-600">Kelmagan</p>
            </div>
          </div>
          
          <p className="text-sm text-slate-600 mb-4">
            Mentor: <span className="font-semibold">{lessonDetails.mentor_name}</span>
          </p>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-3 text-green-600">Kelgan talabalar</h3>
              {lessonDetails.present_students.length === 0 ? (
                <p className="text-slate-500">Kelgan talabalar yo'q</p>
              ) : (
                <div className="space-y-2">
                  {lessonDetails.present_students.map((student, idx) => (
                    <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <p className="font-semibold text-green-800">{student.student_name}</p>
                      {student.notes && <p className="text-sm text-green-600 mt-1">{student.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-3 text-red-600">Kelmagan talabalar</h3>
              {lessonDetails.absent_students.length === 0 ? (
                <p className="text-slate-500">Kelmagan talabalar yo'q</p>
              ) : (
                <div className="space-y-2">
                  {lessonDetails.absent_students.map((student, idx) => (
                    <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <p className="font-semibold text-red-800">{student.student_name}</p>
                      {student.notes && <p className="text-sm text-red-600 mt-1">{student.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Admin va managerlar uchun rejim almashtirgich */}
      {(role === 'admin' || role === 'manager') && (
        <div className="flex gap-2">
          <button 
            onClick={() => setViewMode('record')}
            className={`px-4 py-2 rounded-md text-sm font-semibold ${ 
              viewMode === 'record' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
            }`}
          >
            Davomat Qo'shish
          </button>
          <button 
            onClick={() => { setViewMode('monitoring'); loadMonitoringData(); }}
            className={`px-4 py-2 rounded-md text-sm font-semibold ${ 
              viewMode === 'monitoring' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
            }`}
          >
            Mentor Monitoringi
          </button>
        </div>
      )}

      {viewMode === 'record' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Davomat Qo'shish</h2>
            <div className="space-y-3">
              <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={courseId} onChange={(e) => { setCourseId(e.target.value); loadStudentsByCourse(e.target.value); }}>
                <option value="">Kurs tanlang</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input type="date" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={lesson_date} onChange={(e) => setLessonDate(e.target.value)} />
              {students.length > 0 && (
                <div className="border border-slate-200 rounded-md p-3 space-y-2">
                  {students.map((s) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <select className="border border-slate-200 rounded-md px-2 py-1 text-sm" value={selectedStudents[s.id] || ''} onChange={(e) => setSelectedStudents({...selectedStudents, [s.id]: e.target.value})}>
                        <option value="">-</option>
                        <option value="present">Keldi</option>
                        <option value="absent">Kelmadi</option>
                        <option value="excused">Sababli</option>
                      </select>
                      <span className="text-sm">{s.full_name}</span>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={recordAttendance} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Saqlash</button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Davomat Tarixi</h2>
            <div className="space-y-2 text-sm">
              {items.length === 0 ? <p className="text-slate-600">Davomat yo'q</p> : items.map((a) => (
                <div key={a.id} className="flex justify-between border border-slate-100 rounded-md px-3 py-2">
                  <span>{a.student_id} - {a.lesson_date}</span>
                  <span className="font-semibold uppercase">{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        // Mentor monitoringi
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Mentor Davomat Monitoringi</h1>
            <button onClick={loadMonitoringData} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">
              Yangilash
            </button>
          </div>
          
          {loading ? (
            <div className="text-center">Yuklanyapti...</div>
          ) : monitoringData.mentors.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
              <p className="text-slate-500">Davomat ma'lumotlari topilmadi</p>
            </div>
          ) : (
            <div className="space-y-6">
              {monitoringData.mentors.map((mentor) => (
                <div key={mentor.mentor_id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                  <h2 className="text-xl font-semibold mb-4">{mentor.mentor_name}</h2>
                  
                  {mentor.courses.map((course) => (
                    <div key={course.course_id} className="mb-6 last:mb-0">
                      <h3 className="text-lg font-semibold mb-3 text-slate-800">{course.course_name}</h3>
                      
                      {course.lessons.length === 0 ? (
                        <p className="text-slate-500 text-sm">Bu kurs uchun davomat yozuvlari yo'q</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-slate-200">
                                <th className="text-left py-2 font-semibold">Sana</th>
                                <th className="text-left py-2 font-semibold">Jami</th>
                                <th className="text-left py-2 font-semibold">Kelgan</th>
                                <th className="text-left py-2 font-semibold">Kelmagan</th>
                                <th className="text-left py-2 font-semibold">%</th>
                                <th className="text-left py-2 font-semibold">Amallar</th>
                              </tr>
                            </thead>
                            <tbody>
                              {course.lessons.map((lesson, idx) => {
                                const attendanceRate = lesson.total_records > 0 
                                  ? ((lesson.present_count / lesson.total_records) * 100).toFixed(1)
                                  : 0
                                return (
                                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="py-2">{lesson.lesson_date}</td>
                                    <td className="py-2 font-semibold">{lesson.total_records}</td>
                                    <td className="py-2 text-green-600 font-semibold">{lesson.present_count}</td>
                                    <td className="py-2 text-red-600 font-semibold">{lesson.absent_count}</td>
                                    <td className="py-2">
                                      <span className={`font-semibold ${
                                        attendanceRate >= 80 ? 'text-green-600' : 
                                        attendanceRate >= 60 ? 'text-yellow-600' : 'text-red-600'
                                      }`}>
                                        {attendanceRate}%
                                      </span>
                                    </td>
                                    <td className="py-2">
                                      <button 
                                        onClick={() => handleLessonClick(course.course_id, lesson.lesson_date)}
                                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                      >
                                        Batafsil
                                      </button>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function AppShell({ role, onLogout }) {
  const [currentPage, setCurrentPage] = useState('dashboard')

  const pages = {
    dashboard: { label: 'Bosh sahifa', show: true },
    courses: { label: 'Kurslar', show: true },
    students: { label: 'Talabalar', show: true },
    attendance: { label: 'Davomat', show: true },
    'my-attendance': { label: 'Davomatlarim', show: role === 'mentor' },
    'location-verify': { label: 'Joylashuv Tasdiqlash', show: role === 'mentor' },
    payments: { label: 'To\'lovlar', show: true },
    schedule: { label: 'Dars Jadvali', show: true },
    staff: { label: 'Xodimlar', show: role === 'admin' || role === 'manager' || role === 'mentor' },
    branches: { label: 'Filiallar', show: role === 'admin' },
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard role={role} />
      case 'courses':
        return <CoursesPage role={role} />
      case 'students':
        return <StudentsPage role={role} />
      case 'attendance':
        if (role === 'mentor') {
          return <AttendanceForm />
        } else if (role === 'admin' || role === 'manager') {
          return <AdminAttendanceMonitoring />
        }
        return <AttendanceList role={role} />
      case 'my-attendance':
        if (role === 'mentor') {
          return <MentorAttendanceView />
        }
        return <div className="text-red-600">Bu sahifa faqat mentorlarga mo'lajallangan</div>
      case 'location-verify':
        if (role === 'mentor') {
          return <MentorLocationVerify />
        }
        return <div className="text-red-600">Bu sahifa faqat mentorlarga mo'lajallangan</div>
      case 'payments':
        return <PaymentsPage role={role} />
      case 'schedule':
        return <Schedule role={role} />
      case 'staff':
        return <StaffPage role={role} />
      case 'branches':
        return <BranchesPage role={role} />
      case 'billing':
        return <BillingPage role={role} />
      case 'deleted':
        return <DeletedDataPage role={role} />
      case 'logs':
        return <ActivityLogsPage role={role} />
      case 'verification-monitor':
        if (role === 'admin' || role === 'manager') {
          return <AdminVerificationMonitor />
        }
        return <div className="text-red-600">Bu sahifa faqat admin/manager uchun</div>
      case 'mentor-faces':
        if (role === 'admin') {
          return <MentorFaceManagement />
        }
        return <div className="text-red-600">Bu sahifa faqat admin uchun</div>
      default:
        return <Dashboard role={role} />
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar role={role} onLogout={onLogout} currentPage={currentPage} onPageChange={setCurrentPage} />
      <main className="flex-1 p-3 sm:p-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="text-xs sm:text-sm text-slate-500">{pages[currentPage]?.label || 'Dashboard'}</div>
            <div className="text-lg sm:text-xl font-semibold text-slate-900">{role}</div>
          </div>
        </div>
        {renderPage()}
      </main>
    </div>
  )
}

function CoursesPage({ role }) {
  const [courses, setCourses] = useState([])
  const [mentors, setMentors] = useState([])
  const [branches, setBranches] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [totalLessons, setTotalLessons] = useState('13')
  const [mentorId, setMentorId] = useState('')
  const [selectedBranchId, setSelectedBranchId] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [lessonDays, setLessonDays] = useState([1, 3, 5]) // Array formatida
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:30')
  const [showModal, setShowModal] = useState(false)
  const [courseDetails, setCourseDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(false)
  
  // Tahrirlash uchun state'lar
  const [editingCourse, setEditingCourse] = useState(null)
  const [editName, setEditName] = useState('')
  const [editTotalLessons, setEditTotalLessons] = useState('')
  const [editMentorId, setEditMentorId] = useState('')
  const [editBranchId, setEditBranchId] = useState('')
  const [editRoomId, setEditRoomId] = useState('')
  const [editRooms, setEditRooms] = useState([])
  const [editLessonDays, setEditLessonDays] = useState([]) // Array formatida
  const [editStartTime, setEditStartTime] = useState('')
  const [editEndTime, setEditEndTime] = useState('')

  // Kun nomlari
  const dayOptions = [
    { value: 1, label: 'Dushanba' },
    { value: 2, label: 'Seshanba' },
    { value: 3, label: 'Chorshanba' },
    { value: 4, label: 'Payshanba' },
    { value: 5, label: 'Juma' },
    { value: 6, label: 'Shanba' },
    { value: 7, label: 'Yakshanba' }
  ]

  // Checkbox-ni o'zgartirish
  const toggleDaySelection = (day, isEdit = false) => {
    if (isEdit) {
      setEditLessonDays(prev => 
        prev.includes(day) 
          ? prev.filter(d => d !== day)
          : [...prev, day].sort()
      )
    } else {
      setLessonDays(prev => 
        prev.includes(day) 
          ? prev.filter(d => d !== day)
          : [...prev, day].sort()
      )
    }
  }

  const load = async () => {
    try {
      let coursesRes
      if (role === 'mentor') {
        coursesRes = await api.get('/api/users/me/courses')
      } else {
        coursesRes = await api.get('/api/courses')
      }
      
      const [usersRes, branchesRes] = await Promise.all([
        api.get('/api/users'),
        api.get('/api/branches')
      ])
      setCourses(coursesRes.data)
      const mentorsList = usersRes.data.filter(user => user.role === 'mentor')
      setMentors(mentorsList)
      setBranches(branchesRes.data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Filial tanlaganda xonalarni yuklash
  useEffect(() => {
    const loadRooms = async () => {
      if (selectedBranchId) {
        try {
          const res = await api.get(`/api/rooms/?branch_id=${selectedBranchId}`)
          setRooms(res.data)
          setSelectedRoomId('') // Reset room selection
        } catch (e) {
          console.error('Xonalar yuklanmadi:', e)
          setRooms([])
        }
      } else {
        setRooms([])
        setSelectedRoomId('')
      }
    }
    loadRooms()
  }, [selectedBranchId])

  const addCourse = async () => {
    if (!name || !selectedBranchId || lessonDays.length === 0 || !startTime || !endTime || !selectedRoomId) {
      alert('Barcha maydonlarni to\'ldiring (filial, xona, kunlar, vaqt)')
      return
    }
    
    const branch = branches.find(b => b.id === parseInt(selectedBranchId))
    if (!branch) {
      alert('Filial topilmadi')
      return
    }
    
    try {
      const payload = {
        name,
        price: 0,
        total_lessons: parseInt(totalLessons),
        center: branch.center,
        branch: branch.name,
        lesson_days: lessonDays, // Array format [1,3,5]
        start_time: startTime,
        end_time: endTime,
      }
      if (mentorId) {
        payload.mentor_id = parseInt(mentorId)
      }
      if (selectedRoomId) {
        payload.room_id = parseInt(selectedRoomId)
      }
      await api.post('/api/courses', payload)
      setName('')
      setTotalLessons('13')
      setMentorId('')
      setSelectedBranchId('')
      setSelectedRoomId('')
      setLessonDays([1, 3, 5])
      setStartTime('09:00')
      setEndTime('10:30')
      load()
      alert('Kurs qo\'shildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const showCourseDetails = async (courseId) => {
    setLoadingDetails(true)
    setShowModal(true)
    try {
      const res = await api.get(`/api/courses/${courseId}/details`)
      setCourseDetails(res.data)
    } catch (e) {
      console.error(e)
      setCourseDetails(null)
    }
    setLoadingDetails(false)
  }

  const closeModal = () => {
    setShowModal(false)
    setCourseDetails(null)
  }

  const startEditCourse = async (course, e) => {
    e.stopPropagation() // Modal ochilmasligi uchun
    setEditingCourse(course)
    setEditName(course.name)
    setEditTotalLessons(course.total_lessons.toString())
    setEditMentorId(course.mentor?.id?.toString() || '')
    // String-dan array-ga o'tkazish "1,3,5" -> [1,3,5]
    const daysArray = course.lesson_days 
      ? course.lesson_days.split(',').map(d => parseInt(d.trim())).sort()
      : [1, 3, 5]
    setEditLessonDays(daysArray)
    setEditStartTime(course.start_time || '09:00')
    setEditEndTime(course.end_time || '10:30')
    
    // Filial topish
    const branch = branches.find(b => b.name === course.branch)
    if (branch) {
      setEditBranchId(branch.id.toString())
      // Xonalarni yuklash
      try {
        const res = await api.get(`/api/rooms/?branch_id=${branch.id}`)
        setEditRooms(res.data)
        setEditRoomId(course.room_id?.toString() || '')
      } catch (e) {
        setEditRooms([])
      }
    } else {
      setEditBranchId('')
      setEditRooms([])
      setEditRoomId('')
    }
  }

  const cancelEditCourse = () => {
    setEditingCourse(null)
    setEditName('')
    setEditTotalLessons('')
    setEditMentorId('')
    setEditBranchId('')
    setEditRoomId('')
    setEditRooms([])
    setEditLessonDays([])
    setEditStartTime('')
    setEditEndTime('')
  }

  // Tahrirlashda filial o'zgarganda xonalarni yuklash
  const handleEditBranchChange = async (branchId) => {
    setEditBranchId(branchId)
    setEditRoomId('')
    if (branchId) {
      try {
        const res = await api.get(`/api/rooms/?branch_id=${branchId}`)
        setEditRooms(res.data)
      } catch (e) {
        setEditRooms([])
      }
    } else {
      setEditRooms([])
    }
  }

  const saveEditCourse = async () => {
    if (!editName || !editRoomId) {
      alert('Kurs nomi va xona majburiy')
      return
    }
    
    const branch = branches.find(b => b.id === parseInt(editBranchId))
    
    try {
      await api.put(`/api/courses/${editingCourse.id}`, {
        name: editName,
        total_lessons: parseInt(editTotalLessons),
        mentor_id: editMentorId ? parseInt(editMentorId) : null,
        room_id: editRoomId ? parseInt(editRoomId) : null,
        branch: branch?.name || editingCourse.branch,
        lesson_days: editLessonDays, // Array format [1,3,5]
        start_time: editStartTime,
        end_time: editEndTime,
      })
      alert('Kurs yangilandi!')
      cancelEditCourse()
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const deleteCourse = async (courseId, e) => {
    e.stopPropagation() // Modal ochilmasligi uchun
    if (!confirm('Haqiqatan ham bu kursni o\'chirmoqchimisiz?')) {
      return
    }
    
    try {
      await api.delete(`/api/courses/${courseId}`)
      alert('Kurs o\'chirildi!')
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  return (
    <div className="space-y-4">
      {/* Faqat admin va manager lar kurs yarata oladi */}
      {role !== 'mentor' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Yangi Kurs Qo'shish</h2>
          <div className="space-y-3">
            <input placeholder="Kurs nomi" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
            
            <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={selectedBranchId} onChange={(e) => setSelectedBranchId(e.target.value)}>
              <option value="">Filial tanlang</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.center} - {branch.name}
                </option>
              ))}
            </select>

            {selectedBranchId && (
              <div>
                {rooms.length > 0 ? (
                  <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={selectedRoomId} onChange={(e) => setSelectedRoomId(e.target.value)}>
                    <option value="">Xona tanlang</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.capacity} o'rindiq)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                    ⚠️ Bu filialda xona yo'q. Avval filialga xona qo'shing.
                  </div>
                )}
              </div>
            )}

            {/* Kunlarni tanlash checkboxlari */}
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50">
              <label className="text-sm font-medium text-slate-700 block mb-2">Haftalik kunlar (1-7 orasidan erkin tanlang)</label>
              <div className="grid grid-cols-3 gap-2">
                {dayOptions.map(day => (
                  <label key={day.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lessonDays.includes(day.value)}
                      onChange={() => toggleDaySelection(day.value)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-sm">{day.label} ({day.value})</span>
                  </label>
                ))}
              </div>
              {lessonDays.length === 0 && (
                <p className="text-xs text-red-600 mt-2">Kamida bir kun tanlang</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-600">Boshlanish soati</label>
                <input type="time" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-slate-600">Tugatish soati</label>
                <input type="time" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>

            <input placeholder="Dars soni" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={totalLessons} onChange={(e) => setTotalLessons(e.target.value)} />
            
            <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={mentorId} onChange={(e) => setMentorId(e.target.value)}>
              <option value="">Mentor tanlang (ixtiyoriy)</option>
              {mentors.map((mentor) => (
                <option key={mentor.id} value={mentor.id}>{mentor.full_name}</option>
              ))}
            </select>
            
            <button onClick={addCourse} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Qo'shish</button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">{role === 'mentor' ? 'Mening Kurslarim' : 'Kurslar'}</h2>
        {loading ? <p>Yuklanyapti...</p> : (
          <div className="space-y-2">
            {courses.map((c, index) => (
              <div key={c.id} className="flex justify-between items-center border border-slate-100 rounded-md px-3 py-2 cursor-pointer hover:bg-slate-50" onClick={() => showCourseDetails(c.id)}>
                <div className="flex-1">
                  <span className="font-medium">{index + 1}. {c.name}</span>
                  {c.mentor && <span className="text-sm text-slate-600 block">Mentor: {c.mentor.full_name}</span>}
                  {c.branch && <span className="text-xs text-slate-500 block">Filial: {c.branch}</span>}
                  {c.start_time && c.end_time && (
                    <span className="text-xs text-blue-600 block">
                      Vaqt: {c.start_time?.slice(0,5)} - {c.end_time?.slice(0,5)} | Kunlar: {c.lesson_days}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{c.total_lessons} dars</span>
                  {role === 'admin' && (
                    <>
                      <button 
                        onClick={(e) => startEditCourse(c, e)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-xs font-semibold"
                      >
                        Tahrirlash
                      </button>
                      <button 
                        onClick={(e) => deleteCourse(c.id, e)}
                        className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold"
                      >
                        O'chirish
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Kursni Tahrirlash Modal */}
      {editingCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Kursni Tahrirlash</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Kurs nomi</label>
                <input 
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dars soni</label>
                <input 
                  type="number"
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editTotalLessons} 
                  onChange={(e) => setEditTotalLessons(e.target.value)} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mentor</label>
                <select 
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editMentorId} 
                  onChange={(e) => setEditMentorId(e.target.value)}
                >
                  <option value="">Mentor tanlanmagan</option>
                  {mentors.map((mentor) => (
                    <option key={mentor.id} value={mentor.id}>{mentor.full_name}</option>
                  ))}
                </select>
              </div>
              
              <div className="border-t border-slate-200 pt-3 mt-3">
                <p className="text-sm font-medium text-slate-700 mb-2">Jadval sozlamalari</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Filial</label>
                <select 
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editBranchId} 
                  onChange={(e) => handleEditBranchChange(e.target.value)}
                >
                  <option value="">Filial tanlang</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>{branch.center} - {branch.name}</option>
                  ))}
                </select>
              </div>
              
              {editBranchId && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Xona</label>
                  {editRooms.length > 0 ? (
                    <select 
                      className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                      value={editRoomId} 
                      onChange={(e) => setEditRoomId(e.target.value)}
                    >
                      <option value="">Xona tanlang</option>
                      {editRooms.map((room) => (
                        <option key={room.id} value={room.id}>{room.name} ({room.capacity} o'rindiq)</option>
                      ))}
                    </select>
                  ) : (
                    <div className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                      Bu filialda xona yo'q
                    </div>
                  )}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dars kunlari</label>
                <div className="border border-slate-200 rounded-md p-2 bg-slate-50">
                  <div className="grid grid-cols-3 gap-2">
                    {dayOptions.map(day => (
                      <label key={day.value} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editLessonDays.includes(day.value)}
                          onChange={() => toggleDaySelection(day.value, true)}
                          className="rounded border-slate-300"
                        />
                        <span className="text-sm">{day.label} ({day.value})</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Boshlanish</label>
                  <input 
                    type="time" 
                    className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                    value={editStartTime} 
                    onChange={(e) => setEditStartTime(e.target.value)} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tugash</label>
                  <input 
                    type="time" 
                    className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                    value={editEndTime} 
                    onChange={(e) => setEditEndTime(e.target.value)} 
                  />
                </div>
              </div>
              
              <div className="flex gap-2 pt-2">
                <button 
                  onClick={saveEditCourse}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-green-700"
                >
                  Saqlash
                </button>
                <button 
                  onClick={cancelEditCourse}
                  className="flex-1 bg-slate-500 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-600"
                >
                  Bekor qilish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Kurs tafsilotlari modali */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Kurs Tafsilotlari</h3>
              <button onClick={closeModal} className="text-slate-600 hover:text-slate-800">✕</button>
            </div>
            
            {loadingDetails ? (
              <p>Yuklanyapti...</p>
            ) : courseDetails ? (
              <div className="space-y-6">
                <div>
                  <h4 className="font-semibold text-lg">{courseDetails.course.name}</h4>
                  <p className="text-slate-600">{courseDetails.course.total_lessons} dars</p>
                  {courseDetails.course.mentor && (
                    <p className="text-sm text-slate-600">Mentor: {courseDetails.course.mentor.full_name}</p>
                  )}
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 p-3 rounded-md">
                    <p className="text-sm text-slate-600">Talabalar soni</p>
                    <p className="font-semibold text-lg">{courseDetails.statistics.student_count}</p>
                  </div>
                  
                  <div className="bg-slate-50 p-3 rounded-md">
                    <p className="text-sm text-slate-600">Oxirgi 30 kun tushumi</p>
                    <p className="font-semibold text-lg">{Number(courseDetails.statistics.recent_income).toLocaleString('uz-UZ')} sum</p>
                  </div>
                  
                  <div className="bg-slate-50 p-3 rounded-md">
                    <p className="text-sm text-slate-600">Umumiy tushum</p>
                    <p className="font-semibold text-lg">{Number(courseDetails.statistics.total_income).toLocaleString('uz-UZ')} sum</p>
                  </div>
                </div>

                {/* Kursdagi talabalar ro'yxati */}
                {courseDetails.students && courseDetails.students.length > 0 && (
                  <div>
                    <h5 className="font-semibold mb-3">Kursdagi Talabalar ({courseDetails.students.length})</h5>
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {courseDetails.students.map((student, index) => (
                        <div key={student.id} className="border border-slate-100 rounded-md px-3 py-2 bg-slate-50">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="font-medium">{index + 1}. {student.full_name}</span>
                              <span className="text-sm text-slate-600 ml-2">({student.phone})</span>
                            </div>
                            <div className="text-right text-sm">
                              <div className="text-slate-600">{student.starting_lesson}-darsdan</div>
                              <div className={student.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {Number(student.balance).toLocaleString('uz-UZ')} sum
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p>Xato yuz berdi</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function StudentsPage({ role }) {
  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [courseId, setCourseId] = useState('')
  const [startingLesson, setStartingLesson] = useState('1')
  const [monthlyRate, setMonthlyRate] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [enrollCourseId, setEnrollCourseId] = useState('')
  const [enrollStartingLesson, setEnrollStartingLesson] = useState('1')
  
  // Tahrirlash uchun state'lar
  const [editingStudent, setEditingStudent] = useState(null)
  const [editFullName, setEditFullName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editMonthlyRate, setEditMonthlyRate] = useState('')

  const load = async () => {
    try {
      const [studentsRes, coursesRes] = await Promise.all([
        api.get('/api/students'),
        api.get('/api/courses'),
      ])
      setStudents(studentsRes.data)
      setCourses(coursesRes.data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const addStudent = async () => {
    if (!fullName || !phone || !courseId) {
      alert('Barcha majburiy maydonlarni to\'ldiring')
      return
    }
    
    // Phone validation: +998 bilan boshlanishi va 13 ta belgidan iborat bo'lishi kerak
    if (!phone.startsWith('+998') || phone.length !== 13) {
      alert('Telefon raqami +998 dan boshlanib, jami 13 ta belgidan iborat bo\'lishi kerak')
      return
    }
    
    try {
      await api.post('/api/students', {
        full_name: fullName,
        phone,
        course_id: parseInt(courseId),
        starting_lesson: parseInt(startingLesson),
        monthly_rate: parseFloat(monthlyRate) || 0,
      })
      setFullName('')
      setPhone('')
      setCourseId('')
      setStartingLesson('1')
      setMonthlyRate('')
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
      console.error('Student qoshishda xato:', e)
    }
  }

  const enrollExistingStudent = async () => {
    if (!selectedStudentId || !enrollCourseId) {
      alert('Talaba va kursni tanlang')
      return
    }
    try {
      await api.post(`/api/students/${selectedStudentId}/enroll/${enrollCourseId}`, null, {
        params: { starting_lesson: parseInt(enrollStartingLesson) }
      })
      alert('Talaba kursga yozildi!')
      setSelectedStudentId('')
      setEnrollCourseId('')
      setEnrollStartingLesson('1')
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const deleteStudent = async (studentId) => {
    if (!confirm('Haqiqatan ham bu talabani o\'chirmoqchimisiz? Bu harakatni orqaga qaytarib bo\'lmaydi!')) {
      return
    }
    try {
      await api.delete(`/api/students/${studentId}`)
      alert('Talaba muvaffaqiyatli o\'chirildi!')
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const startEditStudent = (student) => {
    setEditingStudent(student)
    setEditFullName(student.full_name)
    setEditPhone(student.phone)
    setEditMonthlyRate(student.monthly_rate.toString())
  }

  const cancelEdit = () => {
    setEditingStudent(null)
    setEditFullName('')
    setEditPhone('')
    setEditMonthlyRate('')
  }

  const saveEditStudent = async () => {
    if (!editFullName || !editPhone) {
      alert('Ism va telefon raqami majburiy')
      return
    }
    
    if (!editPhone.startsWith('+998') || editPhone.length !== 13) {
      alert('Telefon raqami +998 dan boshlanib, jami 13 ta belgidan iborat bo\'lishi kerak')
      return
    }
    
    try {
      await api.put(`/api/students/${editingStudent.id}`, {
        full_name: editFullName,
        phone: editPhone,
        monthly_rate: parseFloat(editMonthlyRate) || 0,
      })
      alert('Talaba ma\'lumotlari yangilandi!')
      cancelEdit()
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Yangi Talaba Qo'shish</h2>
        <div className="space-y-3">
          <input placeholder="To'liq ismi" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <input placeholder="Telefon raqami (+998901234567)" type="tel" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={phone} onChange={(e) => setPhone(formatPhoneNumber(e.target.value))} />
          <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">Kurs tanlang</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input placeholder="Boshlang'ich dars raqami (1-13)" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={startingLesson} onChange={(e) => setStartingLesson(e.target.value)} />
          <input placeholder="Oylik to'lov (sum)" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={monthlyRate} onChange={(e) => setMonthlyRate(e.target.value)} />
          <button onClick={addStudent} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Qo'shish</button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Talabani Qo'shimcha Kursga Yozish</h2>
        <div className="space-y-3">
          <select 
            className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
            value={selectedStudentId} 
            onChange={(e) => setSelectedStudentId(e.target.value)}
          >
            <option value="">Talaba tanlang</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name} - {s.phone}</option>
            ))}
          </select>
          <select 
            className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
            value={enrollCourseId} 
            onChange={(e) => setEnrollCourseId(e.target.value)}
          >
            <option value="">Kurs tanlang</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input 
            placeholder="Boshlang'ich dars raqami (1-13)" 
            type="number" 
            className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
            value={enrollStartingLesson} 
            onChange={(e) => setEnrollStartingLesson(e.target.value)} 
          />
          <button 
            onClick={enrollExistingStudent} 
            className="w-full bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-blue-700"
          >
            Kursga Yozish
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Talabalar Ro'yxati</h2>
        {loading ? <p>Yuklanyapti...</p> : (
          <div className="overflow-y-auto max-h-80 space-y-2 pr-2">
            {students.map((s, index) => (
              <div key={s.id} className="border border-slate-100 rounded-md px-3 py-2 space-y-1">
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <span className="font-medium">{index + 1}. {s.full_name}</span>
                    <span className="text-sm text-slate-600 ml-2">{s.phone}</span>
                    <div className="text-sm mt-1 space-y-0.5">
                      <div className="flex gap-4 flex-wrap">
                        <span className={s.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                          Balans: {Number(s.balance).toLocaleString('uz-UZ')} sum
                        </span>
                        <span className="text-blue-600">
                          Oylik to'lov: {Number(s.monthly_rate).toLocaleString('uz-UZ')} sum
                        </span>
                      </div>
                      {s.created_at && (
                        <div className="text-xs text-slate-500">
                          Qo'shilgan: {new Date(new Date(s.created_at).getTime() + 5 * 60 * 60 * 1000).toLocaleString('uz-UZ', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      )}
                      {s.first_payment ? (
                        <div className="text-xs text-emerald-600">
                          Birinchi to'lov: {Number(s.first_payment.amount).toLocaleString('uz-UZ')} sum 
                          ({new Date(new Date(s.first_payment.created_at).getTime() + 5 * 60 * 60 * 1000).toLocaleDateString('uz-UZ')})
                          {s.first_payment.method && ` - ${s.first_payment.method === 'cash' ? 'Naqd' : s.first_payment.method === 'card' ? 'Karta' : 'Bank'}`}
                        </div>
                      ) : (
                        <div className="text-xs text-orange-500">Birinchi to'lov hali qilinmagan</div>
                      )}
                    </div>
                  </div>
                  {role === 'admin' && (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => startEditStudent(s)}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-xs font-semibold"
                        title="Talabani tahrirlash"
                      >
                        Tahrirlash
                      </button>
                      <button 
                        onClick={() => deleteStudent(s.id)}
                        className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold"
                        title="Talabani o'chirish"
                      >
                        O'chirish
                      </button>
                    </div>
                  )}
                  {role === 'manager' && (
                    <button 
                      onClick={() => deleteStudent(s.id)}
                      className="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold"
                      title="Talabani o'chirish"
                    >
                      O'chirish
                    </button>
                  )}
                </div>
                {s.enrollments && s.enrollments.length > 0 && (
                  <div className="text-xs text-slate-500">
                    Kurslar: {s.enrollments.map(e => `${e.course_name} (${e.starting_lesson}-dars)`).join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tahrirlash Modal */}
      {editingStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-semibold mb-4">Talabani Tahrirlash</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">To'liq ismi</label>
                <input 
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editFullName} 
                  onChange={(e) => setEditFullName(e.target.value)} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Telefon raqami</label>
                <input 
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editPhone} 
                  onChange={(e) => setEditPhone(formatPhoneNumber(e.target.value))} 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Oylik to'lov (sum)</label>
                <input 
                  type="number"
                  className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                  value={editMonthlyRate} 
                  onChange={(e) => setEditMonthlyRate(e.target.value)} 
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button 
                  onClick={saveEditStudent}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-green-700"
                >
                  Saqlash
                </button>
                <button 
                  onClick={cancelEdit}
                  className="flex-1 bg-slate-500 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-600"
                >
                  Bekor qilish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function PaymentsPage({ role }) {
  const [payments, setPayments] = useState([])
  const [deletedPayments, setDeletedPayments] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [studentId, setStudentId] = useState('')
  const [courseId, setCourseId] = useState('')  // Kurs tanlash
  const [studentCourses, setStudentCourses] = useState([])  // Tanlangan talabaning kurslari
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [showDeleted, setShowDeleted] = useState(false)
  const [historyPayment, setHistoryPayment] = useState(null)
  
  // Tahrirlash uchun state
  const [editingPayment, setEditingPayment] = useState(null)
  const [editAmount, setEditAmount] = useState('')
  const [editMethod, setEditMethod] = useState('cash')

  const load = async () => {
    try {
      console.log('📥 Load started, role:', role)
      const [paymentsRes, studentsRes, profileRes] = await Promise.all([
        api.get('/api/payments'),
        api.get('/api/students'),
        api.get('/api/users/profile'),
      ])
      console.log('📊 Payments response:', paymentsRes.data)
      console.log('👥 Students response:', studentsRes.data)
      setPayments(paymentsRes.data)
      
      // Barcha rollar uchun barcha talabalarni ko'rsatish
      console.log('👤 Barcha talabalarni ko\'rsatish')
      setStudents(studentsRes.data)
      
      // O'chirilgan to'lovlarni yuklash (admin uchun)
      if (role === 'admin') {
        try {
          const deletedRes = await api.get('/api/payments/deleted')
          console.log('🗑️ Deleted payments:', deletedRes.data)
          setDeletedPayments(deletedRes.data)
        } catch (e) {
          console.error('❌ Deleted payments error:', e.response?.data?.detail || e.message)
        }
      }
    } catch (e) {
      console.error('❌ Load error:', e.response?.data?.detail || e.message)
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Talaba tanlaganda uning kurslarini yuklash
  const handleStudentChange = async (e) => {
    const selectedStudentId = e.target.value
    setStudentId(selectedStudentId)
    setCourseId('')
    setStudentCourses([])
    
    if (selectedStudentId) {
      try {
        // Talabaning kurslarini olish
        const res = await api.get(`/api/students/${selectedStudentId}/courses`)
        setStudentCourses(res.data || [])
        
        // Agar bitta kurs bo'lsa, avtomatik tanlash
        if (res.data && res.data.length === 1) {
          setCourseId(res.data[0].id.toString())
        }
      } catch (e) {
        console.error('Kurslarni yuklashda xato:', e)
        setStudentCourses([])
      }
    }
  }

  const addPayment = async () => {
    if (!studentId || !amount) {
      alert('Talaba va summa tanlang')
      return
    }
    
    // Agar bir nechta kurs bo'lsa va kurs tanlanmagan bo'lsa
    if (studentCourses.length > 1 && !courseId) {
      alert('Talaba bir nechta kursga yozilgan. Qaysi kurs uchun to\'lov qilayotganingizni tanlang.')
      return
    }
    
    try {
      const payload = {
        student_id: parseInt(studentId),
        amount: parseFloat(amount),
        method,
      }
      
      // Agar kurs tanlangan bo'lsa, qo'shish
      if (courseId) {
        payload.course_id = parseInt(courseId)
      }
      
      await api.post('/api/payments', payload)
      
      // Tanlangan talabaning ma'lumotlarini yangilash
      if (studentId) {
        try {
          const updatedStudentRes = await api.get(`/api/students/${studentId}`)
          const updatedStudent = updatedStudentRes.data
          
          // Students ro'yxatidagi mos talabani yangilash
          setStudents(prev => prev.map(s => 
            s.id === parseInt(studentId) ? updatedStudent : s
          ))
          
          // Agar tanlangan talaba bo'lsa, uning kurslarini ham yangilash
          if (studentId) {
            await handleStudentChange({ target: { value: studentId } })
          }
        } catch (e) {
          console.error('Talaba ma\'lumotlarini yangilashda xato:', e)
        }
      }
      
      setStudentId('')
      setCourseId('')
      setStudentCourses([])
      setAmount('')
      setMethod('cash')
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    window.location.reload()
  }

  // Tahrirlashni boshlash
  const startEditPayment = (payment) => {
    setEditingPayment(payment)
    setEditAmount(payment.amount.toString())
    setEditMethod(payment.method)
  }

  // Tahrirlashni bekor qilish
  const cancelEditPayment = () => {
    setEditingPayment(null)
    setEditAmount('')
    setEditMethod('cash')
  }

  // Tahrirlashni saqlash
  const saveEditPayment = async () => {
    if (!editAmount) {
      alert('Summa kiriting')
      return
    }
    try {
      await api.put(`/api/payments/${editingPayment.id}`, {
        amount: parseFloat(editAmount),
        method: editMethod,
      })
      cancelEditPayment()
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // To'lovni o'chirish
  const deletePayment = async (paymentId) => {
    if (!confirm("Bu to'lovni o'chirishni xohlaysizmi? Talaba balansidan summa ayiriladi.")) return
    try {
      await api.delete(`/api/payments/${paymentId}`)
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // O'chirilgan to'lovni tiklash
  const restorePayment = async (paymentId) => {
    try {
      await api.post(`/api/payments/${paymentId}/restore`)
      load()
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">To'lov Qabul Qilish</h2>
        <div className="space-y-3">
          <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={studentId} onChange={handleStudentChange}>
            <option value="">
              {loading ? 'Talabalar yuklanyapti...' : students.length === 0 ? 'Talabalar yo\'q' : 'Talaba tanlang'}
            </option>
            {students.map((s) => {
              const balanceColor = s.balance < 0 ? '🔴' : s.balance === 0 ? '🟢' : '🔵'
              return (
                <option key={s.id} value={s.id}>
                  {s.full_name} {balanceColor} Balans: {Number(s.balance).toLocaleString('uz-UZ')} sum
                </option>
              )
            })}
          </select>
          
          {/* Kurs tanlash - agar talaba bir nechta kursga yozilgan bo'lsa */}
          {studentId && studentCourses.length > 0 && (
            <div className="space-y-2">
              <select 
                className={`w-full border rounded-md px-3 py-2 text-sm ${studentCourses.length > 1 ? 'border-orange-300 bg-orange-50' : 'border-slate-200'}`}
                value={courseId} 
                onChange={(e) => setCourseId(e.target.value)}
              >
                {studentCourses.length > 1 && <option value="">Kurs tanlang (majburiy)</option>}
                {studentCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - {c.balance < 0 ? `Qarz: ${Math.abs(c.balance).toLocaleString('uz-UZ')}` : `To'langan`} sum
                  </option>
                ))}
              </select>
              
              {/* Tanlangan kurs uchun qarz ma'lumoti */}
              {courseId && studentCourses.find(c => c.id === parseInt(courseId)) && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-sm">
                  {(() => {
                    const selectedCourse = studentCourses.find(c => c.id === parseInt(courseId))
                    return (
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Kurs:</span>
                          <span className="font-medium">{selectedCourse.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Hisoblangan summa:</span>
                          <span className="font-medium">{selectedCourse.debt?.toLocaleString('uz-UZ')} sum</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">To'langan:</span>
                          <span className="font-medium text-green-600">{selectedCourse.paid?.toLocaleString('uz-UZ')} sum</span>
                        </div>
                        <div className="flex justify-between border-t pt-1 mt-1">
                          <span className="text-slate-600 font-medium">Qarz:</span>
                          <span className={`font-bold ${selectedCourse.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {selectedCourse.balance < 0 ? Math.abs(selectedCourse.balance).toLocaleString('uz-UZ') : 0} sum
                          </span>
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>
          )}
          {studentId && studentCourses.length > 1 && !courseId && (
            <p className="text-xs text-orange-600">⚠️ Talaba {studentCourses.length} ta kursga yozilgan. Qaysi kurs uchun to'lov ekanini tanlang.</p>
          )}
          
          <input placeholder="Summa" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Naqd</option>
            <option value="card">Karta</option>
          </select>
          <button onClick={addPayment} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Qo'shish</button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">To'lovlar Tarixi</h2>
          {role === 'admin' && deletedPayments.length > 0 && (
            <button 
              onClick={() => setShowDeleted(!showDeleted)}
              className="text-sm text-red-600 hover:text-red-800"
            >
              {showDeleted ? 'Faol to\'lovlar' : `O'chirilganlar (${deletedPayments.length})`}
            </button>
          )}
        </div>
        {loading ? <p>Yuklanyapti...</p> : (
          <div className="overflow-y-auto max-h-80 space-y-2 pr-2">
            {(showDeleted ? deletedPayments : payments).map((p, index) => (
              <div key={p.id} className={`border rounded-md px-3 py-2 ${showDeleted ? 'border-red-200 bg-red-50' : 'border-slate-100'}`}>
                <div className="flex justify-between items-center">
                  <div>
                    <span>{index + 1}. {p.student?.full_name || `Student #${p.student_id}`}</span>
                    {p.course && (
                      <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{p.course.name}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{Number(p.amount).toLocaleString('uz-UZ')} sum ({p.method === 'cash' ? 'Naqd' : 'Karta'})</span>
                    {role === 'admin' && !showDeleted && (
                      <>
                        <button 
                          onClick={() => startEditPayment(p)}
                          className="text-blue-600 hover:text-blue-800 text-xs"
                          title="Tahrirlash"
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => deletePayment(p.id)}
                          className="text-red-600 hover:text-red-800 text-xs"
                          title="O'chirish"
                        >
                          🗑️
                        </button>
                      </>
                    )}
                    {role === 'admin' && showDeleted && (
                      <button 
                        onClick={() => restorePayment(p.id)}
                        className="text-green-600 hover:text-green-800 text-xs"
                        title="Tiklash"
                      >
                        ♻️ Tiklash
                      </button>
                    )}
                    {role === 'admin' && p.history && p.history.length > 0 && (
                      <button 
                        onClick={() => setHistoryPayment(p)}
                        className="text-purple-600 hover:text-purple-800 text-xs"
                        title="Tarix"
                      >
                        📋
                      </button>
                    )}
                  </div>
                </div>
                {(role === 'admin' || role === 'manager' || role === 'mentor') && p.created_by_user && (
                  <div className="text-xs text-slate-500 mt-1">
                    {p.created_by_user.full_name} ({p.created_by_user.role}) • {new Date(new Date(p.created_at).getTime() + 5 * 60 * 60 * 1000).toLocaleString('uz-UZ', {
                      year: 'numeric',
                      month: '2-digit', 
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                )}
                {p.edited_by_user && (
                  <div className="text-xs text-orange-600 mt-1 italic">
                    Tahrirlangan: {p.edited_by_user.full_name} • {new Date(new Date(p.edited_at).getTime() + 5 * 60 * 60 * 1000).toLocaleString('uz-UZ', {
                      year: 'numeric',
                      month: '2-digit', 
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                )}
                {showDeleted && p.deleted_by_user && (
                  <div className="text-xs text-red-600 mt-1 italic">
                    O'chirgan: {p.deleted_by_user.full_name} • {new Date(new Date(p.deleted_at).getTime() + 5 * 60 * 60 * 1000).toLocaleString('uz-UZ', {
                      year: 'numeric',
                      month: '2-digit', 
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tahrirlash modali */}
      {editingPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-semibold mb-4">To'lovni Tahrirlash</h3>
            <div className="space-y-3">
              <div className="text-sm text-slate-600 mb-2">
                Talaba: <span className="font-semibold">{editingPayment.student?.full_name}</span>
              </div>
              <input 
                type="number"
                placeholder="Summa" 
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                value={editAmount} 
                onChange={(e) => setEditAmount(e.target.value)} 
              />
              <select 
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
                value={editMethod} 
                onChange={(e) => setEditMethod(e.target.value)}
              >
                <option value="cash">Naqd</option>
                <option value="card">Karta</option>
              </select>
              <div className="flex gap-2 mt-4">
                <button 
                  onClick={saveEditPayment}
                  className="flex-1 bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800"
                >
                  Saqlash
                </button>
                <button 
                  onClick={cancelEditPayment}
                  className="flex-1 bg-slate-100 text-slate-700 px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-200"
                >
                  Bekor qilish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zaxira tarix modali */}
      {historyPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-semibold mb-4">To'lov Tarixi (Zaxira)</h3>
            <div className="text-sm text-slate-600 mb-3">
              Talaba: <span className="font-semibold">{historyPayment.student?.full_name}</span>
            </div>
            <div className="text-sm mb-3 p-2 bg-green-50 rounded border border-green-200">
              <div className="font-semibold text-green-800">Joriy holat:</div>
              <div>{Number(historyPayment.amount).toLocaleString('uz-UZ')} sum ({historyPayment.method === 'cash' ? 'Naqd' : 'Karta'})</div>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {historyPayment.history.map((h, idx) => (
                <div key={h.id} className={`p-2 rounded border text-sm ${h.action === 'delete' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
                  <div className="flex justify-between">
                    <span className="font-semibold">{h.action === 'delete' ? 'O\'chirilgan' : 'Tahrirlangan'}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(new Date(h.created_at).getTime() + 5 * 60 * 60 * 1000).toLocaleString('uz-UZ', {
                        month: '2-digit', 
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <div>Oldingi: {Number(h.old_amount).toLocaleString('uz-UZ')} sum ({h.old_method === 'cash' ? 'Naqd' : 'Karta'})</div>
                  {h.changed_by_user && (
                    <div className="text-xs text-slate-500">Kim: {h.changed_by_user.full_name}</div>
                  )}
                </div>
              ))}
            </div>
            <button 
              onClick={() => setHistoryPayment(null)}
              className="w-full mt-4 bg-slate-100 text-slate-700 px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-200"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function BranchesPage({ role: userRole }) {
  const [branches, setBranches] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [center, setCenter] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [rooms, setRooms] = useState([{ name: '', capacity: 30 }]) // Xonalar ro'yxati
  
  // Tahrirlash uchun state'lar
  const [editingBranch, setEditingBranch] = useState(null)
  const [editName, setEditName] = useState('')
  const [editCenter, setEditCenter] = useState('')
  const [editAddress, setEditAddress] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editLatitude, setEditLatitude] = useState('')
  const [editLongitude, setEditLongitude] = useState('')
  const [branchRooms, setBranchRooms] = useState([])
  const [showEditModal, setShowEditModal] = useState(false)

  // Xona qo'shish
  const addRoom = () => {
    setRooms([...rooms, { name: '', capacity: 30 }])
  }

  // Xona o'chirish
  const removeRoom = (index) => {
    if (rooms.length > 1) {
      setRooms(rooms.filter((_, i) => i !== index))
    }
  }

  // Xona ma'lumotini yangilash
  const updateRoom = (index, field, value) => {
    const newRooms = [...rooms]
    newRooms[index][field] = field === 'capacity' ? parseInt(value) || 30 : value
    setRooms(newRooms)
  }

  const loadBranches = async () => {
    try {
      const [branchesRes, statsRes] = await Promise.all([
        api.get('/api/branches'),
        api.get('/api/analytics/branches')
      ])
      setBranches(branchesRes.data)
      setStats(statsRes.data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBranches()
  }, [])

  const addBranch = async () => {
    if (!name || !center) {
      alert('Filial nomi va O\'quv markazi majburiy')
      return
    }

    if (userRole !== 'admin') {
      alert('Faqat admin filial yarata oladi')
      return
    }
    
    // Phone validation: majburiy va format tekshiring
    if (!phone || !phone.startsWith('+998') || phone.length !== 13) {
      alert('Telefon raqami majburiy va +998 dan boshlanib, jami 13 ta belgidan iborat bo\'lishi kerak')
      return
    }

    // Xonalar validatsiyasi
    const validRooms = rooms.filter(r => r.name.trim() !== '')
    if (validRooms.length === 0) {
      alert('Kamida bitta xona nomini kiriting')
      return
    }

    try {
      await api.post('/api/branches', {
        name,
        center,
        address,
        phone: phone,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        rooms: validRooms  // Xonalar ro'yxati
      })
      setName('')
      setCenter('')
      setAddress('')
      setPhone('')
      setLatitude('')
      setLongitude('')
      setRooms([{ name: '', capacity: 30 }])  // Reset rooms
      loadBranches()
      alert(`Filial va ${validRooms.length} ta xona qo'shildi!`)
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const deleteBranch = async (branchId) => {
    if (!window.confirm('Filialni o\'chirmoqchimisiz?')) return

    try {
      await api.delete(`/api/branches/${branchId}`)
      loadBranches()
      alert('Filial o\'chirildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // Filialni tahrirlash uchun ochish
  const openEditModal = async (branch) => {
    setEditingBranch(branch)
    setEditName(branch.name)
    setEditCenter(branch.center)
    setEditAddress(branch.address || '')
    setEditPhone(branch.phone || '')
    setEditLatitude(branch.latitude ? String(branch.latitude) : '')
    setEditLongitude(branch.longitude ? String(branch.longitude) : '')
    
    // Xonalarni yuklash
    try {
      const res = await api.get(`/api/branches/${branch.id}/rooms`)
      setBranchRooms(res.data || [])
    } catch (e) {
      setBranchRooms([])
    }
    
    setShowEditModal(true)
  }

  // Filialni saqlash
  const saveBranchEdit = async () => {
    if (!editName || !editCenter) {
      alert('Filial nomi va O\'quv markazi majburiy')
      return
    }

    try {
      await api.put(`/api/branches/${editingBranch.id}`, {
        name: editName,
        center: editCenter,
        address: editAddress || null,
        phone: editPhone || null,
        latitude: editLatitude ? parseFloat(editLatitude) : null,
        longitude: editLongitude ? parseFloat(editLongitude) : null
      })
      
      setShowEditModal(false)
      setEditingBranch(null)
      loadBranches()
      alert('Filial muvaffaqiyatli yangilandi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // Xona qo'shish
  const addRoomToBranch = async () => {
    const roomName = prompt('Yangi xona nomini kiriting:')
    if (!roomName) return
    
    const capacity = prompt('Xona sig\'imini kiriting:', '30')
    
    try {
      await api.post('/api/rooms/', {
        name: roomName,
        branch_id: editingBranch.id,
        capacity: parseInt(capacity) || 30
      })
      
      // Xonalarni qayta yuklash
      const res = await api.get(`/api/branches/${editingBranch.id}/rooms`)
      setBranchRooms(res.data || [])
      alert('Xona qo\'shildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // Xonani tahrirlash
  const editRoom = async (room) => {
    const newName = prompt('Xona nomini kiriting:', room.name)
    if (!newName) return
    
    const newCapacity = prompt('Xona sig\'imini kiriting:', room.capacity)
    
    try {
      await api.put(`/api/rooms/${room.id}`, {
        name: newName,
        capacity: parseInt(newCapacity) || room.capacity
      })
      
      // Xonalarni qayta yuklash
      const res = await api.get(`/api/branches/${editingBranch.id}/rooms`)
      setBranchRooms(res.data || [])
      alert('Xona yangilandi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  // Xonani o'chirish
  const deleteRoom = async (roomId) => {
    if (!window.confirm('Xonani o\'chirmoqchimisiz?')) return
    
    try {
      await api.delete(`/api/rooms/${roomId}`)
      
      // Xonalarni qayta yuklash
      const res = await api.get(`/api/branches/${editingBranch.id}/rooms`)
      setBranchRooms(res.data || [])
      alert('Xona o\'chirildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  return (
    <div className="space-y-4">
      {/* Faqat admin filial yarata oladi */}
      {userRole === 'admin' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Yangi Filial Qo'shish</h2>
          <div className="space-y-3">
            <input 
              placeholder="Filial nomi (masalan: Markazi filiali)" 
              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
            <input 
              placeholder="O'quv markazi nomini kiriting" 
              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
              value={center} 
              onChange={(e) => setCenter(e.target.value)} 
            />
            <input 
              placeholder="Manzil (ixtiyoriy)" 
              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
              value={address} 
              onChange={(e) => setAddress(e.target.value)} 
            />
            <input 
              placeholder="Telefon raqami (+998901234567)" 
              type="tel"
              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" 
              value={phone} 
              onChange={(e) => setPhone(formatPhoneNumber(e.target.value))} 
            />
            
            {/* Geolokatsiya bo'limi */}
            <div className="border border-slate-200 rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-slate-700">📍 Geolokatsiya (Mentor tasdiqlash uchun)</h3>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          setLatitude(pos.coords.latitude.toFixed(6))
                          setLongitude(pos.coords.longitude.toFixed(6))
                        },
                        (err) => alert('Joylashuvni aniqlab bo\'lmadi: ' + err.message)
                      )
                    } else {
                      alert('Brauzeringiz geolokatsiyani qo\'llab-quvvatlamaydi')
                    }
                  }}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  🎯 Joriy joylashuvni olish
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  placeholder="Kenglik (latitude) - masalan: 41.311081"
                  type="number"
                  step="0.000001"
                  className="flex-1 border border-slate-200 rounded-md px-3 py-2 text-sm"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
                <input
                  placeholder="Uzunlik (longitude) - masalan: 69.240562"
                  type="number"
                  step="0.000001"
                  className="flex-1 border border-slate-200 rounded-md px-3 py-2 text-sm"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>
              <p className="text-xs text-slate-500">Mentorlar darsni boshlashda 100 metr radiusda bo'lishi kerak</p>
            </div>
            
            {/* Xonalar bo'limi */}
            <div className="border border-slate-200 rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-slate-700">Xonalar</h3>
                <button
                  type="button"
                  onClick={addRoom}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Xona qo'shish
                </button>
              </div>
              
              {rooms.map((room, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    placeholder={`Xona nomi (masalan: ${101 + index})`}
                    className="flex-1 border border-slate-200 rounded-md px-3 py-2 text-sm"
                    value={room.name}
                    onChange={(e) => updateRoom(index, 'name', e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Sig'imi"
                    className="w-20 border border-slate-200 rounded-md px-3 py-2 text-sm"
                    value={room.capacity}
                    onChange={(e) => updateRoom(index, 'capacity', e.target.value)}
                    min="1"
                    max="100"
                  />
                  {rooms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRoom(index)}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
              <p className="text-xs text-slate-500">Har bir xona uchun nom va sig'imini kiriting</p>
            </div>

            <button 
              onClick={addBranch} 
              className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800"
            >
              Qo'shish
            </button>
          </div>
        </div>
      )}

      {/* Filiallar ro'yxati */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Filiallar</h2>
        
        {/* Umumiy statistika */}
        {stats && stats.total && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 p-4 bg-slate-50 rounded-lg">
            <StatCard title="Jami tushum" value={`${Number(stats.total.total_income).toLocaleString('uz-UZ')} sum`} />
            <StatCard title="Jami qarzi" value={`${Number(stats.total.total_debt).toLocaleString('uz-UZ')} sum`} />
            <StatCard title="Jami talabalar" value={stats.total.active_students} />
            <StatCard title="Jami kurslar" value={stats.total.total_courses} />
          </div>
        )}

        {/* Filial uchun alohida statistika */}
        {stats && stats.branches && stats.branches.length > 0 && (
          <div className="mb-6 space-y-3">
            <h3 className="font-semibold text-slate-900 mb-3">Filiallar bo'yicha statistika:</h3>
            {stats.branches.map((branch, index) => (
              <div key={index} className="bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-slate-900 mb-2">{index + 1}. {branch.branch_name}</p>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-sm">
                  <div>
                    <p className="text-slate-600">Kurslar</p>
                    <p className="font-semibold text-slate-900">{branch.courses_count}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Talabalar</p>
                    <p className="font-semibold text-slate-900">{branch.students_count}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Jami tushum</p>
                    <p className="font-semibold text-green-600">{Number(branch.total_income).toLocaleString('uz-UZ')} sum</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Mentor daromadi</p>
                    <p className="font-semibold text-blue-600">{Number(branch.mentor_income).toLocaleString('uz-UZ')} sum</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Sof foyda</p>
                    <p className="font-semibold text-emerald-600">{Number(branch.net_profit).toLocaleString('uz-UZ')} sum</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Qarzi</p>
                    <p className="font-semibold text-red-600">{Number(branch.total_debt).toLocaleString('uz-UZ')} sum</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <p>Yuklanyapti...</p>
        ) : branches.length === 0 ? (
          <p className="text-slate-600">Filiallar mavjud emas</p>
        ) : (
          <div className="space-y-2">
            {branches.map((branch, index) => (
              <div 
                key={branch.id} 
                className="flex justify-between items-center border border-slate-100 rounded-md px-3 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium">{index + 1}. {branch.name}</p>
                  <p className="text-sm text-slate-600">{branch.center}</p>
                  {branch.address && <p className="text-xs text-slate-500">Manzil: {branch.address}</p>}
                  {branch.phone && <p className="text-xs text-slate-500">Tel: {branch.phone}</p>}
                  {branch.latitude && branch.longitude ? (
                    <p className="text-xs text-green-600">📍 Geolokatsiya: {branch.latitude}, {branch.longitude}</p>
                  ) : (
                    <p className="text-xs text-orange-500">⚠️ Geolokatsiya belgilanmagan</p>
                  )}
                </div>
                {userRole === 'admin' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(branch)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium px-2 py-1 hover:bg-blue-50 rounded"
                    >
                      Tahrirlash
                    </button>
                    <button
                      onClick={() => deleteBranch(branch.id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium px-2 py-1 hover:bg-red-50 rounded"
                    >
                      O'chirish
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tahrirlash Modal */}
      {showEditModal && editingBranch && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Filialni tahrirlash</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-3">
              <input
                placeholder="Filial nomi"
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <input
                placeholder="O'quv markazi"
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                value={editCenter}
                onChange={(e) => setEditCenter(e.target.value)}
              />
              <input
                placeholder="Manzil"
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
              />
              <input
                placeholder="Telefon"
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
                value={editPhone}
                onChange={(e) => setEditPhone(formatPhoneNumber(e.target.value))}
              />
              
              {/* Geolokatsiya */}
              <div className="border border-slate-200 rounded-lg p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-slate-700">📍 Geolokatsiya</h4>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            setEditLatitude(pos.coords.latitude.toFixed(6))
                            setEditLongitude(pos.coords.longitude.toFixed(6))
                          },
                          (err) => alert('Joylashuvni aniqlab bo\'lmadi: ' + err.message)
                        )
                      } else {
                        alert('Brauzeringiz geolokatsiyani qo\'llab-quvvatlamaydi')
                      }
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    🎯 Joriy joylashuvni olish
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    placeholder="Kenglik (latitude)"
                    type="number"
                    step="0.000001"
                    className="flex-1 border border-slate-200 rounded-md px-3 py-2 text-sm"
                    value={editLatitude}
                    onChange={(e) => setEditLatitude(e.target.value)}
                  />
                  <input
                    placeholder="Uzunlik (longitude)"
                    type="number"
                    step="0.000001"
                    className="flex-1 border border-slate-200 rounded-md px-3 py-2 text-sm"
                    value={editLongitude}
                    onChange={(e) => setEditLongitude(e.target.value)}
                  />
                </div>
              </div>

              {/* Xonalar */}
              <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-slate-700">🚪 Xonalar</h4>
                  <button
                    onClick={addRoomToBranch}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    + Xona qo'shish
                  </button>
                </div>
                {branchRooms.length === 0 ? (
                  <p className="text-sm text-slate-500">Xonalar yo'q</p>
                ) : (
                  <div className="space-y-1">
                    {branchRooms.map((room) => (
                      <div key={room.id} className="flex justify-between items-center bg-slate-50 rounded px-2 py-1">
                        <span className="text-sm">{room.name} (sig'imi: {room.capacity})</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => editRoom(room)}
                            className="text-xs text-blue-600 hover:text-blue-800"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => deleteRoom(room.id)}
                            className="text-xs text-red-600 hover:text-red-800"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  onClick={saveBranchEdit}
                  className="flex-1 bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800"
                >
                  Saqlash
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


function StaffPage({ role: userRole }) {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('mentor')
  const [mentorShare, setMentorShare] = useState('40')
  const [selectedStaffId, setSelectedStaffId] = useState(null)
  const [staffDetail, setStaffDetail] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [editFullName, setEditFullName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editMentorShare, setEditMentorShare] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [showPasswordSection, setShowPasswordSection] = useState(false)

  const loadStaff = async () => {
    try {
      const res = await api.get('/api/users')
      setStaff(res.data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadStaff()
  }, [])

  const addStaff = async () => {
    if (!email || !fullName || !password) {
      alert('Email, ismi va parol majburiy')
      return
    }
    
    // Phone validation: Telefon kiritilgan bo'lsa +998XXXXXXXXX format bo'lishi kerak
    if (phone && phone.trim() && (!phone.startsWith('+998') || phone.length !== 13)) {
      alert('Telefon raqami +998 dan boshlanib, jami 13 ta belgidan iborat bo\'lishi kerak')
      return
    }
    
    try {
      const payload = {
        email,
        full_name: fullName,
        password,
        role,
        phone: phone || null,
        ...(role === 'mentor' && { mentor_share: parseFloat(mentorShare) / 100 }),
      }
      await api.post('/api/auth/users', payload)
      alert('Xodim qo\'shildi!')
      setEmail('')
      setFullName('')
      setPhone('')
      setPassword('')
      setRole('mentor')
      setMentorShare('40')
      loadStaff()
    } catch (e) {
      let errorMsg = 'Noma\'lum xato'
      
      if (e.response?.data?.detail) {
        errorMsg = e.response.data.detail
      } else if (e.response?.status === 400) {
        errorMsg = 'Email allaqachon ro\'yxatdan o\'tgan yoki format xato'
      } else if (e.message === 'Network Error') {
        errorMsg = 'Backend bilan bog\'lanib bo\'lmadi - backend ishlapti yoki port xato'
      } else {
        errorMsg = e.message
      }
      
      alert('Xato: ' + errorMsg)
      console.error('Staff qoshishda xato:', e)
    }
  }

  const deleteStaff = async (staffId) => {
    if (!window.confirm('Xodimni o\'chirmoqchimisiz?')) return
    try {
      await api.delete(`/api/users/${staffId}`)
      alert('Xodim o\'chirildi')
      // agar hozirgi ko'rsatilgan xodim shu bo'lsa qayta yuklash
      if (selectedStaffId === staffId) {
        setSelectedStaffId(null)
        setStaffDetail(null)
      }
      loadStaff()
    } catch (e) {
      console.error('Delete staff error:', e)
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const loadStaffDetail = async (staffId) => {
    try {
      const res = await api.get(`/api/users/${staffId}`)
      setStaffDetail(res.data)
      setEditFullName(res.data.full_name)
      setEditPhone(res.data.phone || '')
      setEditEmail(res.data.email || '')
      setEditMentorShare(res.data.mentor_share * 100)
      setSelectedStaffId(staffId)
      setEditMode(false)
    } catch (e) {
      alert('Xato: ' + e.message)
    }
  }

  const updateStaffDetail = async () => {
    // Phone validation - telefon kiritilgan bo'lsa to'g'ri format bo'lishi kerak
    if (editPhone && editPhone.trim() && (!editPhone.startsWith('+998') || editPhone.length !== 13)) {
      alert('Telefon raqami +998 dan boshlanib, jami 13 ta belgidan iborat bo\'lishi kerak')
      return
    }
    
    try {
      const payload = {
        full_name: editFullName || null,
        phone: editPhone || null,
        email: editEmail || null,
      }
      
      // Agar mentor bo'lsa mentor_share jo'nat
      if (editMentorShare !== undefined && editMentorShare !== null && editMentorShare !== '') {
        payload.mentor_share = parseFloat(editMentorShare) / 100
      }
      
      console.log('Sending payload:', payload)
      
      const res = await api.put(`/api/users/${selectedStaffId}`, payload)
      // State-ni bevosita response bilan yangilash
      setStaffDetail(res.data)
      setEditFullName(res.data.full_name)
      setEditPhone(res.data.phone || '')
      setEditEmail(res.data.email || '')
      setEditMentorShare(res.data.mentor_share ? res.data.mentor_share * 100 : 0)
      setEditMode(false)
      loadStaff()
      // Reload-dan keyin alert
      setTimeout(() => alert('O\'zgartirildi!'), 100)
    } catch (e) {
      let errorMsg = 'Noma\'lum xato'
      if (e.response?.data?.detail) {
        errorMsg = e.response.data.detail
      } else if (e.response?.data) {
        errorMsg = JSON.stringify(e.response.data)
      } else if (e.message) {
        errorMsg = e.message
      }
      console.error('Update error:', e)
      alert('Xato: ' + errorMsg)
    }
  }

  const changePassword = async () => {
    if (!editPassword || editPassword.length < 6) {
      alert('Parol kamida 6 ta belgidan iborat bo\'lishi kerak')
      return
    }
    
    try {
      await api.put(`/api/users/${selectedStaffId}/change-password`, {
        new_password: editPassword
      })
      alert('Parol o\'zgartirildi!')
      setEditPassword('')
      setShowPasswordSection(false)
    } catch (e) {
      let errorMsg = 'Noma\'lum xato'
      if (e.response?.data?.detail) {
        errorMsg = e.response.data.detail
      } else if (e.response?.data) {
        errorMsg = JSON.stringify(e.response.data)
      } else if (e.message) {
        errorMsg = e.message
      }
      console.error('Password change error:', e)
      alert('Xato: ' + errorMsg)
    }
  }

  return (
    <div className="space-y-4">
      {!selectedStaffId ? (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Yangi Xodim Qo'shish</h2>
            <div className="space-y-3">
              <input placeholder="Elektron manzil (Email)" type="email" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input placeholder="To'liq ismi" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <input placeholder="Telefon raqami (+998901234567)" type="tel" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={phone} onChange={(e) => setPhone(formatPhoneNumber(e.target.value))} />
              <input placeholder="Parol" type="password" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={password} onChange={(e) => setPassword(e.target.value)} />
              <select className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={role} onChange={(e) => setRole(e.target.value)}>
                {userRole === 'admin' && <option value="admin">Admin</option>}
                <option value="manager">Manager</option>
                <option value="mentor">Mentor</option>
              </select>
              {role === 'mentor' && (
                <input placeholder="Foiz (%)" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={mentorShare} onChange={(e) => setMentorShare(e.target.value)} />
              )}
              <button onClick={addStaff} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Qo'shish</button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Xodimlar Ro'yxati</h2>
            {loading ? <p>Yuklanyapti...</p> : (
              <div className="overflow-y-auto max-h-80 space-y-2 pr-2">
                {staff.length === 0 ? <p className="text-slate-600">Xodimlar yo'q</p> : staff.map((s, index) => (
                        <div key={s.id} className="w-full flex justify-between items-center border border-slate-100 rounded-md px-3 py-2 hover:bg-slate-50">
                          <button onClick={() => loadStaffDetail(s.id)} className="text-left flex-1">
                            <span className="font-semibold">{index + 1}. {s.full_name}</span>
                            <span className="text-sm text-slate-600 ml-2">{s.email} | {s.role}</span>
                          </button>
                          {userRole === 'admin' && (
                            <button onClick={() => deleteStaff(s.id)} className="text-red-600 hover:text-red-800 text-sm font-medium px-2 py-1 hover:bg-red-50 rounded">
                              O'chirish
                            </button>
                          )}
                        </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <button onClick={() => setSelectedStaffId(null)} className="text-sm text-slate-600 hover:text-slate-900">← Orqaga</button>
          
          {staffDetail && (
            <div className="relative bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="text-xl font-semibold">{staffDetail.full_name}</h2>
                  {userRole === 'admin' && (
                    <button
                      onClick={() => deleteStaff(staffDetail.id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium px-2 py-1 hover:bg-red-50 rounded absolute top-4 right-4"
                    >
                      Xodimni o'chirish
                    </button>
                  )}
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Email</p>
                  <p className="font-semibold">{staffDetail.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Telefon</p>
                  <p className="font-semibold">{staffDetail.phone || 'Kiritilmagan'}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Rol</p>
                  <p className="font-semibold">{staffDetail.role}</p>
                </div>
                {staffDetail.role === 'mentor' && (
                  <>
                    <div>
                      <p className="text-sm text-slate-600">Foiz (%)</p>
                      <p className="font-semibold">{(staffDetail.mentor_share * 100).toFixed(0)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Oxirgi oylik maosh</p>
                      <p className="font-semibold text-green-600">{Number(staffDetail.last_month_earned || 0).toLocaleString('uz-UZ')} sum</p>
                      <p className="text-xs text-slate-500 mt-1">({(staffDetail.mentor_share * 100).toFixed(0)}% ulush)</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Oxirgi oy umumiy tushum</p>
                      <p className="font-semibold text-purple-600">{Number((staffDetail.last_month_earned || 0) / (staffDetail.mentor_share || 0.4)).toLocaleString('uz-UZ')} sum</p>
                      <p className="text-xs text-slate-500 mt-1">(100% tushum)</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Jami Ishlab Chiqan</p>
                      <p className="font-semibold text-blue-600">{Number(staffDetail.total_earned || 0).toLocaleString('uz-UZ')} sum</p>
                      <p className="text-xs text-slate-500 mt-1">({(staffDetail.mentor_share * 100).toFixed(0)}% ulush)</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Umumiy jami tushum</p>
                      <p className="font-semibold text-indigo-600">{Number((staffDetail.total_earned || 0) / (staffDetail.mentor_share || 0.4)).toLocaleString('uz-UZ')} sum</p>
                      <p className="text-xs text-slate-500 mt-1">(100% tushum)</p>
                    </div>
                  </>
                )}
              </div>

              {staffDetail.courses.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Kurslar va Daromad</h3>
                  <div className="space-y-3">
                    {staffDetail.courses.map((c) => (
                      <div key={c.id} className="border border-slate-100 rounded-lg p-4 bg-slate-50">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-lg">{c.name}</p>
                            <p className="text-sm text-slate-600">{Number(c.price || 0).toLocaleString('uz-UZ')} sum ({c.total_lessons} dars)</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-slate-200">
                          <div>
                            <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Oxirgi oyda</p>
                            <div className="mt-2 space-y-2">
                              <div className="bg-white rounded p-2 border border-green-200">
                                <p className="text-xs text-slate-500">Mentor ulushi ({(staffDetail.mentor_share * 100).toFixed(0)}%)</p>
                                <p className="font-semibold text-green-600 text-sm">
                                  {Number(c.last_month_income || 0).toLocaleString('uz-UZ')} sum
                                </p>
                              </div>
                              <div className="bg-white rounded p-2 border border-purple-200">
                                <p className="text-xs text-slate-500">Umumiy tushum (100%)</p>
                                <p className="font-semibold text-purple-600 text-sm">
                                  {Number(c.last_month_payments || 0).toLocaleString('uz-UZ')} sum
                                </p>
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">Jami</p>
                            <div className="mt-2 space-y-2">
                              <div className="bg-white rounded p-2 border border-blue-200">
                                <p className="text-xs text-slate-500">Mentor ulushi ({(staffDetail.mentor_share * 100).toFixed(0)}%)</p>
                                <p className="font-semibold text-blue-600 text-sm">
                                  {Number(c.total_income || 0).toLocaleString('uz-UZ')} sum
                                </p>
                              </div>
                              <div className="bg-white rounded p-2 border border-indigo-200">
                                <p className="text-xs text-slate-500">Umumiy tushum (100%)</p>
                                <p className="font-semibold text-indigo-600 text-sm">
                                  {Number(c.total_payments || 0).toLocaleString('uz-UZ')} sum
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {editMode ? (
                <div className="space-y-3 bg-slate-50 p-4 rounded-md">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">To'liq ismi</label>
                    <input placeholder="To'liq ismi" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Telefon raqami</label>
                    <input placeholder="+998901234567" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={editPhone} onChange={(e) => setEditPhone(formatPhoneNumber(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input placeholder="email@example.com" type="email" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
                  </div>
                  {staffDetail.role === 'mentor' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Foiz (%)</label>
                      <input placeholder="Foiz (%)" type="number" className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm" value={editMentorShare} onChange={(e) => setEditMentorShare(e.target.value)} />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={updateStaffDetail} className="flex-1 bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Saqlash</button>
                    <button onClick={() => setEditMode(false)} className="flex-1 bg-slate-300 text-slate-900 px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-400">Bekor</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <button onClick={() => setEditMode(true)} className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800">Tahrirlash</button>
                  
                  {userRole === 'admin' && (
                    <div className="border-t border-slate-200 pt-3">
                      {!showPasswordSection ? (
                        <button 
                          onClick={() => setShowPasswordSection(true)} 
                          className="w-full bg-red-100 text-red-700 px-4 py-2 rounded-md text-sm font-semibold hover:bg-red-200 border border-red-300"
                        >
                          Parolni O'zgartirish
                        </button>
                      ) : (
                        <div className="space-y-2 bg-red-50 p-3 rounded-md border border-red-200">
                          <label className="text-sm font-medium text-red-800">Yangi Parol</label>
                          <input 
                            type="password" 
                            placeholder="Yangi parolni kiriting (kamida 6 ta belgi)"
                            className="w-full border border-red-300 rounded-md px-3 py-2 text-sm" 
                            value={editPassword} 
                            onChange={(e) => setEditPassword(e.target.value)} 
                          />
                          <div className="flex gap-2">
                            <button 
                              onClick={changePassword} 
                              className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-red-700"
                              disabled={!editPassword || editPassword.length < 6}
                            >
                              Parolni O'zgartirish
                            </button>
                            <button 
                              onClick={() => {
                                setShowPasswordSection(false)
                                setEditPassword('')
                              }} 
                              className="flex-1 bg-slate-300 text-slate-900 px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-400"
                            >
                              Bekor
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function SchedulePage({ role }) {
  const [branches, setBranches] = useState([])
  const [courses, setCourses] = useState([])
  const [selectedBranch, setSelectedBranch] = useState('')
  const [loading, setLoading] = useState(true)
  const [rooms, setRooms] = useState([])
  const [newRoom, setNewRoom] = useState({ name: '', capacity: 30, description: '' })

  const loadBranches = async () => {
    try {
      const res = await api.get('/api/branches')
      setBranches(res.data)
    } catch (e) {
      console.error(e)
    }
  }

  const loadRooms = async (branchId) => {
    if (!branchId) return
    try {
      const res = await api.get(`/api/rooms?branch_id=${branchId}`)
      setRooms(res.data)
    } catch (e) {
      console.error(e)
    }
  }

  const loadCourses = async () => {
    try {
      const res = await api.get('/api/courses')
      setCourses(res.data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadBranches()
    loadCourses()
  }, [])

  useEffect(() => {
    if (selectedBranch) {
      loadRooms(selectedBranch)
    }
  }, [selectedBranch])

  const addRoom = async () => {
    if (!newRoom.name || !selectedBranch) {
      alert('Hona nomi va filialni tanlang')
      return
    }
    try {
      await api.post('/api/rooms', {
        name: newRoom.name,
        branch_id: parseInt(selectedBranch),
        capacity: parseInt(newRoom.capacity),
        description: newRoom.description,
      })
      setNewRoom({ name: '', capacity: 30, description: '' })
      loadRooms(selectedBranch)
      alert('Hona qo\'shildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  const deleteRoom = async (roomId) => {
    if (!window.confirm('Hona o\'chirmoqchimisiz?')) return
    try {
      await api.delete(`/api/rooms/${roomId}`)
      loadRooms(selectedBranch)
      alert('Hona o\'chirildi!')
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  return (
    <div className="space-y-6">
      {/* Honalar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Honalar Jadvali</h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm text-slate-600">Filial tanlang</label>
            <select 
              className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm"
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
            >
              <option value="">Filial tanlang</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.center} - {b.name}</option>
              ))}
            </select>
          </div>

          {selectedBranch && (
            <div className="bg-slate-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold">Yangi Hona Qo'shish</h3>
              <div className="grid grid-cols-3 gap-3">
                <input 
                  placeholder="Hona nomi (101, 102...)" 
                  className="border border-slate-200 rounded-md px-3 py-2 text-sm"
                  value={newRoom.name}
                  onChange={(e) => setNewRoom({...newRoom, name: e.target.value})}
                />
                <input 
                  type="number"
                  placeholder="O'rindiqlar soni" 
                  className="border border-slate-200 rounded-md px-3 py-2 text-sm"
                  value={newRoom.capacity}
                  onChange={(e) => setNewRoom({...newRoom, capacity: e.target.value})}
                />
                <input 
                  placeholder="Tavsif (proyektor, whiteboard...)" 
                  className="border border-slate-200 rounded-md px-3 py-2 text-sm"
                  value={newRoom.description}
                  onChange={(e) => setNewRoom({...newRoom, description: e.target.value})}
                />
              </div>
              <button 
                onClick={addRoom}
                className="w-full bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-slate-800"
              >
                Hona Qo'shish
              </button>
            </div>
          )}

          {selectedBranch && rooms.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">Honalar Ro'yxati</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left p-3">Hona Nomi</th>
                      <th className="text-left p-3">O'rindiqlar</th>
                      <th className="text-left p-3">Tavsif</th>
                      <th className="text-left p-3">Kurslar</th>
                      <th className="text-left p-3">Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map(room => {
                      const roomCourses = courses.filter(c => c.room_id === room.id)
                      return (
                        <tr key={room.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-3 font-medium">{room.name}</td>
                          <td className="p-3">{room.capacity}</td>
                          <td className="p-3 text-slate-600">{room.description || '-'}</td>
                          <td className="p-3">
                            {roomCourses.length > 0 ? (
                              <div className="space-y-1">
                                {roomCourses.map(c => (
                                  <div key={c.id} className="text-xs bg-blue-50 p-1 rounded">
                                    <p className="font-medium">{c.name}</p>
                                    <p className="text-slate-600">
                                      {c.start_time} - {c.end_time} ({c.lesson_days})
                                    </p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-500">Kurs yo'q</span>
                            )}
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => deleteRoom(room.id)}
                              className="text-red-600 hover:text-red-800 text-sm font-medium"
                            >
                              O'chirish
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {selectedBranch && rooms.length === 0 && (
            <p className="text-slate-500 text-center py-4">Bu filialdagi honalar yo'q</p>
          )}
        </div>
      </div>

      {/* Barcha Kurslar Jadvali */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Kurslar Jadvali</h2>
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : courses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3">Kurs Nomi</th>
                  <th className="text-left p-3">Filial</th>
                  <th className="text-left p-3">Hona</th>
                  <th className="text-left p-3">Vaqt</th>
                  <th className="text-left p-3">Kunlar</th>
                  <th className="text-left p-3">Mentor</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(course => (
                  <tr key={course.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-medium">{course.name}</td>
                    <td className="p-3">{course.center}</td>
                    <td className="p-3">
                      {course.room_id ? (
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                          Hona: {rooms.find(r => r.id === course.room_id)?.name || 'N/A'}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-3 text-xs">
                      {course.start_time} - {course.end_time}
                    </td>
                    <td className="p-3 text-xs">{course.lesson_days}</td>
                    <td className="p-3 text-slate-600">{course.mentor?.full_name || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500">Kurslar yo'q</p>
        )}
      </div>
    </div>
  )
}

function BillingPage({ role }) {
  const today = new Date()
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1) // 1-12
  const [selectedYear, setSelectedYear] = useState(today.getFullYear())
  const [preview, setPreview] = useState(null)
  const [history, setHistory] = useState([])
  const [mentorSalary, setMentorSalary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [activeTab, setActiveTab] = useState('billing') // 'billing' yoki 'mentor-salary'

  const loadData = async (month = selectedMonth, year = selectedYear) => {
    setLoading(true)
    try {
      console.log(`Loading billing data for ${month}/${year}...`)
      
      const [previewRes, historyRes, salaryRes] = await Promise.all([
        api.get('/api/billing/preview', { params: { month, year } }),
        api.get('/api/billing/history', { params: { month, year } }),
        api.get('/api/billing/mentor-salary', { params: { month, year } })
      ])
      
      console.log('✅ API responses received:', {
        previewStatus: previewRes.status,
        historyStatus: historyRes.status,
        salaryStatus: salaryRes.status
      })
      
      setPreview(previewRes.data)
      setHistory(historyRes.data.history || [])
      setMentorSalary(salaryRes.data)
      
      console.log('✅ Billing data loaded successfully:', {
        preview: previewRes.data,
        history: historyRes.data,
        salaryMentors: salaryRes.data?.mentors?.length || 0,
        mentorSalary: salaryRes.data
      })
    } catch (e) {
      console.error('❌ Billing data loading error:', e.message)
      console.error('Error details:', {
        message: e.message,
        response: e.response?.data,
        status: e.response?.status,
        url: e.config?.url,
        method: e.config?.method
      })
      alert(`Xato: ${e.response?.data?.detail || e.message}`)
    }
    setLoading(false)
  }

  const handleMonthChange = (month) => {
    setSelectedMonth(month)
    loadData(month, selectedYear)
  }

  const handleYearChange = (year) => {
    setSelectedYear(year)
    loadData(selectedMonth, year)
  }

  useEffect(() => {
    loadData()
  }, [])

  // Перезагружать данные при переключении на вкладку mentor-salary
  useEffect(() => {
    if (activeTab === 'mentor-salary' && mentorSalary === null) {
      loadData()
    }
  }, [activeTab])

  const calculateNextMonth = async () => {
    setProcessing(true)
    try {
      const res = await api.post('/api/billing/process')
      alert(`Yangi oy hisoblandi! ${res.data.processed_students} ta talaba uchun to'lov bajarildi.`)
      loadData() // Refresh data
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
    setProcessing(false)
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('billing')}
          className={`px-4 py-2 rounded-t-lg font-medium ${activeTab === 'billing' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          📊 Oylik Hisob
        </button>
        <button
          onClick={() => setActiveTab('mentor-salary')}
          className={`px-4 py-2 rounded-t-lg font-medium ${activeTab === 'mentor-salary' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          👨‍🏫 Mentor Oyligi
        </button>
      </div>

      {/* Month/Year Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">📅 Oy Tanlang</label>
          <select
            value={selectedMonth}
            onChange={(e) => handleMonthChange(Number(e.target.value))}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value={1}>Yanvar (1)</option>
            <option value={2}>Fevral (2)</option>
            <option value={3}>Mart (3)</option>
            <option value={4}>Aprel (4)</option>
            <option value={5}>May (5)</option>
            <option value={6}>Iyun (6)</option>
            <option value={7}>Iyul (7)</option>
            <option value={8}>Avgust (8)</option>
            <option value={9}>Sentabr (9)</option>
            <option value={10}>Oktabr (10)</option>
            <option value={11}>Noyabr (11)</option>
            <option value={12}>Dekabr (12)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">📆 Yil Tanlang</label>
          <select
            value={selectedYear}
            onChange={(e) => handleYearChange(Number(e.target.value))}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>
        </div>

        <div className="text-sm font-semibold text-slate-700 py-2">
          ✓ Tanlangan vaqt: {selectedMonth}-oy, {selectedYear}-yil
        </div>

        <button
          onClick={() => loadData(selectedMonth, selectedYear)}
          className="ml-auto bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-md text-sm font-semibold"
        >
          🔄 Yangilash
        </button>
      </div>

      {activeTab === 'mentor-salary' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Mentorlar Oylik Hisob-Kitobi</h2>
            <button 
              onClick={loadData}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-md text-sm font-semibold"
            >
              🔄 Yangilash
            </button>
          </div>
          
          {loading ? (
            <p>Yuklanyapti...</p>
          ) : mentorSalary && mentorSalary.mentors && mentorSalary.mentors.length > 0 ? (
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg text-sm">
                <p className="font-semibold text-blue-800 mb-1">
                  📅 {mentorSalary.year}-yil {mentorSalary.month}-oy hisobi
                </p>
                <p className="text-blue-600">
                  Jami tushum: {Number(mentorSalary.summary.total_collected).toLocaleString('uz-UZ')} sum | 
                  Mentorlar ulushi: {Number(mentorSalary.summary.total_mentor_salary).toLocaleString('uz-UZ')} sum | 
                  Markaz ulushi: {Number(mentorSalary.summary.total_center_share).toLocaleString('uz-UZ')} sum
                </p>
              </div>
              
              <div className="space-y-4">
                {mentorSalary.mentors.map((m) => (
                  <div key={m.mentor_id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-semibold text-lg">{m.mentor_name}</h3>
                        <p className="text-sm text-slate-500">
                          Ulushi: {m.mentor_share_percent}% | Kurslar: {m.courses.join(', ')} | Talabalar: {m.students_count}
                        </p>
                      </div>
                      <div className={`px-4 py-2 rounded-lg text-center font-bold ${
                        m.difference > 0 
                          ? 'bg-red-100 text-red-700' 
                          : m.difference < 0 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-slate-100 text-slate-700'
                      }`}>
                        {m.difference > 0 ? (
                          <>🔴 {Number(m.action_amount).toLocaleString('uz-UZ')} sum qaytarishi kerak</>
                        ) : m.difference < 0 ? (
                          <>🟢 {Number(m.action_amount).toLocaleString('uz-UZ')} sum olishi kerak</>
                        ) : (
                          <>✅ Hisob teng</>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                      <div className="bg-indigo-50 p-3 rounded">
                        <p className="text-indigo-600">Oylik To'lov (Belgilangan)</p>
                        <p className="font-bold text-indigo-900">{Number(m.total_monthly_rate || 0).toLocaleString('uz-UZ')}</p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded">
                        <p className="text-slate-500">Jami Tushum</p>
                        <p className="font-bold text-slate-900">{Number(m.total_collected).toLocaleString('uz-UZ')}</p>
                        {m.overpayment > 0 && (
                          <p className="text-xs text-amber-600">+{Number(m.overpayment).toLocaleString('uz-UZ')} ortiqcha</p>
                        )}
                      </div>
                      <div className="bg-blue-50 p-3 rounded">
                        <p className="text-blue-600">Mentor Oyligi ({m.mentor_share_percent}%)</p>
                        <p className="font-bold text-blue-900">{Number(m.mentor_salary).toLocaleString('uz-UZ')}</p>
                      </div>
                      <div className="bg-purple-50 p-3 rounded">
                        <p className="text-purple-600">Mentor Olgan</p>
                        <p className="font-bold text-purple-900">{Number(m.mentor_collected).toLocaleString('uz-UZ')}</p>
                      </div>
                      <div className="bg-orange-50 p-3 rounded">
                        <p className="text-orange-600">Admin/Manager Olgan</p>
                        <p className="font-bold text-orange-900">{Number(m.others_collected).toLocaleString('uz-UZ')}</p>
                      </div>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-600">
                      <strong>Hisob:</strong> Belgilangan oylik: {Number(m.total_monthly_rate || 0).toLocaleString('uz-UZ')} sum. 
                      Mentor ulushi ({m.mentor_share_percent}%): {Number(m.mentor_salary).toLocaleString('uz-UZ')} sum. 
                      Mentor olgan: {Number(m.mentor_collected).toLocaleString('uz-UZ')} sum.
                      {m.overpayment > 0 && ` Ortiqcha to'lov (talaba balansida): ${Number(m.overpayment).toLocaleString('uz-UZ')} sum.`}
                      {m.difference !== 0 && ` Farq: ${m.difference > 0 ? '+' : ''}${Number(m.difference).toLocaleString('uz-UZ')} sum`}
                      {m.difference > 0 && ` → Mentor ${Number(m.action_amount).toLocaleString('uz-UZ')} sum qaytarishi kerak`}
                      {m.difference < 0 && ` → Mentorga ${Number(m.action_amount).toLocaleString('uz-UZ')} sum berilishi kerak`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-amber-800 font-semibold">⚠️ Mentor ma'lumotlari topilmadi</p>
              <p className="text-sm text-amber-700 mt-2">
                {loading ? 'Yuklanyapti...' : !mentorSalary ? 'API dan data yuklanmadi. Iltimos yangilash tugmasini bosing.' : 'Bu oyda mentor ma\'lumotlari topilmadi yoki siz admin emasmisiz.'}
              </p>
              <button 
                onClick={loadData}
                className="mt-3 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-md text-sm font-semibold"
              >
                🔄 Yangilash
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'billing' && (
        <>
      {/* Oylik to'lovlar preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Oylik To'lovlar Hisobi</h2>
        
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : preview ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                <p className="text-xs sm:text-sm text-blue-600">Jami Talabalar</p>
                <p className="text-xl sm:text-2xl font-bold text-blue-900">{preview.total_students}</p>
              </div>
              <div className="bg-green-50 p-3 sm:p-4 rounded-lg">
                <p className="text-xs sm:text-sm text-green-600">Jami To'lov</p>
                <p className="text-xl sm:text-2xl font-bold text-green-900">{Number(preview.total_charges).toLocaleString('uz-UZ')} sum</p>
              </div>
              <div className="bg-orange-50 p-3 sm:p-4 rounded-lg">
                <button 
                  onClick={calculateNextMonth}
                  disabled={processing}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white px-3 sm:px-4 py-2 rounded-md font-semibold disabled:opacity-50 text-sm sm:text-base active:scale-95 transition"
                >
                  {processing ? 'Hisoblanyapti...' : 'Yangi Oyni Hisoblash'}
                </button>
              </div>
            </div>

            {/* Preview jadval */}
            <div className="overflow-x-auto -mx-3 sm:mx-0">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="text-left p-2 sm:p-3">№</th>
                    <th className="text-left p-2 sm:p-3">Talaba</th>
                    <th className="text-left p-2 sm:p-3">Kurs</th>
                    <th className="text-left p-2 sm:p-3 whitespace-nowrap">Joriy Balans</th>
                    <th className="text-left p-2 sm:p-3 whitespace-nowrap">Oylik To'lov</th>
                    <th className="text-left p-2 sm:p-3 whitespace-nowrap">Bu Oy To'langan</th>
                    <th className="text-left p-2 sm:p-3 whitespace-nowrap">Qolgan Qarz</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((item, index) => (
                    <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-2 sm:p-3 text-slate-600">{index + 1}</td>
                      <td className="p-2 sm:p-3 font-medium whitespace-nowrap">{item.student_name}</td>
                      <td className="p-2 sm:p-3 text-slate-600">{item.course_name}</td>
                      <td className="p-2 sm:p-3 text-slate-600 whitespace-nowrap text-right sm:text-left">
                        <span className={item.current_balance < 0 ? 'text-red-600' : item.current_balance === 0 ? 'text-green-600' : 'text-blue-600'}>
                          {Number(item.current_balance).toLocaleString('uz-UZ')}
                        </span>
                      </td>
                      <td className="p-2 sm:p-3 font-medium whitespace-nowrap text-right sm:text-left">{Number(item.monthly_rate).toLocaleString('uz-UZ')} sum</td>
                      <td className="p-2 sm:p-3 text-green-600 font-medium whitespace-nowrap text-right sm:text-left">
                        +{Number(item.paid_this_month || 0).toLocaleString('uz-UZ')}
                      </td>
                      <td className="p-2 sm:p-3 text-red-600 font-medium whitespace-nowrap text-right sm:text-left">
                        {Number(item.actual_monthly_debt || 0).toLocaleString('uz-UZ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p>Ma'lumot yuklashda xato</p>
        )}
      </div>

      {/* To'lov tarixi */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">So'nggi To'lovlar Tarixi</h2>
        
        {history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3">№</th>
                  <th className="text-left p-3">Talaba</th>
                  <th className="text-left p-3">Summa</th>
                  <th className="text-left p-3">Usul</th>
                  <th className="text-left p-3">Sana</th>
                </tr>
              </thead>
              <tbody>
                {history.map((payment, index) => (
                  <tr key={payment.id} className="border-b border-slate-100">
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3">{payment.student_name}</td>
                    <td className="p-3 text-green-600">+{Number(payment.amount).toLocaleString('uz-UZ')} sum</td>
                    <td className="p-3">{payment.method}</td>
                    <td className="p-3">
                      {payment.created_at ? new Date(new Date(payment.created_at).getTime() + 5 * 60 * 60 * 1000).toLocaleDateString('uz-UZ') : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-600">To'lovlar tarixi yo'q</p>
        )}
      </div>
        </>
      )}
    </div>
  )
}

function DeletedDataPage({ role }) {
  const [deletedStudents, setDeletedStudents] = useState([])
  const [deletedBranches, setDeletedBranches] = useState([])
  const [deletedCourses, setDeletedCourses] = useState([])
  const [loading, setLoading] = useState(true)

  const loadDeletedData = async () => {
    try {
      const [studentsRes, branchesRes, coursesRes] = await Promise.all([
        api.get('/api/students/deleted'),
        api.get('/api/branches/deleted-branches'),
        api.get('/api/courses/deleted/list')
      ])
      setDeletedStudents(studentsRes.data)
      setDeletedBranches(branchesRes.data)
      setDeletedCourses(coursesRes.data)
    } catch (e) {
      console.error('Deleted data loading error:', e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadDeletedData()
  }, [])

  const restoreStudent = async (studentId) => {
    if (!confirm('Haqiqatan ham bu talabani tiklamoqchimisiz?')) {
      return
    }
    
    try {
      await api.post(`/api/students/${studentId}/restore`)
      alert('Talaba muvaffaqiyatli tiklandi!')
      loadDeletedData() // Refresh data
    } catch (e) {
      alert('Xato: ' + (e.response?.data?.detail || e.message))
    }
  }

  if (role !== 'admin') {
    return <div className="text-center text-red-600">Bu sahifa faqat admin uchun!</div>
  }

  return (
    <div className="space-y-6">
      {/* O'chirilgan Talabalar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">O'chirilgan Talabalar (Zaxira Nusxa)</h2>
        
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : deletedStudents.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3">№</th>
                  <th className="text-left p-3">Talaba</th>
                  <th className="text-left p-3">Telefon</th>
                  <th className="text-left p-3">Balans</th>
                  <th className="text-left p-3">Kurslar</th>
                  <th className="text-left p-3">O'chirilgan Sana</th>
                  <th className="text-left p-3">Amallar</th>
                </tr>
              </thead>
              <tbody>
                {deletedStudents.map((student, index) => (
                  <tr key={student.id} className="border-b border-slate-100">
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3 font-medium">{student.full_name}</td>
                    <td className="p-3">{student.phone}</td>
                    <td className={`p-3 ${student.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {Number(student.balance).toLocaleString('uz-UZ')} sum
                    </td>
                    <td className="p-3 text-xs">
                      {student.enrollments && student.enrollments.length > 0 ? 
                        student.enrollments.map(e => `${e.course_name} (${e.starting_lesson}-dars)`).join(', ') : 
                        'Kurs yo\'q'
                      }
                    </td>
                    <td className="p-3">
                      {student.deleted_at ? new Date(new Date(student.deleted_at).getTime() + 5 * 60 * 60 * 1000).toLocaleDateString('uz-UZ') : 'N/A'}
                    </td>
                    <td className="p-3">
                      <button 
                        onClick={() => restoreStudent(student.id)}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs font-semibold"
                        title="Talabani tiklash"
                      >
                        Tiklash
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-600">O'chirilgan talabalar yo'q</p>
        )}
      </div>

      {/* O'chirilgan Filiallar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">O'chirilgan Filiallar (Zaxira Nusxa)</h2>
        
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : deletedBranches.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3">№</th>
                  <th className="text-left p-3">Filial Nomi</th>
                  <th className="text-left p-3">O'quv Markazi</th>
                  <th className="text-left p-3">Manzil</th>
                  <th className="text-left p-3">Telefon</th>
                  <th className="text-left p-3">Amallar</th>
                </tr>
              </thead>
              <tbody>
                {deletedBranches.map((branch, index) => (
                  <tr key={branch.id} className="border-b border-slate-100">
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3 font-medium">{branch.name}</td>
                    <td className="p-3">{branch.center}</td>
                    <td className="p-3 text-slate-600">{branch.address || '-'}</td>
                    <td className="p-3 text-slate-600">{branch.phone || '-'}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          if (confirm('Filialni tiklash uchun tasdiqlang')) {
                            api.post(`/api/branches/${branch.id}/restore`)
                              .then(() => {
                                alert('Filial tiklandi!')
                                loadDeletedData()
                              })
                              .catch(e => alert('Xato: ' + e.message))
                          }
                        }}
                        className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 text-xs font-medium"
                      >
                        Tiklash
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-600">O'chirilgan filiallar yo'q</p>
        )}
      </div>

      {/* O'chirilgan Kurslar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">O'chirilgan Kurslar (Zaxira Nusxa)</h2>
        
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : deletedCourses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3">№</th>
                  <th className="text-left p-3">Kurs Nomi</th>
                  <th className="text-left p-3">Filial</th>
                  <th className="text-left p-3">Mentor</th>
                  <th className="text-left p-3">Dars Soni</th>
                  <th className="text-left p-3">O'chirilgan Sana</th>
                  <th className="text-left p-3">Amallar</th>
                </tr>
              </thead>
              <tbody>
                {deletedCourses.map((course, index) => (
                  <tr key={course.id} className="border-b border-slate-100">
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3 font-medium">{course.name}</td>
                    <td className="p-3">{course.branch || '-'}</td>
                    <td className="p-3">{course.mentor?.full_name || '-'}</td>
                    <td className="p-3">{course.total_lessons} dars</td>
                    <td className="p-3">
                      {course.deleted_at ? new Date(new Date(course.deleted_at).getTime() + 5 * 60 * 60 * 1000).toLocaleDateString('uz-UZ') : 'N/A'}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          if (confirm('Kursni tiklash uchun tasdiqlang')) {
                            api.post(`/api/courses/${course.id}/restore`)
                              .then(() => {
                                alert('Kurs tiklandi!')
                                loadDeletedData()
                              })
                              .catch(e => alert('Xato: ' + (e.response?.data?.detail || e.message)))
                          }
                        }}
                        className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 text-xs font-medium"
                      >
                        Tiklash
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-600">O'chirilgan kurslar yo'q</p>
        )}
      </div>

      {/* Statistika */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-blue-800 mb-3">Zaxira Nusxa Haqida</h3>
        <div className="text-blue-700 space-y-2">
          <p>• O'chirilgan ma'lumotlar bu yerda saqlanadi</p>
          <p>• Faqat admin bu sahifani ko'ra oladi</p>
          <p>• Talabalar, filiallar va kurslarni tikla oladi</p>
          <p>• Ma'lumotlar xavfsiz saqlanadi</p>
        </div>
        <div className="mt-4 text-sm text-blue-600 space-y-1">
          <p>Jami o'chirilgan talabalar: <span className="font-semibold">{deletedStudents.length}</span></p>
          <p>Jami o'chirilgan filiallar: <span className="font-semibold">{deletedBranches.length}</span></p>
          <p>Jami o'chirilgan kurslar: <span className="font-semibold">{deletedCourses.length}</span></p>
        </div>
      </div>
    </div>
  )
}

function ActivityLogsPage({ role }) {
  const [logs, setLogs] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [filters, setFilters] = useState({
    action: '',
    resource_type: '',
    date_from: '',
    date_to: ''
  })
  
  const limit = 20

  const loadLogs = async (page = 0) => {
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: (page * limit).toString()
      })
      
      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value)
      })
      
      const [logsRes, statsRes] = await Promise.all([
        api.get(`/api/activity-logs?${params}`),
        api.get('/api/activity-logs/stats')
      ])
      
      setLogs(logsRes.data.logs)
      setTotalCount(logsRes.data.total_count)
      setStats(statsRes.data)
      setCurrentPage(page)
    } catch (e) {
      console.error('Activity logs loading error:', e)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadLogs()
  }, [])

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const applyFilters = () => {
    setCurrentPage(0)
    loadLogs(0)
  }

  const clearFilters = () => {
    setFilters({
      action: '',
      resource_type: '',
      date_from: '',
      date_to: ''
    })
    setCurrentPage(0)
    setTimeout(() => loadLogs(0), 100)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString('uz-UZ')
  }

  const getActionBadgeColor = (action) => {
    switch (action) {
      case 'CREATE': return 'bg-green-100 text-green-800'
      case 'DELETE': return 'bg-red-100 text-red-800'
      case 'RESTORE': return 'bg-blue-100 text-blue-800'
      case 'UPDATE': return 'bg-yellow-100 text-yellow-800'
      case 'LOGIN': return 'bg-purple-100 text-purple-800'
      default: return 'bg-slate-100 text-slate-800'
    }
  }

  if (role !== 'admin') {
    return <div className="text-center text-red-600">Bu sahifa faqat admin uchun!</div>
  }

  return (
    <div className="space-y-6">
      {/* Statistika */}
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <h3 className="text-sm font-medium text-blue-600">Jami Amallar</h3>
            <p className="text-2xl font-bold text-blue-900">{stats.total_logs.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <h3 className="text-sm font-medium text-green-600">Oxirgi 24 Soat</h3>
            <p className="text-2xl font-bold text-green-900">{stats.recent_24h}</p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
            <h3 className="text-sm font-medium text-purple-600">Eng Ko'p Amal</h3>
            <p className="text-lg font-bold text-purple-900">
              {stats.top_actions.length > 0 ? stats.top_actions[0].action : 'N/A'}
            </p>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <h3 className="text-sm font-medium text-orange-600">Faol User</h3>
            <p className="text-sm font-bold text-orange-900">
              {stats.top_users.length > 0 ? stats.top_users[0].user_name : 'N/A'}
            </p>
          </div>
        </div>
      )}

      {/* Filterlar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="text-lg font-semibold mb-3">Filterlar</h3>
        <div className="grid grid-cols-5 gap-3">
          <select 
            value={filters.action} 
            onChange={(e) => handleFilterChange('action', e.target.value)}
            className="border border-slate-200 rounded-md px-3 py-2 text-sm"
          >
            <option value="">Barcha amallar</option>
            <option value="CREATE">Yaratish</option>
            <option value="DELETE">O'chirish</option>
            <option value="RESTORE">Tiklash</option>
            <option value="UPDATE">Yangilash</option>
            <option value="LOGIN">Kirish</option>
          </select>
          
          <select 
            value={filters.resource_type} 
            onChange={(e) => handleFilterChange('resource_type', e.target.value)}
            className="border border-slate-200 rounded-md px-3 py-2 text-sm"
          >
            <option value="">Barcha resurslar</option>
            <option value="student">Talaba</option>
            <option value="payment">To'lov</option>
            <option value="course">Kurs</option>
            <option value="user">Foydalanuvchi</option>
            <option value="enrollment">Yozilish</option>
          </select>
          
          <input 
            type="date" 
            value={filters.date_from}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
            className="border border-slate-200 rounded-md px-3 py-2 text-sm"
            placeholder="Dan"
          />
          
          <input 
            type="date" 
            value={filters.date_to}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
            className="border border-slate-200 rounded-md px-3 py-2 text-sm"
            placeholder="Gacha"
          />
          
          <div className="flex gap-2">
            <button onClick={applyFilters} className="bg-blue-600 text-white px-3 py-2 rounded text-sm font-semibold hover:bg-blue-700">
              Filter
            </button>
            <button onClick={clearFilters} className="bg-slate-500 text-white px-3 py-2 rounded text-sm font-semibold hover:bg-slate-600">
              Tozalash
            </button>
          </div>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Bajarilgan Amallar</h2>
        
        {loading ? (
          <p>Yuklanyapti...</p>
        ) : logs.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3">Vaqt</th>
                    <th className="text-left p-3">Foydalanuvchi</th>
                    <th className="text-left p-3">Amal</th>
                    <th className="text-left p-3">Tavsif</th>
                    <th className="text-left p-3">IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, index) => (
                    <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-3 text-xs text-slate-600">
                        {formatDate(log.created_at)}
                      </td>
                      <td className="p-3">
                        <div className="font-medium">{log.user_name}</div>
                        <div className="text-xs text-slate-600">{log.user_role}</div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getActionBadgeColor(log.action)}`}>
                          {log.action}
                        </span>
                        <div className="text-xs text-slate-600 mt-1">{log.resource_type}</div>
                      </td>
                      <td className="p-3 max-w-md">
                        <div className="font-medium">{log.description}</div>
                        {log.details && (
                          <div className="text-xs text-slate-600 mt-1 truncate">
                            {JSON.stringify(JSON.parse(log.details), null, 0).substring(0, 100)}...
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {log.ip_address || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-slate-600">
                {currentPage * limit + 1} - {Math.min((currentPage + 1) * limit, totalCount)} / {totalCount} ta natija
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => loadLogs(currentPage - 1)}
                  disabled={currentPage === 0}
                  className="px-3 py-1 border rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Oldingi
                </button>
                <button 
                  onClick={() => loadLogs(currentPage + 1)}
                  disabled={(currentPage + 1) * limit >= totalCount}
                  className="px-3 py-1 border rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Keyingi
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-slate-600">Amallar tarixi yo'q</p>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState({ token: localStorage.getItem('token'), role: null })

  useEffect(() => {
    if (session.token && !session.role) {
      const profile = parseJwt(session.token)
      console.log('JWT payload:', profile) // Debug
      setSession((s) => ({ ...s, role: profile.role || 'admin' }))
    }
  }, [session.token, session.role])

  const handleLogout = () => {
    localStorage.removeItem('token')
    setSession({ token: null, role: null })
  }

  if (!session.token || !session.role) {
    return <Login onSuccess={setSession} />
  }

  return <AppShell role={session.role} onLogout={handleLogout} />
}
