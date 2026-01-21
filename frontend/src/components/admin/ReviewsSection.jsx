import { Star, Plus, Eye, XCircle, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

// Tier Configuration
const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10' },
};

export const ReviewsSection = ({
  reviews,
  newReview,
  setNewReview,
  createReview,
  toggleFeatured,
  deleteReview,
  featuredReviewsCount,
}) => {
  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-500">{reviews.length}</p>
            <p className="text-xs text-swave-text-muted">Total Reviews</p>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-500">{featuredReviewsCount}</p>
            <p className="text-xs text-swave-text-muted">Featured (max 5)</p>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">
              {reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0'}
            </p>
            <p className="text-xs text-swave-text-muted">Avg Rating</p>
          </CardContent>
        </Card>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-swave-primary">{5 - featuredReviewsCount}</p>
            <p className="text-xs text-swave-text-muted">Slots Available</p>
          </CardContent>
        </Card>
      </div>

      {/* Add New Review */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Plus className="w-5 h-5 text-amber-500" />
            Add New Review
          </CardTitle>
          <CardDescription>Create client testimonials to display on homepage</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Author Name *</Label>
              <Input 
                value={newReview.author_name}
                onChange={(e) => setNewReview(prev => ({ ...prev, author_name: e.target.value }))}
                placeholder="John Doe"
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Business Name</Label>
              <Input 
                value={newReview.business_name}
                onChange={(e) => setNewReview(prev => ({ ...prev, business_name: e.target.value }))}
                placeholder="Ace Fitness Studio"
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs">Rating</Label>
              <div className="flex items-center gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setNewReview(prev => ({ ...prev, rating: star }))}
                    className="focus:outline-none"
                  >
                    <Star className={`w-6 h-6 ${star <= newReview.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-xs">Client Tier</Label>
              <Select 
                value={newReview.tier || 'none'}
                onValueChange={(v) => setNewReview(prev => ({ ...prev, tier: v === 'none' ? '' : v }))}
              >
                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                  <SelectValue placeholder="Select tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="growth">Growth</SelectItem>
                  <SelectItem value="scale">Scale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Author Image URL</Label>
              <Input 
                value={newReview.author_image_url}
                onChange={(e) => setNewReview(prev => ({ ...prev, author_image_url: e.target.value }))}
                placeholder="https://..."
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Review Text *</Label>
            <Textarea 
              value={newReview.review_text}
              onChange={(e) => setNewReview(prev => ({ ...prev, review_text: e.target.value }))}
              placeholder="Share the client's experience with SWAVE..."
              className="bg-swave-bg border-swave-border mt-1"
              rows={3}
            />
          </div>
          <Button onClick={createReview} className="bg-amber-600 hover:bg-amber-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Review
          </Button>
        </CardContent>
      </Card>

      {/* Reviews List */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">All Reviews</CardTitle>
          <CardDescription>Select which reviews appear on homepage (max 5)</CardDescription>
        </CardHeader>
        <CardContent>
          {reviews.length > 0 ? (
            <div className="space-y-4">
              {/* Featured Reviews */}
              {reviews.filter(r => r.featured).length > 0 && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-green-500 mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    Showing on Homepage ({reviews.filter(r => r.featured).length}/5)
                  </p>
                  <div className="space-y-3">
                    {reviews.filter(r => r.featured).sort((a, b) => (a.display_order || 999) - (b.display_order || 999)).map((review) => (
                      <div key={review.id} className="p-4 bg-green-500/5 border border-green-500/20 rounded-lg">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            {review.author_image_url ? (
                              <img src={review.author_image_url} alt={review.author_name} className="w-10 h-10 rounded-full object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                                <span className="font-bold text-amber-500">{review.author_name.charAt(0)}</span>
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-sm">{review.author_name}</span>
                                {review.business_name && <span className="text-xs text-swave-text-muted">• {review.business_name}</span>}
                                {review.tier && (
                                  <span className={`text-xs px-2 py-0.5 rounded ${tierConfig[review.tier]?.bg} ${tierConfig[review.tier]?.color}`}>
                                    {tierConfig[review.tier]?.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 mb-2">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                                ))}
                              </div>
                              <p className="text-sm text-swave-text-muted line-clamp-2">&quot;{review.review_text}&quot;</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => toggleFeatured(review.id, review.featured)}
                              className="text-green-500 hover:text-green-400"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => deleteReview(review.id)} className="text-red-500 hover:text-red-400">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Hidden Reviews */}
              {reviews.filter(r => !r.featured).length > 0 && (
                <div>
                  <p className="text-sm font-medium text-swave-text-muted mb-3 flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Hidden ({reviews.filter(r => !r.featured).length})
                  </p>
                  <div className="space-y-3">
                    {reviews.filter(r => !r.featured).map((review) => (
                      <div key={review.id} className="p-4 bg-swave-bg rounded-lg opacity-70 hover:opacity-100 transition-opacity">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            {review.author_image_url ? (
                              <img src={review.author_image_url} alt={review.author_name} className="w-10 h-10 rounded-full object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                                <span className="font-bold text-amber-500">{review.author_name.charAt(0)}</span>
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-sm">{review.author_name}</span>
                                {review.business_name && <span className="text-xs text-swave-text-muted">• {review.business_name}</span>}
                                {review.tier && (
                                  <span className={`text-xs px-2 py-0.5 rounded ${tierConfig[review.tier]?.bg} ${tierConfig[review.tier]?.color}`}>
                                    {tierConfig[review.tier]?.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5 mb-2">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-swave-border'}`} />
                                ))}
                              </div>
                              <p className="text-sm text-swave-text-muted line-clamp-2">&quot;{review.review_text}&quot;</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => toggleFeatured(review.id, review.featured)}
                              className="text-swave-text-muted hover:text-green-500"
                              disabled={featuredReviewsCount >= 5}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => deleteReview(review.id)} className="text-red-500 hover:text-red-400">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Star className="w-12 h-12 text-amber-500/30 mx-auto mb-3" />
              <p className="text-swave-text-muted">No reviews yet. Add your first review above!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
