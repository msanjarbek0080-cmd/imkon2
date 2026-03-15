import React, { useState, useEffect } from 'react'
import api from '../api'

export default function AttendanceDetail({ courseId, lessonDate, mentorName, courseName, onClose }) {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editStatus, setEditStatus] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [canEdit, setCanEdit] = useState(false)
  const [attendanceMap, setAttendanceMap] = useState({}) // Attendance ID larini saqlash
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    not_recorded: 0
  })

  useEffect(() => {
    // Bugungi kunga qarab tahrirlash imkoniyatini tekshirish
    const today = new Date().toISOString().split('T')[0]
    setCanEdit(lessonDate === today)
  }, [lessonDate])

  useEffect(() => {
    fetchDetails()
  }, [courseId, lessonDate])

  const fetchDetails = async () => {
    setLoading(true)
    try {
      const response = await api.get(
        `/api/attendance/lesson-details/${courseId}/${lessonDate}`
      )
      const data = response.data
      setStudents(data.students || [])
      
      // Attendance ID larini saqlash uchun map yaratish
      const attendanceData = await api.get(`/api/attendance/course/${courseId}`)
      const newAttendanceMap = {}
      attendanceData.data.forEach(att => {
        if (att.lesson_date === lessonDate) {
          newAttendanceMap[att.student_id] = att.id
        }
      })
      setAttendanceMap(newAttendanceMap)
      
      setStats({
        total: data.total_students,
        present: data.present_count,
        absent: data.absent_count,
        not_recorded: data.not_recorded_count
      })
    } catch (error) {
      console.error('Tafsilotlar yuklanishda xato:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditClick = (student) => {
    setEditingId(student.student_id)
    setEditStatus(student.status)
    setEditNotes(student.notes)
  }

  const handleAddAttendance = async (student) => {
    // Qayd etilmagan talaba uchun davomat qo'shish
    const status = confirm(`${student.student_name} uchun davomatni qayd etmoqchimisiz?\n\nKeldi deb qayd qilish uchun OK bosing, Kelmadi deb qayd qilish uchun Bekor bosing`)
    
    try {
      const payload = {
        status: status ? 'present' : 'absent',
        notes: ''
      }
      
      await api.post(
        `/api/attendance/lesson/${courseId}/${lessonDate}/${student.student_id}`,
        payload
      )
      
      // Tafsilotlarni yangilash
      await fetchDetails()
    } catch (error) {
      console.error('Davomat qo\'shishda xato:', error)
      alert('Davomat qo\'shishda xato: ' + (error.response?.data?.detail || error.message))
    }
  }

  const handleSaveEdit = async (studentId) => {
    try {
      const attendanceId = attendanceMap[studentId]
      
      if (!attendanceId) {
        alert('Davomat yozuvi topilmadi')
        return
      }

      // Status o'zgarish - API ga yuborish
      const updatePayload = {
        status: editStatus === 'present' ? 'present' : 'absent',
        notes: editNotes
      }

      await api.put(`/api/attendance/${attendanceId}`, updatePayload)
      
      // O'zgartirilgan talabaani yangilash
      setStudents(students.map(s => 
        s.student_id === studentId 
          ? { ...s, status: editStatus, notes: editNotes }
          : s
      ))
      
      setEditingId(null)
      // Statistikani yangilash
      await fetchDetails()
    } catch (error) {
      if (error.response?.status === 400) {
        alert('❌ Davomatni faqat qayd etilgan kuni tahrirlay olasiz!')
      } else {
        console.error('Tahrirlashda xato:', error)
        alert('Tahrirlashda xato yuz berdi: ' + (error.response?.data?.detail || error.message))
      }
    }
  }

  const handleCancel = () => {
    setEditingId(null)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800'
      case 'absent':
        return 'bg-red-100 text-red-800'
      case 'not_recorded':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status) => {
    switch (status) {
      case 'present':
        return '✅ Keldi'
      case 'absent':
        return '❌ Kelmadi'
      case 'not_recorded':
        return '⚪ Qayd etilmadi'
      default:
        return status
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4">
          <div className="text-center">⏳ Yuklanmoqda...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-8 max-w-4xl w-full max-h-screen overflow-y-auto">
        {/* Sarlavha */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">📝 Dars Davomati</h2>
            <p className="text-gray-600 mt-2">
              📚 <span className="font-semibold">{courseName}</span> • 
              👨‍🏫 <span className="font-semibold">{mentorName}</span> • 
              📅 <span className="font-semibold">{new Date(lessonDate).toLocaleDateString('uz-UZ')}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Statistika */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-gray-600 text-sm">👥 Jami</p>
            <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-gray-600 text-sm">✅ Keldi</p>
            <p className="text-2xl font-bold text-green-600">{stats.present}</p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-gray-600 text-sm">❌ Kelmadi</p>
            <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-gray-600 text-sm">⚪ Qayd etilmadi</p>
            <p className="text-2xl font-bold text-gray-600">{stats.not_recorded}</p>
          </div>
        </div>

        {/* Tahrirsh ogohlantirishi */}
        {canEdit ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-blue-800 text-sm">
              ✏️ <span className="font-semibold">Siz bugun davomatni tahrirlay olasiz</span> - 
              Tahrirlash uchun talabanomaning yonidagi tugmani bosing
            </p>
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <p className="text-yellow-800 text-sm">
              🔒 <span className="font-semibold">Siz bu davomatni tahrirlay olmaysiz</span> - 
              Davomatni faqat qayd etilgan kuni tahrirlay olasiz
            </p>
          </div>
        )}

        {/* O'quvchilar Ro'yxati */}
        {students.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            📭 O'quvchilar ro'yxati bo'sh
          </div>
        ) : (
          <div className="space-y-2">
            {students.map((student) => (
              <div
                key={student.student_id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
              >
                {editingId === student.student_id ? (
                  // Tahrirlash rejimi
                  <div className="flex-1 flex items-center gap-4">
                    <span className="font-semibold text-gray-800 min-w-48">
                      {student.student_name}
                    </span>
                    
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="present">✅ Keldi</option>
                      <option value="absent">❌ Kelmadi</option>
                    </select>

                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Izoh (ixtiyoriy)"
                      className="px-3 py-2 border border-gray-300 rounded-lg flex-1"
                    />

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveEdit(student.student_id)}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold text-sm"
                      >
                        💾 Saqlash
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-semibold text-sm"
                      >
                        ✕ Bekor
                      </button>
                    </div>
                  </div>
                ) : (
                  // Ko'rish rejimi
                  <>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">
                        {student.student_name}
                      </p>
                      {student.notes && (
                        <p className="text-sm text-gray-500 mt-1">📝 {student.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`px-4 py-2 rounded-full font-semibold text-sm ${getStatusColor(
                          student.status
                        )}`}
                      >
                        {getStatusLabel(student.status)}
                      </span>

                      {canEdit && student.status === 'not_recorded' && (
                        <button
                          onClick={() => handleAddAttendance(student)}
                          className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-semibold text-sm"
                        >
                          ➕ Qo'shish
                        </button>
                      )}

                      {canEdit && student.status !== 'not_recorded' && (
                        <button
                          onClick={() => handleEditClick(student)}
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold text-sm"
                        >
                          ✏️ Tahrirlash
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Yopish tugmasi */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-semibold"
          >
            ⬅️ Orqaga
          </button>
        </div>
      </div>
    </div>
  )
}
