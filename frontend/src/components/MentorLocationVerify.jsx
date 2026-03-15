import React, { useState, useEffect, useRef, useCallback } from 'react'
import api from '../api'

export default function MentorLocationVerify() {
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [verificationResult, setVerificationResult] = useState(null)
  const [locationError, setLocationError] = useState(null)
  const [currentLocation, setCurrentLocation] = useState(null)
  
  // Camera/Face state
  const [showCamera, setShowCamera] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [capturedImage, setCapturedImage] = useState(null)
  const [geoVerified, setGeoVerified] = useState(false)
  const [pendingCourseId, setPendingCourseId] = useState(null)
  const [faceDetected, setFaceDetected] = useState(false)
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const detectionIntervalRef = useRef(null)

  // Bugungi jadvallarni yuklash
  useEffect(() => {
    loadSchedules()
    return () => {
      stopCamera()
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current)
      }
    }
  }, [])

  const loadSchedules = async () => {
    try {
      setLoading(true)
      const response = await api.get('/api/attendance/mentor/current-schedule')
      setSchedules(response.data.schedules || [])
    } catch (error) {
      console.error('Jadval yuklashda xato:', error)
    } finally {
      setLoading(false)
    }
  }

  // Kamerani yoqish - faqat showCamera ni true qilish
  const startCamera = async () => {
    setCameraError(null)
    setCameraReady(false)
    setFaceDetected(false)
    setShowCamera(true)
  }

  // Modal ochilganda kamerani ishga tushirish
  useEffect(() => {
    if (showCamera && geoVerified && !streamRef.current) {
      const initCamera = async () => {
        try {
          const constraints = {
            video: {
              facingMode: 'user',
              width: { ideal: 1280, min: 640 },
              height: { ideal: 720, min: 480 },
              frameRate: { ideal: 30 }
            },
            audio: false
          }
          
          const stream = await navigator.mediaDevices.getUserMedia(constraints)
          streamRef.current = stream
          
          if (videoRef.current) {
            videoRef.current.srcObject = stream
            videoRef.current.onloadedmetadata = () => {
              videoRef.current.play()
                .then(() => {
                  setCameraReady(true)
                  console.log('Kamera tayyor')
                })
                .catch(err => {
                  console.error('Video play xatosi:', err)
                  setCameraError('Video ishga tushmadi')
                })
            }
          }
        } catch (error) {
          console.error('Kamera xatosi:', error)
          let errorMsg = 'Kameraga ruxsat berilmadi'
          
          if (error.name === 'NotAllowedError') {
            errorMsg = 'Kameraga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering.'
          } else if (error.name === 'NotFoundError') {
            errorMsg = 'Kamera topilmadi. Kamerangiz ulanganligini tekshiring.'
          } else if (error.name === 'NotReadableError') {
            errorMsg = 'Kamera band. Boshqa dastur kamerani ishlatayotgan bo\'lishi mumkin.'
          }
          
          setCameraError(errorMsg)
        }
      }
      
      // DOM tayyor bo'lishi uchun biroz kutish
      const timer = setTimeout(initCamera, 150)
      return () => clearTimeout(timer)
    }
  }, [showCamera, geoVerified])

  // Kamerani o'chirish
  const stopCamera = () => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current)
      detectionIntervalRef.current = null
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      streamRef.current = null
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    
    setShowCamera(false)
    setCapturedImage(null)
    setCameraReady(false)
    setFaceDetected(false)
  }

  // Rasm olish - yuqori sifatli
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) {
      console.error('Video yoki canvas topilmadi')
      return
    }
    
    const video = videoRef.current
    const canvas = canvasRef.current
    
    // Video o'lchamlarini olish
    const videoWidth = video.videoWidth
    const videoHeight = video.videoHeight
    
    if (!videoWidth || !videoHeight) {
      console.error('Video o\'lchamlari noto\'g\'ri:', videoWidth, videoHeight)
      setCameraError('Kamera hali tayyor emas. Biroz kuting.')
      return
    }
    
    // Canvas o'lchamlarini sozlash
    canvas.width = videoWidth
    canvas.height = videoHeight
    
    const ctx = canvas.getContext('2d')
    
    // Mirror effekt uchun
    ctx.translate(videoWidth, 0)
    ctx.scale(-1, 1)
    
    // Rasmni chizish
    ctx.drawImage(video, 0, 0, videoWidth, videoHeight)
    
    // Mirror ni qaytarish
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    
    // Yuqori sifatli JPEG
    const imageData = canvas.toDataURL('image/jpeg', 0.95)
    
    if (imageData && imageData.length > 100) {
      setCapturedImage(imageData)
      console.log('Rasm olingan, hajmi:', Math.round(imageData.length / 1024), 'KB')
    } else {
      setCameraError('Rasm olishda xato. Qayta urinib ko\'ring.')
    }
  }, [])

  // Qayta rasmga olish
  const retakePhoto = () => {
    setCapturedImage(null)
  }

  // Joriy joylashuvni olish
  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Brauzeringiz geolokatsiyani qo\'llab-quvvatlamaydi'))
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          })
        },
        (error) => {
          let message = 'Joylashuvni aniqlab bo\'lmadi'
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Joylashuv ruxsati berilmagan. Iltimos, brauzer sozlamalaridan ruxsat bering.'
              break
            case error.POSITION_UNAVAILABLE:
              message = 'Joylashuv ma\'lumoti mavjud emas'
              break
            case error.TIMEOUT:
              message = 'Joylashuvni aniqlash vaqti tugadi'
              break
          }
          reject(new Error(message))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      )
    })
  }

  // Boshlang'ich tekshirish (geolokatsiya)
  const startVerification = async (courseId) => {
    setVerifying(true)
    setSelectedCourse(courseId)
    setVerificationResult(null)
    setLocationError(null)
    setGeoVerified(false)
    setCapturedImage(null)

    try {
      // Geolokatsiyani olish
      const location = await getCurrentLocation()
      setCurrentLocation(location)
      setPendingCourseId(courseId)
      
      // Serverda geolokatsiyani tekshirish (faqat tekshirish uchun)
      const response = await api.post('/api/attendance/verify-mentor-location', {
        course_id: courseId,
        latitude: location.latitude,
        longitude: location.longitude
      })

      if (response.data.verified) {
        setGeoVerified(true)
        // Kamerani ochish
        await startCamera()
      } else {
        setVerificationResult({
          success: false,
          geo_verified: false,
          face_verified: false,
          message: response.data.message,
          distance_meters: response.data.distance_meters
        })
      }
    } catch (error) {
      if (error.response?.data?.detail) {
        setLocationError(error.response.data.detail)
      } else {
        setLocationError(error.message || 'Tekshirishda xato yuz berdi')
      }
    } finally {
      setVerifying(false)
    }
  }

  // To'liq tasdiqlash (geo + face)
  const completeVerification = async () => {
    if (!capturedImage || !currentLocation || !pendingCourseId) return

    setVerifying(true)
    try {
      const response = await api.post('/api/attendance/mentor/verify-full', {
        course_id: pendingCourseId,
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        face_image: capturedImage,
        device_info: navigator.userAgent
      })

      setVerificationResult(response.data)
      
      // Yuz rasmi yuklanmaganlik tekshirish
      if (response.data.no_face_reference) {
        stopCamera()
        return
      }
      
      stopCamera()
      
      if (response.data.success) {
        // Muvaffaqiyatli - 5 soniyadan keyin tozalash
        setTimeout(() => {
          setGeoVerified(false)
          setPendingCourseId(null)
        }, 5000)
      }
    } catch (error) {
      setVerificationResult({
        success: false,
        message: error.response?.data?.detail || 'Tasdiqlashda xato'
      })
    } finally {
      setVerifying(false)
    }
  }

  // Bekor qilish
  const cancelVerification = () => {
    stopCamera()
    setGeoVerified(false)
    setPendingCourseId(null)
    setSelectedCourse(null)
    setVerificationResult(null)
  }

  // Vaqtni tekshirish - dars vaqtidami?
  const isCurrentTime = (startTime, endTime) => {
    if (!startTime || !endTime) return false
    
    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    
    const [startH, startM] = startTime.split(':').map(Number)
    const [endH, endM] = endTime.split(':').map(Number)
    
    const startMinutes = startH * 60 + startM - 15
    const endMinutes = endH * 60 + endM + 15
    
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Yuklanmoqda...</span>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <h2 className="text-xl md:text-2xl font-bold mb-6 text-gray-800 flex items-center">
        <svg className="w-7 h-7 md:w-8 md:h-8 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Darsni Tasdiqlash
      </h2>

      {/* Camera Modal */}
      {showCamera && geoVerified && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-4 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">📸 Yuzingizni Tasdiqlang</h3>
              <button
                onClick={cancelVerification}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>

            <div className="relative rounded-lg overflow-hidden bg-black aspect-[4/3]">
              {!capturedImage ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{ transform: 'scaleX(-1)' }}
                  />
                  {/* Yuklanish indikatori */}
                  {!cameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <div className="text-center text-white">
                        <div className="animate-spin rounded-full h-10 w-10 border-4 border-white border-t-transparent mx-auto mb-2"></div>
                        <p className="text-sm">Kamera yuklanmoqda...</p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="w-full h-full object-cover"
                />
              )}
              
              {/* Yuz ramkasi */}
              {!capturedImage && cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 md:w-56 md:h-56 border-4 border-green-400 rounded-full shadow-lg">
                    <div className="w-full h-full rounded-full border-2 border-white/30"></div>
                  </div>
                  <p className="absolute bottom-4 left-0 right-0 text-center text-white text-sm bg-black/50 py-1">
                    Yuzingizni doira ichiga joylashtiring
                  </p>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {cameraError && (
              <div className="mt-3 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                {cameraError}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              {!capturedImage ? (
                <button
                  onClick={capturePhoto}
                  disabled={!cameraReady}
                  className={`flex-1 py-3 rounded-lg font-semibold flex items-center justify-center transition-all ${
                    cameraReady 
                      ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95' 
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {cameraReady ? '📷 Rasmga olish' : '⏳ Kamera yuklanmoqda...'}
                </button>
              ) : (
                <>
                  <button
                    onClick={retakePhoto}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 active:scale-95"
                  >
                    🔄 Qayta olish
                  </button>
                  <button
                    onClick={completeVerification}
                    disabled={verifying}
                    className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-green-400 active:scale-95"
                  >
                    {verifying ? '⏳ Tekshirilmoqda...' : '✅ Tasdiqlash'}
                  </button>
                </>
              )}
            </div>

            <div className="mt-3 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700 text-center">
                💡 <strong>Maslahat:</strong> Yuzingiz yaxshi yoritilgan joyda, to'g'ridan-to'g'ri kameraga qarab turing
              </p>
            </div>
          </div>
        </div>
      )}

      {schedules.length === 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <svg className="w-12 h-12 mx-auto text-yellow-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-yellow-700">Bugun sizda dars jadvali yo'q</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 text-sm">
              <strong>📍 50 metr</strong> radiusda bo'lishingiz va <strong>📸 yuzingizni</strong> tasdiqlashingiz kerak
            </p>
          </div>

          {schedules.map((schedule) => {
            const isActive = isCurrentTime(schedule.start_time, schedule.end_time)
            const isSelected = selectedCourse === schedule.course_id

            return (
              <div
                key={schedule.schedule_id}
                className={`border rounded-lg p-4 transition-all ${
                  isActive 
                    ? 'border-green-300 bg-green-50' 
                    : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-gray-800">
                      {schedule.course_name}
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">
                      📍 {schedule.branch_name} • {schedule.room_name}
                    </p>
                    <p className="text-gray-600 text-sm">
                      🕐 {schedule.start_time} - {schedule.end_time}
                    </p>
                    {!schedule.branch_has_location && (
                      <p className="text-orange-600 text-sm mt-1">
                        ⚠️ Filialga geolokatsiya belgilanmagan
                      </p>
                    )}
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    {isActive && (
                      <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium">
                        🟢 Hozir dars vaqti
                      </span>
                    )}
                    <button
                      onClick={() => startVerification(schedule.course_id)}
                      disabled={verifying || !schedule.branch_has_location}
                      className={`px-4 py-2 rounded-lg font-medium transition-all text-sm md:text-base ${
                        !schedule.branch_has_location
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : verifying && isSelected
                          ? 'bg-blue-400 text-white cursor-wait'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {verifying && isSelected ? (
                        <span className="flex items-center">
                          <svg className="animate-spin h-4 w-4 mr-2" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Tekshirilmoqda...
                        </span>
                      ) : (
                        '📍 Darsni Boshlash'
                      )}
                    </button>
                  </div>
                </div>

                {/* Natija */}
                {isSelected && verificationResult && (
                  <div className={`mt-4 p-4 rounded-lg ${
                    verificationResult.success 
                      ? 'bg-green-100 border border-green-300' 
                      : 'bg-red-100 border border-red-300'
                  }`}>
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">
                        {verificationResult.success ? '✅' : '❌'}
                      </span>
                      <div>
                        <p className={`font-medium ${
                          verificationResult.success ? 'text-green-800' : 'text-red-800'
                        }`}>
                          {verificationResult.message}
                        </p>
                        <div className="mt-2 text-sm text-gray-600 space-y-1">
                          {verificationResult.geo_verified !== undefined && (
                            <p>
                              📍 Joylashuv: {verificationResult.geo_verified ? '✅ Tasdiqlandi' : '❌ Tasdiqlanmadi'}
                              {verificationResult.distance_meters && ` (${verificationResult.distance_meters}m)`}
                            </p>
                          )}
                          {verificationResult.face_verified !== undefined && (
                            <p>
                              📸 Yuz: {verificationResult.face_verified ? '✅ Tasdiqlandi' : '❌ Tasdiqlanmadi'}
                            </p>
                          )}
                          {verificationResult.verified_at && (
                            <p>
                              🕐 Vaqt: {new Date(verificationResult.verified_at).toLocaleTimeString('uz-UZ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {isSelected && locationError && (
                  <div className="mt-4 p-4 rounded-lg bg-red-100 border border-red-300">
                    <p className="text-red-800 font-medium">❌ {locationError}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Joylashuv ma'lumoti */}
      {currentLocation && !showCamera && (
        <div className="mt-6 p-4 bg-gray-100 rounded-lg text-sm text-gray-600">
          <p><strong>📍 Sizning joylashuvingiz:</strong></p>
          <p>Kenglik: {currentLocation.latitude.toFixed(6)}</p>
          <p>Uzunlik: {currentLocation.longitude.toFixed(6)}</p>
          <p>Aniqlik: ~{Math.round(currentLocation.accuracy)} metr</p>
        </div>
      )}

      {/* Qo'llanma */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-medium text-blue-800 mb-2">ℹ️ Qo'llanma</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>1. "Darsni Boshlash" tugmasini bosing</li>
          <li>2. Joylashuvingiz tekshiriladi (50 metr radius)</li>
          <li>3. Kamera ochiladi - yuzingizni rasmga oling</li>
          <li>4. "Tasdiqlash" tugmasini bosing</li>
          <li>• Dars vaqtidan 15 daqiqa oldin/keyin tasdiqlash mumkin</li>
        </ul>
      </div>
    </div>
  )
}
