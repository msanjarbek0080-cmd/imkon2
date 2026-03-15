import React, { useState, useEffect } from 'react'
import api from '../api'
import AttendanceDetail from './AttendanceDetail'

export default function MentorAttendanceView() {
  const [attendanceData, setAttendanceData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [error, setError] = useState('')
  const [showDetail, setShowDetail] = useState(false)
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [mentorName, setMentorName] = useState('')

  useEffect(() => {
    const loadMyAttendance = async () => {
      try {
        setLoading(true)
        const res = await api.get('/api/attendance/my-attendance')
        setAttendanceData(res.data)
        
        // Mentor ismini olish
        const profileRes = await api.get('/api/users/profile')
        setMentorName(profileRes.data.full_name)
        
        // Birinchi kursni tanlash
        if (res.data.courses && res.data.courses.length > 0) {
          setSelectedCourse(res.data.courses[0].course_id)
        }
      } catch (e) {
        console.error(e)
        setError('Davomat ma\'lumotlarini yuklashda xato')
      } finally {
        setLoading(false)
      }
    }

    loadMyAttendance()
  }, [])

  const handleViewDetails = (lesson, course) => {
    setSelectedLesson({
      courseId: course.course_id,
      lessonDate: lesson.lesson_date,
      mentorName: mentorName,
      courseName: course.course_name
    })
    setShowDetail(true)
  }

  if (loading) return <div className="p-6 text-center">⏳ Yuklanmoqda...</div>
  if (error) return <div className="p-6 text-center text-red-600">{error}</div>
  if (!attendanceData || attendanceData.courses.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        📭 Hali davomat yozuvlari yo'q
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">📊 Mening Davomatlarim</h1>

        <div className="space-y-6">
          {attendanceData.courses.map((course) => (
            <div key={course.course_id} className="bg-white rounded-lg shadow-lg overflow-hidden">
              {/* Kurs Sarlavha */}
              <div
                onClick={() =>
                  setSelectedCourse(
                    selectedCourse === course.course_id ? null : course.course_id
                  )
                }
                className="bg-blue-600 text-white p-4 cursor-pointer hover:bg-blue-700 transition flex items-center justify-between"
              >
                <div>
                  <h2 className="text-xl font-bold">📚 {course.course_name}</h2>
                  <p className="text-blue-100">{course.lessons.length} ta dars</p>
                </div>
                <span className="text-2xl">
                  {selectedCourse === course.course_id ? '▼' : '▶'}
                </span>
              </div>

              {/* Kurs Darslari */}
              {selectedCourse === course.course_id && (
                <div className="p-6">
                  {/* Dars Ro'yxati */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-4 py-2 text-left">📅 Sana</th>
                          <th className="px-4 py-2 text-center">👥 Jami</th>
                          <th className="px-4 py-2 text-center bg-green-100">✅ Keldi</th>
                          <th className="px-4 py-2 text-center bg-red-100">❌ Kelmadi</th>
                          <th className="px-4 py-2 text-center">% Keldi</th>
                          <th className="px-4 py-2 text-center">🔍 Tafsilot</th>
                        </tr>
                      </thead>
                      <tbody>
                        {course.lessons.map((lesson, idx) => {
                          const percent = lesson.total_records > 0
                            ? Math.round((lesson.present_count / lesson.total_records) * 100)
                            : 0
                          return (
                            <tr
                              key={idx}
                              className="border-t border-gray-200 hover:bg-gray-50"
                            >
                              <td className="px-4 py-3 font-semibold">
                                {new Date(lesson.lesson_date).toLocaleDateString('uz-UZ')}
                              </td>
                              <td className="px-4 py-3 text-center font-bold">
                                {lesson.total_records}
                              </td>
                              <td className="px-4 py-3 text-center text-green-600 font-bold">
                                {lesson.present_count}
                              </td>
                              <td className="px-4 py-3 text-center text-red-600 font-bold">
                                {lesson.absent_count}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className={`inline-block px-3 py-1 rounded-full text-white font-bold ${
                                    percent >= 80
                                      ? 'bg-green-500'
                                      : percent >= 60
                                      ? 'bg-yellow-500'
                                      : 'bg-red-500'
                                  }`}
                                >
                                  {percent}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => handleViewDetails(lesson, course)}
                                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 font-semibold text-sm"
                                >
                                  📋 Ko'rish
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {course.lessons.length === 0 && (
                    <p className="text-center text-gray-500 py-4">
                      📭 Shu kurs uchun davomat yozuvlari yo'q
                    </p>
                  )}

                  {/* Qisqacha statistika */}
                  {course.lessons.length > 0 && (
                    <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200">
                      <div className="bg-slate-50 p-4 rounded-lg text-center">
                        <p className="text-sm text-slate-600 mb-1">Jami Darslar</p>
                        <p className="text-2xl font-bold text-slate-900">{course.lessons.length}</p>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg text-center">
                        <p className="text-sm text-green-600 mb-1">O'rtacha Kelganlar</p>
                        <p className="text-2xl font-bold text-green-600">
                          {Math.round(course.lessons.reduce((sum, l) => sum + l.present_count, 0) / course.lessons.length)}
                        </p>
                      </div>
                      <div className="bg-red-50 p-4 rounded-lg text-center">
                        <p className="text-sm text-red-600 mb-1">O'rtacha Kelmaganlar</p>
                        <p className="text-2xl font-bold text-red-600">
                          {Math.round(course.lessons.reduce((sum, l) => sum + l.absent_count, 0) / course.lessons.length)}
                        </p>
                      </div>
                      <div className="bg-blue-50 p-4 rounded-lg text-center">
                        <p className="text-sm text-blue-600 mb-1">O'rtacha Presentlik</p>
                        <p className="text-2xl font-bold text-blue-600">
                          {Math.round(
                            course.lessons.reduce((sum, l) => 
                              sum + (l.total_records > 0 ? (l.present_count / l.total_records) * 100 : 0), 0
                            ) / course.lessons.length
                          )}%
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Dars Tafsilotlari Modal */}
      {showDetail && selectedLesson && (
        <AttendanceDetail
          courseId={selectedLesson.courseId}
          lessonDate={selectedLesson.lessonDate}
          mentorName={selectedLesson.mentorName}
          courseName={selectedLesson.courseName}
          onClose={() => setShowDetail(false)}
        />
      )}
    </div>
  )
}
