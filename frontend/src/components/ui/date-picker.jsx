import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, Clock, ChevronUp, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

// Modern Time Picker with scroll wheels
function TimePicker({ value, onChange }) {
  const hours = value?.getHours() || 12;
  const minutes = value?.getMinutes() || 0;
  const isPM = hours >= 12;
  const displayHour = hours % 12 || 12;

  const updateTime = (newHours, newMinutes) => {
    const newDate = value ? new Date(value) : new Date();
    newDate.setHours(newHours);
    newDate.setMinutes(newMinutes);
    onChange(newDate);
  };

  const incrementHour = () => {
    const newHour = (hours + 1) % 24;
    updateTime(newHour, minutes);
  };

  const decrementHour = () => {
    const newHour = hours === 0 ? 23 : hours - 1;
    updateTime(newHour, minutes);
  };

  const incrementMinute = () => {
    const newMinute = (minutes + 5) % 60;
    updateTime(hours, newMinute);
  };

  const decrementMinute = () => {
    const newMinute = minutes < 5 ? 55 : minutes - 5;
    updateTime(hours, newMinute);
  };

  const togglePeriod = () => {
    const newHour = isPM ? hours - 12 : hours + 12;
    updateTime(newHour, minutes);
  };

  return (
    <div className="flex items-center justify-center gap-2 py-3 px-4 border-t border-swave-border bg-swave-bg/50">
      <Clock className="w-4 h-4 text-swave-text-muted mr-2" />
      
      {/* Hour */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={incrementHour}
          className="p-1 hover:bg-swave-primary/20 rounded transition-colors"
        >
          <ChevronUp className="w-4 h-4 text-swave-text-muted" />
        </button>
        <span className="text-xl font-semibold w-8 text-center tabular-nums">
          {String(displayHour).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={decrementHour}
          className="p-1 hover:bg-swave-primary/20 rounded transition-colors"
        >
          <ChevronDown className="w-4 h-4 text-swave-text-muted" />
        </button>
      </div>

      <span className="text-xl font-semibold text-swave-text-muted">:</span>

      {/* Minute */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={incrementMinute}
          className="p-1 hover:bg-swave-primary/20 rounded transition-colors"
        >
          <ChevronUp className="w-4 h-4 text-swave-text-muted" />
        </button>
        <span className="text-xl font-semibold w-8 text-center tabular-nums">
          {String(minutes).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={decrementMinute}
          className="p-1 hover:bg-swave-primary/20 rounded transition-colors"
        >
          <ChevronDown className="w-4 h-4 text-swave-text-muted" />
        </button>
      </div>

      {/* AM/PM Toggle */}
      <button
        type="button"
        onClick={togglePeriod}
        className="ml-2 px-3 py-1.5 rounded-lg bg-swave-primary/20 hover:bg-swave-primary/30 text-swave-primary font-semibold text-sm transition-colors"
      >
        {isPM ? 'PM' : 'AM'}
      </button>
    </div>
  );
}

function DatePicker({ 
  date, 
  onDateChange, 
  placeholder = "Pick a date",
  className,
  disabled = false,
  minDate,
  maxDate,
  showTime = false
}) {
  const [open, setOpen] = React.useState(false)
  const [tempDate, setTempDate] = React.useState(date)
  
  React.useEffect(() => {
    setTempDate(date)
  }, [date])

  const handleDateSelect = (selectedDate) => {
    if (showTime && tempDate) {
      // Preserve time when selecting a new date
      selectedDate.setHours(tempDate.getHours())
      selectedDate.setMinutes(tempDate.getMinutes())
    }
    setTempDate(selectedDate)
    if (!showTime) {
      onDateChange(selectedDate)
      setOpen(false)
    }
  }

  const handleTimeChange = (newDate) => {
    setTempDate(newDate)
  }

  const handleConfirm = () => {
    onDateChange(tempDate)
    setOpen(false)
  }

  const displayFormat = showTime ? "MMM d, yyyy 'at' h:mm a" : "PPP"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal bg-swave-bg border-swave-border hover:bg-swave-surface",
            !date && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, displayFormat) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 bg-swave-surface border-swave-border" align="start">
        <Calendar
          mode="single"
          selected={tempDate}
          onSelect={handleDateSelect}
          disabled={(day) => {
            if (minDate && day < minDate) return true
            if (maxDate && day > maxDate) return true
            return false
          }}
          initialFocus
          className="rounded-md"
          classNames={{
            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
            month: "space-y-4",
            caption: "flex justify-center pt-1 relative items-center text-white",
            caption_label: "text-sm font-medium",
            nav: "space-x-1 flex items-center",
            nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 border border-swave-border rounded-md hover:bg-swave-bg",
            nav_button_previous: "absolute left-1",
            nav_button_next: "absolute right-1",
            table: "w-full border-collapse space-y-1",
            head_row: "flex",
            head_cell: "text-swave-text-muted rounded-md w-9 font-normal text-[0.8rem]",
            row: "flex w-full mt-2",
            cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-swave-primary/50 [&:has([aria-selected])]:bg-swave-primary/20 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20 [&:has([aria-selected])]:rounded-md",
            day: "h-9 w-9 p-0 font-normal text-white hover:bg-swave-bg rounded-md aria-selected:opacity-100",
            day_range_end: "day-range-end",
            day_selected: "bg-swave-primary text-white hover:bg-swave-primary hover:text-white focus:bg-swave-primary focus:text-white",
            day_today: "bg-swave-secondary/20 text-swave-secondary",
            day_outside: "day-outside text-swave-text-muted opacity-50 aria-selected:bg-swave-primary/50 aria-selected:text-white aria-selected:opacity-30",
            day_disabled: "text-swave-text-muted opacity-50",
            day_range_middle: "aria-selected:bg-swave-primary/20 aria-selected:text-white",
            day_hidden: "invisible",
          }}
        />
        
        {/* Time Picker */}
        {showTime && (
          <>
            <TimePicker 
              value={tempDate || new Date()} 
              onChange={handleTimeChange} 
            />
            <div className="p-3 border-t border-swave-border flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpen(false)}
                className="border-swave-border"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirm}
                disabled={!tempDate}
                className="bg-swave-primary hover:bg-swave-primary/80"
              >
                Confirm
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker }
