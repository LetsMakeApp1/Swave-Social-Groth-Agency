import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Share2, Globe, Cog, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/button';
import AppLogo from '../components/AppLogo';
import { LANE_PRIMARY_GOAL_MAP } from '../lib/assessmentFlow';
import axios from 'axios';
import { DEFAULT_START_PAGE_CONTENT, normalizeStartPageContent, setPageMeta } from '../lib/publicSiteDefaults';


const LANES = [
  {
    id: 'social',
    title: 'Grow My Social Presence',
    description: 'Content strategy, posting, engagement, and audience growth across social platforms.',
    icon: Share2,
    gradient: 'from-pink-500/20 to-purple-500/20',
    border: 'border-pink-500/30',
    hoverBorder: 'hover:border-pink-500/60',
    iconColor: 'text-pink-400',
    accentBg: 'bg-pink-500/10',
  },
  {
    id: 'build',
    title: 'Build My Website or App',
    description: 'Modern website, web app, or mobile app to establish your digital storefront.',
    icon: Globe,
    gradient: 'from-blue-500/20 to-cyan-500/20',
    border: 'border-blue-500/30',
    hoverBorder: 'hover:border-blue-500/60',
    iconColor: 'text-blue-400',
    accentBg: 'bg-blue-500/10',
  },
  {
    id: 'operations',
    title: 'Streamline My Operations',
    description: 'Automate bookings, CRM, invoicing, and internal workflows to save time.',
    icon: Cog,
    gradient: 'from-yellow-500/20 to-orange-500/20',
    border: 'border-yellow-500/30',
    hoverBorder: 'hover:border-yellow-500/60',
    iconColor: 'text-yellow-400',
    accentBg: 'bg-yellow-500/10',
  },
];

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const renderHeadlineWithBrand = (headline) => {
  if (!headline.includes('SWAVE')) {
    return headline;
  }

  const [before, ...afterParts] = headline.split('SWAVE');
  return (
    <>
      {before}
      <span className="gradient-text-primary">SWAVE</span>
      {afterParts.join('SWAVE')}
    </>
  );
};

export default function BusinessLanePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [selected, setSelected] = useState(null);
  const [pageContent, setPageContent] = useState(DEFAULT_START_PAGE_CONTENT);
  const preselectedLane = location.state?.preselectedLane || null;
  const preselectedPrimaryGoal = location.state?.preselectedPrimaryGoal || null;
  const sourceServiceId = location.state?.sourceServiceId || null;
  const startContent = useMemo(() => normalizeStartPageContent(pageContent), [pageContent]);
  const laneOverrides = Object.fromEntries((startContent.start_page.lane_options || []).map((item) => [item.id, item]));

  useEffect(() => {
    const loadManagedContent = async () => {
      const previewMode = searchParams.get('preview') === 'draft';
      const token = localStorage.getItem('swave_token');
      try {
        const res = previewMode && token
          ? await axios.get(`${API_URL}/admin/public-site/start`, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.get(`${API_URL}/public-site/start`);
        const normalized = normalizeStartPageContent(previewMode && token ? res.data.draft : res.data.content);
        setPageContent(normalized);
        setPageMeta(normalized.seo);
      } catch (error) {
        console.error('Failed to load managed start content:', error);
        try {
          const fallbackRes = await axios.get(`${API_URL}/public-site/start`);
          const normalized = normalizeStartPageContent(fallbackRes.data.content);
          setPageContent(normalized);
          setPageMeta(normalized.seo);
        } catch (fallbackError) {
          console.error('Failed to load fallback start content:', fallbackError);
          setPageContent(DEFAULT_START_PAGE_CONTENT);
          setPageMeta(DEFAULT_START_PAGE_CONTENT.seo);
        }
      }
    };

    loadManagedContent();
  }, [searchParams]);

  useEffect(() => {
    if (!preselectedLane) return;
    const routeTimer = window.setTimeout(() => {
      navigate('/assessment', {
        replace: true,
        state: {
          lane: preselectedLane,
          primaryGoal: preselectedPrimaryGoal || LANE_PRIMARY_GOAL_MAP[preselectedLane] || '',
          sourceServiceId
        }
      });
    }, 350);

    return () => window.clearTimeout(routeTimer);
  }, [navigate, preselectedLane, preselectedPrimaryGoal, sourceServiceId]);

  const handleContinue = () => {
    if (!selected) return;
    navigate('/assessment', {
      state: {
        lane: selected,
        primaryGoal: LANE_PRIMARY_GOAL_MAP[selected] || ''
      }
    });
  };

  if (preselectedLane) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep flex items-center justify-center px-4">
        <div className="text-center" data-testid="lane-auto-routing-state">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-swave-secondary to-swave-primary flex items-center justify-center animate-pulse">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <p className="font-outfit text-2xl font-semibold text-white" data-testid="lane-auto-route-message">{startContent.start_page.auto_route_message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-swave-bg to-swave-bg-deep flex flex-col">
      {/* Header */}
      <header className="border-b border-swave-border/30 bg-swave-bg/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <AppLogo className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white">SWAVE</span>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 md:py-20">
        <div className="max-w-3xl w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-swave-secondary to-swave-primary flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <h1 className="font-outfit text-3xl md:text-4xl lg:text-5xl font-bold mb-3" data-testid="start-page-headline">
              {renderHeadlineWithBrand(startContent.start_page.headline)}
            </h1>
            <p className="text-base text-swave-text-muted max-w-xl mx-auto" data-testid="start-page-subheadline">
              {startContent.start_page.subheadline}
            </p>
          </motion.div>

          <div className="grid gap-4 md:gap-5">
            {LANES.map((lane, i) => {
              const Icon = lane.icon;
              const isSelected = selected === lane.id;
              const managedLane = laneOverrides[lane.id] || {};
              return (
                <motion.button
                  key={lane.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.08 }}
                  onClick={() => setSelected(lane.id)}
                  data-testid={`lane-${lane.id}`}
                  className={`
                    w-full text-left p-5 md:p-6 rounded-2xl border-2 transition-all duration-200
                    bg-gradient-to-r ${lane.gradient}
                    ${isSelected
                      ? `${lane.border} ring-2 ring-offset-2 ring-offset-swave-bg ring-${lane.iconColor.replace('text-', '')}/50 scale-[1.01]`
                      : `border-swave-border/40 ${lane.hoverBorder} hover:scale-[1.005]`
                    }
                  `}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${lane.accentBg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${lane.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-outfit font-semibold text-lg mb-0.5" data-testid={`lane-title-${lane.id}`}>{managedLane.title || lane.title}</h3>
                      <p className="text-sm text-swave-text-muted" data-testid={`lane-description-${lane.id}`}>{managedLane.description || lane.description}</p>
                    </div>
                    <div className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                      isSelected ? `${lane.border} ${lane.accentBg}` : 'border-swave-border/50'
                    }`}>
                      {isSelected && <div className={`w-3 h-3 rounded-full ${lane.iconColor.replace('text-', 'bg-')}`} />}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 flex justify-center"
          >
            <Button
              onClick={handleContinue}
              disabled={!selected}
              className="btn-cta px-8 py-3 text-base"
              data-testid="lane-continue-btn"
            >
              {startContent.start_page.continue_label}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
