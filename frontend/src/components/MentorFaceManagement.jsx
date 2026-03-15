import React, { useState, useEffect, useRef, useCallback } from 'react'
import ReactCrop from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import api from '../api'

export default function MentorFaceManagement() {
  const [mentors, setMentors] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMentor, setSelectedMentor] = useState(null)
  const [showCamera, setShowCamera] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [capturedImage, setCapturedImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState(null)
  
  // Crop state
  const [showCropModal, setShowCropModal] = useState(false)
  const [imageToCrop, setImageToCrop] = useState(null)
  const [crop, setCrop] = useState({ unit: '%', width: 50, aspect: 1 })
  const [completedCrop, setCompletedCrop] = useState(null)
  const imgRef = useRef(null)
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadMentors()
    return () => stopCamera()
  }, [])

  const loadMentors = async () => {
    try {
      setLoading(true)
      const response = await api.get('/api/users/mentors/faces')
      setMentors(response.data)
    } catch (error) {
      console.error('Mentorlarni yuklashda xato:', error)
      setMessage({ type: 'error', text: 'Mentorlarni yuklashda xato' })
    } finally {
      setLoading(false)
    }
  }

  // Kamerani yoqish
  const startCamera = async (mentor) => {
    setSelectedMentor(mentor)
    setCapturedImage(null)
    setMessage(null)
    setShowCamera(true)  // Avval modal ochilsin
  }

  // Modal ochilganda kamerani ishga tushirish
  useEffect(() => {
    if (showCamera && selectedMentor && !streamRef.current) {
      const initCamera = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
              facingMode: 'user', 
              width: { ideal: 1280, min: 640 },
              height: { ideal: 720, min: 480 }
            }
          })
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
                })
            }
          }
        } catch (error) {
          console.error('Kamera xatosi:', error)
          setMessage({ type: 'error', text: 'Kameraga ruxsat berilmadi yoki kamera topilmadi' })
          setShowCamera(false)
        }
      }
      
      // Biroz kutib keyin ishga tushirish (DOM tayyor bo'lishi uchun)
      const timer = setTimeout(initCamera, 100)
      return () => clearTimeout(timer)
    }
  }, [showCamera, selectedMentor])

  // Kamerani o'chirish
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setShowCamera(false)
    setCameraReady(false)
  }

  // Rasm olish - crop modalini ochish
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      
      const videoWidth = video.videoWidth
      const videoHeight = video.videoHeight
      
      if (!videoWidth || !videoHeight) {
        setMessage({ type: 'error', text: 'Kamera hali tayyor emas. Biroz kuting.' })
        return
      }
      
      canvas.width = videoWidth
      canvas.height = videoHeight
      const ctx = canvas.getContext('2d')
      
      // Mirror effekt
      ctx.translate(videoWidth, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, videoWidth, videoHeight)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      
      const imageData = canvas.toDataURL('image/jpeg', 0.95)
      
      // Crop modalini ochish
      setImageToCrop(imageData)
      setShowCropModal(true)
      setCrop({ unit: '%', width: 60, height: 60, x: 20, y: 10 })
      setCompletedCrop(null)
    }
  }

  // Fayldan rasm yuklash - crop modalini ochish
  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Faqat rasm fayllari qabul qilinadi' })
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      // Crop modalini ochish
      setImageToCrop(event.target.result)
      setShowCropModal(true)
      setCrop({ unit: '%', width: 60, height: 60, x: 20, y: 10 })
      setCompletedCrop(null)
    }
    reader.readAsDataURL(file)
    e.target.value = '' // Reset input
  }

  // Rasm yuklanganda
  const onImageLoad = useCallback((e) => {
    imgRef.current = e.currentTarget
    const { width, height } = e.currentTarget
    
    // Markazda kvadrat crop
    const size = Math.min(width, height) * 0.6
    const x = (width - size) / 2
    const y = (height - size) / 2
    
    const newCrop = {
      unit: 'px',
      width: size,
      height: size,
      x: x,
      y: y
    }
    setCrop(newCrop)
    setCompletedCrop(newCrop)
  }, [])

  // Qirqilgan rasmni olish
  const getCroppedImage = useCallback(() => {
    if (!completedCrop || !imgRef.current) {
      return imageToCrop
    }

    const image = imgRef.current
    const canvas = document.createElement('canvas')
    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height
    
    const cropWidth = completedCrop.width * scaleX
    const cropHeight = completedCrop.height * scaleY
    
    canvas.width = cropWidth
    canvas.height = cropHeight
    
    const ctx = canvas.getContext('2d')
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    )

    return canvas.toDataURL('image/jpeg', 0.9)
  }, [completedCrop, imageToCrop])

  // Cropni tasdiqlash
  const confirmCrop = () => {
    const croppedImage = getCroppedImage()
    setCapturedImage(croppedImage)
    setShowCropModal(false)
    setImageToCrop(null)
  }

  // Cropni bekor qilish
  const cancelCrop = () => {
    setShowCropModal(false)
    setImageToCrop(null)
    setCompletedCrop(null)
  }

  // Rasmni yuklash
  const uploadFace = async () => {
    if (!capturedImage || !selectedMentor) return

    setUploading(true)
    setMessage(null)

    try {
      const response = await api.post(`/api/users/${selectedMentor.user_id}/upload-face`, {
        face_image: capturedImage
      })

      setMessage({ type: 'success', text: response.data.message })
      stopCamera()
      setCapturedImage(null)
      setSelectedMentor(null)
      loadMentors() // Ro'yxatni yangilash
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Yuklashda xato yuz berdi'
      setMessage({ type: 'error', text: errorMsg })
    } finally {
      setUploading(false)
    }
  }

  // Yuz rasmini o'chirish
  const deleteFace = async (mentorId) => {
    if (!confirm('Mentor yuz rasmini o\'chirishni xohlaysizmi?')) return

    try {
      await api.delete(`/api/users/${mentorId}/face`)
      setMessage({ type: 'success', text: 'Yuz rasmi o\'chirildi' })
      loadMentors()
    } catch (error) {
      setMessage({ type: 'error', text: 'O\'chirishda xato' })
    }
  }

  // Modal yopish
  const closeModal = () => {
    stopCamera()
    setCapturedImage(null)
    setSelectedMentor(null)
    setMessage(null)
    setShowCropModal(false)
    setImageToCrop(null)
    setCompletedCrop(null)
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
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <h2 className="text-xl md:text-2xl font-bold mb-6 text-gray-800 flex items-center">
        <svg className="w-7 h-7 mr-2 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Mentor Yuz Rasmlari
      </h2>

      {/* Xabar */}
      {message && (
        <div className={`mb-4 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* Mentorlar ro'yxati */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mentors.map(mentor => (
          <div key={mentor.user_id} className="bg-white rounded-xl shadow-md p-4 border">
            <div className="flex items-center space-x-4">
              {/* Yuz rasmi yoki placeholder */}
              <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                {mentor.has_face_reference ? (
                  <img 
                    src={`${api.defaults.baseURL}${mentor.face_image_url}?t=${Date.now()}`}
                    alt={mentor.full_name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                      e.target.nextSibling.style.display = 'flex'
                    }}
                  />
                ) : null}
                <div 
                  className={`w-full h-full flex items-center justify-center text-gray-400 ${mentor.has_face_reference ? 'hidden' : ''}`}
                >
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
              
              {/* Ma'lumotlar */}
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800">{mentor.full_name}</h3>
                <p className="text-sm text-gray-500">{mentor.email}</p>
                <div className="mt-1">
                  {mentor.has_face_reference ? (
                    <span className="inline-flex items-center text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Yuz rasmi mavjud
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Yuz rasmi yo'q
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            {/* Tugmalar */}
            <div className="mt-4 flex space-x-2">
              <button
                onClick={() => startCamera(mentor)}
                className="flex-1 py-2 px-3 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center justify-center"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {mentor.has_face_reference ? 'Yangilash' : 'Yuklash'}
              </button>
              
              {mentor.has_face_reference && (
                <button
                  onClick={() => deleteFace(mentor.user_id)}
                  className="py-2 px-3 bg-red-100 text-red-600 text-sm rounded-lg hover:bg-red-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {mentors.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <p>Hozircha mentorlar yo'q</p>
        </div>
      )}

      {/* Kamera Modal */}
      {(showCamera || capturedImage) && selectedMentor && !showCropModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-4 w-full max-w-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">
                📸 {selectedMentor.full_name} - Yuz Rasmini Yuklash
              </h3>
              <button
                onClick={closeModal}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>

            {/* Kamera yoki olingan rasm */}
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
                    <div className="absolute inset-0 flex items-center justify-center bg-black">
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
                  <div className="w-48 h-48 border-4 border-green-400 rounded-full shadow-lg"></div>
                  <p className="absolute bottom-4 left-0 right-0 text-center text-white text-sm bg-black/50 py-1">
                    Yuzingizni doira ichiga joylashtiring
                  </p>
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {/* Xabar */}
            {message && (
              <div className={`mt-3 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {message.text}
              </div>
            )}

            {/* Ko'rsatmalar */}
            <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
              <p className="font-medium mb-1">💡 Ko'rsatmalar:</p>
              <ul className="list-disc list-inside text-xs space-y-1">
                <li>Yuzni to'g'ri va aniq tutib turing</li>
                <li>Yaxshi yoritilgan joyda rasm oling</li>
                <li>Rasmni qirqib faqat yuzni ajratib olishingiz mumkin</li>
              </ul>
            </div>

            {/* Tugmalar */}
            <div className="mt-4 flex space-x-3">
              {!capturedImage ? (
                <>
                  <button
                    onClick={capturePhoto}
                    disabled={!cameraReady}
                    className={`flex-1 py-3 rounded-lg flex items-center justify-center transition-all ${
                      cameraReady 
                        ? 'bg-blue-600 text-white hover:bg-blue-700' 
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {cameraReady ? 'Rasm Olish' : 'Kamera yuklanmoqda...'}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="py-3 px-4 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    📁 Fayldan
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setCapturedImage(null)
                      setImageToCrop(null)
                    }}
                    className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    🔄 Qayta olish
                  </button>
                  <button
                    onClick={() => {
                      setImageToCrop(capturedImage)
                      setShowCropModal(true)
                      setCrop({ unit: '%', width: 60, height: 60, x: 20, y: 10 })
                      setCompletedCrop(null)
                    }}
                    className="py-3 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    ✂️ Qirqish
                  </button>
                  <button
                    onClick={uploadFace}
                    disabled={uploading}
                    className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center"
                  >
                    {uploading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                        Yuklanmoqda...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Saqlash
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crop Modal */}
      {showCropModal && imageToCrop && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl p-4 w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg flex items-center">
                <span className="text-2xl mr-2">✂️</span>
                Rasmni Qirqish
              </h3>
              <button
                onClick={cancelCrop}
                className="text-gray-500 hover:text-gray-700 text-xl"
              >
                ✕
              </button>
            </div>

            {/* Ko'rsatmalar */}
            <div className="mb-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-700">
              <p>🖱️ Sichqoncha bilan kerakli qismni tanlang. Yuzni to'liq qamrab oling.</p>
            </div>

            {/* Crop area */}
            <div className="flex justify-center bg-gray-100 rounded-lg p-2">
              <ReactCrop
                crop={crop}
                onChange={(c) => setCrop(c)}
                onComplete={(c) => setCompletedCrop(c)}
                className="max-h-[50vh]"
              >
                <img
                  ref={imgRef}
                  src={imageToCrop}
                  alt="Crop me"
                  onLoad={onImageLoad}
                  className="max-h-[50vh] w-auto"
                />
              </ReactCrop>
            </div>

            {/* Preview */}
            {completedCrop && completedCrop.width > 0 && (
              <div className="mt-4 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-2">Ko'rinishi:</p>
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-green-500 mx-auto bg-gray-200">
                    <canvas
                      ref={(canvas) => {
                        if (canvas && imgRef.current && completedCrop && completedCrop.width > 0) {
                          const image = imgRef.current
                          const scaleX = image.naturalWidth / image.width
                          const scaleY = image.naturalHeight / image.height
                          
                          canvas.width = 96
                          canvas.height = 96
                          
                          const ctx = canvas.getContext('2d')
                          ctx.drawImage(
                            image,
                            completedCrop.x * scaleX,
                            completedCrop.y * scaleY,
                            completedCrop.width * scaleX,
                            completedCrop.height * scaleY,
                            0,
                            0,
                            96,
                            96
                          )
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tugmalar */}
            <div className="mt-6 flex space-x-3">
              <button
                onClick={cancelCrop}
                className="flex-1 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Bekor qilish
              </button>
              <button
                onClick={confirmCrop}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Tasdiqlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
