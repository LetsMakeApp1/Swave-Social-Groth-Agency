// Content Calendar Component for Client Dashboard
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, Eye, Play
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { platformConfig } from './constants';

const statusConfig = {
  pending_review: { color: 'text-yellow-500', bg: 'bg-yellow-500', label: 'Pending' },
  approved: { color: 'text-green-500', bg: 'bg-green-500', label: 'Approved' },
  published: { color: 'text-emerald-500', bg: 'bg-emerald-500', label: 'Published' },
  scheduled: { color: 'text-blue-500', bg: 'bg-blue-500', label: 'Scheduled' },
  revision_requested: { color: 'text-orange-500', bg: 'bg-orange-500', label: 'Revision' },
  draft: { color: 'text-gray-400', bg: 'bg-gray-500', label: 'Draft' }
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December'];

export function ContentCalendar({ posts = [], onPostClick }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  
  // Get calendar data for current month
  const calendarData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    // Create array of weeks
    const weeks = [];
    let currentWeek = [];
    
    // Add empty cells for days before the first of the month
    for (let i = 0; i < startingDay; i++) {
      currentWeek.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split('T')[0];
      
      // Find posts for this day
      const dayPosts = posts.filter(post => {
        const postDate = post.scheduled_date || post.published_at || post.created_at;
        if (!postDate) return false;
        const postDateStr = new Date(postDate).toISOString().split('T')[0];
        return postDateStr === dateStr;
      });
      
      currentWeek.push({
        day,
        date,
        dateStr,
        posts: dayPosts,
        isToday: new Date().toISOString().split('T')[0] === dateStr
      });
      
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    
    // Fill remaining days of the last week
    while (currentWeek.length > 0 && currentWeek.length < 7) {
      currentWeek.push(null);
    }
    if (currentWeek.length > 0) {
      weeks.push(currentWeek);
    }
    
    return { weeks, month, year };
  }, [currentDate, posts]);
  
  // Navigate months
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDate(null);
  };
  
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDate(null);
  };
  
  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(null);
  };
  
  // Get posts for selected date
  const selectedDatePosts = useMemo(() => {
    if (!selectedDate) return [];
    return posts.filter(post => {
      const postDate = post.scheduled_date || post.published_at || post.created_at;
      if (!postDate) return false;
      const postDateStr = new Date(postDate).toISOString().split('T')[0];
      return postDateStr === selectedDate;
    });
  }, [selectedDate, posts]);
  
  // Stats for the month
  const monthStats = useMemo(() => {
    const stats = { total: 0, published: 0, scheduled: 0, pending: 0 };
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    posts.forEach(post => {
      const postDate = post.scheduled_date || post.published_at || post.created_at;
      if (!postDate) return;
      const pDate = new Date(postDate);
      if (pDate.getFullYear() === year && pDate.getMonth() === month) {
        stats.total++;
        if (post.status === 'published') stats.published++;
        else if (post.status === 'scheduled' || post.status === 'approved') stats.scheduled++;
        else if (post.status === 'pending_review') stats.pending++;
      }
    });
    
    return stats;
  }, [currentDate, posts]);

  const selectedDateLabel = selectedDate
    ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    : null;

  return (
    <div className="space-y-3" data-testid="content-calendar">
      {/* Calendar Header */}
      <div className="rounded-2xl border border-swave-border bg-swave-surface/90 p-4 md:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge className="bg-swave-primary/10 text-swave-primary border border-swave-primary/20">Calendar View</Badge>
              <Badge variant="outline" className="border-swave-border/70 text-swave-text-muted">{monthStats.total} post{monthStats.total === 1 ? '' : 's'} this month</Badge>
            </div>
            <h2 className="font-outfit text-xl sm:text-2xl font-bold">Content schedule at a glance</h2>
            <p className="mt-1 text-sm text-swave-text-muted max-w-2xl">
              Navigate by month, inspect each posting day, and open any scheduled asset without leaving the dashboard.
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:items-end">
            <div className="flex items-center gap-2 self-start lg:self-auto">
              <Button
                variant="outline"
                size="icon"
                onClick={goToPreviousMonth}
                className="h-9 w-9 rounded-xl border-swave-border"
                data-testid="calendar-prev-month"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="min-w-[190px] rounded-xl border border-swave-border/70 bg-swave-bg/60 px-4 py-2 text-center">
                <p className="text-[11px] uppercase tracking-[0.16em] text-swave-text-muted">Current month</p>
                <p className="font-outfit text-lg font-semibold">{MONTHS[calendarData.month]} {calendarData.year}</p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={goToNextMonth}
                className="h-9 w-9 rounded-xl border-swave-border"
                data-testid="calendar-next-month"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={goToToday}
              className="rounded-xl border-swave-border text-swave-secondary"
              data-testid="calendar-today-btn"
            >
              Today
            </Button>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {[
                { label: 'Published', value: monthStats.published, dot: 'bg-emerald-500' },
                { label: 'Scheduled', value: monthStats.scheduled, dot: 'bg-blue-500' },
                { label: 'Pending', value: monthStats.pending, dot: 'bg-yellow-500' },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-2 rounded-full border border-swave-border/60 bg-swave-bg/60 px-3 py-1 text-swave-text-muted">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.value} {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Calendar Grid */}
      <div className="overflow-hidden rounded-2xl border border-swave-border bg-swave-surface">
        {/* Day Headers */}
        <div className="grid grid-cols-7 border-b border-swave-border">
          {DAYS.map(day => (
            <div key={day} className="bg-swave-bg px-2 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-swave-text-muted">
              {day}
            </div>
          ))}
        </div>
        
        {/* Calendar Weeks */}
        <div className="divide-y divide-swave-border">
          {calendarData.weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="grid grid-cols-7 divide-x divide-swave-border">
              {week.map((dayData, dayIndex) => (
                <motion.div
                  key={dayIndex}
                  className={`min-h-[88px] sm:min-h-[96px] p-1.5 sm:p-2 transition-colors ${
                    dayData 
                      ? dayData.isToday 
                        ? 'bg-swave-primary/5' 
                        : selectedDate === dayData.dateStr
                          ? 'bg-swave-secondary/10'
                          : 'hover:bg-swave-bg/50 cursor-pointer'
                      : 'bg-swave-bg/30'
                  }`}
                  onClick={() => dayData && setSelectedDate(dayData.dateStr === selectedDate ? null : dayData.dateStr)}
                  data-testid={dayData ? `calendar-day-${dayData.day}` : undefined}
                >
                  {dayData && (
                    <>
                      {/* Day Number */}
                      <div className={`text-sm font-medium mb-1 ${
                        dayData.isToday 
                          ? 'w-6 h-6 rounded-full bg-swave-primary text-white flex items-center justify-center' 
                          : 'text-swave-text'
                      }`}>
                        {dayData.day}
                      </div>
                      
                      {/* Post Indicators */}
                      {dayData.posts.length > 0 && (
                        <div className="space-y-1">
                          {dayData.posts.slice(0, 3).map((post, i) => {
                            const platform = platformConfig[post.platform] || platformConfig.instagram;
                            const status = statusConfig[post.status] || statusConfig.draft;
                            const PlatformIcon = platform.icon;
                            
                            return (
                              <div
                                key={post.id || i}
                                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs ${status.bg}/20 ${status.color} truncate`}
                                onClick={(e) => { e.stopPropagation(); onPostClick?.(post); }}
                              >
                                <PlatformIcon className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate hidden sm:inline">{post.content?.substring(0, 15)}...</span>
                              </div>
                            );
                          })}
                          {dayData.posts.length > 3 && (
                            <div className="pl-1 text-[11px] text-swave-text-muted">
                              +{dayData.posts.length - 3} more
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              ))}
            </div>
          ))}
        </div>
      </div>
      
      {/* Selected Date Posts Panel */}
      <AnimatePresence>
        {selectedDate && selectedDatePosts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-2xl border border-swave-border bg-swave-surface"
            data-testid="calendar-selected-date-panel"
          >
            <div className="border-b border-swave-border bg-swave-bg px-4 py-3">
              <h3 className="font-outfit font-semibold flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-swave-secondary" />
                Posts on {selectedDateLabel}
              </h3>
            </div>
            <div className="divide-y divide-swave-border">
              {selectedDatePosts.map((post) => {
                const platform = platformConfig[post.platform] || platformConfig.instagram;
                const status = statusConfig[post.status] || statusConfig.draft;
                const PlatformIcon = platform.icon;
                const mediaUrl = post.media_urls?.[0];
                const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
                const isVideo = mediaUrl && (typeof mediaUrl === 'object' ? mediaUrl.is_video : mediaUrl?.match(/\.(mp4|mov|webm)$/i));
                
                return (
                  <div
                    key={post.id}
                    className="p-4 hover:bg-swave-bg/50 transition-colors cursor-pointer"
                    onClick={() => onPostClick?.(post)}
                    data-testid={`calendar-post-${post.id}`}
                  >
                    <div className="flex gap-4">
                      {/* Thumbnail */}
                      {imageUrl ? (
                        <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 relative">
                          <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                          {isVideo && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                              <Play className="w-6 h-6 text-white" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={`w-16 h-16 rounded-lg ${platform.bg} flex items-center justify-center flex-shrink-0`}>
                          <PlatformIcon className={`w-8 h-8 ${platform.color}`} />
                        </div>
                      )}
                      
                      {/* Post Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <div className={`w-6 h-6 rounded-full ${platform.bg} flex items-center justify-center`}>
                            <PlatformIcon className={`w-3 h-3 ${platform.color}`} />
                          </div>
                          <span className="text-sm font-medium capitalize">{post.platform}</span>
                          <Badge className={`${status.bg}/20 ${status.color} text-xs`}>
                            {status.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-swave-text-muted line-clamp-2">
                          {post.content || post.caption || 'No caption'}
                        </p>
                      </div>
                      
                      {/* View Button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex-shrink-0"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Empty State for Selected Date */}
      {selectedDate && selectedDatePosts.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl border border-swave-border bg-swave-surface p-8 text-center"
          data-testid="calendar-empty-selected-date"
        >
          <CalendarIcon className="w-10 h-10 mx-auto mb-2 text-swave-text-muted opacity-50" />
          <p className="font-medium text-swave-text">No posts scheduled for {selectedDateLabel}</p>
          <p className="mt-1 text-sm text-swave-text-muted">Try another day or switch back to your feed and list views.</p>
        </motion.div>
      )}
    </div>
  );
}

export default ContentCalendar;
