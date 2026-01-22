// Content Calendar Component for Client Dashboard
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
  Instagram, Facebook, Twitter, Music, Eye, CheckCircle2,
  Clock, AlertCircle, Image, Play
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

  return (
    <div className="space-y-4" data-testid="content-calendar">
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-swave-surface rounded-xl border border-swave-border">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={goToPreviousMonth}
              className="h-9 w-9 border-swave-border"
              data-testid="calendar-prev-month"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="font-outfit text-xl font-bold min-w-[180px] text-center">
              {MONTHS[calendarData.month]} {calendarData.year}
            </h2>
            <Button
              variant="outline"
              size="icon"
              onClick={goToNextMonth}
              className="h-9 w-9 border-swave-border"
              data-testid="calendar-next-month"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={goToToday}
            className="text-swave-secondary"
          >
            Today
          </Button>
        </div>
        
        {/* Month Stats */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-swave-text-muted">{monthStats.published} Published</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="text-swave-text-muted">{monthStats.scheduled} Scheduled</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-yellow-500" />
            <span className="text-swave-text-muted">{monthStats.pending} Pending</span>
          </div>
        </div>
      </div>
      
      {/* Calendar Grid */}
      <div className="bg-swave-surface rounded-xl border border-swave-border overflow-hidden">
        {/* Day Headers */}
        <div className="grid grid-cols-7 border-b border-swave-border">
          {DAYS.map(day => (
            <div key={day} className="p-3 text-center text-sm font-medium text-swave-text-muted bg-swave-bg">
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
                  className={`min-h-[100px] p-2 transition-colors ${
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
                            <div className="text-xs text-swave-text-muted pl-1">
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
            className="bg-swave-surface rounded-xl border border-swave-border overflow-hidden"
          >
            <div className="p-4 border-b border-swave-border bg-swave-bg">
              <h3 className="font-outfit font-semibold flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-swave-secondary" />
                Posts on {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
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
          className="p-8 text-center bg-swave-surface rounded-xl border border-swave-border"
        >
          <CalendarIcon className="w-10 h-10 mx-auto mb-2 text-swave-text-muted opacity-50" />
          <p className="text-swave-text-muted">No posts scheduled for this date</p>
        </motion.div>
      )}
    </div>
  );
}

export default ContentCalendar;
