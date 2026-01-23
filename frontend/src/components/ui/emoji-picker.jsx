// EmojiPicker.jsx - Popular emoji picker component
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smile, X, Search } from 'lucide-react';
import { Button } from './button';

// Most popular emojis organized by category
const EMOJI_CATEGORIES = {
  'Recent': ['😊', '❤️', '🔥', '👍', '😂', '🎉', '✨', '💯'],
  'Smileys': ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐'],
  'Gestures': ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿'],
  'Hearts': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️', '❤️‍🔥', '❤️‍🩹'],
  'Celebration': ['🎉', '🎊', '🎈', '🎁', '🎀', '🎂', '🍰', '🧁', '🥳', '🪅', '🪄', '✨', '🌟', '⭐', '🌈', '🎆', '🎇', '🧨', '🎄', '🎃', '🎗️', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎪'],
  'Business': ['💼', '📊', '📈', '📉', '💰', '💵', '💴', '💶', '💷', '💳', '💎', '⚖️', '🏦', '📱', '💻', '🖥️', '⌨️', '🖱️', '📧', '📩', '📨', '✉️', '📝', '📄', '📃', '📑', '🗂️', '📁', '📂', '🗃️', '🗄️', '📅', '📆', '🗓️', '📇', '🔖'],
  'Social': ['📸', '📷', '📹', '🎥', '📺', '🎬', '🎤', '🎧', '🎵', '🎶', '🎙️', '📻', '📡', '🔔', '🔕', '📣', '📢', '💬', '💭', '🗯️', '♠️', '♣️', '♥️', '♦️', '🎮', '🕹️', '🎲', '🎯', '🎳', '🎰'],
  'Nature': ['🌸', '🌺', '🌻', '🌼', '🌷', '🌹', '🥀', '💐', '🌾', '🌲', '🌳', '🌴', '🌵', '🌿', '☘️', '🍀', '🍁', '🍂', '🍃', '🪴', '🌱', '🌊', '🌅', '🌄', '🌠', '🌌', '🌙', '⭐', '🌟', '✨', '💫', '☀️', '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌨️', '❄️', '🌬️', '💨', '🌪️', '🌈'],
  'Food': ['🍕', '🍔', '🍟', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧈', '🧂', '🥫', '🍱', '🍘', '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🍥', '🥮', '🍡', '🥟', '🥠', '🥡', '🦀', '🦞', '🦐', '🦑', '🦪', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯', '🍼', '🥛', '☕', '🍵', '🧃', '🥤', '🧋', '🍶', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸', '🍹', '🧉', '🍾'],
  'Symbols': ['✅', '❌', '❓', '❗', '‼️', '⁉️', '💯', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '🔶', '🔷', '🔸', '🔹', '🔺', '🔻', '💠', '🔘', '🔳', '🔲', '▪️', '▫️', '◾', '◽', '◼️', '◻️', '⬛', '⬜', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '↕️', '↔️', '↩️', '↪️', '⤴️', '⤵️', '🔃', '🔄', '🔙', '🔚', '🔛', '🔜', '🔝']
};

// Flatten all emojis for search
const ALL_EMOJIS = Object.values(EMOJI_CATEGORIES).flat();

export function EmojiPicker({ onEmojiSelect, trigger }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('Recent');
  const [searchQuery, setSearchQuery] = useState('');

  const handleEmojiClick = (emoji) => {
    onEmojiSelect(emoji);
    // Update recent emojis in localStorage
    const recent = JSON.parse(localStorage.getItem('swave_recent_emojis') || '[]');
    const updated = [emoji, ...recent.filter(e => e !== emoji)].slice(0, 8);
    localStorage.setItem('swave_recent_emojis', JSON.stringify(updated));
  };

  // Get recent emojis from localStorage
  const getRecentEmojis = () => {
    const stored = localStorage.getItem('swave_recent_emojis');
    return stored ? JSON.parse(stored) : EMOJI_CATEGORIES['Recent'];
  };

  const displayEmojis = searchQuery
    ? ALL_EMOJIS.filter(emoji => emoji.includes(searchQuery))
    : activeCategory === 'Recent'
      ? getRecentEmojis()
      : EMOJI_CATEGORIES[activeCategory];

  return (
    <div className="relative">
      {/* Trigger */}
      {trigger ? (
        <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="text-swave-text-muted hover:text-white hover:bg-swave-bg"
          data-testid="emoji-picker-trigger"
        >
          <Smile className="w-5 h-5" />
        </Button>
      )}

      {/* Picker Popup */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-[150]" 
              onClick={() => setIsOpen(false)}
            />
            
            {/* Picker */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15 }}
              className="absolute bottom-full mb-2 right-0 z-[151] w-80 bg-swave-surface border border-swave-border rounded-xl shadow-2xl overflow-hidden"
              data-testid="emoji-picker-popup"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-3 border-b border-swave-border">
                <span className="text-sm font-medium">Emojis</span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-swave-bg rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-swave-text-muted" />
                </button>
              </div>

              {/* Search */}
              <div className="p-2 border-b border-swave-border">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                  <input
                    type="text"
                    placeholder="Search emojis..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-swave-bg border border-swave-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-swave-primary/50"
                  />
                </div>
              </div>

              {/* Category Tabs */}
              {!searchQuery && (
                <div className="flex gap-1 p-2 border-b border-swave-border overflow-x-auto scrollbar-hide">
                  {Object.keys(EMOJI_CATEGORIES).map((category) => (
                    <button
                      key={category}
                      onClick={() => setActiveCategory(category)}
                      className={`px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap transition-colors ${
                        activeCategory === category
                          ? 'bg-swave-primary text-white'
                          : 'bg-swave-bg text-swave-text-muted hover:text-white'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              )}

              {/* Emoji Grid */}
              <div className="p-2 h-64 overflow-y-auto">
                <div className="grid grid-cols-8 gap-1">
                  {displayEmojis.map((emoji, index) => (
                    <button
                      key={`${emoji}-${index}`}
                      onClick={() => handleEmojiClick(emoji)}
                      className="w-8 h-8 flex items-center justify-center text-xl hover:bg-swave-bg rounded-lg transition-colors"
                      data-testid={`emoji-${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {displayEmojis.length === 0 && (
                  <p className="text-center text-swave-text-muted text-sm py-8">
                    No emojis found
                  </p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export { EMOJI_CATEGORIES, ALL_EMOJIS };
