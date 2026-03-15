import React, { useState, useEffect } from 'react';
import api from '../api';

export default function Schedule() {
  const [schedule, setSchedule] = useState(null);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [loading, setLoading] = useState(false);

  const dayNames = {
    '1': 'Dushanba',
    '2': 'Seshanba',
    '3': 'Chorshanba',
    '4': 'Payshanba',
    '5': 'Juma',
    '6': 'Shanba',
    '7': 'Yakshanba'
  };

  // Filiallarni olish
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const response = await api.get('/api/branches');
        setBranches(response.data);
        if (response.data.length > 0) {
          setSelectedBranch(response.data[0].id);
        }
      } catch (error) {
        console.error('Filial olishda xato:', error);
      }
    };

    fetchBranches();
  }, []);

  // Jadvalni olish
  useEffect(() => {
    if (!selectedBranch) return;

    const fetchSchedule = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/api/schedules/weekly/${selectedBranch}`);
        setSchedule(response.data);
      } catch (error) {
        console.error('Jadval olishda xato:', error);
        setSchedule({ days: [], rooms: [] });
      } finally {
        setLoading(false);
      }
    };

    fetchSchedule();
  }, [selectedBranch]);

  if (loading) {
    return <div className="p-6 text-center">Yuklanmoqda...</div>;
  }

  if (!schedule || !schedule.rooms || schedule.rooms.length === 0) {
    return <div className="p-6 text-center text-gray-500">Jadval topilmadi</div>;
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h1 className="text-3xl font-bold mb-6">📅 Dars Jadvali</h1>

      {/* Filial tanlash */}
      <div className="mb-6">
        <label className="block text-sm font-semibold mb-2">Filial:</label>
        <select
          value={selectedBranch || ''}
          onChange={(e) => setSelectedBranch(parseInt(e.target.value))}
          className="w-full max-w-xs px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>

      {/* Jadval */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300">
          {/* Header */}
          <thead>
            <tr className="bg-blue-100">
              <th className="border border-gray-300 p-3 text-left font-bold">
                Xona
              </th>
              {schedule.days.map((day) => (
                <th
                  key={day}
                  className="border border-gray-300 p-3 text-center font-bold bg-blue-50"
                >
                  <div className="text-sm font-semibold">{dayNames[day]}</div>
                  <div className="text-xs text-gray-600">({day})</div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody>
            {schedule.rooms.map((room) => (
              <tr key={room.id} className="hover:bg-gray-50">
                {/* Xona nomi */}
                <td className="border border-gray-300 p-3 font-semibold bg-gray-50">
                  <div>{room.name}</div>
                  <div className="text-xs text-gray-600">
                    {room.capacity} o'rin
                  </div>
                </td>

                {/* Hafta kunlari */}
                {schedule.days.map((day) => {
                  const daySchedules = room.schedule_by_day[day] || [];

                  return (
                    <td
                      key={`${room.id}-${day}`}
                      className="border border-gray-300 p-2 text-center"
                    >
                      {daySchedules.length === 0 ? (
                        <div className="text-sm text-gray-500 italic">
                          Bo'sh
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {daySchedules.map((schedule) => (
                            <div
                              key={schedule.id}
                              className="bg-blue-100 border border-blue-300 rounded p-2 text-xs"
                            >
                              <div className="font-semibold text-blue-900">
                                {schedule.course_name}
                              </div>
                              <div className="text-blue-700">
                                {schedule.start_time} - {schedule.end_time}
                              </div>
                              <div className="text-blue-600">
                                Dars {schedule.lesson_number}/13
                              </div>
                              <div className="text-xs text-blue-500">
                                👨‍🏫 {schedule.mentor_name}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
