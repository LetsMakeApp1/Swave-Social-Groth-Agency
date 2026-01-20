import { useState, useEffect } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Plus, Star, Zap } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const ContentCalendar = ({ content, clients, onDateClick, onPostClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [optimalTimes, setOptimalTimes] = useState(null);
  const [showOptimalTimes, setShowOptimalTimes] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('instagram');
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  
  const platformIcons = {
    instagram: { name: 'IG', color: 'bg-pink-500', textColor: 'text-pink-500' },
    facebook: { name: 'FB', color: 'bg-blue-500', textColor: 'text-blue-500' },
    tiktok: { name: 'TT', color: 'bg-black', textColor: 'text-white' },
    twitter: { name: 'X', color: 'bg-sky-500', textColor: 'text-sky-500' },
    linkedin: { name: 'LI', color: 'bg-blue-600', textColor: 'text-blue-600' },
  };
  
  const statusColors = {
    draft: 'border-gray-500',
    pending_review: 'border-yellow-500',
    approved: 'border-green-500',
    scheduled: 'border-blue-500',
    published: 'border-emerald-500',
    failed: 'border-red-500',
  };

  const holidayTypeColors = {
    holiday: 'bg-red-500/20 text-red-400 border-red-500/30',
    marketing: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    regional: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    awareness: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };

  useEffect(() => {
    const fetchCalendarData = async () => {
      setLoadingHolidays(true);
      try {
        const year = currentDate.getFullYear();
        const [holidaysRes, timesRes] = await Promise.all([
          axios.get(`${API_URL}/admin/calendar/holidays?year=${year}`).catch(() => ({ data: { events: [] } })),
          axios.get(`${API_URL}/admin/calendar/optimal-times`).catch(() => ({ data: { platforms: {} } }))
        ]);
        setHolidays(holidaysRes.data.events || []);
        setOptimalTimes(timesRes.data.platforms || timesRes.data);
      } catch (error) {
        console.log('Calendar data not loaded:', error);
      } finally {
        setLoadingHolidays(false);
      }
    };
    fetchCalendarData();
  }, [currentDate]);
  
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push({ date: d, isCurrentMonth: false });
    }
    
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    
    const endPadding = 42 - days.length;
    for (let i = 1; i <= endPadding; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    
    return days;
  };
  
  const getPostsForDate = (date) => {
    return content.filter(post => {
      if (!post.scheduled_date) return false;
      const postDate = new Date(post.scheduled_date);
      return postDate.toDateString() === date.toDateString();
    });
  };

  const getHolidayForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return holidays.find(h => h.date === dateStr);
  };

  const isOptimalDay = (date) => {
    if (!optimalTimes || !optimalTimes[selectedPlatform]) return false;
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[date.getDay()];
    return optimalTimes[selectedPlatform]?.best_days?.includes(dayName);
  };
  
  const days = getDaysInMonth(currentDate);
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const goToToday = () => setCurrentDate(new Date());
  
  const today = new Date();

  const handleDateClick = (day) => {
    if (!day.isCurrentMonth) return;
    setSelectedDate(day.date);
    if (onDateClick) onDateClick(day.date);
  };

  const handlePostClick = (e, post) => {
    e.stopPropagation();
    if (onPostClick) onPostClick(post);
  };

  const currentOptimalTimes = optimalTimes?.[selectedPlatform] || optimalTimes?.instagram;
  
  return (
    <div className="space-y-4">
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-blue-500" />
              Smart Content Calendar
              {loadingHolidays && <Loader2 className="w-4 h-4 animate-spin text-swave-primary" />}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={goToToday} className="text-xs text-swave-primary">Today</Button>
              <Button variant="ghost" size="sm" onClick={prevMonth}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="font-semibold min-w-[140px] text-center">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</span>
              <Button variant="ghost" size="sm" onClick={nextMonth}><ChevronRight className="w-4 h-4" /></Button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 mt-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-swave-text-muted">Platform:</span>
              <div className="flex gap-1">
                {Object.entries(platformIcons).map(([key, platform]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedPlatform(key)}
                    className={`w-7 h-7 rounded flex items-center justify-center text-[10px] font-bold transition-all ${
                      selectedPlatform === key 
                        ? `${platform.color} text-white ring-2 ring-offset-1 ring-offset-swave-surface ring-swave-primary` 
                        : 'bg-swave-bg text-swave-text-muted hover:bg-swave-bg/80'
                    }`}
                    title={key.charAt(0).toUpperCase() + key.slice(1)}
                  >
                    {platform.name[0]}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => setShowOptimalTimes(!showOptimalTimes)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
                showOptimalTimes ? 'bg-swave-primary/20 text-swave-primary' : 'bg-swave-bg text-swave-text-muted hover:bg-swave-bg/80'
              }`}
            >
              <Zap className="w-3 h-3" />
              AI Optimal Days
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-medium text-swave-text-muted py-2">{day}</div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const posts = getPostsForDate(day.date);
              const holiday = getHolidayForDate(day.date);
              const isToday = day.date.toDateString() === today.toDateString();
              const isSelected = selectedDate && day.date.toDateString() === selectedDate.toDateString();
              const isPast = day.date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
              const isOptimal = showOptimalTimes && isOptimalDay(day.date) && !isPast && day.isCurrentMonth;
              
              return (
                <div 
                  key={index}
                  onClick={() => handleDateClick(day)}
                  data-testid={`calendar-day-${day.date.getDate()}`}
                  className={`min-h-[85px] p-1 rounded-lg border transition-all cursor-pointer group relative ${
                    day.isCurrentMonth ? 'bg-swave-bg border-swave-border hover:border-swave-primary/50' : 'bg-swave-bg/30 border-transparent cursor-default'
                  } ${isToday ? 'ring-2 ring-swave-primary' : ''} ${isSelected ? 'border-swave-secondary ring-1 ring-swave-secondary' : ''} ${isPast && day.isCurrentMonth ? 'opacity-60' : ''} ${isOptimal ? 'bg-swave-primary/5 border-swave-primary/30' : ''}`}
                >
                  {isOptimal && <div className="absolute top-0 right-0 w-2 h-2 bg-swave-primary rounded-bl rounded-tr-lg" title="AI recommended posting day" />}
                  
                  <div className="flex items-center justify-between">
                    <div className={`text-xs ${day.isCurrentMonth ? 'text-white' : 'text-swave-text-muted/50'} ${isToday ? 'font-bold text-swave-primary' : ''}`}>
                      {day.date.getDate()}
                    </div>
                    {day.isCurrentMonth && !isPast && <Plus className="w-3 h-3 text-swave-primary opacity-0 group-hover:opacity-100 transition-opacity" />}
                  </div>
                  
                  {holiday && day.isCurrentMonth && (
                    <div className={`text-[9px] px-1 py-0.5 rounded border truncate mb-0.5 ${holidayTypeColors[holiday.type] || holidayTypeColors.holiday}`} title={`${holiday.name}: ${holiday.content_tip}`}>
                      {holiday.name.slice(0, 10)}{holiday.name.length > 10 ? '...' : ''}
                    </div>
                  )}
                  
                  <div className="space-y-0.5">
                    {posts.slice(0, holiday ? 2 : 3).map((post, i) => {
                      const platform = platformIcons[post.platform] || platformIcons.instagram;
                      const client = clients.find(c => c.id === post.client_id);
                      return (
                        <div 
                          key={i}
                          onClick={(e) => handlePostClick(e, post)}
                          className={`text-[10px] px-1 py-0.5 rounded border-l-2 ${statusColors[post.status]} bg-swave-surface truncate hover:bg-swave-surface/80 cursor-pointer`}
                          title={`${post.title} - ${client?.business_name || 'Unknown'} (Click to edit)`}
                        >
                          <span className={`inline-block w-3 h-3 rounded text-[8px] text-white text-center leading-3 mr-0.5 ${platform.color}`}>{platform.name[0]}</span>
                          {post.title?.slice(0, 10)}
                        </div>
                      );
                    })}
                    {posts.length > (holiday ? 2 : 3) && <div className="text-[10px] text-swave-text-muted text-center">+{posts.length - (holiday ? 2 : 3)} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="mt-4 pt-4 border-t border-swave-border flex flex-wrap gap-3 text-xs">
            <span className="text-swave-text-muted">Status:</span>
            {Object.entries(statusColors).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1">
                <div className={`w-2 h-2 border-l-2 ${color}`} />
                <span className="capitalize text-swave-text-muted">{status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-xs text-swave-text-muted">
            <div className="flex items-center gap-2"><Plus className="w-3 h-3" />Click on any future date to schedule content</div>
            {showOptimalTimes && <div className="flex items-center gap-2"><div className="w-2 h-2 bg-swave-primary rounded" />AI recommended posting day for {selectedPlatform}</div>}
          </div>
        </CardContent>
      </Card>

      {showOptimalTimes && currentOptimalTimes && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-outfit text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-swave-primary" />
              Optimal Posting Times for {selectedPlatform.charAt(0).toUpperCase() + selectedPlatform.slice(1)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Best Days</div>
                <div className="flex flex-wrap gap-1">
                  {currentOptimalTimes.best_days?.map((day, i) => <span key={i} className="px-2 py-0.5 bg-swave-primary/20 text-swave-primary rounded text-xs">{day}</span>)}
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Best Times</div>
                <div className="flex flex-wrap gap-1">
                  {currentOptimalTimes.best_times?.map((time, i) => <span key={i} className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs">{time}</span>)}
                </div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Peak Engagement</div>
                <div className="text-sm font-medium text-swave-secondary">{currentOptimalTimes.peak_engagement || 'N/A'}</div>
              </div>
              <div className="bg-swave-bg rounded-lg p-3">
                <div className="text-xs text-swave-text-muted mb-1">Avoid</div>
                <div className="text-xs text-red-400">{currentOptimalTimes.avoid?.join(', ') || 'N/A'}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {holidays.length > 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-outfit text-sm flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              Upcoming Holidays & Marketing Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {holidays.filter(h => new Date(h.date) >= today).slice(0, 6).map((holiday, i) => (
                <div key={i} className={`p-2 rounded-lg border ${holidayTypeColors[holiday.type] || holidayTypeColors.holiday}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-xs">{holiday.name}</span>
                    <span className="text-[10px] opacity-70">{new Date(holiday.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="text-[10px] opacity-80">Content tip: {holiday.content_tip}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
