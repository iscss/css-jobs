
import { canOpenPostPage } from '@/lib/roles';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Plus } from 'lucide-react';
import AuthButton from './AuthButton';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from '@/hooks/useUserProfile';
import { usePageRefresh } from '@/hooks/usePageRefresh';
import PostOpportunitiesModal from './PostOpportunitiesModal';

const SupportedBy = ({ className = '' }: { className?: string }) => (
  <a
    href="https://mediated.upenn.edu/"
    target="_blank"
    rel="noopener noreferrer"
    className={`items-center gap-3 text-[11px] font-medium text-[#666] hover:text-brand-navy transition-colors ${className}`}
  >
    <span className="whitespace-nowrap">Supported by</span>
    <img
      src="/sponsors/penn-mediated.svg"
      alt="Penn MEDIATED, University of Pennsylvania"
      width={165}
      height={34}
      className="h-[34px] w-auto shrink-0"
    />
  </a>
);

// Light header: gold strip on top, white bar, navy "ISCSS" (links to iscss.org), teal "Jobs" (links to
// the start of this board), then the Penn MEDIATED credit (on its own row under the bar on phones). The
// jobs list is the whole site, so there is no centre navigation: everything else sits in one group at the
// top right. The buttons here are plain <button>s because the shared Button's default variant paints a
// gradient image over any background colour.
const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showPostJobModal, setShowPostJobModal] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: userProfile } = useUserProfile();
  const { refreshPageData } = usePageRefresh();

  // Admins and posters get the post form; plain members are asked to request access.
  // While the profile is still loading, do not turn a signed-in user away.
  const canPostJobs = user && (!userProfile || canOpenPostPage(userProfile));

  const handlePostJobClick = () => {
    if (canPostJobs) {
      refreshPageData('/post-job');
      navigate('/post-job');
    } else if (user) {
      // Signed in but not a poster: their profile settings, where they can ask for access
      navigate('/profile?tab=profile-settings');
    } else {
      setShowPostJobModal(true);
    }
  };

  const postButton =
    'flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-brand-navy text-white hover:bg-brand-navy/90 transition-colors';

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-[#e8eaf0]">
      <div className="h-1 bg-brand-gold" />
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-5">
            {/* ISCSS goes to the society's main site, Jobs to the start of this board */}
            <div className="flex items-baseline gap-2.5">
              <a href="https://iscss.org/" aria-label="ISCSS main website" className="font-black tracking-[0.08em] text-brand-navy text-2xl hover:opacity-80 transition-opacity">
                ISCSS
              </a>
              <Link to="/" aria-label="All jobs" className="text-2xl font-semibold text-[#00a99b] hover:opacity-80 transition-opacity">
                Jobs
              </Link>
            </div>
            <SupportedBy className="hidden sm:flex border-l border-[#d9deea] pl-5" />
          </div>

          {/* Desktop: everything on the right */}
          <div className="hidden md:flex items-center gap-5">
            <button type="button" className={postButton} onClick={handlePostJobClick}>
              <Plus className="w-4 h-4" />
              Post a job
            </button>
            <AuthButton />
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            className="md:hidden p-2 text-brand-navy hover:bg-brand-surface rounded-md"
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <SupportedBy className="flex sm:hidden pb-3" />

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-[#e8eaf0] py-4 space-y-4">
            <button
              type="button"
              className={`${postButton} w-full justify-start`}
              onClick={() => { handlePostJobClick(); setIsMenuOpen(false); }}
            >
              <Plus className="w-4 h-4" />
              Post a job
            </button>
            <AuthButton inline onNavigate={() => setIsMenuOpen(false)} />
          </div>
        )}
      </div>

      <PostOpportunitiesModal
        isOpen={showPostJobModal}
        onClose={() => setShowPostJobModal(false)}
      />
    </header>
  );
};

export default Header;
