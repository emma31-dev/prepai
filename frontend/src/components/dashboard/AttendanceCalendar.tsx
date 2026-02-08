import { useState, useMemo } from 'react';
import { useThemeColors } from '../../hooks/useTheme';

interface AttendanceCalendarProps {
  attendanceDates?: (string | Date)[]; // Array of ISO date strings or Date objects when user was active
  compact?: boolean;
}

const AttendanceCalendar = ({ attendanceDates = [], compact = false }: AttendanceCalendarProps) => {
  const colors = useThemeColors();
  const [currentDate, setCurrentDate] = useState(new Date());

  // Get calendar data
  const { year, month, daysInMonth, firstDayOfMonth, monthName } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long' });
    
    return { year, month, daysInMonth, firstDayOfMonth, monthName };
  }, [currentDate]);

  // Convert attendance dates to a Set for quick lookup and count tests per day
  const { attendanceSet, testsPerDay } = useMemo(() => {
    const attendanceSet = new Set<string>();
    const testsPerDay = new Map<string, number>();
    
    attendanceDates.forEach(date => {
      const d = date instanceof Date ? date : new Date(date);
      const dateKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      attendanceSet.add(dateKey);
      testsPerDay.set(dateKey, (testsPerDay.get(dateKey) || 0) + 1);
    });
    
    return { attendanceSet, testsPerDay };
  }, [attendanceDates]);

  // Check if a date has attendance
  const hasAttendance = (day: number) => {
    const dateKey = `${year}-${month}-${day}`;
    return attendanceSet.has(dateKey);
  };

  // Get test count for a day
  const getTestCount = (day: number) => {
    const dateKey = `${year}-${month}-${day}`;
    return testsPerDay.get(dateKey) || 0;
  };

  // Check if date is today
  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };

  // Check if date is in the future
  const isFuture = (day: number) => {
    const today = new Date();
    const checkDate = new Date(year, month, day);
    return checkDate > today;
  };

  // Navigate months
  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Generate calendar days
  const calendarDays = [];
  
  // Empty cells for days before month starts
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(<div key={`empty-${i}`} className="aspect-square" />);
  }
  
  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const hasActivity = hasAttendance(day);
    const testCount = getTestCount(day);
    const isCurrentDay = isToday(day);
    const isFutureDay = isFuture(day);
    
    const tooltipText = hasActivity 
      ? `${testCount} test${testCount > 1 ? 's' : ''} on ${monthName} ${day}` 
      : `No activity on ${monthName} ${day}`;
    
    calendarDays.push(
      <div
        key={day}
        className={`aspect-square flex items-center justify-center text-xs font-medium rounded-lg transition-all ${
          isFutureDay ? 'opacity-30 cursor-not-allowed' : 'cursor-default'
        } ${
          isCurrentDay ? 'ring-2 ring-offset-1' : ''
        }`}
        style={{
          backgroundColor: hasActivity 
            ? colors.primary 
            : isFutureDay 
              ? 'transparent' 
              : colors.border,
          color: hasActivity ? '#ffffff' : colors.textSecondary,
          ...(isCurrentDay && { 
            boxShadow: `0 0 0 2px ${colors.primary}`,
          }),
        }}
        title={tooltipText}
      >
        {day}
      </div>
    );
  }

  if (compact) {
    return (
      <div className="rounded-2xl p-4 shadow-sm" style={{ backgroundColor: colors.surface }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold" style={{ color: colors.text }}>
            Attendance
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={previousMonth}
              className="p-1 rounded hover:bg-gray-100 transition-colors"
              style={{ color: colors.textSecondary }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="text-xs font-medium" style={{ color: colors.text }}>
              {monthName} {year}
            </span>
            <button
              onClick={nextMonth}
              className="p-1 rounded hover:bg-gray-100 transition-colors"
              style={{ color: colors.textSecondary }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
            <div
              key={i}
              className="text-center text-xs font-medium"
              style={{ color: colors.textSecondary }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-3 pt-3 border-t" style={{ borderColor: colors.border }}>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: colors.primary }} />
            <span className="text-xs" style={{ color: colors.textSecondary }}>Active</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: colors.border }} />
            <span className="text-xs" style={{ color: colors.textSecondary }}>Inactive</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-6 shadow-sm" style={{ backgroundColor: colors.surface }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold" style={{ color: colors.text }}>
          Attendance Calendar
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={previousMonth}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            style={{ color: colors.textSecondary }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <span className="text-sm font-medium min-w-[120px] text-center" style={{ color: colors.text }}>
            {monthName} {year}
          </span>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            style={{ color: colors.textSecondary }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
          <div
            key={i}
            className="text-center text-sm font-semibold"
            style={{ color: colors.textSecondary }}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2">
        {calendarDays}
      </div>

      {/* Legend and stats */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t" style={{ borderColor: colors.border }}>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: colors.primary }} />
            <span className="text-sm" style={{ color: colors.textSecondary }}>Active Day</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: colors.border }} />
            <span className="text-sm" style={{ color: colors.textSecondary }}>Inactive</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold" style={{ color: colors.primary }}>
            {Array.from(attendanceSet).filter(dateKey => {
              const [y, m] = dateKey.split('-').map(Number);
              return m === month && y === year;
            }).length}
          </div>
          <div className="text-xs" style={{ color: colors.textSecondary }}>
            active days this month
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceCalendar;
