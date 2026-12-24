'use client';

import { Code2, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';

const Layout = ({ children }) => {
  const { team, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Detect scroll for header styling
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.push('/events');
  };

  // Get current event slug from URL
  const getEventSlug = () => {
    const match = pathname.match(/\/events\/([^\/]+)/);
    return match ? match[1] : null;
  };

  const eventSlug = getEventSlug();

  const navLinks =
    team && eventSlug
      ? [
        { name: 'Dashboard', path: `/events/${eventSlug}/dashboard` },
        { name: 'Quizzes', path: `/events/${eventSlug}/quizzes` },
        { name: 'Profile', path: `/events/${eventSlug}/profile` },
        { name: 'Leaderboard', path: `/events/${eventSlug}/leaderboard` },
      ]
      : [
        { name: 'Home', path: '/' },
        { name: 'Events', path: '/events' },
        { name: 'RWOC', path: '/events/rwoc-2026', isLive: true },
      ];

  const isActive = path => pathname === path;

  // Prevent logged-in teams from visiting public landing pages
  useEffect(() => {
    if (!team) return;

    const token = localStorage.getItem('teamToken');
    if (!token) return;

    const currentEventSlug = localStorage.getItem('currentEventSlug');
    const targetSlug = eventSlug || currentEventSlug;

    const isHome = pathname === '/';
    const isEventsList = pathname === '/events';
    const isEventLanding =
      /^\/events\/[^\/]+$/.test(pathname) &&
      !pathname.endsWith('/dashboard');

    if ((isHome || isEventsList || isEventLanding) && targetSlug) {
      router.replace(`/events/${targetSlug}/dashboard`);
    }
  }, [team, pathname, eventSlug, router]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-black via-neutral-950 to-black overflow-x-hidden">
      {/* Stunning Header with Floating Effect */}
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-cyan-500/10 animate-pulse" />

        <div
          className={`relative transition-all duration-700 ${scrolled
            ? 'bg-black/95 backdrop-blur-2xl border-b border-cyan-500/20 shadow-[0_8px_32px_rgba(6,182,212,0.15)]'
            : 'bg-black/60 backdrop-blur-xl'
            }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex h-20 items-center justify-between">
              {/* Glowing Logo */}
              <Link
                href="/"
                className="flex items-center gap-3 group relative z-10"
              >
                <div className="relative">
                  {/* Outer glow */}
                  <div className="absolute -inset-2 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-2xl blur-2xl opacity-30 group-hover:opacity-60 transition-all duration-700 animate-pulse" />
                  {/* Icon container */}
                  <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 p-0.5 shadow-2xl shadow-cyan-500/50 group-hover:shadow-cyan-400/70 transition-all duration-500">
                    <div className="w-full h-full rounded-xl bg-black flex items-center justify-center group-hover:bg-gradient-to-br group-hover:from-cyan-500/20 group-hover:to-blue-600/20 transition-all duration-500">
                      <Code2 className="h-6 w-6 text-cyan-400 group-hover:text-white group-hover:scale-110 transition-all duration-500" />
                    </div>
                  </div>
                </div>
                <div className="hidden sm:flex flex-col -space-y-1">
                  <span className="text-2xl font-black bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                    Reso
                  </span>
                  <span className="text-xl font-black bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent animate-gradient">
                    Events
                  </span>
                </div>
              </Link>

              {/* Sleek Desktop Navigation */}
              <nav className="hidden md:flex items-center gap-1 bg-black/40 backdrop-blur-xl rounded-full px-1.5 py-1.5 border border-cyan-500/20 shadow-lg shadow-cyan-500/10">
                {navLinks.map((link, index) => (
                  <Link
                    key={link.path}
                    href={link.path}
                    className={`group relative px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-500 flex items-center gap-2 overflow-hidden ${isActive(link.path)
                      ? 'text-white'
                      : 'text-gray-400 hover:text-white'
                      }`}
                  >
                    {/* Active background */}
                    {isActive(link.path) && (
                      <>
                        <span className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-600 opacity-100" />
                        <span className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      </>
                    )}

                    {/* Hover background */}
                    {!isActive(link.path) && (
                      <span className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-all duration-500" />
                    )}

                    <span className="relative z-10 flex items-center gap-2">
                      {link.name}
                      {link.isLive && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/90 backdrop-blur-sm">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-300 opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                          </span>
                          <span className="text-[9px] font-black text-white uppercase tracking-wider">
                            Live
                          </span>
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </nav>

              {/* User Actions */}
              <div className="hidden md:flex items-center gap-3">
                {team ? (
                  <div className="flex items-center gap-3">
                    <div className="relative group/status">
                      <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl blur opacity-30 group-hover/status:opacity-60 transition duration-500" />
                      <div className="relative flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/80 backdrop-blur-xl border border-cyan-500/30">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
                        </span>
                        <span className="text-sm text-white font-semibold">
                          {team.teamName}
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={handleLogout}
                      className="bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 text-white font-semibold transition-all duration-300"
                      size="sm"
                    >
                      Logout
                    </Button>
                  </div>
                ) : (
                  <Link href="/events">
                    <Button
                      className="relative group/btn overflow-hidden bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold shadow-lg shadow-cyan-500/50 hover:shadow-cyan-400/70 transition-all duration-300 border-0"
                      size="sm"
                    >
                      <span className="relative z-10">View Events</span>
                      <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-500 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500" />
                    </Button>
                  </Link>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                className="md:hidden relative group p-3 rounded-xl bg-black/40 backdrop-blur-xl border border-cyan-500/20 text-cyan-400 hover:text-white hover:border-cyan-400/50 transition-all duration-300 shadow-lg shadow-cyan-500/10"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        <div
          className={`md:hidden absolute top-full left-0 right-0 transition-all duration-500 ${isMenuOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-4 pointer-events-none'
            }`}
        >
          <div className="mx-4 mt-2 mb-4 bg-black/95 backdrop-blur-2xl rounded-2xl border border-cyan-500/20 shadow-2xl shadow-cyan-500/20 overflow-hidden">
            {/* Navigation Links */}
            <div className="p-3 space-y-1">
              {navLinks.map(link => (
                <Link
                  key={link.path}
                  href={link.path}
                  className={`group relative flex items-center justify-between px-4 py-3.5 rounded-xl font-semibold transition-all duration-300 overflow-hidden ${isActive(link.path)
                    ? 'text-white'
                    : 'text-gray-400 hover:text-white'
                    }`}
                >
                  {isActive(link.path) && (
                    <span className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-600" />
                  )}
                  {!isActive(link.path) && (
                    <span className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  )}

                  <span className="relative z-10">{link.name}</span>

                  {link.isLive && (
                    <span className="relative z-10 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/90">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-300 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                      </span>
                      <span className="text-[9px] font-black text-white uppercase">
                        Live
                      </span>
                    </span>
                  )}
                </Link>
              ))}
            </div>

            {/* User Section */}
            <div className="p-3 border-t border-cyan-500/10">
              {team ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-600/10 border border-cyan-500/20">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
                    </span>
                    <div>
                      <span className="text-xs text-gray-400 block">
                        Logged in as
                      </span>
                      <span className="text-sm text-white font-semibold">
                        {team.teamName}
                      </span>
                    </div>
                  </div>
                  <Button
                    onClick={handleLogout}
                    className="w-full bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 text-white font-semibold"
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <Link href="/events">
                  <Button className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold shadow-lg shadow-cyan-500/50">
                    View Events
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-20">{children}</main>
    </div>
  );
};

export default Layout;
