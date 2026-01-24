# SWAVE Core Data Models
# This defines the canonical schema for all entities

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
import uuid

# ============== ENUMS ==============

class UserRole(str, Enum):
    ADMIN = "admin"
    STAFF = "staff"
    CLIENT = "client"

class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"

class ClientStage(str, Enum):
    LEAD = "lead"
    ONBOARDING = "onboarding"
    BUILDING = "building"
    LIVE = "live"
    PAUSED = "paused"
    CHURNED = "churned"

class TierName(str, Enum):
    STARTER = "starter"
    GROWTH = "growth"
    SCALE = "scale"

class ChurnRisk(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class AutomationLevel(str, Enum):
    NONE = "none"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class ServiceType(str, Enum):
    SMM = "smm"
    WEBSITE = "website"
    APP = "app"
    ADDON = "addon"

class ServiceStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class PackageLevel(str, Enum):
    LITE = "lite"
    RAPID = "rapid"
    GROWTH = "growth"
    PREMIUM = "premium"

class ContentStatus(str, Enum):
    DRAFT = "draft"
    PENDING_REVIEW = "pending_review"
    APPROVED = "approved"
    SCHEDULED = "scheduled"
    PUBLISHED = "published"
    REJECTED = "rejected"

class ContentType(str, Enum):
    IMAGE = "image"
    VIDEO = "video"
    CAROUSEL = "carousel"
    REEL = "reel"
    STORY = "story"

class Platform(str, Enum):
    INSTAGRAM = "instagram"
    FACEBOOK = "facebook"
    TIKTOK = "tiktok"
    TWITTER = "twitter"
    LINKEDIN = "linkedin"
    YOUTUBE = "youtube"

class CampaignStatus(str, Enum):
    PLANNED = "planned"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"

class InvoiceStatus(str, Enum):
    DRAFT = "draft"
    SENT = "sent"
    PAID = "paid"
    OVERDUE = "overdue"
    FAILED = "failed"
    CANCELLED = "cancelled"

class InvoiceType(str, Enum):
    MONTHLY = "monthly"
    BUILD_PAYMENT = "build_payment"
    DEPOSIT = "deposit"
    ADDON = "addon"

class PaymentMethod(str, Enum):
    CARD = "card"
    BANK = "bank"
    CASH = "cash"
    PAYPAL = "paypal"

class PaymentStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    PENDING = "pending"
    REFUNDED = "refunded"

class RuleCategory(str, Enum):
    UPGRADE = "upgrade"
    BILLING = "billing"
    CHURN = "churn"
    UPSELL = "upsell"
    ENGAGEMENT = "engagement"

class RulePriority(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"

class ActionType(str, Enum):
    FLAG_CLIENT = "flag_client"
    SHOW_BANNER = "show_banner"
    SEND_EMAIL = "send_email"
    NOTIFY_ADMIN = "notify_admin"
    LOCK_FEATURE = "lock_feature"
    SUGGEST_UPGRADE = "suggest_upgrade"
    CREATE_TASK = "create_task"

# ============== BASE MODELS ==============

def generate_id():
    return str(uuid.uuid4())

class TimestampMixin(BaseModel):
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== USER & AUTH ==============

class User(BaseModel):
    id: str = Field(default_factory=generate_id)
    email: EmailStr
    password_hash: str
    role: UserRole = UserRole.CLIENT
    status: UserStatus = UserStatus.ACTIVE
    organization_id: Optional[str] = None  # For clients, links to their business
    
    # Profile
    name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    
    # Auth
    last_login_at: Optional[datetime] = None
    email_verified: bool = False
    
    # Timestamps
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class RolePermission(BaseModel):
    role: UserRole
    permissions: List[str]  # e.g., ["view_clients", "edit_content", "approve_posts"]

# ============== CLIENT / ORGANIZATION ==============

class Client(BaseModel):
    """The core business/organization entity - Single Source of Truth"""
    id: str = Field(default_factory=generate_id)
    
    # Business Info
    business_name: str
    industry: Optional[str] = None
    stage: ClientStage = ClientStage.LEAD
    
    # Owner & Users
    owner_user_id: str  # Primary user who owns this client
    team_user_ids: List[str] = []  # Additional team members
    
    # Plan & Tier
    tier: TierName = TierName.STARTER
    tier_id: Optional[str] = None  # Reference to Tier collection
    
    # Health & Risk
    priority_score: int = Field(default=50, ge=0, le=100)  # 0-100
    churn_risk: ChurnRisk = ChurnRisk.LOW
    health_score: int = Field(default=100, ge=0, le=100)
    
    # Automation
    automation_level: AutomationLevel = AutomationLevel.NONE
    automation_importance: Optional[str] = None  # low/medium/high/critical
    
    # Onboarding
    onboarding_status: str = "not_started"  # not_started, in_progress, completed
    onboarding_progress: int = Field(default=0, ge=0, le=100)
    onboarding_completed_at: Optional[datetime] = None
    
    # Usage Tracking
    posts_this_month: int = 0
    post_limit: int = 12  # Based on tier
    videos_this_month: int = 0
    video_limit: int = 0
    
    # Revenue
    ltv: float = 0.0  # Lifetime value
    mrr: float = 0.0  # Monthly recurring revenue
    
    # Contact
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    
    # Social
    social_accounts: Dict[str, Any] = {}  # {platform: {handle, connected, etc}}
    
    # Flags
    wants_website: bool = False
    wants_app: bool = False
    has_website: bool = False
    has_app: bool = False
    multi_location: bool = False
    
    # Assessment Data
    assessment_id: Optional[str] = None
    quiz_result_id: Optional[str] = None
    
    # Timestamps
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    last_activity_at: Optional[datetime] = None

# ============== TIER & PLAN ==============

class Tier(BaseModel):
    """Defines Starter / Growth / Scale behavior"""
    id: str = Field(default_factory=generate_id)
    name: TierName
    display_name: str  # "Starter Plan", "Growth Accelerator", etc.
    
    # Pricing
    base_price_min: float
    base_price_max: float
    currency: str = "XCD"
    
    # Limits
    post_limit: int
    video_limit: int = 0
    campaign_limit: int = 1
    
    # Features
    video_allowed: bool = False
    automation_allowed: bool = False
    ads_allowed: bool = False
    campaigns_allowed: bool = False
    analytics_advanced: bool = False
    
    # Approval
    default_approval_mode: str = "manual"  # manual, auto_after_deadline
    approval_deadline_hours: int = 48
    
    # Description
    description: Optional[str] = None
    features: List[str] = []
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== SERVICES ==============

class Service(BaseModel):
    """SMM, Website, App services per client"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    
    type: ServiceType
    package_level: PackageLevel = PackageLevel.GROWTH
    status: ServiceStatus = ServiceStatus.PENDING
    
    # Pricing
    build_price: float = 0.0
    monthly_price: float = 0.0
    currency: str = "XCD"
    
    # Progress (for builds)
    progress: int = Field(default=0, ge=0, le=100)
    
    # Dates
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    next_billing_date: Optional[datetime] = None
    
    # Details
    details: Dict[str, Any] = {}  # Service-specific config
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== CAMPAIGNS ==============

class Campaign(BaseModel):
    """Marketing campaigns for clients"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    
    name: str
    goal: Optional[str] = None
    description: Optional[str] = None
    
    # Dates
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    
    status: CampaignStatus = CampaignStatus.PLANNED
    
    # Metrics
    target_reach: Optional[int] = None
    target_engagement: Optional[float] = None
    target_leads: Optional[int] = None
    
    # Actual results
    actual_reach: int = 0
    actual_engagement: float = 0.0
    actual_leads: int = 0
    
    # Content
    post_ids: List[str] = []
    
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== CONTENT ==============

class ContentItem(BaseModel):
    """Individual posts/content pieces"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    campaign_id: Optional[str] = None
    
    # Content
    title: Optional[str] = None
    caption: str
    hashtags: Optional[str] = None
    
    # Media
    media_urls: List[str] = []
    media_type: ContentType = ContentType.IMAGE
    
    # Platform
    platform: Platform = Platform.INSTAGRAM
    platforms: List[Platform] = []  # For cross-posting
    
    # Status
    status: ContentStatus = ContentStatus.DRAFT
    
    # Scheduling
    scheduled_at: Optional[datetime] = None
    posted_at: Optional[datetime] = None
    
    # Approval
    approval_deadline: Optional[datetime] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejected_reason: Optional[str] = None
    
    # Feedback
    client_feedback: Optional[str] = None
    feedback_at: Optional[datetime] = None
    
    # Metrics
    reach: int = 0
    engagement: int = 0
    likes: int = 0
    comments: int = 0
    shares: int = 0
    
    # AI
    ai_generated: bool = False
    ai_optimized_for: Optional[str] = None
    
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class Approval(BaseModel):
    """Content approval records"""
    id: str = Field(default_factory=generate_id)
    content_id: str
    client_id: str
    user_id: str  # Who approved/rejected
    
    decision: str  # approved, rejected, revision_requested
    comment: Optional[str] = None
    
    decided_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== AUTOMATION ==============

class AutomationRule(BaseModel):
    """Rule engine for automated actions"""
    id: str = Field(default_factory=generate_id)
    
    name: str
    description: Optional[str] = None
    
    category: RuleCategory
    trigger_type: str  # e.g., "post_usage", "payment_failed", "login_inactive"
    
    # Conditions (evaluated as AND)
    conditions: List[Dict[str, Any]] = []
    # Each condition: {"field": "post_usage_percent", "operator": ">=", "value": 80}
    
    # Actions to take when triggered
    actions: List[Dict[str, Any]] = []
    # Each action: {"type": "send_email", "template": "upgrade_prompt", "payload": {...}}
    
    priority: RulePriority = RulePriority.MEDIUM
    cooldown_days: int = 30  # Don't re-trigger for this many days
    
    is_active: bool = True
    
    # Stats
    times_triggered: int = 0
    last_triggered_at: Optional[datetime] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class AutomationEvent(BaseModel):
    """Log of automation triggers"""
    id: str = Field(default_factory=generate_id)
    rule_id: str
    client_id: str
    
    trigger_data: Dict[str, Any] = {}  # What triggered this
    actions_taken: List[str] = []  # What actions were executed
    
    status: str = "success"  # success, failed, skipped
    error_message: Optional[str] = None
    
    triggered_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== ANALYTICS ==============

class MetricSnapshot(BaseModel):
    """Daily/weekly metrics for clients"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    date: datetime
    
    # Social metrics
    reach: int = 0
    engagement: int = 0
    followers: int = 0
    follower_change: int = 0
    
    # Business metrics
    leads: int = 0
    bookings: int = 0
    enquiries: int = 0
    
    # Content metrics
    posts_published: int = 0
    avg_engagement_rate: float = 0.0
    top_post_id: Optional[str] = None
    
    # Platform breakdown
    platform_metrics: Dict[str, Dict[str, int]] = {}
    # e.g., {"instagram": {"reach": 1000, "engagement": 50}}
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class MonthlyReport(BaseModel):
    """AI-generated monthly reports"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    month: str  # "2026-01"
    
    # Summary
    summary_text: str
    strategy_text: Optional[str] = None
    
    # Key metrics
    total_reach: int = 0
    total_engagement: int = 0
    follower_growth: int = 0
    posts_published: int = 0
    leads_generated: int = 0
    
    # Comparisons
    reach_change_percent: float = 0.0
    engagement_change_percent: float = 0.0
    
    # Top content
    top_posts: List[str] = []  # Post IDs
    
    # Recommendations
    recommendations: List[str] = []
    
    # PDF
    pdf_url: Optional[str] = None
    
    generated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== BILLING ==============

class Invoice(BaseModel):
    """Client invoices"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    
    # Type
    type: InvoiceType = InvoiceType.MONTHLY
    
    # Amounts
    amount: float
    currency: str = "XCD"
    tax: float = 0.0
    total: float = 0.0
    
    # Line items
    items: List[Dict[str, Any]] = []
    # Each item: {"description": "Growth Plan - January", "amount": 450, "quantity": 1}
    
    # Status
    status: InvoiceStatus = InvoiceStatus.DRAFT
    
    # Dates
    due_date: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    
    # Notes
    notes: Optional[str] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class Payment(BaseModel):
    """Payment records"""
    id: str = Field(default_factory=generate_id)
    invoice_id: str
    client_id: str
    
    amount: float
    currency: str = "XCD"
    method: PaymentMethod = PaymentMethod.CARD
    
    status: PaymentStatus = PaymentStatus.PENDING
    
    # Provider details
    provider: Optional[str] = None  # stripe, paypal, etc.
    provider_transaction_id: Optional[str] = None
    
    processed_at: Optional[datetime] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== TASKS ==============

class Task(BaseModel):
    """Tasks for clients and team"""
    id: str = Field(default_factory=generate_id)
    client_id: Optional[str] = None
    assigned_to: Optional[str] = None  # User ID
    
    title: str
    description: Optional[str] = None
    
    type: str = "general"  # approval, upload, call, review, etc.
    priority: str = "medium"  # low, medium, high, urgent
    
    status: str = "pending"  # pending, in_progress, completed, cancelled
    
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    # Link to related entity
    related_type: Optional[str] = None  # content, invoice, etc.
    related_id: Optional[str] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== UPGRADE OPPORTUNITIES ==============

class UpgradeOpportunity(BaseModel):
    """Tracked upgrade opportunities"""
    id: str = Field(default_factory=generate_id)
    client_id: str
    
    type: str  # tier_upgrade, website_upsell, app_upsell, addon
    from_value: Optional[str] = None  # e.g., "starter"
    to_value: Optional[str] = None  # e.g., "growth"
    
    trigger_reason: str  # What triggered this opportunity
    trigger_data: Dict[str, Any] = {}
    
    status: str = "identified"  # identified, contacted, converted, declined, expired
    
    # Value
    potential_mrr_increase: float = 0.0
    
    # Actions
    banner_shown: bool = False
    email_sent: bool = False
    call_scheduled: bool = False
    
    converted_at: Optional[datetime] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

# ============== NOTIFICATIONS ==============

class NotificationType(str, Enum):
    INFO = "info"
    SUCCESS = "success"
    WARNING = "warning"
    ERROR = "error"
    UPGRADE = "upgrade"
    ALERT = "alert"
    REQUEST_RESPONSE = "request_response"
    UPGRADE_SUGGESTION = "upgrade_suggestion"
    SERVICE_REQUEST = "service_request"

class Notification(BaseModel):
    """User notifications"""
    id: str = Field(default_factory=generate_id)
    user_id: str
    
    type: NotificationType = NotificationType.INFO
    title: str
    message: str
    
    data: Dict[str, Any] = {}  # Additional context data
    
    read: bool = False
    read_at: Optional[datetime] = None
    
    priority: str = "normal"  # low, normal, high, urgent
    
    # Optional action
    action_url: Optional[str] = None
    action_label: Optional[str] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class NotificationCreate(BaseModel):
    """Payload for creating notifications"""
    user_id: str
    type: str = "info"
    title: str
    message: str
    data: Dict[str, Any] = {}
    priority: str = "normal"

class NotificationUpdate(BaseModel):
    """Payload for updating notifications"""
    read: Optional[bool] = None

# ============== ACHIEVEMENTS & GAMIFICATION ==============

class AchievementCategory(str, Enum):
    ENGAGEMENT = "engagement"
    CONTENT = "content"
    GROWTH = "growth"
    LOYALTY = "loyalty"
    MILESTONE = "milestone"

class Achievement(BaseModel):
    """Achievement definitions"""
    id: str = Field(default_factory=generate_id)
    
    icon: str  # Emoji or icon name
    name: str
    description: str
    category: AchievementCategory = AchievementCategory.MILESTONE
    
    points: int = 10
    
    # Requirements to unlock
    requirement_type: str  # e.g., "post_count", "streak_days", "engagement_rate"
    requirement_value: float  # e.g., 10, 30, 5.0
    
    is_active: bool = True
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class UserAchievement(BaseModel):
    """User's earned achievements"""
    id: str = Field(default_factory=generate_id)
    user_id: str
    achievement_id: str
    
    unlocked_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    
    # Progress tracking (for incremental achievements)
    progress: float = 0.0
    progress_text: Optional[str] = None

class UserStreak(BaseModel):
    """User activity streaks"""
    id: str = Field(default_factory=generate_id)
    user_id: str
    
    activity_type: str = "login"  # login, approval, content_view
    
    current_streak: int = 0
    longest_streak: int = 0
    
    last_activity_date: Optional[datetime] = None
    streak_start_date: Optional[datetime] = None
    
    # Stats
    total_activities: int = 0
    
    updated_at: datetime = Field(default_factory=lambda: datetime.utcnow())

class AchievementResponse(BaseModel):
    """Response model for achievement data"""
    id: str
    icon: str
    name: str
    description: str
    category: str
    points: int
    unlocked: bool
    unlocked_at: Optional[str] = None
    progress: Optional[float] = None
    progress_text: Optional[str] = None

class StreakUpdate(BaseModel):
    """Request model for updating streaks"""
    activity_type: str = "login"

# ============== UPGRADE & SERVICE REQUESTS ==============

class RequestStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"

class UpgradeRequest(BaseModel):
    """Client upgrade requests"""
    id: str = Field(default_factory=generate_id)
    user_id: str
    email: str
    business_name: Optional[str] = None
    
    current_tier: str
    requested_tier: str
    notes: Optional[str] = None
    
    status: RequestStatus = RequestStatus.PENDING
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: Optional[datetime] = None

class ServiceRequest(BaseModel):
    """Client service requests"""
    id: str = Field(default_factory=generate_id)
    user_id: str
    email: str
    business_name: Optional[str] = None
    current_tier: str
    
    service_type: str  # smm, website, app, reels, carousels
    service_name: str
    notes: Optional[str] = None
    
    status: RequestStatus = RequestStatus.PENDING
    
    created_at: datetime = Field(default_factory=lambda: datetime.utcnow())
    updated_at: Optional[datetime] = None
