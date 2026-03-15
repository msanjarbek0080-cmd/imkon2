"""
Face Verification Service
DeepFace kutubxonasidan foydalanib yuzlarni solishtirish
"""
import os
import base64
import tempfile
import cv2
import numpy as np
from typing import Tuple, Optional

# TensorFlow/Keras konfiguratsiyasi
os.environ['TF_USE_LEGACY_KERAS'] = '1'
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'  # Ogohlantrishlarni yashirish


def decode_base64_image(base64_string: str) -> bytes:
    """Base64 formatdagi rasmni bytes ga aylantirish"""
    if ',' in base64_string:
        base64_string = base64_string.split(',')[1]
    return base64.b64decode(base64_string)


def save_temp_image(image_bytes: bytes, suffix: str = ".jpg") -> str:
    """Vaqtincha fayl yaratish"""
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as f:
        f.write(image_bytes)
        return f.name


def preprocess_image(image_path: str) -> str:
    """
    Rasmni yuz aniqlash uchun tayyorlash
    - Kontrastni oshirish
    - Shovqinni kamaytirish
    """
    try:
        img = cv2.imread(image_path)
        if img is None:
            return image_path
        
        # LAB color space ga o'tkazish
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        
        # CLAHE (Contrast Limited Adaptive Histogram Equalization)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        l = clahe.apply(l)
        
        # Qaytadan birlashtirish
        lab = cv2.merge([l, a, b])
        enhanced = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
        
        # Saqlash
        cv2.imwrite(image_path, enhanced)
        return image_path
    except Exception as e:
        print(f"Preprocess xatosi: {e}")
        return image_path


def detect_face_opencv(image_path: str) -> bool:
    """OpenCV bilan yuz borligini tez tekshirish - bir nechta usullar bilan"""
    try:
        img = cv2.imread(image_path)
        if img is None:
            return False
        
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # 1. Haar cascade - frontal yuz
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        
        # Turli parametrlar bilan sinash
        for scale in [1.05, 1.1, 1.2]:
            for neighbors in [3, 4, 5]:
                faces = face_cascade.detectMultiScale(
                    gray, 
                    scaleFactor=scale, 
                    minNeighbors=neighbors,
                    minSize=(40, 40)
                )
                if len(faces) > 0:
                    return True
        
        # 2. Haar cascade - alt versiya
        try:
            alt_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_frontalface_alt.xml'
            )
            faces = alt_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=3, minSize=(40, 40))
            if len(faces) > 0:
                return True
        except:
            pass
        
        # 3. Alt2 cascade
        try:
            alt2_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_frontalface_alt2.xml'
            )
            faces = alt2_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=3, minSize=(40, 40))
            if len(faces) > 0:
                return True
        except:
            pass
        
        return False
    except Exception as e:
        print(f"Face detection xatosi: {e}")
        return True  # Xato bo'lsa davom etsin


def compare_faces(reference_image_path: str, captured_image_path: str) -> Tuple[bool, float, str]:
    """
    Ikki yuzni solishtirish.
    
    Args:
        reference_image_path: Admin tomonidan yuklangan namunaviy rasm yo'li
        captured_image_path: Mentor tomonidan olingan rasm yo'li
    
    Returns:
        Tuple[bool, float, str]: (mos keladi, foiz, xabar)
    """
    try:
        # Fayllar mavjudligini tekshirish
        if not os.path.exists(reference_image_path):
            return False, 0.0, "Namunaviy rasm topilmadi"
        
        if not os.path.exists(captured_image_path):
            return False, 0.0, "Olingan rasm topilmadi"
        
        # Rasmlarni tayyorlash
        preprocess_image(captured_image_path)
        
        from deepface import DeepFace
        
        # Turli modellar va detektorlar bilan sinash
        models = ["VGG-Face", "Facenet", "ArcFace"]
        detectors = ["opencv", "ssd", "mtcnn"]
        
        best_similarity = 0.0
        best_verified = False
        face_detected = False
        
        for detector in detectors:
            for model_name in models:
                try:
                    result = DeepFace.verify(
                        img1_path=reference_image_path,
                        img2_path=captured_image_path,
                        model_name=model_name,
                        detector_backend=detector,
                        enforce_detection=False,
                        align=True
                    )
                    
                    face_detected = True
                    distance = result.get('distance', 1.0)
                    
                    # Similarity foizini hisoblash (model ga qarab)
                    if model_name == "VGG-Face":
                        similarity_percent = max(0, min(100, (1 - distance / 0.6) * 100))
                    elif model_name == "Facenet":
                        similarity_percent = max(0, min(100, (1 - distance / 0.8) * 100))
                    else:  # ArcFace
                        similarity_percent = max(0, min(100, (1 - distance / 0.68) * 100))
                    
                    if similarity_percent > best_similarity:
                        best_similarity = similarity_percent
                        best_verified = result.get('verified', False) or similarity_percent >= 70.0
                    
                    # Agar yaxshi natija topilsa, davom etmaslik
                    if best_similarity >= 80:
                        break
                        
                except Exception as model_error:
                    print(f"Model {model_name} + {detector} xatosi: {model_error}")
                    continue
            
            if best_similarity >= 80:
                break
        
        # 70% dan yuqori bo'lsa tasdiqlash
        MIN_SIMILARITY = 70.0
        
        if best_similarity >= MIN_SIMILARITY:
            return True, best_similarity, f"Yuz tasdiqlandi ({best_similarity:.1f}% moslik)"
        elif best_similarity > 0:
            return False, best_similarity, f"Yuz mos kelmadi ({best_similarity:.1f}% moslik, {MIN_SIMILARITY}% kerak)"
        elif not face_detected:
            return False, 0.0, "Rasmda yuz topilmadi. Yuzingizni kameraga to'g'ri tutib qayta urinib ko'ring."
        else:
            return False, 0.0, "Yuzni solishtirish muvaffaqiyatsiz. Qayta urinib ko'ring."
            
    except Exception as e:
        error_msg = str(e)
        if "Face could not be detected" in error_msg:
            return False, 0.0, "Rasmda yuz topilmadi. Iltimos, yuzingizni to'g'ri tutib qayta urinib ko'ring."
        return False, 0.0, f"Yuzni solishtirish xatosi: {error_msg}"


def verify_mentor_face(
    reference_image_path: str,
    captured_image_base64: str
) -> Tuple[bool, float, str]:
    """
    Mentor yuzini tasdiqlash.
    
    Args:
        reference_image_path: Admin tomonidan yuklangan namunaviy rasm yo'li
        captured_image_base64: Mentor kameradan olgan Base64 rasm
    
    Returns:
        Tuple[bool, float, str]: (tasdiqlandi, foiz, xabar)
    """
    temp_path = None
    try:
        # Base64 rasmni vaqtincha faylga saqlash
        image_bytes = decode_base64_image(captured_image_base64)
        temp_path = save_temp_image(image_bytes)
        
        # Yuzlarni solishtirish
        verified, similarity, message = compare_faces(reference_image_path, temp_path)
        
        return verified, similarity, message
        
    except Exception as e:
        return False, 0.0, f"Xatolik: {str(e)}"
    finally:
        # Vaqtincha faylni o'chirish
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except:
                pass
