import React, { useState, useEffect } from 'react'
import api from '../api'

export default function AttendanceForm() {
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [userRole, setUserRole] = useState('')
  const [savedAttendance, setSavedAttendance] = useState({})
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [viewingDate, setViewingDate] = useState(null)
  const [viewingDetails, setViewingDetails] = useState([])

  // Saqlangan davomatni yuklash
  const loadSavedAttendance = async () => {
    if (!selectedCourse || !selectedDate) return

    try {
      const response = await api.get(`/api/attendance?course_id=${selectedCourse}&lesson_date=${selectedDate}`)
      if (response.data) {
        const attendanceMap = {}
        response.data.forEach(record => {
          attendanceMap[record.student_id] = record.status
        })
        setSavedAttendance(attendanceMap)
      }
    } catch (error) {
      console.error('Saqlangan davomatni yuklashda xato:', error)
    }
  }

  // Davomat tarixini yuklash (barcha saqlanganlar)
  const loadAttendanceHistory = async () => {
    if (!selectedCourse) return

    try {
      const response = await api.get(`/api/attendance?course_id=${selectedCourse}`)
      if (response.data && Array.isArray(response.data)) {
        // Sana bo'yicha gruppalash va statistika hisoblash
        const groupedByDate = {}
        response.data.forEach(record => {
          const date = record.lesson_date
          if (!groupedByDate[date]) {
            groupedByDate[date] = { present: 0, absent: 0, total: 0 }
          }
          groupedByDate[date].total++
          if (record.status === 'present') {
            groupedByDate[date].present++
          } else {
            groupedByDate[date].absent++
          }
        })

        // Array ga aylantirish va sortlash
        const historyArray = Object.entries(groupedByDate)
          .map(([date, stats]) => ({
            date,
            totalWritten: students.length || stats.total,
            present: stats.present,
            absent: stats.absent,
            percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date))

        setAttendanceHistory(historyArray)
      }
    } catch (error) {
      console.error('Davomat tarixini yuklashda xato:', error)
    }
  }

  // User roli va kurslarni olish
  useEffect(() => {
    const fetchData = async () => {
      try {
        // JWT'dan role olish
        const token = localStorage.getItem('token')
        let userRoleFromToken = 'admin'
        
        if (token) {
          const [, payload] = token.split('.')
          const decoded = JSON.parse(atob(payload))
          userRoleFromToken = decoded.role
          setUserRole(decoded.role)
        }

        // Kurslarni olish
        let coursesData = []
        if (userRoleFromToken === 'mentor') {
          const response = await api.get('/api/courses/mentor-students')
          coursesData = Array.isArray(response.data) ? response.data : (response.data.courses || [])
        } else {
          // Admin/Manager barcha kurslarni ko'radi
          const response = await api.get('/api/courses/all-with-students')
          coursesData = Array.isArray(response.data) ? response.data : []
        }
        
        setCourses(coursesData)
      } catch (error) {
        console.error('Ma\'lumot olishda xato:', error)
        setMessage('❌ Kurslar yuklanishida xato')
      }
    }

    fetchData()
  }, [])

  // Kurs tanlanganda talabalarni yuklash
  useEffect(() => {
    if (!selectedCourse) return

    const course = courses.find(c => c.course_id === selectedCourse)
    if (course) {
      setStudents(course.students)
      
      // Davomat default qiymatlarini o'rnatish (barchasi kelgan deb)
      const initialAttendance = {}
      course.students.forEach(student => {
        initialAttendance[student.id] = 'present'
      })
      setAttendance(initialAttendance)
      
      // Saqlangan davomatni yuklash
      loadSavedAttendance()
      // Davomat tarixini yuklash
      loadAttendanceHistory()
    }
  }, [selectedCourse, courses, selectedDate])

  const handleAttendanceChange = (studentId, status) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }))
  }

  // Saqlangan davomatni ko'rish
  const handleViewAttendance = async (date) => {
    if (!selectedCourse) return

    try {
      const response = await api.get(`/api/attendance?course_id=${selectedCourse}&lesson_date=${date}`)
      if (response.data) {
        const detailedList = response.data.map(record => {
          const student = students.find(s => s.id === record.student_id)
          return {
            ...record,
            student_name: student?.full_name || 'Noma\'lum',
            student_phone: student?.phone || '-'
          }
        })
        setViewingDate(date)
        setViewingDetails(detailedList)
      }
    } catch (error) {
      console.error('Davomatni ko\'rishda xato:', error)
    }
  }

  const handleSaveAttendance = async () => {
    if (!selectedCourse || !selectedDate) {
      setMessage('❌ Kurs va sanani tanlang')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      // Har bir talaba uchun davomat saqlash
      const course = courses.find(c => c.course_id === selectedCourse)
      
      if (!course) {
        throw new Error('Kurs topilmadi')
      }
      
      if (!course.students || course.students.length === 0) {
        throw new Error('Shu kursda talabalar yo\'q')
      }
      
      // HTML date input YYYY-MM-DD formatida beradi
      const dateStr = selectedDate
      
      for (const student of course.students) {
        const status = attendance[student.id] || 'present'
        
        try {
          await api.post('/api/attendance', {
            student_id: student.id,
            course_id: selectedCourse,
            lesson_date: dateStr,
            status: status
          })
        } catch (error) {
          // Agar davomat allaqachon mavjud bo'lsa, skip qilish
          if (error.response?.status === 400) {
            const detail = error.response?.data?.detail || ''
            if (detail.includes('already exists') || detail.includes('allaqachon')) {
              console.log(`${student.full_name} uchun davomat allaqachon saqlangan`)
              continue
            }
          }
          // Boshqa xatolar uchun throw qilish
          throw error
        }
      }

      setMessage('✅ Davomat muvaffaqiyatli saqlandi!')
      setAttendance({})
      // Saqlangan davomatni yangi yuklash
      await loadSavedAttendance()
      await loadAttendanceHistory()
      setTimeout(() => setMessage(''), 3000)
    } catch (error) {
      console.error('Davomat saqlashda xato:', error)
      let errorMessage = 'Noma\'lum xato'
      
      if (error.response?.status === 401) {
        errorMessage = 'Avtentifikasiya kerak - iltimos login qiling'
      } else if (error.response?.status === 403) {
        errorMessage = 'Sizda ruxsat yo\'q - faqat o\'z kursga davomat saqlashingiz mumkin'
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.detail || 'Noto\'g\'ri ma\'lumot yuborildi'
      } else if (error.response?.status === 404) {
        errorMessage = 'Kurs yoki talabalar topilmadi'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setMessage('❌ Davomat saqlashda xato: ' + errorMessage)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">📋 Davomat Yozish</h1>

        {message && (
          <div className={`mb-4 p-4 rounded ${message.includes('✅') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {message}
          </div>
        )}

        {/* Kurs Tanlash */}
        <div className="mb-6">
          <label className="block text-sm font-semibold mb-2 text-gray-700">
            Kurs tanlang:
          </label>
          <select
            value={selectedCourse || ''}
            onChange={(e) => setSelectedCourse(parseInt(e.target.value) || null)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Kurs tanlang --</option>
            {courses.map((course) => (
              <option key={course.course_id} value={course.course_id}>
                {course.course_name} ({course.students.length} talaba)
              </option>
            ))}
          </select>
        </div>

        {/* Sana Tanlash */}
        <div className="mb-6">
          <label className="block text-sm font-semibold mb-2 text-gray-700">
            Dars sanasi:
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Talabalar Davomat */}
        {selectedCourse && students.length > 0 ? (
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-4 text-gray-700">
              👥 Talabalar ({students.length})
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {students.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between bg-gray-50 p-4 rounded-lg border border-gray-200"
                >
                  <div>
                    <p className="font-semibold text-gray-800">{student.full_name}</p>
                    <p className="text-sm text-gray-600">{student.phone}</p>
                    {/* Saqlangan davomatni ko'rsatish */}
                    {savedAttendance[student.id] && (
                      <p className="text-xs mt-1">
                        {savedAttendance[student.id] === 'present' 
                          ? '✅ Saqlangan: Keldi' 
                          : '❌ Saqlangan: Kelmadi'}
                      </p>
                    )}
                  </div>
                  <select
                    value={attendance[student.id] || 'present'}
                    onChange={(e) => handleAttendanceChange(student.id, e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="present">✅ Keldi</option>
                    <option value="absent">❌ Kelmadi</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
      ) : null}

      {selectedCourse && students.length > 0 ? (
          <button
            onClick={handleSaveAttendance}
            disabled={saving}
            className={`w-full py-3 rounded-lg font-bold text-white ${
              saving
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 active:scale-95'
            } transition`}
          >
            {saving ? '⏳ Saqlanmoqda...' : '💾 Davomatni Saqlash'}
          </button>
        ) : selectedCourse ? (
          <div className="text-center text-yellow-600 py-8 bg-yellow-50 rounded-lg border border-yellow-200">
            ⚠️ Shu kurs uchun talabalar topilmadi
          </div>
        ) : null}

        {!selectedCourse && (
          <div className="text-center text-gray-500 py-8">
            📚 Davomat yozish uchun kurs tanlang
          </div>
        )}

        {/* Saqlangan Davomatdagi Talabalar Ro'yxati */}
        {selectedCourse && Object.keys(savedAttendance).length > 0 && (
          <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border-2 border-blue-200">
            <h3 className="text-lg font-bold mb-4 text-gray-800">📋 Bugun Saqlanganlar ({Object.keys(savedAttendance).length})</h3>
            <div className="space-y-2">
              {students.map(student => {
                const status = savedAttendance[student.id]
                if (!status) return null
                
                return (
                  <div
                    key={student.id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      status === 'present'
                        ? 'bg-green-100 border-green-300'
                        : 'bg-red-100 border-red-300'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-gray-800">{student.full_name}</p>
                      <p className="text-xs text-gray-600">{student.phone}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full font-bold text-sm ${
                      status === 'present'
                        ? 'bg-green-500 text-white'
                        : 'bg-red-500 text-white'
                    }`}>
                      {status === 'present' ? '✅ Keldi' : '❌ Kelmadi'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {selectedCourse && attendanceHistory.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xl font-bold mb-4 text-gray-700">📊 Saqlangan Davomatlar Tarixi</h2>
            <div className="overflow-x-auto bg-gray-50 rounded-lg border border-gray-200">
              <table className="w-full min-w-max">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 whitespace-nowrap">Dars Sanasi</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 whitespace-nowrap">Jami Yoz</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-green-600 whitespace-nowrap">Kelganlar</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-red-600 whitespace-nowrap">Kelmaganlar</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-blue-600 whitespace-nowrap">Presentlik %</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 whitespace-nowrap">Ko'rish</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.map((record, index) => (
                    <tr 
                      key={index} 
                      className="border-b border-gray-200 hover:bg-gray-100 transition"
                    >
                      <td className="px-4 py-4 text-sm font-medium text-gray-800 whitespace-nowrap">{record.date}</td>
                      <td className="px-4 py-4 text-center text-sm text-gray-600 whitespace-nowrap">{record.totalWritten}</td>
                      <td className="px-4 py-4 text-center text-sm font-semibold text-green-600 bg-green-50 whitespace-nowrap">
                        {record.present}
                      </td>
                      <td className="px-4 py-4 text-center text-sm font-semibold text-red-600 bg-red-50 whitespace-nowrap">
                        {record.absent}
                      </td>
                      <td className="px-4 py-4 text-center text-sm font-bold text-blue-600 whitespace-nowrap">
                        {record.percentage}%
                      </td>
                      <td className="px-4 py-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => handleViewAttendance(record.date)}
                          className="px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700 active:scale-95 transition"
                        >
                          👁️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Davomatni Ko'rish Modali */}
        {viewingDate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-96 overflow-y-auto">
              <div className="sticky top-0 bg-gray-100 p-6 border-b border-gray-200 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">
                  📅 {viewingDate} sanasi davomati
                </h3>
                <button
                  onClick={() => {
                    setViewingDate(null)
                    setViewingDetails([])
                  }}
                  className="text-gray-600 hover:text-gray-800 text-2xl"
                >
                  ✕
                </button>
              </div>

              <div className="p-6">
                {viewingDetails.length > 0 ? (
                  <div className="space-y-2">
                    {/* Kelganlar */}
                    {viewingDetails.filter(d => d.status === 'present').length > 0 && (
                      <div>
                        <h4 className="font-bold text-green-700 mb-2">✅ Kelganlar ({viewingDetails.filter(d => d.status === 'present').length})</h4>
                        <div className="space-y-2 mb-4">
                          {viewingDetails.filter(d => d.status === 'present').map((detail, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200"
                            >
                              <div>
                                <p className="font-semibold text-gray-800">{detail.student_name}</p>
                                <p className="text-sm text-gray-600">{detail.student_phone}</p>
                              </div>
                              <span className="bg-green-500 text-white px-3 py-1 rounded font-bold text-sm">
                                ✅ Keldi
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Kelmaganlar */}
                    {viewingDetails.filter(d => d.status === 'absent').length > 0 && (
                      <div>
                        <h4 className="font-bold text-red-700 mb-2">❌ Kelmaganlar ({viewingDetails.filter(d => d.status === 'absent').length})</h4>
                        <div className="space-y-2">
                          {viewingDetails.filter(d => d.status === 'absent').map((detail, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200"
                            >
                              <div>
                                <p className="font-semibold text-gray-800">{detail.student_name}</p>
                                <p className="text-sm text-gray-600">{detail.student_phone}</p>
                              </div>
                              <span className="bg-red-500 text-white px-3 py-1 rounded font-bold text-sm">
                                ❌ Kelmadi
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-center text-gray-500">Davomat ma'lumotlari topilmadi</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
  

