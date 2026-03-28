export const LANE_PRIMARY_GOAL_MAP = {
  social: 'expand_online',
  build: 'build_brand',
  operations: 'automate_ops'
};

export const SERVICE_LANE_ROUTING_MAP = {
  social_management: {
    lane: 'social',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.social
  },
  content_creation: {
    lane: 'social',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.social
  },
  paid_advertising: {
    lane: 'social',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.social
  },
  brand_strategy: {
    lane: 'social',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.social
  },
  video_production: {
    lane: 'social',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.social
  },
  website_development: {
    lane: 'build',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.build
  },
  app_development: {
    lane: 'operations',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.operations
  },
  analytics_reporting: {
    lane: 'operations',
    primaryGoal: LANE_PRIMARY_GOAL_MAP.operations
  }
};