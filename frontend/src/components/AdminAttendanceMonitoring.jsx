import React, { useState, useEffect } from 'react'
import api from '../api'
import AttendanceDetail from './AttendanceDetail'

export default function AdminAttendanceMonitoring() {
  const [mentors, setMentors] = useState([])
  const [selectedMentor, setSelectedMentor] = useState(null)
  const [loading, setLoading] = useState(false)
  const [userRole, setUserRole] = useState('')
  const [showDetail, setShowDetail] = useState(false)
  const [selectedLesson, setSelectedLesson] = useState(null)

  useEffect(() => {
    // Role olish
    const token = localStorage.getItem('token')
    if (token) {
      const [, payload] = token.split('.')
      const decoded = JSON.parse(atob(payload))
      setUserRole(decoded.role)
    }
  }, [])

  // Davomat monitoringni olish
  useEffect(() => {
    const fetchMonitoring = async () => {
      setLoading(true)
      try {
        const response = await api.get('/api/attendance/mentor-monitoring')
        setMentors(response.data.mentors || [])
      } catch (error) {
        console.error('Davomat olishda xato:', error)
      } finally {
        setLoading(false)
      }
    }

    if (userRole === 'admin' || userRole === 'manager') {
      fetchMonitoring()
    }
  }, [userRole])

  const handleViewDetails = (lesson, course, mentor) => {
    setSelectedLesson({
      courseId: course.course_id,
      lessonDate: lesson.lesson_date,
      mentorName: mentor.mentor_name,
      courseName: course.course_name
    })
    setShowDetail(true)
  }

  if (!userRole || (userRole !== 'admin' && userRole !== 'manager')) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
        ⛔ Siz bu sahifaga kira olmaysiz
      </div>
    )
  }

  if (loading) {
    return <div className="p-6 text-center">⏳ Yuklanmoqda...</div>
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">📊 Davomat Monitoringi</h1>

        {mentors.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
            📭 Hali davomat yozuvlari yo'q
          </div>
        ) : (
          <div className="space-y-6">
            {mentors.map((mentor) => (
              <div key={mentor.mentor_id} className="bg-white rounded-lg shadow-lg overflow-hidden">
                {/* Mentor Sarlavha */}
                <div
                  onClick={() =>
                    setSelectedMentor(
                      selectedMentor === mentor.mentor_id ? null : mentor.mentor_id
                    )
                  }
                  className="bg-blue-600 text-white p-4 cursor-pointer hover:bg-blue-700 transition flex items-center justify-between"
                >
                  <div>
                    <h2 className="text-xl font-bold">👨‍🏫 {mentor.mentor_name}</h2>
                    <p className="text-blue-100">{mentor.courses.length} ta kurs</p>
                  </div>
                  <span className="text-2xl">
                    {selectedMentor === mentor.mentor_id ? '▼' : '▶'}
                  </span>
                </div>

                {/* Mentor Kurslar */}
                {selectedMentor === mentor.mentor_id && (
                  <div className="p-6 space-y-4">
                    {mentor.courses.map((course) => (
                      <div key={course.course_id} className="border border-gray-200 rounded-lg p-4">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">
                          📚 {course.course_name}
                        </h3>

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
                                        onClick={() => handleViewDetails(lesson, course, mentor)}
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
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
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
