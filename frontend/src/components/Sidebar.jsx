import React, { useState } from 'react'

const NavItem = ({ label, active, onClick }) => (
  <button onClick={onClick} className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-200 hover:bg-slate-700/50'}`}>
    {label}
  </button>
)

export default function Sidebar({ role, onLogout, currentPage, onPageChange }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  
  const common = [
    { label: 'Bosh sahifa', key: 'dashboard' },
    { label: 'Kurslar', key: 'courses' },
    { label: 'Talabalar', key: 'students' },
    { label: 'Davomat', key: 'attendance' },
    { label: 'To\'lovlar', key: 'payments' },
    { label: 'Dars Jadvali', key: 'schedule' },
  ]
  const mentorOnly = [
    { label: 'Davomatlarim', key: 'my-attendance' },
    { label: '📍 Joylashuv Tasdiqlash', key: 'location-verify' },
  ]
  const adminOnly = [
    { label: 'Filiallar', key: 'branches' },
    { label: 'Xodimlar', key: 'staff' },
    { label: '� Mentor Yuzlari', key: 'mentor-faces' },
    { label: '�📍 Tasdiqlash Monitoring', key: 'verification-monitor' },
    { label: 'Oylik Hisob', key: 'billing' },
    { label: 'O\'chirilgan Ma\'lumotlar', key: 'deleted' },
    { label: 'Bajarilgan Amallar', key: 'logs' }
  ]

  let items = [...common]
  if (role === 'admin') items.push(...adminOnly)
  else if (role === 'manager') items.push({ label: 'Xodimlar', key: 'staff' }, { label: 'Oylik Hisob', key: 'billing' }, { label: '📍 Tasdiqlash Monitoring', key: 'verification-monitor' })
  else if (role === 'mentor') items.push(...mentorOnly)

  const handlePageChange = (key) => {
    onPageChange(key)
    setMobileMenuOpen(false)
  }

  return (
    <>
      {/* Mobile Menu Button */}
      <button 
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
        className="md:hidden fixed top-4 left-4 z-50 bg-slate-900 text-white p-2 rounded-md"
      >
        ☰
      </button>

      {/* Sidebar */}
      <aside className={`fixed md:static w-56 bg-slate-900 text-white h-screen flex flex-col justify-between p-4 overflow-y-auto transition-transform duration-300 z-40 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div>
          <div className="text-lg font-semibold mb-4 mt-8 md:mt-0">Imkon Education</div>
          <div className="space-y-2">
            {items.map((item) => (
              <NavItem key={item.key} label={item.label} active={currentPage === item.key} onClick={() => handlePageChange(item.key)} />
            ))}
          </div>
        </div>
        <button onClick={onLogout} className="text-sm text-slate-200 hover:text-white w-full text-left px-3 py-2 rounded-md hover:bg-slate-700">Chiqish</button>
      </aside>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setMobileMenuOpen(false)} />
      )}
    </>
  )
}
