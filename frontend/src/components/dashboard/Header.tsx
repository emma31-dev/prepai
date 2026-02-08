import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useThemeColors } from "../../hooks/useTheme";

interface HeaderProps {
  userName?: string;
  userAvatar?: string;
  onMenuClick?: () => void;
  currentView?: string;
  viewHistory?: string[];
  onNavigate?: (view: string) => void;
  onSearch?: (query: string) => void;
}

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/>
    <path d="M21 21l-4.35-4.35"/>
  </svg>
);

const MenuIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="12" x2="21" y2="12"/>
    <line x1="3" y1="6" x2="21" y2="6"/>
    <line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);

const ChevronRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);

// Map view IDs to display names
const viewLabels: Record<string, string> = {
  Home: 'Home',
  Profile: 'Profile',
  CreateQuiz: 'Create Quiz',
  History: 'History',
  Bookmarked: 'Bookmarked',
  Resources: 'Resources',
  Preference: 'Settings',
  Theme: 'Theme',
};

const Header = ({
  userName,
  userAvatar,
  onMenuClick,
  currentView = "Home",
  viewHistory = [],
  onNavigate,
  onSearch,
}: HeaderProps) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout } = useAuth();
  const colors = useThemeColors();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Use auth user data if available, fallback to props
  const displayName = user?.fullName || userName || "User";
  const displayAvatar = user?.avatarUrl || userAvatar;
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSignOut = () => {
    setShowUserMenu(false);
    logout();
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch?.(query);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
      {/* Left Section - Mobile Menu + Breadcrumb */}
      <div className="flex items-center gap-2">
        {/* Mobile Menu Button */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg transition-colors hover:bg-gray-100"
          style={{ color: colors.textSecondary }}
        >
          <MenuIcon />
        </button>

        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-1 text-sm">
          {viewHistory.slice(0, -1).map((view, index) => (
            <div key={`${view}-${index}`} className="flex items-center gap-1">
              <button
                onClick={() => onNavigate?.(view)}
                className="hover:underline transition-colors"
                style={{ color: colors.textSecondary }}
              >
                {viewLabels[view] || view}
              </button>
              <span style={{ color: colors.border }}>
                <ChevronRight />
              </span>
            </div>
          ))}
          <span className="font-medium" style={{ color: colors.text }}>
            {viewLabels[currentView] || currentView}
          </span>
        </nav>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Search Bar - Only show on Resources view */}
        {currentView === 'Resources' && (
          <div className="relative hidden md:block">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none" style={{ color: colors.textSecondary }}>
              <SearchIcon />
            </div>
            <input
              type="text"
              placeholder="Search resources..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-64 pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-transparent"
              style={{ borderColor: colors.border, backgroundColor: colors.background, color: colors.text }}
            />
          </div>
        )}

        {/* User Profile - With Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 md:pl-4 border-l hover:bg-gray-50 rounded-lg p-2 transition-colors"
            style={{ borderColor: colors.border }}
          >
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayName}
                className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover"
              />
            ) : (
              <div 
                className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                style={{ backgroundColor: colors.primary }}
              >
                {getInitials(displayName)}
              </div>
            )}
          </button>

          {/* User Dropdown Menu */}
          {showUserMenu && (
            <div 
              className="absolute right-0 top-full mt-2 w-48 border rounded-lg shadow-lg z-50"
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}
            >
              <div className="p-3 border-b" style={{ borderColor: colors.border }}>
                <p className="text-sm font-medium" style={{ color: colors.text }}>{displayName}</p>
                <p className="text-xs" style={{ color: colors.textSecondary }}>{user?.email}</p>
              </div>
              <div className="py-1">
                <button
                  onClick={handleSignOut}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                  style={{ color: '#ef4444' }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
