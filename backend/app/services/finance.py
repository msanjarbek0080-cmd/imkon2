from ..models.course import Course
from ..models.student import Student


def compute_debt(student: Student, course: Course, starting_lesson: int) -> float:
    total = course.total_lessons or 13
    monthly_rate = student.monthly_rate or 0
    per_lesson = float(monthly_rate) / float(total)
    # Agar starting_lesson 0 bo'lsa, 1 darsdan boshlab hisob qil
    actual_starting_lesson = max(1, starting_lesson)
    remaining = total - actual_starting_lesson + 1
    return round(per_lesson * remaining, 2)
