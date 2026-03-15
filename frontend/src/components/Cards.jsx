import React from 'react'

export function StatCard({ title, value }) {
  return (
    <div className="bg-white shadow-sm rounded-lg p-3 sm:p-4 border border-slate-100 min-h-[90px] flex flex-col justify-center">
      <div className="text-xs uppercase text-slate-400 font-semibold">{title}</div>
      <div className="text-xl sm:text-2xl font-semibold text-slate-800 mt-2 break-words">{value}</div>
    </div>
  )
}
