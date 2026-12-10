export type PostStatus = "draft" | "scheduled" | "published";

export interface BlogPostRow {
  id: string;
  heading: string;
  sub_heading: string | null;
  slug: string;
  content: string;
  featured_image: string | null;
  video_url: string | null;
  category: string | null;
  status: PostStatus;
  publish_date: string;
  created_at: string;
  updated_at: string;
}

export interface BlogViewRow {
  id: string;
  post_id: string;
  viewed_at: string;
  country: string | null;
  device: string | null;
}

export interface PerPostAnalyticsRow {
  id: string;
  heading: string;
  slug: string;
  category: string | null;
  status: PostStatus;
  publish_date: string;
  views: number;
  sharePercent: number;
  topDevice: string;
  topLocation: string;
}

export interface AdminAnalyticsDTO {
  days: number;
  selectedPostId: string | null;
  totalViews: number;
  uniqueLocations: number;
  activePostsCount: number;
  totalPostsCount: number;
  series: Array<[string, number]>;
  topLocations: Array<[string, number]>;
  devices: Array<[string, number]>;
  perPost: PerPostAnalyticsRow[];
}
