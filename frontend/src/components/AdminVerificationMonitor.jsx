import React, { useState, useEffect } from 'react'
import api from '../api'

export default function AdminVerificationMonitor() {
  const [verifications, setVerifications] = useState([])
  const [todayStats, setTodayStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    date_from: new Date().toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0],
    mentor_id: '',
    branch_id: '',
    status: ''
  })
  const [branches, setBranches] = useState([])
  const [mentors, setMentors] = useState([])
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      const [todayRes, branchesRes, usersRes] = await Promise.all([
        api.get('/api/attendance/admin/verifications/today'),
        api.get('/api/branches'),
        api.get('/api/users')
      ])
      
      setTodayStats(todayRes.data)
      setVerifications(todayRes.data.verifications || [])
      setBranches(branchesRes.data || [])
      setMentors((usersRes.data || []).filter(u => u.role === 'mentor'))
    } catch (error) {
      console.error('Ma\'lumot yuklashda xato:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadFilteredData = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (filter.date_from) params.append('date_from', filter.date_from)
      if (filter.date_to) params.append('date_to', filter.date_to)
      if (filter.mentor_id) params.append('mentor_id', filter.mentor_id)
      if (filter.branch_id) params.append('branch_id', filter.branch_id)
      if (filter.status) params.append('status', filter.status)
      
      const response = await api.get(`/api/attendance/admin/verifications?${params.toString()}`)
      setVerifications(response.data || [])
    } catch (error) {
      console.error('Filtr qilishda xato:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      verified: { bg: 'bg-green-100', text: 'text-green-800', label: '✅ Tasdiqlangan' },
      failed: { bg: 'bg-red-100', text: 'text-red-800', label: '❌ Muvaffaqiyatsiz' },
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '⏳ Kutilmoqda' },
      expired: { bg: 'bg-gray-100', text: 'text-gray-800', label: '⏰ Muddati o\'tgan' }
    }
    const badge = badges[status] || badges.pending
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return date.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  if (loading && !todayStats) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Yuklanmoqda...</span>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 flex items-center">
        <svg className="w-7 h-7 md:w-8 md:h-8 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
        Mentor Tasdiqlash Monitoring
      </h2>

      {/* Bugungi statistika */}
      {todayStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border rounded-lg p-4 shadow-sm">
            <p className="text-sm text-gray-600">Jami</p>
            <p className="text-2xl font-bold text-gray-800">{todayStats.total}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm text-green-600">Tasdiqlangan</p>
            <p className="text-2xl font-bold text-green-700">{todayStats.verified}</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-600">Muvaffaqiyatsiz</p>
            <p className="text-2xl font-bold text-red-700">{todayStats.failed}</p>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-600">Kutilmoqda</p>
            <p className="text-2xl font-bold text-yellow-700">{todayStats.pending}</p>
          </div>
        </div>
      )}

      {/* Filterlar */}
      <div className="bg-white border rounded-lg p-4 shadow-sm">
        <h3 className="font-medium text-gray-800 mb-3">🔍 Filtr</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div>
            <label className="text-xs text-gray-600">Boshlanish sana</label>
            <input
              type="date"
              value={filter.date_from}
              onChange={(e) => setFilter({...filter, date_from: e.target.value})}
              className="w-full border rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">Tugash sana</label>
            <input
              type="date"
              value={filter.date_to}
              onChange={(e) => setFilter({...filter, date_to: e.target.value})}
              className="w-full border rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">Mentor</label>
            <select
              value={filter.mentor_id}
              onChange={(e) => setFilter({...filter, mentor_id: e.target.value})}
              className="w-full border rounded-md px-3 py-2 text-sm"
            >
              <option value="">Barcha mentorlar</option>
              {mentors.map(m => (
                <option key={m.id} value={m.id}>{m.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Filial</label>
            <select
              value={filter.branch_id}
              onChange={(e) => setFilter({...filter, branch_id: e.target.value})}
              className="w-full border rounded-md px-3 py-2 text-sm"
            >
              <option value="">Barcha filiallar</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Holat</label>
            <select
              value={filter.status}
              onChange={(e) => setFilter({...filter, status: e.target.value})}
              className="w-full border rounded-md px-3 py-2 text-sm"
            >
              <option value="">Barchasi</option>
              <option value="verified">Tasdiqlangan</option>
              <option value="failed">Muvaffaqiyatsiz</option>
              <option value="pending">Kutilmoqda</option>
            </select>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={loadFilteredData}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
          >
            🔍 Qidirish
          </button>
          <button
            onClick={loadInitialData}
            className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300"
          >
            🔄 Yangilash
          </button>
        </div>
      </div>

      {/* Jadval */}
      <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Mentor</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Kurs</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Filial</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Sana</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">📍 Geo</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">📸 Yuz</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Moslik</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Holat</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Vaqt</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Masofa</th>
              </tr>
            </thead>
            <tbody>
              {verifications.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-500">
                    Ma'lumot topilmadi
                  </td>
                </tr>
              ) : (
                verifications.map((v, idx) => (
                  <tr key={v.id || idx} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-medium">{v.mentor_name}</span>
                    </td>
                    <td className="px-4 py-3">{v.course_name}</td>
                    <td className="px-4 py-3">{v.branch_name}</td>
                    <td className="px-4 py-3">{formatDate(v.lesson_date)}</td>
                    <td className="px-4 py-3 text-center">
                      {v.geo_status === 'verified' ? (
                        <span className="text-green-600" title={`Tasdiqlangan: ${v.geo_verified_at || '-'}`}>
                          ✅ {v.geo_verified_at || ''}
                        </span>
                      ) : v.geo_status === 'failed' ? (
                        <span className="text-red-600">❌</span>
                      ) : (
                        <span className="text-gray-400">⏳</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {v.face_status === 'verified' ? (
                        <span 
                          className="text-green-600 cursor-pointer hover:underline"
                          onClick={() => v.face_image_path && setSelectedImage(v)}
                          title="Rasmni ko'rish uchun bosing"
                        >
                          ✅ {v.face_verified_at || ''}
                        </span>
                      ) : v.face_status === 'failed' ? (
                        <span 
                          className="text-red-600 cursor-pointer hover:underline"
                          onClick={() => v.face_image_path && setSelectedImage(v)}
                          title="Rasmni ko'rish uchun bosing"
                        >
                          ❌
                        </span>
                      ) : (
                        <span className="text-gray-400">⏳</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {v.face_similarity ? (
                        <span className={`font-medium ${v.face_similarity >= 70 ? 'text-green-600' : 'text-red-600'}`}>
                          {v.face_similarity.toFixed(1)}%
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {getStatusBadge(v.status)}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs">
                      {v.verification_time || v.verification_date?.split('T')[1]?.substring(0,8) || '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {v.distance_meters ? (
                        <span className={v.distance_meters <= 50 ? 'text-green-600' : 'text-red-600'}>
                          {v.distance_meters}m
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rasm ko'rish modali */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="bg-white rounded-xl p-4 max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold">
                📸 {selectedImage.mentor_name} - {selectedImage.course_name}
              </h3>
              <button
                onClick={() => setSelectedImage(null)}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>
            <div className="bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={`/api/uploads/face_verifications/${selectedImage.face_image_path?.split('/').pop()}`}
                alt="Face verification"
                className="w-full h-auto"
                onError={(e) => {
                  e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y="50" x="50" text-anchor="middle" font-size="12">Rasm yuklanmadi</text></svg>'
                }}
              />
            </div>
            <div className="mt-3 text-sm text-gray-600 space-y-1">
              <p><strong>Sana:</strong> {formatDate(selectedImage.lesson_date)}</p>
              <p><strong>Vaqt:</strong> {selectedImage.face_verified_at || '-'}</p>
              <p><strong>Filial:</strong> {selectedImage.branch_name}</p>
              <p><strong>Masofa:</strong> {selectedImage.distance_meters}m</p>
            </div>
          </div>
        </div>
      )}

      {/* Qo'llanma */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-800 mb-2">ℹ️ Izohlar</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>📍 <strong>Geo</strong> - Geolokatsiya tasdiqlash (50m radius)</li>
          <li>📸 <strong>Yuz</strong> - Yuz orqali tasdiqlash (rasmni ko'rish uchun bosing)</li>
          <li>✅ - Muvaffaqiyatli tasdiqlangan</li>
          <li>❌ - Tasdiqlanmagan yoki xato</li>
          <li>⏳ - Hali tasdiqlanmagan</li>
        </ul>
      </div>
    </div>
  )
}
